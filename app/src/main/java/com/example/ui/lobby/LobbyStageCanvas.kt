package com.example.ui.lobby

import androidx.compose.animation.core.*
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.FraggoData
import com.example.data.PlayerProfile
import com.example.ui.theme.*
import kotlin.math.PI
import kotlin.math.sin

@Composable
fun LobbyStageBackdrop(
    selectedHeroId: String,
    battleDeck: List<String>,
    profile: PlayerProfile,
    showSquad: Boolean,
    dimmed: Boolean,
    onSelectHero: (String) -> Unit,
    onInspectHero: (String) -> Unit,
    modifier: Modifier = Modifier,
) {
    val infinite = rememberInfiniteTransition(label = "lobby_stage")
    val pulse by infinite.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(tween(2800, easing = FastOutSlowInEasing), RepeatMode.Reverse),
        label = "pulse",
    )
    val drift by infinite.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(tween(9000, easing = LinearEasing), RepeatMode.Restart),
        label = "drift",
    )

    val activeHero = FraggoData.heroById(selectedHeroId)
    val accent = activeHero.accent

    Box(modifier = modifier.fillMaxSize()) {
        // Futuristic Solaris Arena Canvas Stage
        Canvas(modifier = Modifier.fillMaxSize()) {
            val w = size.width
            val h = size.height

            // Sky / Hangar radial backdrop
            drawRect(
                brush = Brush.verticalGradient(
                    colors = listOf(
                        Color(0xFF0A2463),
                        Color(0xFF0C3B8A),
                        Color(0xFF071B45),
                        Color(0xFF040C20),
                    )
                )
            )

            // Center glowing energy halo behind lead hero
            drawCircle(
                brush = Brush.radialGradient(
                    colors = listOf(accent.copy(alpha = 0.28f + pulse * 0.1f), FragSky.copy(alpha = 0.10f), Color.Transparent),
                    center = Offset(w * 0.5f, h * 0.44f),
                    radius = h * 0.56f,
                ),
                center = Offset(w * 0.5f, h * 0.44f),
                radius = h * 0.56f,
            )

            // Diagonal stadium light beams
            val beamAlpha = 0.08f + pulse * 0.05f
            val leftBeam = Path().apply {
                moveTo(w * 0.18f, 0f)
                lineTo(w * 0.30f, 0f)
                lineTo(w * 0.52f, h * 0.85f)
                lineTo(w * 0.32f, h * 0.85f)
                close()
            }
            val rightBeam = Path().apply {
                moveTo(w * 0.70f, 0f)
                lineTo(w * 0.82f, 0f)
                lineTo(w * 0.68f, h * 0.85f)
                lineTo(w * 0.48f, h * 0.85f)
                close()
            }
            drawPath(leftBeam, Brush.verticalGradient(listOf(FragCyan.copy(alpha = beamAlpha), Color.Transparent)))
            drawPath(rightBeam, Brush.verticalGradient(listOf(FragAmber.copy(alpha = beamAlpha * 0.8f), Color.Transparent)))

            // Perspective arena deck floor
            val horizonY = h * 0.64f
            drawRect(
                brush = Brush.verticalGradient(
                    colors = listOf(Color(0xFF0B2559), Color(0xFF061533), Color(0xFF030A1B)),
                    startY = horizonY,
                    endY = h,
                ),
                topLeft = Offset(0f, horizonY),
                size = Size(w, h - horizonY),
            )
            // Horizon neon strip
            drawLine(
                color = FragSky.copy(alpha = 0.55f),
                start = Offset(0f, horizonY),
                end = Offset(w, horizonY),
                strokeWidth = 2.5f,
            )
            // Radial perspective grid lines
            for (i in -6..6) {
                val topX = w * 0.5f + i * (w * 0.065f)
                val botX = w * 0.5f + i * (w * 0.16f)
                drawLine(
                    color = FragSky.copy(alpha = 0.18f),
                    start = Offset(topX, horizonY),
                    end = Offset(botX, h),
                    strokeWidth = 1.5f,
                )
            }
            // Horizontal deck rings
            for (r in 1..4) {
                val ry = horizonY + (h - horizonY) * (r * r / 16f)
                drawLine(
                    color = FragSky.copy(alpha = 0.16f),
                    start = Offset(0f, ry),
                    end = Offset(w, ry),
                    strokeWidth = 1.5f,
                )
            }

            // Center hero pedestal rings
            val pedCenter = Offset(w * 0.5f, h * 0.74f)
            drawOval(
                brush = Brush.radialGradient(
                    colors = listOf(accent.copy(alpha = 0.55f), FragBlueDeep.copy(alpha = 0.35f), Color.Transparent),
                    center = pedCenter,
                    radius = w * 0.16f,
                ),
                topLeft = Offset(pedCenter.x - w * 0.15f, pedCenter.y - h * 0.075f),
                size = Size(w * 0.30f, h * 0.15f),
            )
            drawOval(
                color = accent.copy(alpha = 0.75f),
                topLeft = Offset(pedCenter.x - w * 0.12f, pedCenter.y - h * 0.048f),
                size = Size(w * 0.24f, h * 0.096f),
                style = Stroke(width = 3.5f),
            )
            drawOval(
                color = Color.White.copy(alpha = 0.45f),
                topLeft = Offset(pedCenter.x - w * 0.095f, pedCenter.y - h * 0.036f),
                size = Size(w * 0.19f, h * 0.072f),
                style = Stroke(width = 2f),
            )

            // Floating energy particles
            for (i in 0 until 18) {
                val px = ((i * 73.1f + drift * 60f) % 100f) / 100f * w
                val py = ((100f - ((i * 29.7f + drift * 100f) % 100f)) / 100f) * horizonY * 1.15f
                val r = 1.8f + (i % 3) * 1.2f
                drawCircle(
                    color = (if (i % 2 == 0) FragCyan else FragAmber).copy(alpha = 0.25f + (i % 3) * 0.12f),
                    radius = r,
                    center = Offset(px, py),
                )
            }
        }

        // Squad Heroes Showcase on Pedestal
        if (showSquad) {
            val sideHeroes = battleDeck.filter { it != selectedHeroId }.take(3)
            val floatY = sin(pulse * PI).toFloat() * -6f

            BoxWithConstraints(
                modifier = Modifier
                    .fillMaxSize()
                    .alpha(if (dimmed) 0.18f else 1f),
            ) {
                val compact = maxHeight < 460.dp

                // Supporting squad mates flanked left & right
                sideHeroes.forEachIndexed { idx, heroId ->
                    val h = FraggoData.heroById(heroId)
                    val xBias = when (idx) {
                        0 -> -0.22f
                        1 -> 0.22f
                        else -> -0.35f
                    }
                    val sizeW = if (compact) 78.dp else 108.dp
                    val sizeH = if (compact) 128.dp else 178.dp
                    Image(
                        painter = painterResource(h.artRes),
                        contentDescription = h.name,
                        contentScale = ContentScale.Fit,
                        modifier = Modifier
                            .align(Alignment.Center)
                            .offset(
                                x = maxWidth * xBias,
                                y = (if (idx == 2) -10.dp else 10.dp),
                            )
                            .size(width = sizeW, height = sizeH)
                            .alpha(0.76f)
                            .clickable(
                                indication = null,
                                interactionSource = remember { MutableInteractionSource() },
                            ) { onSelectHero(h.id) },
                    )
                }

                // Lead Selected Hero front and center!
                val leadW = if (compact) 168.dp else 230.dp
                val leadH = if (compact) 232.dp else 320.dp
                Column(
                    modifier = Modifier
                        .align(Alignment.Center)
                        .offset(y = if (compact) (-4).dp else 2.dp)
                        .clickable(
                            indication = null,
                            interactionSource = remember { MutableInteractionSource() },
                        ) { onInspectHero(activeHero.id) },
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Image(
                        painter = painterResource(activeHero.artRes),
                        contentDescription = activeHero.name,
                        contentScale = ContentScale.Fit,
                        modifier = Modifier
                            .size(width = leadW, height = leadH)
                            .graphicsLayer { translationY = floatY },
                    )
                    // Lead hero nameplate pill directly below feet
                    Row(
                        modifier = Modifier
                            .offset(y = (-12).dp)
                            .clip(RoundedCornerShape(10.dp))
                            .background(FragOutline.copy(alpha = 0.9f))
                            .border(2.dp, accent, RoundedCornerShape(10.dp))
                            .padding(horizontal = 10.dp, vertical = 3.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        Text(
                            text = activeHero.name,
                            fontFamily = DisplayFont,
                            fontWeight = FontWeight.Black,
                            fontStyle = FontStyle.Italic,
                            fontSize = 15.sp,
                            color = Color.White,
                        )
                        Text(
                            text = "LV ${profile.heroLevels[activeHero.id] ?: 1}",
                            fontFamily = DisplayFont,
                            fontWeight = FontWeight.Black,
                            fontSize = 11.sp,
                            color = FragAmber,
                        )
                    }
                }
            }
        }

        if (dimmed) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(FragNavyDeep.copy(alpha = 0.62f)),
            )
        }
    }
}
