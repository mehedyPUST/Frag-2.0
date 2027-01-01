package com.example.ui.game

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
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalDensity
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
import com.example.ui.ActiveMatchConfig
import com.example.ui.FraggoUiState
import com.example.ui.FraggoViewModel
import com.example.ui.theme.*
import kotlinx.coroutines.delay
import kotlin.math.PI
import kotlin.math.hypot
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

    // Feedback flashes
    var hitMarkerVisible by remember { mutableStateOf(false) }
    var hurtVignetteAlpha by remember { mutableFloatStateOf(0f) }

    LaunchedEffect(hud.hitMarkerId) {
        if (hud.hitMarkerId > 0L) {
            hitMarkerVisible = true
            delay(160L)
            hitMarkerVisible = false
        }
    }
    LaunchedEffect(hud.hurtFlashId) {
        if (hud.hurtFlashId > 0L) {
            hurtVignetteAlpha = 0.55f
            delay(180L)
            hurtVignetteAlpha = 0f
        }
    }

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
                            if (change.isConsumed) continue
                            val delta = change.position - prev
                            prev = change.position
                            if (delta.x != 0f || delta.y != 0f) {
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

        // 4. Hurt red vignette flash
        if (hurtVignetteAlpha > 0.01f) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(
                        Brush.radialGradient(
                            colors = listOf(Color.Transparent, FragCrimson.copy(alpha = hurtVignetteAlpha)),
                        )
                    ),
            )
        }

        // 5. Center crosshair, hitmarker & directional damage arc
        Box(modifier = Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
            Canvas(modifier = Modifier.size(120.dp)) {
                val cx = size.width * 0.5f
                val cy = size.height * 0.5f
                val crossCol = if (hud.targetLocked) FragAmber else Color.White
                if (!(hud.isAiming && hud.scopeType == "scope")) {
                    val gap = if (hud.targetLocked) 6f else 9f
                    val len = 10f
                    drawLine(crossCol, Offset(cx - gap - len, cy), Offset(cx - gap, cy), strokeWidth = 3f, cap = StrokeCap.Round)
                    drawLine(crossCol, Offset(cx + gap, cy), Offset(cx + gap + len, cy), strokeWidth = 3f, cap = StrokeCap.Round)
                    drawLine(crossCol, Offset(cx, cy - gap - len), Offset(cx, cy - gap), strokeWidth = 3f, cap = StrokeCap.Round)
                    drawLine(crossCol, Offset(cx, cy + gap), Offset(cx, cy + gap + len), strokeWidth = 3f, cap = StrokeCap.Round)
                    drawCircle(crossCol, radius = 2.5f, center = Offset(cx, cy))
                }
                if (hitMarkerVisible) {
                    val hmCol = if (hud.hitMarkerElim) FragCrimson else if (hud.hitMarkerCrit) FragAmber else Color.White
                    val r1 = 8f
                    val r2 = 18f
                    drawLine(hmCol, Offset(cx - r2, cy - r2), Offset(cx - r1, cy - r1), strokeWidth = 3.5f, cap = StrokeCap.Round)
                    drawLine(hmCol, Offset(cx + r2, cy - r2), Offset(cx + r1, cy - r1), strokeWidth = 3.5f, cap = StrokeCap.Round)
                    drawLine(hmCol, Offset(cx - r2, cy + r2), Offset(cx - r1, cy + r1), strokeWidth = 3.5f, cap = StrokeCap.Round)
                    drawLine(hmCol, Offset(cx + r2, cy + r2), Offset(cx + r1, cy + r1), strokeWidth = 3.5f, cap = StrokeCap.Round)
                }
                val indAngle = hud.hitIndicatorAngle
                if (indAngle != null && hud.hitIndicatorAlpha > 0.05f) {
                    val deg = (indAngle * 180f / PI.toFloat()) - 90f
                    drawArc(
                        color = FragCrimson.copy(alpha = hud.hitIndicatorAlpha),
                        startAngle = deg - 22f,
                        sweepAngle = 44f,
                        useCenter = false,
                        topLeft = Offset(cx - 46f, cy - 46f),
                        size = Size(92f, 92f),
                        style = Stroke(width = 6f, cap = StrokeCap.Round),
                    )
                }
            }
        }

        // 6. Floating Damage Numbers
        BoxWithConstraints(modifier = Modifier.fillMaxSize()) {
            val maxW = with(density) { maxWidth.toPx() }
            val maxH = with(density) { maxHeight.toPx() }
            hud.popups.forEach { pop ->
                val rise = (1f - (pop.life / 0.72f)).coerceIn(0f, 1f) * 34f
                Text(
                    text = if (pop.crit) "${pop.value}!" else "${pop.value}",
                    fontFamily = DisplayFont,
                    fontWeight = FontWeight.Black,
                    fontStyle = FontStyle.Italic,
                    fontSize = if (pop.crit) 20.sp else 15.sp,
                    color = Color(pop.colorHex),
                    modifier = Modifier
                        .offset {
                            IntOffset(
                                x = (pop.screenXFrac * maxW).roundToInt(),
                                y = (pop.screenYFrac * maxH - rise).roundToInt(),
                            )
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

            // ---------- TOP-CENTER: Scoreboard Pill ----------
            Row(
                modifier = Modifier
                    .align(Alignment.TopCenter)
                    .clip(RoundedCornerShape(14.dp))
                    .background(FragOutline.copy(alpha = 0.88f))
                    .border(2.dp, FragSky.copy(alpha = 0.55f), RoundedCornerShape(14.dp))
                    .padding(horizontal = 10.dp, vertical = 4.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                // Blue side
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                    if (!engine.isDuel && !engine.isPractice) {
                        StructurePips(hud.blueBunkersAlive, hud.blueCoreAlive, FragSky)
                    }
                    Text("${hud.blueScore}", fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 20.sp, color = FragSky)
                }

                // Clock + Kills
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Text(
                        text = formatMatchClock(hud.timeRemaining),
                        fontFamily = DisplayFont,
                        fontWeight = FontWeight.Black,
                        fontSize = 15.sp,
                        color = FragAmber,
                        lineHeight = 15.sp,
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
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text("${hud.redScore}", fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 20.sp, color = FragRose)
                    if (!engine.isDuel && !engine.isPractice) {
                        StructurePips(hud.redBunkersAlive, hud.redCoreAlive, FragRose)
                    }
                }
            }

            // ---------- Banner (Elim / Multi-Kill / Ability / Mode) ----------
            if (hud.bannerText.isNotEmpty()) {
                Column(
                    modifier = Modifier
                        .align(Alignment.TopCenter)
                        .padding(top = 48.dp)
                        .clip(RoundedCornerShape(10.dp))
                        .background(FragOutline.copy(alpha = 0.88f))
                        .border(2.dp, Color(hud.bannerColorHex), RoundedCornerShape(10.dp))
                        .padding(horizontal = 14.dp, vertical = 4.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Text(
                        text = hud.bannerText,
                        fontFamily = DisplayFont,
                        fontWeight = FontWeight.Black,
                        fontStyle = FontStyle.Italic,
                        fontSize = 20.sp,
                        color = Color(hud.bannerColorHex),
                        lineHeight = 20.sp,
                    )
                    if (hud.bannerSub.isNotEmpty()) {
                        Text(
                            text = hud.bannerSub,
                            fontFamily = BodyFont,
                            fontWeight = FontWeight.Bold,
                            fontSize = 10.sp,
                            color = Color.White,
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

            // ---------- BOTTOM-LEFT: Analog Movement Joystick ----------
            Box(
                modifier = Modifier
                    .align(Alignment.BottomStart)
                    .padding(start = 6.dp, bottom = 6.dp)
                    .size(126.dp)
                    .clip(CircleShape)
                    .background(FragOutline.copy(alpha = 0.45f))
                    .border(2.5.dp, FragSky.copy(alpha = 0.5f), CircleShape)
                    .pointerInput(engine) {
                        val maxRadius = size.width * 0.36f
                        val center = Offset(size.width * 0.5f, size.height * 0.5f)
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
                                engine.moveX = (cx / maxRadius).coerceIn(-1f, 1f)
                                engine.moveY = (-cy / maxRadius).coerceIn(-1f, 1f)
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
                // Inner directional ticks
                Canvas(modifier = Modifier.fillMaxSize()) {
                    val c = Offset(size.width * 0.5f, size.height * 0.5f)
                    drawCircle(FragSky.copy(alpha = 0.18f), radius = size.width * 0.22f, center = c, style = Stroke(2f))
                }
                Box(
                    modifier = Modifier
                        .offset { IntOffset(joystickThumb.x.roundToInt(), joystickThumb.y.roundToInt()) }
                        .size(48.dp)
                        .clip(CircleShape)
                        .background(Brush.radialGradient(listOf(FragSky, FragBlueDeep)))
                        .border(2.5.dp, Color.White, CircleShape),
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(Icons.Filled.ControlCamera, contentDescription = "Move Joystick", tint = Color.White, modifier = Modifier.size(22.dp))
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
                    .size(width = 204.dp, height = 166.dp),
            ) {
                // ULT
                ActionCircleButton(
                    label = if (hud.ultimatePct >= 1f) "ULT!" else "${(hud.ultimatePct * 100).toInt()}%",
                    icon = Icons.Filled.AutoAwesome,
                    size = 50.dp,
                    fillColor = if (hud.ultimatePct >= 1f) FragAmber else Color(0xFF334155),
                    contentColor = if (hud.ultimatePct >= 1f) FragOutline else Color.White,
                    borderColor = if (hud.ultimatePct >= 1f) Color.White else FragAmber.copy(alpha = 0.45f),
                    progress = hud.ultimatePct,
                    onClick = { engine.triggerUltimate() },
                    modifier = Modifier.align(Alignment.TopEnd).padding(end = 6.dp).testTag("ultimate_button"),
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
                    onClick = { engine.triggerAbility() },
                    modifier = Modifier.align(Alignment.TopCenter).padding(end = 20.dp, top = 16.dp).testTag("skill_button"),
                )
                // JMP
                ActionCircleButton(
                    label = "JMP",
                    icon = Icons.Filled.ArrowUpward,
                    size = 48.dp,
                    fillColor = FragBlueDeep,
                    contentColor = Color.White,
                    borderColor = FragCyan,
                    onClick = { engine.triggerJump() },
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
                    onClick = { engine.isAiming = !engine.isAiming },
                    modifier = Modifier.align(Alignment.BottomStart).padding(start = 14.dp, bottom = 4.dp).testTag("aim_button"),
                )
                // RLD
                ActionCircleButton(
                    label = "RLD",
                    icon = Icons.Filled.Refresh,
                    size = 48.dp,
                    fillColor = Color(0xFF1E293B),
                    contentColor = FragAmber,
                    borderColor = FragAmber.copy(alpha = 0.7f),
                    onClick = { engine.triggerReload() },
                    modifier = Modifier.align(Alignment.BottomCenter).padding(start = 24.dp).testTag("reload_button"),
                )
                // Big Crimson FIRE press-and-hold button
                Box(
                    modifier = Modifier
                        .align(Alignment.BottomEnd)
                        .padding(end = 4.dp, bottom = 12.dp)
                        .size(76.dp)
                        .clip(CircleShape)
                        .background(Brush.radialGradient(listOf(FragRose, FragCrimson, Color(0xFF991B1B))))
                        .border(3.dp, Color.White, CircleShape)
                        .testTag("fire_button")
                        .pointerInput(engine) {
                            detectTapGestures(
                                onPress = {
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
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Icon(Icons.Filled.GpsFixed, contentDescription = "Fire", tint = Color.White, modifier = Modifier.size(28.dp))
                        Text("FIRE", fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 11.sp, color = Color.White)
                    }
                }
            }
        }

        // 8. Respawn Overlay
        if (hud.respawnSeconds > 0 && state.phase == GamePhase.PLAYING) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(Color(0x99020617)),
                contentAlignment = Alignment.Center,
            ) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Text("RESPAWNING IN", fontFamily = DisplayFont, fontWeight = FontWeight.Bold, fontSize = 16.sp, color = FragSky)
                    Text("${hud.respawnSeconds}", fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 64.sp, color = FragAmber)
                    if (!engine.isDuel) {
                        Text("TAP A LIVE HERO BELOW TO SWITCH", fontFamily = BodyFont, fontSize = 11.sp, color = Color.White)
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
