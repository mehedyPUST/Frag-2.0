package com.example.ui.game

import androidx.compose.animation.*
import androidx.compose.animation.core.*
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.VolumeOff
import androidx.compose.material.icons.automirrored.filled.VolumeUp
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.*
import com.example.game.ArenaEngine
import com.example.gl.ArenaGLView
import com.example.gl.captureGLFrame
import com.example.gl.projectWorldMarkers
import com.example.ui.ActiveMatchConfig
import com.example.ui.FraggoUiState
import com.example.ui.FraggoViewModel
import com.example.ui.theme.*
import kotlinx.coroutines.delay
import kotlin.math.PI
import kotlin.math.hypot
import kotlin.math.pow
import kotlin.math.roundToInt

private fun formatMatchClock(sec: Float): String {
    val s = sec.toInt().coerceAtLeast(0)
    val m = s / 60
    val rem = s % 60
    return "$m:${rem.toString().padStart(2, '0')}"
}

@Composable
fun FraggoMatchScreen(
    state: FraggoUiState,
    config: ActiveMatchConfig,
    vm: FraggoViewModel,
    modifier: Modifier = Modifier,
) {
    var restartKey by remember(config) { mutableIntStateOf(0) }
    val engine = remember(config, restartKey) {
        ArenaEngine(
            config = config,
            profile = state.profile,
            audio = vm.audio,
            onFinished = { result -> vm.onMatchFinished(result) },
        )
    }

    var renderTick by remember(engine) { mutableLongStateOf(0L) }
    var hud by remember(engine) { mutableStateOf(engine.snapshot()) }
    var glFrame by remember(engine) { mutableStateOf(engine.captureGLFrame(state.lobby.cameraMode)) }
    var showScoreboard by remember { mutableStateOf(false) }

    val haptic = LocalHapticFeedback.current
    var hitMarkerVisible by remember { mutableStateOf(false) }
    var hurtVignetteAlpha by remember { mutableFloatStateOf(0f) }

    LaunchedEffect(hud.hitMarkerId) {
        if (hud.hitMarkerId > 0L) {
            hitMarkerVisible = true
            if (hud.hitMarkerElim) {
                haptic.performHapticFeedback(HapticFeedbackType.LongPress)
            } else if (hud.hitMarkerCrit) {
                haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
            }
            delay(if (hud.hitMarkerElim) 220L else 155L)
            hitMarkerVisible = false
        }
    }
    LaunchedEffect(hud.hurtFlashId) {
        if (hud.hurtFlashId > 0L) {
            hurtVignetteAlpha = 0.58f
            delay(180L)
            hurtVignetteAlpha = 0f
        }
    }

    val lowHpPulse by rememberInfiniteTransition(label = "low_hp").animateFloat(
        initialValue = 0.14f,
        targetValue = 0.42f,
        animationSpec = infiniteRepeatable(tween(520, easing = FastOutSlowInEasing), RepeatMode.Reverse),
        label = "low_hp_a",
    )
    val ultReadyPulse by rememberInfiniteTransition(label = "ult_pulse").animateFloat(
        initialValue = 0.94f,
        targetValue = 1.09f,
        animationSpec = infiniteRepeatable(tween(640, easing = FastOutSlowInEasing), RepeatMode.Reverse),
        label = "ult_s",
    )

    // Keep live settings synced into engine
    SideEffect {
        engine.autoFire = state.lobby.autoFire
        engine.sensitivity = state.lobby.sensitivity
        engine.inputFrozen = state.duelCountdown != null
    }

    // Real-time 60Hz game loop
    val isPlaying = state.phase == GamePhase.PLAYING
    LaunchedEffect(engine, isPlaying) {
        if (!isPlaying) return@LaunchedEffect
        var lastNanos = 0L
        var frameCount = 0
        while (true) {
            withFrameNanos { nanos ->
                if (lastNanos != 0L) {
                    val dt = (nanos - lastNanos) / 1_000_000_000f
                    engine.step(dt)
                    renderTick++
                    frameCount++
                    glFrame = engine.captureGLFrame(state.lobby.cameraMode)
                    // Update HUD snapshot every 2 frames (~30Hz) for crisp responsive UI
                    if (frameCount % 2 == 0 || engine.finished) {
                        hud = engine.snapshot()
                    }
                }
                lastNanos = nanos
            }
        }
    }

    val controlledHero = FraggoData.heroById(hud.controlledHeroId)
    var joystickThumb by remember { mutableStateOf(Offset.Zero) }
    val density = LocalDensity.current

    // Prevent stuck movement/firing when paused, eliminated, finished, or restarted
    val isPlayerEliminated = hud.respawnSeconds > 0
    LaunchedEffect(engine, isPlaying, isPlayerEliminated) {
        if (!isPlaying || isPlayerEliminated) {
            engine.moveX = 0f
            engine.moveY = 0f
            engine.firing = false
            joystickThumb = Offset.Zero
        }
    }

    Box(modifier = modifier.fillMaxSize().background(FragNavyDeep)) {
        // 1. Live GPU-accelerated OpenGL ES 3D Solaris Arena!
        ArenaGLView(
            frame = glFrame,
            modifier = Modifier.fillMaxSize(),
        )

        // 2. Right-side invisible touch-drag look pad (isolated from left joystick)
        Box(
            modifier = Modifier
                .align(Alignment.CenterEnd)
                .fillMaxHeight()
                .fillMaxWidth(0.62f)
                .pointerInput(engine) {
                    awaitEachGesture {
                        val down = awaitFirstDown(requireUnconsumed = true)
                        val pointerId = down.id
                        var prev = down.position
                        while (true) {
                            val event = awaitPointerEvent()
                            val change = event.changes.firstOrNull { it.id == pointerId } ?: break
                            if (!change.pressed) break
                            val delta = change.position - prev
                            prev = change.position
                            if (!change.isConsumed && (delta.x != 0f || delta.y != 0f)) {
                                change.consume()
                                engine.addLookDelta(delta.x, delta.y)
                            }
                        }
                    }
                },
        )

        // 3. Scope ADS overlay
        if (hud.isAiming) {
            ScopeAdsOverlay(
                scopeType = hud.scopeType,
                accentColor = controlledHero.accent,
            )
        }

        // 4. Screen Status Vignettes (Hurt Flash, Low-HP Heartbeat, Overcharge Glow)
        val hpRatio = hud.hp.toFloat() / hud.maxHp.coerceAtLeast(1)
        if (hud.overcharged) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(
                        Brush.radialGradient(
                            colors = listOf(Color.Transparent, FragCyan.copy(alpha = 0.24f)),
                        )
                    ),
            )
        }
        val activeHurtAlpha = if (hpRatio < 0.32f && hud.hp > 0) maxOf(hurtVignetteAlpha, lowHpPulse) else hurtVignetteAlpha
        if (activeHurtAlpha > 0.01f) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(
                        Brush.radialGradient(
                            colors = listOf(Color.Transparent, FragCrimson.copy(alpha = activeHurtAlpha)),
                        )
                    ),
            )
        }

        // 4b. Floating 3D World-Space Hero & Structure HP Bars
        BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
            val maxW = with(density) { maxWidth.toPx() }
            val maxH = with(density) { maxHeight.toPx() }
            val aspect = (maxW / maxH.coerceAtLeast(1f))
            val worldMarkers = remember(glFrame, aspect) { projectWorldMarkers(glFrame, aspect) }
            worldMarkers.forEach { m ->
                val barCol = if (m.isEnemy) FragRose else FragSky
                val barW = if (m.isStructure) 58.dp else 44.dp
                Column(
                    modifier = Modifier
                        .offset {
                            IntOffset(
                                x = (m.screenXFrac * maxW).roundToInt() - with(density) { (barW * 0.5f).roundToPx() },
                                y = (m.screenYFrac * maxH).roundToInt(),
                            )
                        }
                        .width(barW),
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Text(
                        text = m.label,
                        fontFamily = DisplayFont,
                        fontWeight = FontWeight.Black,
                        fontSize = if (m.isStructure) 8.sp else 9.sp,
                        color = if (m.isEnemy) Color(0xFFFECDD3) else Color(0xFFBAE6FD),
                        maxLines = 1,
                        lineHeight = 9.sp,
                    )
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(if (m.isStructure) 6.dp else 5.dp)
                            .clip(RoundedCornerShape(3.dp))
                            .background(Color.Black.copy(alpha = 0.78f))
                            .border(1.dp, Color.White.copy(alpha = 0.35f), RoundedCornerShape(3.dp)),
                    ) {
                        Box(
                            modifier = Modifier
                                .fillMaxHeight()
                                .fillMaxWidth(m.hpFrac)
                                .background(barCol),
                        )
                    }
                }
            }
        }

        // 5. Center dynamic crosshair, reload arc, hitmarker & directional damage arc
        Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
            Canvas(modifier = Modifier.size(136.dp)) {
                val cx = size.width * 0.5f
                val cy = size.height * 0.5f
                val crossCol = if (hud.targetLocked) FragAmber else Color.White
                if (!(hud.isAiming && hud.scopeType == "scope")) {
                    val spread = hud.screenShake * 14f
                    val gap = (if (hud.targetLocked) 5f else 9f) + spread
                    val len = 11f
                    drawLine(crossCol, Offset(cx - gap - len, cy), Offset(cx - gap, cy), strokeWidth = 3f, cap = StrokeCap.Round)
                    drawLine(crossCol, Offset(cx + gap, cy), Offset(cx + gap + len, cy), strokeWidth = 3f, cap = StrokeCap.Round)
                    drawLine(crossCol, Offset(cx, cy - gap - len), Offset(cx, cy - gap), strokeWidth = 3f, cap = StrokeCap.Round)
                    drawLine(crossCol, Offset(cx, cy + gap), Offset(cx, cy + gap + len), strokeWidth = 3f, cap = StrokeCap.Round)
                    drawCircle(crossCol, radius = 2.6f, center = Offset(cx, cy))
                    if (hud.targetLocked) {
                        // Crisp lock-on brackets
                        val br = 20f
                        drawArc(FragAmber.copy(alpha = 0.8f), -35f, 70f, false, Offset(cx - br, cy - br), Size(br * 2, br * 2), style = Stroke(2.5f, cap = StrokeCap.Round))
                        drawArc(FragAmber.copy(alpha = 0.8f), 145f, 70f, false, Offset(cx - br, cy - br), Size(br * 2, br * 2), style = Stroke(2.5f, cap = StrokeCap.Round))
                    }
                }
                if (hud.reloading) {
                    val rr = 22f
                    drawCircle(Color.White.copy(alpha = 0.25f), radius = rr, center = Offset(cx, cy), style = Stroke(3.5f))
                    drawArc(
                        color = FragAmber,
                        startAngle = -90f,
                        sweepAngle = 360f * hud.reloadProgress,
                        useCenter = false,
                        topLeft = Offset(cx - rr, cy - rr),
                        size = Size(rr * 2, rr * 2),
                        style = Stroke(width = 3.5f, cap = StrokeCap.Round),
                    )
                }
                if (hitMarkerVisible) {
                    val hmCol = if (hud.hitMarkerElim) FragCrimson else if (hud.hitMarkerCrit) FragAmber else Color.White
                    val r1 = 8f
                    val r2 = if (hud.hitMarkerElim) 22f else 18f
                    drawLine(hmCol, Offset(cx - r2, cy - r2), Offset(cx - r1, cy - r1), strokeWidth = 3.8f, cap = StrokeCap.Round)
                    drawLine(hmCol, Offset(cx + r2, cy - r2), Offset(cx + r1, cy - r1), strokeWidth = 3.8f, cap = StrokeCap.Round)
                    drawLine(hmCol, Offset(cx - r2, cy + r2), Offset(cx - r1, cy + r1), strokeWidth = 3.8f, cap = StrokeCap.Round)
                    drawLine(hmCol, Offset(cx + r2, cy + r2), Offset(cx + r1, cy + r1), strokeWidth = 3.8f, cap = StrokeCap.Round)
                    if (hud.hitMarkerElim) {
                        drawCircle(FragCrimson.copy(alpha = 0.65f), radius = 28f, center = Offset(cx, cy), style = Stroke(3f))
                    }
                }
                val indAngle = hud.hitIndicatorAngle
                if (indAngle != null && hud.hitIndicatorAlpha > 0.05f) {
                    val deg = (indAngle * 180f / PI.toFloat()) - 90f
                    drawArc(
                        color = FragCrimson.copy(alpha = hud.hitIndicatorAlpha),
                        startAngle = deg - 22f,
                        sweepAngle = 44f,
                        useCenter = false,
                        topLeft = Offset(cx - 50f, cy - 50f),
                        size = Size(100f, 100f),
                        style = Stroke(width = 6.5f, cap = StrokeCap.Round),
                    )
                }
            }
        }

        // 6. Floating Damage Numbers
        BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
            val maxW = with(density) { maxWidth.toPx() }
            val maxH = with(density) { maxHeight.toPx() }
            hud.popups.forEach { pop ->
                val prog = (1f - (pop.life / 0.72f)).coerceIn(0f, 1f)
                val rise = prog * 42f
                val popScale = if (prog < 0.18f) 1.35f - prog * 1.5f else 1f
                Text(
                    text = if (pop.crit) "${pop.value}!" else "${pop.value}",
                    fontFamily = DisplayFont,
                    fontWeight = FontWeight.Black,
                    fontStyle = FontStyle.Italic,
                    fontSize = if (pop.crit) 22.sp else 16.sp,
                    color = Color(pop.colorHex),
                    modifier = Modifier
                        .offset {
                            IntOffset(
                                x = (pop.screenXFrac * maxW).roundToInt(),
                                y = (pop.screenYFrac * maxH - rise).roundToInt(),
                            )
                        }
                        .graphicsLayer {
                            scaleX = popScale
                            scaleY = popScale
                        }
                        .alpha((pop.life / 0.72f).coerceIn(0f, 1f)),
                )
            }
        }

        // 7. HUD Safe Area Overlay
        Box(
            modifier = Modifier
                .fillMaxSize()
                .windowInsetsPadding(WindowInsets.safeDrawing)
                .padding(horizontal = 10.dp, vertical = 6.dp),
        ) {
            // ---------- TOP-LEFT: Tactical Radar + Killfeed ----------
            Column(
                modifier = Modifier.align(Alignment.TopStart),
                verticalArrangement = Arrangement.spacedBy(4.dp),
            ) {
                TacticalRadar(blips = hud.radarBlips)
                Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                    hud.killFeed.take(3).forEach { kf ->
                        Row(
                            modifier = Modifier
                                .clip(RoundedCornerShape(6.dp))
                                .background(FragOutline.copy(alpha = 0.78f))
                                .padding(horizontal = 6.dp, vertical = 2.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(4.dp),
                        ) {
                            Text(
                                text = kf.killerName,
                                fontFamily = DisplayFont,
                                fontWeight = FontWeight.Black,
                                fontSize = 10.sp,
                                color = if (kf.killerTeam == Team.BLUE) FragSky else FragRose,
                            )
                            Icon(Icons.Filled.GpsFixed, contentDescription = null, tint = FragAmber, modifier = Modifier.size(10.dp))
                            Text(
                                text = kf.victimName,
                                fontFamily = DisplayFont,
                                fontWeight = FontWeight.Black,
                                fontSize = 10.sp,
                                color = if (kf.victimTeam == Team.BLUE) FragSky else FragRose,
                            )
                        }
                    }
                }
            }

            // ---------- TOP-CENTER: Sleek Esports Scoreboard Pill with Core HP Bars ----------
            val urgentTime = hud.timeRemaining <= 30f
            Row(
                modifier = Modifier
                    .align(Alignment.TopCenter)
                    .shadow(6.dp, RoundedCornerShape(14.dp), ambientColor = FragOutline)
                    .clip(RoundedCornerShape(14.dp))
                    .background(Brush.verticalGradient(listOf(Color(0xEE0F234B), FragOutline.copy(alpha = 0.94f))))
                    .border(2.dp, if (urgentTime) FragCrimson else FragSky.copy(alpha = 0.6f), RoundedCornerShape(14.dp))
                    .padding(horizontal = 12.dp, vertical = 4.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                // Blue side
                Column(horizontalAlignment = Alignment.End, verticalArrangement = Arrangement.spacedBy(2.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(5.dp)) {
                        if (!engine.isDuel && !engine.isPractice) {
                            StructurePips(hud.blueBunkersAlive, hud.blueCoreAlive, FragSky)
                        }
                        Text("${hud.blueScore}", fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 21.sp, color = FragSky, lineHeight = 20.sp)
                    }
                    if (!engine.isDuel && !engine.isPractice) {
                        Box(modifier = Modifier.width(56.dp).height(4.dp).clip(RoundedCornerShape(2.dp)).background(Color(0xFF0F172A))) {
                            Box(modifier = Modifier.fillMaxHeight().fillMaxWidth(hud.blueCoreHpFrac).background(FragSky))
                        }
                    }
                }

                // Clock + Kills
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Text(
                        text = formatMatchClock(hud.timeRemaining),
                        fontFamily = DisplayFont,
                        fontWeight = FontWeight.Black,
                        fontSize = 17.sp,
                        color = if (urgentTime) FragCrimson else FragAmber,
                        lineHeight = 16.sp,
                    )
                    Text(
                        text = if (engine.isDuel) "${hud.blueKills}/5 – ${hud.redKills}/5" else "${hud.blueKills} – ${hud.redKills}",
                        fontFamily = DisplayFont,
                        fontWeight = FontWeight.Bold,
                        fontSize = 10.sp,
                        color = Color.White,
                        lineHeight = 11.sp,
                    )
                }

                // Red side
                Column(horizontalAlignment = Alignment.Start, verticalArrangement = Arrangement.spacedBy(2.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(5.dp)) {
                        Text("${hud.redScore}", fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 21.sp, color = FragRose, lineHeight = 20.sp)
                        if (!engine.isDuel && !engine.isPractice) {
                            StructurePips(hud.redBunkersAlive, hud.redCoreAlive, FragRose)
                        }
                    }
                    if (!engine.isDuel && !engine.isPractice) {
                        Box(modifier = Modifier.width(56.dp).height(4.dp).clip(RoundedCornerShape(2.dp)).background(Color(0xFF0F172A))) {
                            Box(modifier = Modifier.fillMaxHeight().fillMaxWidth(hud.redCoreHpFrac).background(FragRose))
                        }
                    }
                }
            }

            // ---------- Animated FRAG-Style Esports Banner (Elim / Multi-Kill / Ability / Mode) ----------
            AnimatedVisibility(
                visible = hud.bannerText.isNotEmpty(),
                enter = scaleIn(
                    initialScale = 0.68f,
                    animationSpec = spring(dampingRatio = Spring.DampingRatioMediumBouncy, stiffness = Spring.StiffnessMediumLow),
                ) + fadeIn(tween(110)),
                exit = scaleOut(targetScale = 0.86f) + fadeOut(tween(180)),
                modifier = Modifier
                    .align(Alignment.TopCenter)
                    .padding(top = 48.dp),
            ) {
                val bColor = Color(hud.bannerColorHex)
                Box(
                    modifier = Modifier
                        .graphicsLayer { rotationZ = -2.2f }
                        .shadow(14.dp, RoundedCornerShape(10.dp), ambientColor = bColor, spotColor = bColor),
                ) {
                    Row(
                        modifier = Modifier
                            .clip(RoundedCornerShape(10.dp))
                            .background(
                                Brush.horizontalGradient(
                                    listOf(
                                        FragNavyDeep.copy(alpha = 0.94f),
                                        bColor.copy(alpha = 0.28f),
                                        FragNavyDeep.copy(alpha = 0.94f),
                                    )
                                )
                            )
                            .border(2.5.dp, bColor, RoundedCornerShape(10.dp)),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        // Left diagonal accent slash bar
                        Box(
                            modifier = Modifier
                                .width(10.dp)
                                .height(46.dp)
                                .background(
                                    Brush.verticalGradient(listOf(bColor, Color.White.copy(alpha = 0.9f), bColor))
                                ),
                        )
                        Column(
                            modifier = Modifier.padding(horizontal = 18.dp, vertical = 5.dp),
                            horizontalAlignment = Alignment.CenterHorizontally,
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(5.dp),
                            ) {
                                Icon(
                                    imageVector = if (hud.multiKillStreak >= 2) Icons.Filled.Whatshot else Icons.Filled.Bolt,
                                    contentDescription = null,
                                    tint = bColor,
                                    modifier = Modifier.size(18.dp),
                                )
                                Text(
                                    text = hud.bannerText.uppercase(),
                                    fontFamily = DisplayFont,
                                    fontWeight = FontWeight.Black,
                                    fontStyle = FontStyle.Italic,
                                    fontSize = 23.sp,
                                    letterSpacing = 1.sp,
                                    color = Color.White,
                                    lineHeight = 23.sp,
                                )
                                if (hud.multiKillStreak >= 2) {
                                    Box(
                                        modifier = Modifier
                                            .clip(RoundedCornerShape(4.dp))
                                            .background(bColor)
                                            .padding(horizontal = 5.dp, vertical = 1.dp),
                                    ) {
                                        Text(
                                            text = "x${hud.multiKillStreak}",
                                            fontFamily = DisplayFont,
                                            fontWeight = FontWeight.Black,
                                            fontStyle = FontStyle.Italic,
                                            fontSize = 11.sp,
                                            color = FragOutline,
                                        )
                                    }
                                }
                            }
                            if (hud.bannerSub.isNotEmpty()) {
                                Text(
                                    text = hud.bannerSub.uppercase(),
                                    fontFamily = BodyFont,
                                    fontWeight = FontWeight.ExtraBold,
                                    fontSize = 10.sp,
                                    letterSpacing = 0.8.sp,
                                    color = bColor,
                                )
                            }
                        }
                        // Right accent cap
                        Box(
                            modifier = Modifier
                                .width(6.dp)
                                .height(46.dp)
                                .background(bColor.copy(alpha = 0.85f)),
                        )
                    }
                }
            }

            // ---------- TOP-RIGHT: Compact Utility Controls ----------
            Row(
                modifier = Modifier.align(Alignment.TopEnd),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(2.dp),
            ) {
                HudChipButton(
                    label = if (state.lobby.autoFire) "AF ON" else "AF",
                    active = state.lobby.autoFire,
                    onClick = { vm.toggleAutoFire() },
                    testTag = "autofire_toggle",
                )
                HudChipButton(
                    label = if (state.lobby.cameraMode == CameraMode.FIRST) "1P" else "3P",
                    active = state.lobby.cameraMode == CameraMode.FIRST,
                    onClick = { vm.toggleCameraMode() },
                    testTag = "camera_toggle",
                )
                IconButton(onClick = { vm.toggleMute() }) {
                    Icon(
                        imageVector = if (state.lobby.muted) Icons.AutoMirrored.Filled.VolumeOff else Icons.AutoMirrored.Filled.VolumeUp,
                        contentDescription = if (state.lobby.muted) "Unmute" else "Mute",
                        tint = if (state.lobby.muted) FragRose else Color.White,
                        modifier = Modifier.size(20.dp),
                    )
                }
                IconButton(onClick = { showScoreboard = !showScoreboard }) {
                    Icon(Icons.Filled.Leaderboard, contentDescription = "Scoreboard", tint = FragAmber, modifier = Modifier.size(20.dp))
                }
                IconButton(
                    onClick = { vm.pauseMatch() },
                    modifier = Modifier.testTag("pause_button"),
                ) {
                    Icon(Icons.Filled.Pause, contentDescription = "Pause", tint = Color.White, modifier = Modifier.size(22.dp))
                }
                IconButton(onClick = { vm.returnToLobby() }) {
                    Icon(Icons.Filled.Home, contentDescription = "Exit to Lobby", tint = FragSky, modifier = Modifier.size(20.dp))
                }
            }

            // ---------- BOTTOM-LEFT: Smooth Precision Analog Joystick ----------
            val joyActive = hypot(joystickThumb.x, joystickThumb.y) > 4f
            Box(
                modifier = Modifier
                    .align(Alignment.BottomStart)
                    .padding(start = 6.dp, bottom = 6.dp)
                    .size(138.dp)
                    .clip(CircleShape)
                    .background(
                        Brush.radialGradient(
                            listOf(
                                if (joyActive) FragCyan.copy(alpha = 0.22f) else Color.Transparent,
                                FragNavyDeep.copy(alpha = 0.48f),
                            )
                        )
                    )
                    .border(
                        width = if (joyActive) 3.dp else 2.dp,
                        color = if (joyActive) FragCyan.copy(alpha = 0.9f) else FragSky.copy(alpha = 0.48f),
                        shape = CircleShape,
                    )
                    .pointerInput(engine) {
                        val maxRadius = size.width * 0.35f
                        val center = Offset(size.width * 0.5f, size.height * 0.5f)
                        val deadzone = 0.08f
                        awaitEachGesture {
                            val down = awaitFirstDown(requireUnconsumed = true)
                            val pid = down.id
                            fun update(pos: Offset) {
                                val dx = pos.x - center.x
                                val dy = pos.y - center.y
                                val dist = hypot(dx, dy)
                                val scale = if (dist > maxRadius && dist > 0f) maxRadius / dist else 1f
                                val cx = dx * scale
                                val cy = dy * scale
                                joystickThumb = Offset(cx, cy)

                                val rawMag = (dist / maxRadius).coerceIn(0f, 1f)
                                if (rawMag <= deadzone || dist <= 0.001f) {
                                    engine.moveX = 0f
                                    engine.moveY = 0f
                                } else {
                                    // Smooth progressive curve: micro-walk control near center, full sprint at rim
                                    val norm = ((rawMag - deadzone) / (1f - deadzone)).coerceIn(0f, 1f)
                                    val curved = norm.pow(1.32f)
                                    val nx = dx / dist
                                    val ny = dy / dist
                                    engine.moveX = (nx * curved).coerceIn(-1f, 1f)
                                    engine.moveY = (-ny * curved).coerceIn(-1f, 1f)
                                }
                            }
                            update(down.position)
                            while (true) {
                                val ev = awaitPointerEvent()
                                val ch = ev.changes.firstOrNull { it.id == pid } ?: break
                                ch.consume()
                                if (!ch.pressed) break
                                update(ch.position)
                            }
                            joystickThumb = Offset.Zero
                            engine.moveX = 0f
                            engine.moveY = 0f
                        }
                    },
                contentAlignment = Alignment.Center,
            ) {
                // Inner directional rings & crosshair ticks
                Canvas(modifier = Modifier.fillMaxSize()) {
                    val c = Offset(size.width * 0.5f, size.height * 0.5f)
                    val innerR = size.width * 0.22f
                    drawCircle(
                        color = if (joyActive) FragCyan.copy(alpha = 0.34f) else FragSky.copy(alpha = 0.18f),
                        radius = innerR,
                        center = c,
                        style = Stroke(2.2f),
                    )
                    // 4 subtle cardinal arrows
                    val arrowDist = size.width * 0.40f
                    val tickCol = if (joyActive) FragCyan.copy(alpha = 0.7f) else Color.White.copy(alpha = 0.26f)
                    drawCircle(tickCol, radius = 3.5f, center = Offset(c.x, c.y - arrowDist))
                    drawCircle(tickCol, radius = 3.5f, center = Offset(c.x, c.y + arrowDist))
                    drawCircle(tickCol, radius = 3.5f, center = Offset(c.x - arrowDist, c.y))
                    drawCircle(tickCol, radius = 3.5f, center = Offset(c.x + arrowDist, c.y))
                }
                Box(
                    modifier = Modifier
                        .offset { IntOffset(joystickThumb.x.roundToInt(), joystickThumb.y.roundToInt()) }
                        .size(52.dp)
                        .shadow(if (joyActive) 10.dp else 4.dp, CircleShape, ambientColor = FragCyan, spotColor = FragCyan)
                        .clip(CircleShape)
                        .background(
                            Brush.radialGradient(
                                if (joyActive) listOf(Color.White, FragCyan, FragBlueDeep)
                                else listOf(FragSky, FragBlueDeep)
                            )
                        )
                        .border(if (joyActive) 3.dp else 2.dp, Color.White, CircleShape),
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(
                        imageVector = Icons.Filled.ControlCamera,
                        contentDescription = "Move Joystick",
                        tint = if (joyActive) FragOutline else Color.White,
                        modifier = Modifier.size(23.dp),
                    )
                }
            }

            // ---------- BOTTOM-CENTER: HP/Ammo + 4-Hero Squad Switcher ----------
            Column(
                modifier = Modifier
                    .align(Alignment.BottomCenter)
                    .padding(bottom = 2.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(4.dp),
            ) {
                // Compact HP & Ammo status bar
                Row(
                    modifier = Modifier
                        .clip(RoundedCornerShape(10.dp))
                        .background(FragOutline.copy(alpha = 0.88f))
                        .border(1.5.dp, controlledHero.accent.copy(alpha = 0.65f), RoundedCornerShape(10.dp))
                        .padding(horizontal = 8.dp, vertical = 4.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Column(horizontalAlignment = Alignment.Start) {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                            Text(hud.controlledName, fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 11.sp, color = Color.White)
                            Text("${hud.hp}/${hud.maxHp}", fontFamily = DisplayFont, fontWeight = FontWeight.Bold, fontSize = 10.sp, color = FragEmerald)
                        }
                        Box(
                            modifier = Modifier
                                .width(110.dp)
                                .height(7.dp)
                                .clip(RoundedCornerShape(4.dp))
                                .background(Color(0xFF0F172A)),
                        ) {
                            val hpPct = (hud.hp.toFloat() / hud.maxHp.coerceAtLeast(1)).coerceIn(0f, 1f)
                            Box(
                                modifier = Modifier
                                    .fillMaxHeight()
                                    .fillMaxWidth(hpPct)
                                    .background(if (hpPct > 0.35f) FragEmerald else FragCrimson),
                            )
                        }
                    }
                    Column(horizontalAlignment = Alignment.End) {
                        Text(
                            text = if (hud.reloading) "RELOAD" else "${hud.ammo}/${hud.maxAmmo}",
                            fontFamily = DisplayFont,
                            fontWeight = FontWeight.Black,
                            fontSize = 14.sp,
                            color = if (hud.reloading) FragAmber else Color.White,
                        )
                        Text(hud.weaponName, fontFamily = BodyFont, fontSize = 8.sp, color = Color(0xFF94A3B8), maxLines = 1, overflow = TextOverflow.Ellipsis)
                    }
                }

                // 4-Hero Squad Switcher (or 1v1 Duel pill)
                if (!engine.isDuel) {
                    Row(horizontalArrangement = Arrangement.spacedBy(5.dp)) {
                        hud.squad.forEach { slot ->
                            val hero = FraggoData.heroById(slot.heroId)
                            val hpPct = (slot.hp.toFloat() / slot.maxHp.coerceAtLeast(1)).coerceIn(0f, 1f)
                            Box(
                                modifier = Modifier
                                    .size(48.dp)
                                    .clip(RoundedCornerShape(10.dp))
                                    .background(FragOutline)
                                    .border(
                                        width = if (slot.isControlled) 2.5.dp else 1.5.dp,
                                        color = if (slot.isControlled) FragAmber else if (slot.alive) FragSky.copy(alpha = 0.6f) else Color(0xFF475569),
                                        shape = RoundedCornerShape(10.dp),
                                    )
                                    .clickable(enabled = slot.alive && !slot.isControlled) {
                                        engine.switchHero(slot.heroId)
                                    },
                            ) {
                                Image(
                                    painter = painterResource(hero.portraitRes),
                                    contentDescription = "Switch to ${hero.name}",
                                    contentScale = ContentScale.Crop,
                                    modifier = Modifier
                                        .fillMaxSize()
                                        .alpha(if (slot.alive) 1f else 0.35f),
                                )
                                // Bottom HP strip
                                Box(
                                    modifier = Modifier
                                        .align(Alignment.BottomCenter)
                                        .fillMaxWidth()
                                        .height(5.dp)
                                        .background(Color.Black.copy(alpha = 0.8f)),
                                ) {
                                    Box(
                                        modifier = Modifier
                                            .fillMaxHeight()
                                            .fillMaxWidth(hpPct)
                                            .background(if (slot.isControlled) FragAmber else FragEmerald),
                                    )
                                }
                                if (!slot.alive) {
                                    Text(
                                        text = "${slot.respawnIn}",
                                        fontFamily = DisplayFont,
                                        fontWeight = FontWeight.Black,
                                        fontSize = 18.sp,
                                        color = Color.White,
                                        modifier = Modifier.align(Alignment.Center),
                                    )
                                }
                            }
                        }
                    }
                }
            }

            // ---------- BOTTOM-RIGHT: Action Button Cluster ----------
            Box(
                modifier = Modifier
                    .align(Alignment.BottomEnd)
                    .size(width = 212.dp, height = 172.dp),
            ) {
                val ultReady = hud.ultimatePct >= 1f
                // ULT (pulses gold when ready!)
                ActionCircleButton(
                    label = if (ultReady) "ULT!" else "${(hud.ultimatePct * 100).toInt()}%",
                    icon = Icons.Filled.AutoAwesome,
                    size = 52.dp,
                    fillColor = if (ultReady) FragAmber else Color(0xFF334155),
                    contentColor = if (ultReady) FragOutline else Color.White,
                    borderColor = if (ultReady) Color.White else FragAmber.copy(alpha = 0.45f),
                    progress = hud.ultimatePct,
                    onClick = {
                        if (ultReady) haptic.performHapticFeedback(HapticFeedbackType.LongPress)
                        engine.triggerUltimate()
                    },
                    modifier = Modifier
                        .align(Alignment.TopEnd)
                        .padding(end = 6.dp)
                        .graphicsLayer {
                            if (ultReady) {
                                scaleX = ultReadyPulse
                                scaleY = ultReadyPulse
                            }
                        }
                        .testTag("ultimate_button"),
                )
                // SKL
                ActionCircleButton(
                    label = "SKL",
                    icon = Icons.Filled.Bolt,
                    size = 50.dp,
                    fillColor = if (hud.abilityReadyPct >= 1f) FragSky else Color(0xFF1E293B),
                    contentColor = if (hud.abilityReadyPct >= 1f) FragOutline else Color.White,
                    borderColor = FragSky,
                    progress = hud.abilityReadyPct,
                    onClick = {
                        haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                        engine.triggerAbility()
                    },
                    modifier = Modifier.align(Alignment.TopCenter).padding(end = 22.dp, top = 16.dp).testTag("skill_button"),
                )
                // JMP
                ActionCircleButton(
                    label = "JMP",
                    icon = Icons.Filled.ArrowUpward,
                    size = 48.dp,
                    fillColor = FragBlueDeep,
                    contentColor = Color.White,
                    borderColor = FragCyan,
                    onClick = {
                        haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                        engine.triggerJump()
                    },
                    modifier = Modifier.align(Alignment.CenterStart).padding(top = 12.dp).testTag("jump_button"),
                )
                // AIM
                ActionCircleButton(
                    label = if (hud.isAiming) "ADS" else "AIM",
                    icon = Icons.Filled.CenterFocusStrong,
                    size = 48.dp,
                    fillColor = if (hud.isAiming) FragAmber else Color(0xFF0F172A),
                    contentColor = if (hud.isAiming) FragOutline else FragSky,
                    borderColor = if (hud.isAiming) Color.White else FragSky,
                    onClick = {
                        haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                        engine.isAiming = !engine.isAiming
                    },
                    modifier = Modifier.align(Alignment.BottomStart).padding(start = 14.dp, bottom = 4.dp).testTag("aim_button"),
                )
                // RLD
                ActionCircleButton(
                    label = if (hud.reloading) "${(hud.reloadProgress * 100).toInt()}%" else "RLD",
                    icon = Icons.Filled.Refresh,
                    size = 48.dp,
                    fillColor = if (hud.reloading) Color(0xFF451A03) else Color(0xFF1E293B),
                    contentColor = FragAmber,
                    borderColor = FragAmber.copy(alpha = if (hud.reloading) 1f else 0.7f),
                    progress = if (hud.reloading) hud.reloadProgress else 1f,
                    onClick = {
                        haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                        engine.triggerReload()
                    },
                    modifier = Modifier.align(Alignment.BottomCenter).padding(start = 24.dp).testTag("reload_button"),
                )
                // Big Crimson FIRE press-and-hold button with live ammo sweep ring
                val ammoPct = (hud.ammo.toFloat() / hud.maxAmmo.coerceAtLeast(1)).coerceIn(0f, 1f)
                Box(
                    modifier = Modifier
                        .align(Alignment.BottomEnd)
                        .padding(end = 4.dp, bottom = 10.dp)
                        .size(80.dp)
                        .shadow(8.dp, CircleShape, ambientColor = FragCrimson, spotColor = FragCrimson)
                        .clip(CircleShape)
                        .background(Brush.radialGradient(listOf(FragRose, FragCrimson, Color(0xFF991B1B))))
                        .border(3.dp, Color.White, CircleShape)
                        .testTag("fire_button")
                        .pointerInput(engine) {
                            detectTapGestures(
                                onPress = {
                                    haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                                    engine.firing = true
                                    try {
                                        tryAwaitRelease()
                                    } finally {
                                        engine.firing = false
                                    }
                                },
                            )
                        },
                    contentAlignment = Alignment.Center,
                ) {
                    Canvas(modifier = Modifier.fillMaxSize().padding(4.dp)) {
                        drawArc(
                            color = Color.White.copy(alpha = 0.25f),
                            startAngle = -90f,
                            sweepAngle = 360f,
                            useCenter = false,
                            style = Stroke(width = 4.5f),
                        )
                        drawArc(
                            color = if (hud.reloading) FragAmber else Color.White,
                            startAngle = -90f,
                            sweepAngle = 360f * (if (hud.reloading) hud.reloadProgress else ammoPct),
                            useCenter = false,
                            style = Stroke(width = 4.5f, cap = StrokeCap.Round),
                        )
                    }
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Icon(Icons.Filled.GpsFixed, contentDescription = "Fire", tint = Color.White, modifier = Modifier.size(28.dp))
                        Text("FIRE", fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 11.sp, color = Color.White)
                    }
                }
            }
        }

        // 8. FRAG Pro Shooter-Style Eliminated / Defeat Respawn Notification
        if (hud.respawnSeconds > 0 && state.phase == GamePhase.PLAYING) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(
                        Brush.radialGradient(
                            colors = listOf(
                                Color(0x990A0F24),
                                Color(0xCC4A0618),
                                Color(0xE622020D),
                            )
                        )
                    ),
                contentAlignment = Alignment.Center,
            ) {
                Column(
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(10.dp),
                    modifier = Modifier.padding(horizontal = 24.dp),
                ) {
                    // Slanted bold ELIMINATED! header ribbon
                    Box(
                        modifier = Modifier
                            .graphicsLayer { rotationZ = -2.8f }
                            .shadow(16.dp, RoundedCornerShape(12.dp), ambientColor = FragCrimson, spotColor = FragCrimson)
                            .clip(RoundedCornerShape(12.dp))
                            .background(
                                Brush.horizontalGradient(listOf(Color(0xFF991B1B), FragCrimson, FragRose, Color(0xFF991B1B)))
                            )
                            .border(2.5.dp, FragAmber, RoundedCornerShape(12.dp))
                            .padding(horizontal = 26.dp, vertical = 6.dp),
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            Icon(Icons.Filled.Warning, contentDescription = null, tint = FragAmber, modifier = Modifier.size(24.dp))
                            Text(
                                text = "ELIMINATED!",
                                fontFamily = DisplayFont,
                                fontWeight = FontWeight.Black,
                                fontStyle = FontStyle.Italic,
                                fontSize = 30.sp,
                                letterSpacing = 1.6.sp,
                                color = Color.White,
                            )
                        }
                    }

                    // Killer card + Circular respawn countdown side-by-side
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(16.dp),
                        modifier = Modifier
                            .clip(RoundedCornerShape(18.dp))
                            .background(FragNavyDeep.copy(alpha = 0.90f))
                            .border(2.dp, FragRose.copy(alpha = 0.72f), RoundedCornerShape(18.dp))
                            .padding(horizontal = 18.dp, vertical = 12.dp),
                    ) {
                        // Circular animated countdown gauge
                        Box(
                            modifier = Modifier.size(84.dp),
                            contentAlignment = Alignment.Center,
                        ) {
                            val progress = hud.respawnProgress.coerceIn(0f, 1f)
                            Canvas(modifier = Modifier.fillMaxSize()) {
                                drawArc(
                                    color = Color.White.copy(alpha = 0.16f),
                                    startAngle = -90f,
                                    sweepAngle = 360f,
                                    useCenter = false,
                                    style = Stroke(width = 9f, cap = StrokeCap.Round),
                                )
                                drawArc(
                                    brush = Brush.sweepGradient(listOf(FragCrimson, FragAmber, FragCyan, FragCrimson)),
                                    startAngle = -90f,
                                    sweepAngle = 360f * progress,
                                    useCenter = false,
                                    style = Stroke(width = 9f, cap = StrokeCap.Round),
                                )
                            }
                            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                Text(
                                    text = "${hud.respawnSeconds}",
                                    fontFamily = DisplayFont,
                                    fontWeight = FontWeight.Black,
                                    fontStyle = FontStyle.Italic,
                                    fontSize = 38.sp,
                                    color = FragAmber,
                                    lineHeight = 36.sp,
                                )
                                Text(
                                    text = "SEC",
                                    fontFamily = DisplayFont,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 9.sp,
                                    color = FragCyan,
                                    lineHeight = 9.sp,
                                )
                            }
                        }

                        // Killer info badge
                        if (hud.lastKillerHeroId.isNotEmpty() || hud.lastKillerName.isNotEmpty()) {
                            val killerHero = FraggoData.heroById(hud.lastKillerHeroId.ifEmpty { "drcrow" })
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(10.dp),
                            ) {
                                Image(
                                    painter = painterResource(killerHero.portraitRes),
                                    contentDescription = hud.lastKillerName,
                                    contentScale = ContentScale.Crop,
                                    modifier = Modifier
                                        .size(58.dp)
                                        .clip(RoundedCornerShape(14.dp))
                                        .border(2.5.dp, FragRose, RoundedCornerShape(14.dp)),
                                )
                                Column {
                                    Text(
                                        text = "DEFEATED BY",
                                        fontFamily = DisplayFont,
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 10.sp,
                                        letterSpacing = 1.sp,
                                        color = FragRose,
                                    )
                                    Text(
                                        text = hud.lastKillerName.ifEmpty { killerHero.name }.uppercase(),
                                        fontFamily = DisplayFont,
                                        fontWeight = FontWeight.Black,
                                        fontStyle = FontStyle.Italic,
                                        fontSize = 20.sp,
                                        color = Color.White,
                                        maxLines = 1,
                                        overflow = TextOverflow.Ellipsis,
                                    )
                                    Text(
                                        text = "GET READY TO DROP BACK IN",
                                        fontFamily = BodyFont,
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 9.sp,
                                        color = Color(0xFFCBD5E1),
                                    )
                                }
                            }
                        } else {
                            Column {
                                Text(
                                    text = "RESPAWNING",
                                    fontFamily = DisplayFont,
                                    fontWeight = FontWeight.Black,
                                    fontStyle = FontStyle.Italic,
                                    fontSize = 20.sp,
                                    color = Color.White,
                                )
                                Text(
                                    text = "BACK IN THE ARENA SOON",
                                    fontFamily = BodyFont,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 10.sp,
                                    color = FragCyan,
                                )
                            }
                        }
                    }

                    if (!engine.isDuel) {
                        val liveAllies = hud.squad.filter { it.alive && !it.isControlled }
                        if (liveAllies.isNotEmpty()) {
                            Column(
                                horizontalAlignment = Alignment.CenterHorizontally,
                                verticalArrangement = Arrangement.spacedBy(5.dp),
                                modifier = Modifier
                                    .clip(RoundedCornerShape(14.dp))
                                    .background(FragNavyPanel.copy(alpha = 0.92f))
                                    .border(1.5.dp, FragCyan.copy(alpha = 0.78f), RoundedCornerShape(14.dp))
                                    .padding(horizontal = 14.dp, vertical = 6.dp),
                            ) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                                ) {
                                    Icon(Icons.Filled.SwapHoriz, contentDescription = null, tint = FragAmber, modifier = Modifier.size(16.dp))
                                    Text(
                                        text = "SWITCH TO A LIVE HERO",
                                        fontFamily = DisplayFont,
                                        fontWeight = FontWeight.Bold,
                                        fontSize = 11.sp,
                                        letterSpacing = 0.6.sp,
                                        color = Color.White,
                                    )
                                }
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    liveAllies.forEach { slot ->
                                        val allyHero = FraggoData.heroById(slot.heroId)
                                        val hpPct = (slot.hp.toFloat() / slot.maxHp.coerceAtLeast(1)).coerceIn(0f, 1f)
                                        Box(
                                            modifier = Modifier
                                                .size(52.dp)
                                                .clip(RoundedCornerShape(12.dp))
                                                .background(FragOutline)
                                                .border(2.dp, FragCyan, RoundedCornerShape(12.dp))
                                                .clickable { engine.switchHero(slot.heroId) }
                                                .testTag("respawn_switch_${slot.heroId}"),
                                        ) {
                                            Image(
                                                painter = painterResource(allyHero.portraitRes),
                                                contentDescription = "Switch to ${allyHero.name}",
                                                contentScale = ContentScale.Crop,
                                                modifier = Modifier.fillMaxSize(),
                                            )
                                            Box(
                                                modifier = Modifier
                                                    .align(Alignment.BottomCenter)
                                                    .fillMaxWidth()
                                                    .height(5.dp)
                                                    .background(Color.Black.copy(alpha = 0.8f)),
                                            ) {
                                                Box(
                                                    modifier = Modifier
                                                        .fillMaxHeight()
                                                        .fillMaxWidth(hpPct)
                                                        .background(FragEmerald),
                                                )
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }

        // 9. 1v1 Duel 3-2-1-FIGHT Countdown
        state.duelCountdown?.let { count ->
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(Color(0x88020617)),
                contentAlignment = Alignment.Center,
            ) {
                Text(
                    text = if (count > 0) "$count" else "FIGHT!",
                    fontFamily = DisplayFont,
                    fontWeight = FontWeight.Black,
                    fontStyle = FontStyle.Italic,
                    fontSize = if (count > 0) 86.sp else 72.sp,
                    color = if (count > 0) FragAmber else FragSky,
                )
            }
        }

        // 10. Scoreboard / Pause / Result overlays
        if (showScoreboard) {
            ScoreboardOverlay(hud = hud, onClose = { showScoreboard = false })
        }
        if (state.phase == GamePhase.PAUSED) {
            PauseOverlay(
                onResume = { vm.resumeMatch() },
                onRestart = {
                    restartKey++
                    vm.startMatch(config.mode, heroIdOverride = config.playerHeroId, duelRivalHeroId = config.duelRivalHeroId, withCountdown = config.mode == MatchMode.DUEL_1V1)
                },
                onLobby = { vm.returnToLobby() },
            )
        }
        if (state.phase == GamePhase.VICTORY || state.phase == GamePhase.DEFEAT) {
            state.lastResult?.let { res ->
                MatchResultOverlay(
                    result = res,
                    mvpHeroId = hud.controlledHeroId,
                    onPlayAgain = {
                        restartKey++
                        vm.startMatch(config.mode, heroIdOverride = config.playerHeroId, duelRivalHeroId = config.duelRivalHeroId, withCountdown = config.mode == MatchMode.DUEL_1V1)
                    },
                    onLobby = { vm.returnToLobby() },
                )
            }
        }
    }
}

@Composable
private fun StructurePips(bunkersAlive: List<Boolean>, coreAlive: Boolean, color: Color) {
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(2.dp)) {
        bunkersAlive.forEach { alive ->
            Box(
                modifier = Modifier
                    .size(7.dp)
                    .clip(RoundedCornerShape(2.dp))
                    .background(if (alive) color else Color(0xFF334155)),
            )
        }
        Box(
            modifier = Modifier
                .size(9.dp)
                .clip(CircleShape)
                .background(if (coreAlive) FragAmber else Color(0xFF334155)),
        )
    }
}

@Composable
private fun HudChipButton(
    label: String,
    active: Boolean,
    onClick: () -> Unit,
    testTag: String,
) {
    Box(
        modifier = Modifier
            .heightIn(min = 48.dp)
            .clickable(onClick = onClick)
            .testTag(testTag),
        contentAlignment = Alignment.Center,
    ) {
        Box(
            modifier = Modifier
                .clip(RoundedCornerShape(8.dp))
                .background(if (active) FragAmber else FragOutline.copy(alpha = 0.8f))
                .border(1.5.dp, if (active) Color.White else FragSky.copy(alpha = 0.5f), RoundedCornerShape(8.dp))
                .padding(horizontal = 8.dp, vertical = 4.dp),
        ) {
            Text(
                text = label,
                fontFamily = DisplayFont,
                fontWeight = FontWeight.Black,
                fontSize = 11.sp,
                color = if (active) FragOutline else Color.White,
            )
        }
    }
}

@Composable
private fun ActionCircleButton(
    label: String,
    icon: ImageVector,
    size: Dp,
    fillColor: Color,
    contentColor: Color,
    borderColor: Color,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    progress: Float = 1f,
) {
    Box(
        modifier = modifier
            .size(size)
            .clip(CircleShape)
            .background(fillColor.copy(alpha = 0.9f))
            .border(2.dp, borderColor, CircleShape)
            .clickable(onClick = onClick),
        contentAlignment = Alignment.Center,
    ) {
        if (progress < 1f) {
            Canvas(modifier = Modifier.fillMaxSize()) {
                drawArc(
                    color = borderColor,
                    startAngle = -90f,
                    sweepAngle = 360f * progress.coerceIn(0f, 1f),
                    useCenter = false,
                    style = Stroke(width = 4f),
                )
            }
        }
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Icon(icon, contentDescription = label, tint = contentColor, modifier = Modifier.size(18.dp))
            Text(label, fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 8.sp, color = contentColor, lineHeight = 8.sp)
        }
    }
}
