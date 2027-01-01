package com.example.ui.components

import androidx.compose.animation.core.*
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Bolt
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.SportsEsports
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Outline
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.data.FraggoData
import com.example.data.MatchMode
import com.example.data.PlayerProfile
import com.example.ui.ActiveMatchConfig
import com.example.ui.theme.*
import kotlin.math.ceil

/**
 * Sharp angled esports chamfered corner shape inspired by Free Fire OB43+ / AAA shooters.
 */
class ChamferedShape(
    private val cutTopRight: Dp = 8.dp,
    private val cutBottomLeft: Dp = 8.dp,
    private val cutTopLeft: Dp = 0.dp,
    private val cutBottomRight: Dp = 0.dp,
) : Shape {
    override fun createOutline(
        size: androidx.compose.ui.geometry.Size,
        layoutDirection: LayoutDirection,
        density: Density,
    ): Outline {
        val tr = with(density) { cutTopRight.toPx() }.coerceAtMost(size.minDimension * 0.45f)
        val bl = with(density) { cutBottomLeft.toPx() }.coerceAtMost(size.minDimension * 0.45f)
        val tl = with(density) { cutTopLeft.toPx() }.coerceAtMost(size.minDimension * 0.45f)
        val br = with(density) { cutBottomRight.toPx() }.coerceAtMost(size.minDimension * 0.45f)
        val path = Path().apply {
            moveTo(tl, 0f)
            lineTo(size.width - tr, 0f)
            lineTo(size.width, tr)
            lineTo(size.width, size.height - br)
            lineTo(size.width - br, size.height)
            lineTo(bl, size.height)
            lineTo(0f, size.height - bl)
            lineTo(0f, tl)
            close()
        }
        return Outline.Generic(path)
    }
}

private val TACTICAL_TIPS = listOf(
    "Switch squad heroes mid-fight to counter enemy bunkers and push the core.",
    "Use jump pads along the flanks to surprise enemy snipers from high ground.",
    "Upgrade your lead hero with Coins to boost max HP, weapon damage, and speed.",
    "Aim down sights for tight precision streaks and bonus critical damage.",
    "Watch your progress indicator — all progress auto-saves locally on your device.",
)

/**
 * Free Fire OB43+-style initial boot loading screen using the user's 2nd photo
 * (R.drawable.splash_first_load).
 */
@Composable
fun FirstLoadSplashOverlay(
    progress: Int,
    onSkip: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val pct = progress.coerceIn(0, 100)
    val inf = rememberInfiniteTransition(label = "ob43_boot")
    val kenBurns by inf.animateFloat(
        initialValue = 1.00f,
        targetValue = 1.06f,
        animationSpec = infiniteRepeatable(
            animation = tween(5600, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse,
        ),
        label = "kb_boot",
    )
    val spinDeg by inf.animateFloat(
        initialValue = 0f,
        targetValue = 360f,
        animationSpec = infiniteRepeatable(
            animation = tween(1600, easing = LinearEasing),
            repeatMode = RepeatMode.Restart,
        ),
        label = "diamond_spin",
    )
    val pulseAlpha by inf.animateFloat(
        initialValue = 0.55f,
        targetValue = 1.0f,
        animationSpec = infiniteRepeatable(
            animation = tween(680, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse,
        ),
        label = "ready_pulse",
    )

    val stageLabel = when {
        pct < 25 -> "CHECKING UPDATE PACKAGE..."
        pct < 55 -> "LOADING 3D ARENA ASSETS..."
        pct < 82 -> "SYNCING LOCAL SAVE DATA..."
        pct < 99 -> "CONNECTING TO SOLARIS..."
        else -> "READY TO DEPLOY"
    }

    Box(
        modifier = modifier
            .fillMaxSize()
            .background(Color(0xFF040A18))
            .testTag("first_load_splash")
            .clickable(onClick = onSkip),
    ) {
        // Full-bleed user key art (2nd photo) with cinematic Ken Burns motion
        Image(
            painter = painterResource(R.drawable.splash_first_load),
            contentDescription = "FRAGGO Loading Screen",
            contentScale = ContentScale.Crop,
            modifier = Modifier
                .fillMaxSize()
                .graphicsLayer {
                    scaleX = kenBurns
                    scaleY = kenBurns
                },
        )

        // Minimal top cinematic shade
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(84.dp)
                .align(Alignment.TopCenter)
                .background(
                    Brush.verticalGradient(
                        listOf(Color.Black.copy(alpha = 0.52f), Color.Transparent)
                    )
                ),
        )

        // Clean bottom dark vignette so the OB43+ rail pops sharply without hiding artwork
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(140.dp)
                .align(Alignment.BottomCenter)
                .background(
                    Brush.verticalGradient(
                        listOf(
                            Color.Transparent,
                            Color(0xAA050C1D),
                            Color(0xEB040914),
                        )
                    )
                ),
        )

        // Top-right Free Fire OB43+-style sleek version & build badge
        Row(
            modifier = Modifier
                .align(Alignment.TopEnd)
                .windowInsetsPadding(WindowInsets.safeDrawing)
                .padding(horizontal = 16.dp, vertical = 10.dp)
                .clip(ChamferedShape(cutTopRight = 7.dp, cutBottomLeft = 7.dp))
                .background(Color(0xBB071329))
                .border(1.dp, FragAmber.copy(alpha = 0.65f), ChamferedShape(cutTopRight = 7.dp, cutBottomLeft = 7.dp))
                .padding(horizontal = 10.dp, vertical = 4.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            Box(
                modifier = Modifier
                    .size(6.dp)
                    .graphicsLayer { alpha = pulseAlpha }
                    .background(FragEmerald),
            )
            Text(
                text = "VOL.5 · v2.0.0",
                fontFamily = DisplayFont,
                fontWeight = FontWeight.Black,
                fontStyle = FontStyle.Italic,
                fontSize = 11.sp,
                color = Color.White,
                letterSpacing = 1.sp,
            )
        }

        // Bottom OB43+-style ultra-crisp loading bar system
        Column(
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .fillMaxWidth()
                .windowInsetsPadding(WindowInsets.safeDrawing)
                .padding(horizontal = 24.dp, vertical = 14.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    OB43DiamondSpinner(spinDeg = spinDeg, color = if (pct >= 100) FragEmerald else FragAmber)
                    Text(
                        text = stageLabel,
                        fontFamily = DisplayFont,
                        fontWeight = FontWeight.ExtraBold,
                        fontStyle = FontStyle.Italic,
                        fontSize = 13.sp,
                        color = if (pct >= 100) FragAmber else Color(0xFFE2E8F0),
                        letterSpacing = 1.2.sp,
                    )
                }

                if (pct >= 100) {
                    Text(
                        text = "TAP TO ENTER",
                        fontFamily = DisplayFont,
                        fontWeight = FontWeight.Black,
                        fontStyle = FontStyle.Italic,
                        fontSize = 13.sp,
                        color = FragAmber.copy(alpha = pulseAlpha),
                        letterSpacing = 1.2.sp,
                    )
                } else {
                    Text(
                        text = "$pct%",
                        fontFamily = DisplayFont,
                        fontWeight = FontWeight.Black,
                        fontStyle = FontStyle.Italic,
                        fontSize = 15.sp,
                        color = FragAmber,
                        letterSpacing = 0.8.sp,
                    )
                }
            }

            OB43ProgressRail(progress = pct / 100f)

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = "TIP: Switch heroes mid-fight to outplay enemy bunkers & push the core.",
                    fontFamily = BodyFont,
                    fontWeight = FontWeight.Medium,
                    fontSize = 10.sp,
                    color = Color(0xFFCBD5E1).copy(alpha = 0.88f),
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                    modifier = Modifier.weight(1f),
                )
                Spacer(Modifier.width(12.dp))
                Text(
                    text = "LOCAL SAVE ACTIVE",
                    fontFamily = DisplayFont,
                    fontWeight = FontWeight.Bold,
                    fontSize = 9.sp,
                    color = FragCyan.copy(alpha = 0.85f),
                    letterSpacing = 0.8.sp,
                )
            }
        }
    }
}

/**
 * 4-second Free Fire OB43+-style pre-match loading screen using the user's 3rd photo
 * (R.drawable.splash_match_loading). Shown right after starting a match and before entering gameplay.
 */
@Composable
fun PreMatchLoadingOverlay(
    config: ActiveMatchConfig,
    profile: PlayerProfile,
    progress: Float,
    onCancel: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val clamped = progress.coerceIn(0f, 1f)
    val pct = (clamped * 100f).toInt().coerceIn(0, 100)
    val secsLeft = ceil(((1f - clamped) * 4.0f).toDouble()).toInt().coerceIn(0, 4)

    val inf = rememberInfiniteTransition(label = "ob43_match")
    val kenBurnsAnim = androidx.compose.runtime.remember { Animatable(1.00f) }
    androidx.compose.runtime.LaunchedEffect(Unit) {
        kenBurnsAnim.animateTo(
            targetValue = 1.08f,
            animationSpec = tween(durationMillis = 4200, easing = FastOutSlowInEasing),
        )
    }
    val kenBurns = kenBurnsAnim.value
    val spinDeg by inf.animateFloat(
        initialValue = 0f,
        targetValue = 360f,
        animationSpec = infiniteRepeatable(
            animation = tween(1100, easing = LinearEasing),
            repeatMode = RepeatMode.Restart,
        ),
        label = "match_spin",
    )

    val stageLabel = when {
        clamped < 0.25f -> "MATCHMAKING CONFIRMED..."
        clamped < 0.55f -> "LOADING SOLARIS ARENA..."
        clamped < 0.85f -> "DEPLOYING 3D HERO SQUAD..."
        else -> "ENTERING BATTLEFIELD..."
    }
    val tipIdx = ((clamped * 2f).toInt() + config.mode.ordinal) % TACTICAL_TIPS.size
    val modeTitle = when (config.mode) {
        MatchMode.CLASSIC -> "CLASSIC · 4V4"
        MatchMode.SUDDEN_DEATH -> "2X MAYHEM · 4V4"
        MatchMode.DUEL_1V1 -> "DUEL · 1V1"
        MatchMode.PRACTICE -> "PRACTICE RANGE"
    }

    Box(
        modifier = modifier
            .fillMaxSize()
            .background(Color(0xFF040A18))
            .testTag("pre_match_loading"),
    ) {
        // Full-bleed user match-loading art (3rd photo)
        Image(
            painter = painterResource(R.drawable.splash_match_loading),
            contentDescription = "Match Loading Screen",
            contentScale = ContentScale.Crop,
            modifier = Modifier
                .fillMaxSize()
                .graphicsLayer {
                    scaleX = kenBurns
                    scaleY = kenBurns
                },
        )

        // Subtle top shade for clean mode badge contrast
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(86.dp)
                .align(Alignment.TopCenter)
                .background(
                    Brush.verticalGradient(
                        listOf(Color.Black.copy(alpha = 0.58f), Color.Transparent)
                    )
                ),
        )

        // Rich bottom fade vignette so squad portraits + OB43+ bar are razor sharp
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(175.dp)
                .align(Alignment.BottomCenter)
                .background(
                    Brush.verticalGradient(
                        listOf(
                            Color.Transparent,
                            Color(0x99050B18),
                            Color(0xED040812),
                        )
                    )
                ),
        )

        // Top Bar: Mode Ribbon + Deploying Timer + Back/Cancel button
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .align(Alignment.TopCenter)
                .windowInsetsPadding(WindowInsets.safeDrawing)
                .padding(horizontal = 16.dp, vertical = 10.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Row(
                modifier = Modifier
                    .clip(ChamferedShape(cutTopRight = 10.dp, cutBottomLeft = 10.dp))
                    .background(
                        Brush.horizontalGradient(
                            listOf(Color(0xE60B1E44), Color(0xCC1E3A8A))
                        )
                    )
                    .border(
                        1.5.dp,
                        FragAmber,
                        ChamferedShape(cutTopRight = 10.dp, cutBottomLeft = 10.dp),
                    )
                    .padding(horizontal = 14.dp, vertical = 6.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(7.dp),
            ) {
                Icon(
                    imageVector = Icons.Filled.SportsEsports,
                    contentDescription = null,
                    tint = FragAmber,
                    modifier = Modifier.size(16.dp),
                )
                Text(
                    text = modeTitle,
                    fontFamily = DisplayFont,
                    fontWeight = FontWeight.Black,
                    fontStyle = FontStyle.Italic,
                    fontSize = 14.sp,
                    color = Color.White,
                    letterSpacing = 1.sp,
                )
            }

            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Row(
                    modifier = Modifier
                        .clip(ChamferedShape(cutTopRight = 8.dp, cutBottomLeft = 8.dp))
                        .background(Color(0xCC071329))
                        .border(
                            1.dp,
                            FragCyan.copy(alpha = 0.75f),
                            ChamferedShape(cutTopRight = 8.dp, cutBottomLeft = 8.dp),
                        )
                        .padding(horizontal = 10.dp, vertical = 5.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(5.dp),
                ) {
                    Icon(
                        imageVector = Icons.Filled.Bolt,
                        contentDescription = null,
                        tint = FragAmber,
                        modifier = Modifier.size(14.dp),
                    )
                    Text(
                        text = if (secsLeft > 0) "START IN ${secsLeft}S" else "GO!",
                        fontFamily = DisplayFont,
                        fontWeight = FontWeight.Black,
                        fontStyle = FontStyle.Italic,
                        fontSize = 12.sp,
                        color = FragAmber,
                        letterSpacing = 0.9.sp,
                    )
                }

                IconButton(
                    onClick = onCancel,
                    modifier = Modifier.testTag("cancel_match_load_button"),
                ) {
                    Box(
                        modifier = Modifier
                            .size(34.dp)
                            .clip(ChamferedShape(cutTopRight = 7.dp, cutBottomLeft = 7.dp))
                            .background(Color(0xBB071329))
                            .border(1.dp, Color.White.copy(alpha = 0.35f), ChamferedShape(cutTopRight = 7.dp, cutBottomLeft = 7.dp)),
                        contentAlignment = Alignment.Center,
                    ) {
                        Icon(
                            imageVector = Icons.Filled.Close,
                            contentDescription = "Cancel Match Load",
                            tint = Color.White,
                            modifier = Modifier.size(18.dp),
                        )
                    }
                }
            }
        }

        // Bottom: Deployed Squad Strip + Free Fire OB43+ Progress Rail + Tip
        Column(
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .fillMaxWidth()
                .windowInsetsPadding(WindowInsets.safeDrawing)
                .padding(horizontal = 22.dp, vertical = 12.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            // Squad portrait strip (or 1v1 VS lineup)
            if (config.mode == MatchMode.DUEL_1V1 && config.duelRivalHeroId != null) {
                val pHero = FraggoData.heroById(config.playerHeroId)
                val rHero = FraggoData.heroById(config.duelRivalHeroId)
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    CompactLoadoutChip(
                        heroId = pHero.id,
                        level = profile.heroLevels[pHero.id] ?: 1,
                        borderColor = FragSky,
                    )
                    Text(
                        text = "VS",
                        fontFamily = DisplayFont,
                        fontWeight = FontWeight.Black,
                        fontStyle = FontStyle.Italic,
                        fontSize = 18.sp,
                        color = FragAmber,
                    )
                    CompactLoadoutChip(
                        heroId = rHero.id,
                        level = (profile.heroLevels[pHero.id] ?: 1),
                        borderColor = FragCrimson,
                    )
                }
            } else {
                Row(
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    config.squadHeroIds.take(4).forEach { id ->
                        val isLead = id == config.playerHeroId
                        CompactLoadoutChip(
                            heroId = id,
                            level = profile.heroLevels[id] ?: 1,
                            borderColor = if (isLead) FragAmber else FragSky.copy(alpha = 0.7f),
                        )
                    }
                }
            }

            // Status & Percentage Row
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    OB43DiamondSpinner(spinDeg = spinDeg, color = FragAmber)
                    Text(
                        text = stageLabel,
                        fontFamily = DisplayFont,
                        fontWeight = FontWeight.ExtraBold,
                        fontStyle = FontStyle.Italic,
                        fontSize = 13.sp,
                        color = Color.White,
                        letterSpacing = 1.1.sp,
                    )
                }
                Text(
                    text = "$pct%",
                    fontFamily = DisplayFont,
                    fontWeight = FontWeight.Black,
                    fontStyle = FontStyle.Italic,
                    fontSize = 15.sp,
                    color = FragAmber,
                    letterSpacing = 0.8.sp,
                )
            }

            // Sleek OB43+ progress rail
            OB43ProgressRail(progress = clamped)

            Text(
                text = "TIP: ${TACTICAL_TIPS[tipIdx]}",
                fontFamily = BodyFont,
                fontWeight = FontWeight.Medium,
                fontSize = 10.sp,
                color = Color(0xFFE2E8F0).copy(alpha = 0.9f),
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
        }
    }
}

@Composable
private fun CompactLoadoutChip(
    heroId: String,
    level: Int,
    borderColor: Color,
) {
    val hero = FraggoData.heroById(heroId)
    val shape = ChamferedShape(cutTopRight = 7.dp, cutBottomLeft = 7.dp)
    Row(
        modifier = Modifier
            .clip(shape)
            .background(Color(0xD9071329))
            .border(1.5.dp, borderColor, shape)
            .padding(end = 7.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(5.dp),
    ) {
        Image(
            painter = painterResource(hero.portraitRes),
            contentDescription = hero.name,
            contentScale = ContentScale.Crop,
            alignment = Alignment.TopCenter,
            modifier = Modifier
                .size(30.dp)
                .clip(RoundedCornerShape(topStart = 2.dp, bottomStart = 2.dp)),
        )
        Column(verticalArrangement = Arrangement.spacedBy((-1).dp)) {
            Text(
                text = hero.name.uppercase(),
                fontFamily = DisplayFont,
                fontWeight = FontWeight.Black,
                fontStyle = FontStyle.Italic,
                fontSize = 9.sp,
                color = Color.White,
                maxLines = 1,
            )
            Text(
                text = "LV $level",
                fontFamily = DisplayFont,
                fontWeight = FontWeight.Bold,
                fontSize = 8.sp,
                color = borderColor,
                maxLines = 1,
            )
        }
    }
}

@Composable
private fun OB43DiamondSpinner(spinDeg: Float, color: Color) {
    Canvas(modifier = Modifier.size(14.dp)) {
        val c = Offset(size.width * 0.5f, size.height * 0.5f)
        val half = size.minDimension * 0.34f
        rotate(degrees = spinDeg, pivot = c) {
            val path = Path().apply {
                moveTo(c.x, c.y - half)
                lineTo(c.x + half, c.y)
                lineTo(c.x, c.y + half)
                lineTo(c.x - half, c.y)
                close()
            }
            drawPath(path, color = color)
        }
    }
}

@Composable
private fun OB43ProgressRail(progress: Float) {
    val p = progress.coerceIn(0f, 1f)
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .height(10.dp),
        contentAlignment = Alignment.CenterStart,
    ) {
        // Metallic thin background track
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(4.dp)
                .clip(ChamferedShape(cutTopRight = 2.dp, cutBottomLeft = 2.dp))
                .background(Color.White.copy(alpha = 0.22f)),
        )
        // High-contrast amber->gold->cyan glowing fill
        Box(
            modifier = Modifier
                .fillMaxWidth(p.coerceAtLeast(0.01f))
                .height(5.dp)
                .clip(ChamferedShape(cutTopRight = 2.dp, cutBottomLeft = 2.dp))
                .background(
                    Brush.horizontalGradient(
                        listOf(FragOrangeDeep, FragAmber, Color(0xFFFFF7B2), FragCyan)
                    )
                ),
        )
        // Radiant leading-edge flare tip
        Canvas(modifier = Modifier.fillMaxSize()) {
            val tipX = (size.width * p).coerceIn(3f, size.width - 3f)
            val cy = size.height * 0.5f
            drawCircle(
                color = FragAmber.copy(alpha = 0.45f),
                radius = 9f,
                center = Offset(tipX, cy),
            )
            drawCircle(
                color = Color.White,
                radius = 3.5f,
                center = Offset(tipX, cy),
            )
        }
    }
}
