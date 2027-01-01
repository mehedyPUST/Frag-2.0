package com.example.ui.components

import androidx.compose.animation.core.*
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.AbilityIconType
import com.example.data.ChestTier
import com.example.data.HeroSpec
import com.example.ui.theme.*

fun abilityVector(icon: AbilityIconType): ImageVector = when (icon) {
    AbilityIconType.FLAME -> Icons.Filled.LocalFireDepartment
    AbilityIconType.SHIELD -> Icons.Filled.Shield
    AbilityIconType.CROSSHAIR -> Icons.Filled.GpsFixed
    AbilityIconType.HEART -> Icons.Filled.Favorite
    AbilityIconType.ZAP -> Icons.Filled.Bolt
    AbilityIconType.WRENCH -> Icons.Filled.Build
}

/**
 * Adds a smooth sweeping diagonal light sheen across hero CTAs, cards, and golden badges.
 */
@Composable
fun Modifier.shimmerSheen(
    enabled: Boolean = true,
    durationMs: Int = 2400,
    delayMs: Int = 1100,
    alpha: Float = 0.28f,
): Modifier {
    if (!enabled) return this
    val inf = rememberInfiniteTransition(label = "sheen")
    val progress by inf.animateFloat(
        initialValue = -0.6f,
        targetValue = 1.6f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMs, delayMillis = delayMs, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Restart,
        ),
        label = "sheen_pos",
    )
    return this.drawWithContent {
        drawContent()
        val bandW = size.width * 0.28f
        val x = progress * size.width
        drawRect(
            brush = Brush.linearGradient(
                colors = listOf(Color.Transparent, Color.White.copy(alpha = alpha), Color.Transparent),
                start = Offset(x - bandW, 0f),
                end = Offset(x + bandW, size.height),
            ),
        )
    }
}

@Composable
fun FragButton(
    text: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    gradient: Brush = Brush.verticalGradient(listOf(FragSky, FragBlueDeep)),
    textColor: Color = Color.White,
    icon: ImageVector? = null,
    badge: String? = null,
    badgeColor: Color = FragCrimson,
    fontSize: TextUnit = 16.sp,
    height: Dp = 44.dp,
    enabled: Boolean = true,
    shimmer: Boolean = false,
) {
    val haptic = LocalHapticFeedback.current
    val interactionSource = remember { MutableInteractionSource() }
    val pressed by interactionSource.collectIsPressedAsState()
    val pressOffset by animateDpAsState(
        targetValue = if (pressed && enabled) 3.dp else 0.dp,
        animationSpec = spring(stiffness = Spring.StiffnessHigh, dampingRatio = Spring.DampingRatioNoBouncy),
        label = "btn_offset",
    )
    val scale by animateFloatAsState(
        targetValue = if (pressed && enabled) 0.98f else 1f,
        animationSpec = spring(stiffness = Spring.StiffnessHigh, dampingRatio = Spring.DampingRatioMediumBouncy),
        label = "btn_scale",
    )
    val btnShape = remember { ChamferedShape(cutTopRight = 8.dp, cutBottomLeft = 8.dp) }

    Box(
        modifier = modifier
            .heightIn(min = 48.dp)
            .graphicsLayer {
                scaleX = scale
                scaleY = scale
            },
        contentAlignment = Alignment.Center,
    ) {
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(height + 4.dp)
                .clickable(
                    enabled = enabled,
                    interactionSource = interactionSource,
                    indication = null,
                ) {
                    haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                    onClick()
                },
        ) {
            // Extruded 3D hard base lip
            Box(
                modifier = Modifier
                    .align(Alignment.BottomCenter)
                    .fillMaxWidth()
                    .height(height)
                    .shadow(if (pressed) 2.dp else 8.dp, btnShape, ambientColor = FragOutline, spotColor = FragOutline)
                    .clip(btnShape)
                    .background(if (enabled) Color(0xFF040914) else Color(0xFF0F172A))
                    .border(1.5.dp, if (enabled) Color.White.copy(alpha = 0.14f) else Color.Transparent, btnShape),
            )
            // Main beveled face that physically travels down on press
            Box(
                modifier = Modifier
                    .align(Alignment.TopCenter)
                    .offset(y = pressOffset)
                    .fillMaxWidth()
                    .height(height)
                    .clip(btnShape)
                    .background(if (enabled) gradient else Brush.verticalGradient(listOf(Color(0xFF334155), Color(0xFF1E293B))))
                    .border(
                        width = 1.6.dp,
                        brush = Brush.verticalGradient(
                            if (enabled) listOf(Color.White.copy(alpha = 0.62f), Color.White.copy(alpha = 0.10f), Color.Black.copy(alpha = 0.55f))
                            else listOf(Color(0xFF64748B).copy(alpha = 0.4f), Color(0xFF1E293B)),
                        ),
                        shape = btnShape,
                    )
                    .shimmerSheen(enabled = shimmer && enabled, alpha = 0.28f),
                contentAlignment = Alignment.Center,
            ) {
                // Glossy upper specular band
                if (enabled) {
                    Box(
                        modifier = Modifier
                            .align(Alignment.TopCenter)
                            .fillMaxWidth()
                            .height(height * 0.44f)
                            .background(Brush.verticalGradient(listOf(Color.White.copy(alpha = 0.34f), Color.White.copy(alpha = 0.04f)))),
                    )
                    // Crisp inner top edge highlight line
                    Box(
                        modifier = Modifier
                            .align(Alignment.TopCenter)
                            .padding(horizontal = 10.dp, vertical = 1.5.dp)
                            .fillMaxWidth()
                            .height(1.dp)
                            .background(Color.White.copy(alpha = 0.55f)),
                    )
                    // Left esports slash accent
                    Box(
                        modifier = Modifier
                            .align(Alignment.CenterStart)
                            .padding(start = 4.dp)
                            .width(3.dp)
                            .height(height * 0.44f)
                            .background(Brush.verticalGradient(listOf(Color.White.copy(alpha = 0.85f), Color.White.copy(alpha = 0.15f)))),
                    )
                }
                // Lower shade groove
                Box(
                    modifier = Modifier
                        .align(Alignment.BottomCenter)
                        .fillMaxWidth()
                        .height(3.dp)
                        .background(Color.Black.copy(alpha = 0.30f)),
                )
                Row(
                    modifier = Modifier.padding(horizontal = 12.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    if (icon != null) {
                        Icon(
                            imageVector = icon,
                            contentDescription = null,
                            tint = if (enabled) textColor else Color(0xFF94A3B8),
                            modifier = Modifier.size(18.dp),
                        )
                    }
                    Text(
                        text = text.uppercase(),
                        fontFamily = DisplayFont,
                        fontWeight = FontWeight.Black,
                        fontStyle = FontStyle.Italic,
                        letterSpacing = 0.8.sp,
                        fontSize = fontSize,
                        color = if (enabled) textColor else Color(0xFF94A3B8),
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
            }
        }
        if (badge != null) {
            PulsingBadge(
                text = badge,
                color = badgeColor,
                modifier = Modifier
                    .align(Alignment.TopEnd)
                    .offset(x = 4.dp, y = (-3).dp),
            )
        }
    }
}

@Composable
fun PulsingBadge(
    text: String,
    color: Color,
    modifier: Modifier = Modifier,
) {
    val inf = rememberInfiniteTransition(label = "badge_pulse")
    val pulse by inf.animateFloat(
        initialValue = 0.94f,
        targetValue = 1.09f,
        animationSpec = infiniteRepeatable(tween(720, easing = FastOutSlowInEasing), RepeatMode.Reverse),
        label = "pulse_s",
    )
    val badgeShape = remember { ChamferedShape(cutTopRight = 4.dp, cutBottomLeft = 4.dp) }
    Box(
        modifier = modifier
            .graphicsLayer {
                scaleX = pulse
                scaleY = pulse
            }
            .shadow(4.dp, badgeShape, ambientColor = color, spotColor = color)
            .clip(badgeShape)
            .background(color)
            .border(1.2.dp, Color.White.copy(alpha = 0.72f), badgeShape)
            .padding(horizontal = 6.dp, vertical = 1.5.dp),
    ) {
        Text(
            text = text,
            fontFamily = DisplayFont,
            fontWeight = FontWeight.Black,
            fontStyle = FontStyle.Italic,
            letterSpacing = 0.4.sp,
            fontSize = 9.sp,
            color = if (color == FragLime || color == FragAmber) FragOutline else Color.White,
            maxLines = 1,
        )
    }
}

@Composable
fun FragIconPill(
    label: String,
    icon: ImageVector,
    iconTint: Color,
    gradient: Brush,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    badge: String? = null,
    badgeColor: Color = FragLime,
) {
    val haptic = LocalHapticFeedback.current
    val interactionSource = remember { MutableInteractionSource() }
    val pressed by interactionSource.collectIsPressedAsState()
    val pressOffset by animateDpAsState(
        targetValue = if (pressed) 2.5.dp else 0.dp,
        animationSpec = spring(stiffness = Spring.StiffnessHigh, dampingRatio = Spring.DampingRatioNoBouncy),
        label = "pill_offset",
    )
    val scale by animateFloatAsState(
        targetValue = if (pressed) 0.97f else 1f,
        animationSpec = spring(stiffness = Spring.StiffnessHigh, dampingRatio = Spring.DampingRatioMediumBouncy),
        label = "pill_scale",
    )
    val pillShape = remember { ChamferedShape(cutTopRight = 7.dp, cutBottomLeft = 7.dp) }
    val iconWellShape = remember { ChamferedShape(cutTopRight = 5.dp, cutBottomLeft = 5.dp) }

    Box(
        modifier = modifier
            .heightIn(min = 48.dp)
            .width(124.dp)
            .graphicsLayer {
                scaleX = scale
                scaleY = scale
            },
        contentAlignment = Alignment.Center,
    ) {
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(42.dp)
                .clickable(interactionSource = interactionSource, indication = null) {
                    haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                    onClick()
                },
        ) {
            // Extruded hard base
            Box(
                modifier = Modifier
                    .align(Alignment.BottomCenter)
                    .fillMaxWidth()
                    .height(38.dp)
                    .shadow(if (pressed) 1.dp else 6.dp, pillShape, ambientColor = FragOutline, spotColor = FragOutline)
                    .clip(pillShape)
                    .background(Color(0xFF040914)),
            )
            // Main metallic face
            Box(
                modifier = Modifier
                    .align(Alignment.TopCenter)
                    .offset(y = pressOffset)
                    .fillMaxWidth()
                    .height(38.dp)
                    .clip(pillShape)
                    .background(gradient)
                    .border(
                        width = 1.5.dp,
                        brush = Brush.verticalGradient(
                            listOf(Color.White.copy(alpha = 0.60f), Color.White.copy(alpha = 0.14f), Color.Black.copy(alpha = 0.50f)),
                        ),
                        shape = pillShape,
                    ),
                contentAlignment = Alignment.CenterStart,
            ) {
                // Glossy top sheen
                Box(
                    modifier = Modifier
                        .align(Alignment.TopCenter)
                        .fillMaxWidth()
                        .height(16.dp)
                        .background(Brush.verticalGradient(listOf(Color.White.copy(alpha = 0.34f), Color.Transparent))),
                )
                // Left glow accent bar
                Box(
                    modifier = Modifier
                        .align(Alignment.CenterStart)
                        .width(3.dp)
                        .height(20.dp)
                        .background(iconTint.copy(alpha = 0.90f)),
                )
                // Bottom grounding bevel
                Box(
                    modifier = Modifier
                        .align(Alignment.BottomCenter)
                        .fillMaxWidth()
                        .height(3.dp)
                        .background(Color.Black.copy(alpha = 0.28f)),
                )
                Row(
                    modifier = Modifier.padding(horizontal = 8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(7.dp),
                ) {
                    Box(
                        modifier = Modifier
                            .size(25.dp)
                            .clip(iconWellShape)
                            .background(FragOutline.copy(alpha = 0.55f))
                            .border(1.dp, Color.White.copy(alpha = 0.30f), iconWellShape),
                        contentAlignment = Alignment.Center,
                    ) {
                        Icon(icon, contentDescription = null, tint = iconTint, modifier = Modifier.size(16.dp))
                    }
                    Text(
                        text = label.uppercase(),
                        fontFamily = DisplayFont,
                        fontWeight = FontWeight.Black,
                        fontStyle = FontStyle.Italic,
                        letterSpacing = 0.6.sp,
                        fontSize = 14.sp,
                        color = Color.White,
                        maxLines = 1,
                    )
                }
            }
        }
        if (badge != null) {
            PulsingBadge(
                text = badge,
                color = badgeColor,
                modifier = Modifier
                    .align(Alignment.TopEnd)
                    .offset(x = 3.dp, y = (-2).dp),
            )
        }
    }
}

@Composable
fun FragHeroCard(
    hero: HeroSpec,
    level: Int,
    selected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    width: Dp = 112.dp,
    height: Dp = 148.dp,
    cardCount: Int? = null,
    cardsNeeded: Int? = null,
    skinTint: Color? = null,
    footerSlot: String? = null,
) {
    val haptic = LocalHapticFeedback.current
    val interactionSource = remember { MutableInteractionSource() }
    val pressed by interactionSource.collectIsPressedAsState()
    val scale by animateFloatAsState(
        targetValue = if (pressed) 0.94f else if (selected) 1.02f else 1f,
        animationSpec = spring(stiffness = Spring.StiffnessMediumLow, dampingRatio = Spring.DampingRatioMediumBouncy),
        label = "card_scale",
    )
    val rarityColor = Color(hero.rarity.hex)
    val borderColor = if (selected) FragAmber else rarityColor.copy(alpha = 0.65f)
    val borderWidth = if (selected) 3.dp else 2.dp
    val upgradeReady = cardCount != null && cardsNeeded != null && cardCount >= cardsNeeded

    Box(
        modifier = modifier
            .graphicsLayer {
                scaleX = scale
                scaleY = scale
            }
            .width(width)
            .height(height)
            .shadow(if (selected) 10.dp else 4.dp, RoundedCornerShape(14.dp), ambientColor = if (selected) FragAmber else FragOutline, spotColor = if (selected) FragAmber else FragOutline)
            .clip(RoundedCornerShape(14.dp))
            .background(Brush.verticalGradient(listOf(Color(hero.gradFrom), Color(hero.gradTo))))
            .border(borderWidth, borderColor, RoundedCornerShape(14.dp))
            .shimmerSheen(enabled = selected || upgradeReady, durationMs = 2800, delayMs = 1500, alpha = 0.20f)
            .clickable(interactionSource = interactionSource, indication = null) {
                haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                onClick()
            },
    ) {
        Image(
            painter = painterResource(hero.portraitRes),
            contentDescription = hero.name,
            contentScale = ContentScale.Crop,
            alignment = Alignment.TopCenter,
            modifier = Modifier.fillMaxSize(),
        )
        if (skinTint != null) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(skinTint.copy(alpha = 0.25f)),
            )
        }
        // Subtle top-to-bottom contrast scrim + rarity accent glow at bottom
        Box(
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .fillMaxWidth()
                .height(height * 0.50f)
                .background(Brush.verticalGradient(listOf(Color.Transparent, FragOutline.copy(alpha = 0.92f), FragOutline))),
        )
        // Top-left rarity stripe bar
        Box(
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .fillMaxWidth()
                .height(3.dp)
                .background(rarityColor),
        )
        // Top row: level + ability icon or upgrade arrow
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(5.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Box(
                modifier = Modifier
                    .clip(RoundedCornerShape(5.dp))
                    .background(rarityColor)
                    .border(1.dp, FragOutline, RoundedCornerShape(5.dp))
                    .padding(horizontal = 5.dp, vertical = 1.dp),
            ) {
                Text(
                    text = "LV $level",
                    fontFamily = DisplayFont,
                    fontWeight = FontWeight.Black,
                    fontSize = 9.sp,
                    color = FragOutline,
                )
            }
            if (footerSlot != null) {
                Box(
                    modifier = Modifier
                        .clip(RoundedCornerShape(5.dp))
                        .background(FragOutline.copy(alpha = 0.92f))
                        .border(1.dp, FragAmber, RoundedCornerShape(5.dp))
                        .padding(horizontal = 5.dp, vertical = 1.dp),
                ) {
                    Text(
                        text = footerSlot,
                        fontFamily = DisplayFont,
                        fontWeight = FontWeight.Black,
                        fontSize = 9.sp,
                        color = FragAmber,
                    )
                }
            } else {
                Box(
                    modifier = Modifier
                        .size(21.dp)
                        .clip(RoundedCornerShape(6.dp))
                        .background(if (upgradeReady) FragEmerald else FragOutline.copy(alpha = 0.85f))
                        .border(1.dp, if (upgradeReady) Color.White else hero.accent.copy(alpha = 0.8f), RoundedCornerShape(6.dp)),
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(
                        imageVector = if (upgradeReady) Icons.Filled.ArrowUpward else abilityVector(hero.abilityIcon),
                        contentDescription = null,
                        tint = if (upgradeReady) FragOutline else hero.accent,
                        modifier = Modifier.size(12.dp),
                    )
                }
            }
        }
        // Bottom nameplate
        Column(
            modifier = Modifier
                .align(Alignment.BottomStart)
                .fillMaxWidth()
                .padding(horizontal = 6.dp, vertical = 6.dp),
        ) {
            Text(
                text = hero.name,
                fontFamily = DisplayFont,
                fontWeight = FontWeight.Black,
                fontStyle = FontStyle.Italic,
                fontSize = 14.sp,
                color = Color.White,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
            Text(
                text = "${hero.role.label} · ${hero.rarity.label}",
                fontFamily = BodyFont,
                fontWeight = FontWeight.SemiBold,
                fontSize = 8.sp,
                color = rarityColor,
                maxLines = 1,
            )
            if (cardCount != null && cardsNeeded != null) {
                val pct = (cardCount.toFloat() / cardsNeeded.coerceAtLeast(1)).coerceIn(0f, 1f)
                Spacer(Modifier.height(3.dp))
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(10.dp)
                        .clip(RoundedCornerShape(5.dp))
                        .background(Color(0xFF0F172A))
                        .border(1.dp, FragOutline, RoundedCornerShape(5.dp)),
                ) {
                    Box(
                        modifier = Modifier
                            .fillMaxHeight()
                            .fillMaxWidth(pct)
                            .background(if (pct >= 1f) Brush.horizontalGradient(listOf(FragLime, FragEmerald)) else Brush.horizontalGradient(listOf(FragBlue, FragSky))),
                    )
                    Text(
                        text = "$cardCount/$cardsNeeded",
                        fontFamily = DisplayFont,
                        fontWeight = FontWeight.Black,
                        fontSize = 8.sp,
                        color = if (pct >= 0.85f && upgradeReady) FragOutline else Color.White,
                        modifier = Modifier.align(Alignment.Center),
                    )
                }
            }
        }
    }
}

@Composable
fun ChestGraphic(
    tier: ChestTier,
    modifier: Modifier = Modifier,
    size: Dp = 44.dp,
) {
    Canvas(modifier = modifier.size(size)) {
        val w = this.size.width
        val h = this.size.height
        val main = Color(tier.colorHex)
        val accent = Color(tier.accentHex)
        val band = Color(tier.bandHex)
        // Soft ground glow under chest
        drawOval(
            color = accent.copy(alpha = 0.25f),
            topLeft = Offset(w * 0.14f, h * 0.78f),
            size = Size(w * 0.72f, h * 0.16f),
        )
        // Base box
        drawRoundRect(
            color = main,
            topLeft = Offset(w * 0.12f, h * 0.41f),
            size = Size(w * 0.76f, h * 0.44f),
            cornerRadius = CornerRadius(w * 0.09f),
        )
        drawRoundRect(
            color = FragOutline,
            topLeft = Offset(w * 0.12f, h * 0.41f),
            size = Size(w * 0.76f, h * 0.44f),
            cornerRadius = CornerRadius(w * 0.09f),
            style = Stroke(width = w * 0.06f),
        )
        // Lid
        val lidPath = Path().apply {
            moveTo(w * 0.15f, h * 0.44f)
            cubicTo(w * 0.15f, h * 0.2f, w * 0.85f, h * 0.2f, w * 0.85f, h * 0.44f)
            close()
        }
        drawPath(lidPath, accent)
        drawPath(lidPath, FragOutline, style = Stroke(width = w * 0.06f, join = StrokeJoin.Round))
        // Vertical straps
        drawRect(band, topLeft = Offset(w * 0.22f, h * 0.41f), size = Size(w * 0.12f, h * 0.43f))
        drawRect(band, topLeft = Offset(w * 0.66f, h * 0.41f), size = Size(w * 0.12f, h * 0.43f))
        // Lid specular gleam
        drawArc(
            color = Color.White.copy(alpha = 0.45f),
            startAngle = 200f,
            sweepAngle = 70f,
            useCenter = false,
            topLeft = Offset(w * 0.22f, h * 0.26f),
            size = Size(w * 0.56f, h * 0.22f),
            style = Stroke(width = w * 0.045f, cap = StrokeCap.Round),
        )
        // Lock clasp
        drawRoundRect(
            color = accent,
            topLeft = Offset(w * 0.39f, h * 0.37f),
            size = Size(w * 0.22f, h * 0.22f),
            cornerRadius = CornerRadius(w * 0.05f),
        )
        drawRoundRect(
            color = FragOutline,
            topLeft = Offset(w * 0.39f, h * 0.37f),
            size = Size(w * 0.22f, h * 0.22f),
            cornerRadius = CornerRadius(w * 0.05f),
            style = Stroke(width = w * 0.05f),
        )
        drawCircle(FragOutline, radius = w * 0.045f, center = Offset(w * 0.5f, h * 0.48f))
        if (tier == ChestTier.INFERNO) {
            val flame = Path().apply {
                moveTo(w * 0.34f, h * 0.22f)
                lineTo(w * 0.41f, h * 0.06f)
                lineTo(w * 0.50f, h * 0.18f)
                lineTo(w * 0.59f, h * 0.06f)
                lineTo(w * 0.66f, h * 0.22f)
                close()
            }
            drawPath(flame, FragOrange)
            drawPath(flame, FragOutline, style = Stroke(width = w * 0.035f, cap = StrokeCap.Round))
        }
    }
}

@Composable
fun CurrencyBadge(
    amount: Int,
    color: Color,
    icon: ImageVector,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val haptic = LocalHapticFeedback.current
    val interactionSource = remember { MutableInteractionSource() }
    val pressed by interactionSource.collectIsPressedAsState()
    val scale by animateFloatAsState(
        targetValue = if (pressed) 0.92f else 1f,
        animationSpec = spring(stiffness = Spring.StiffnessHigh),
        label = "cur_scale",
    )

    Box(
        modifier = modifier
            .heightIn(min = 48.dp)
            .graphicsLayer {
                scaleX = scale
                scaleY = scale
            }
            .clickable(interactionSource = interactionSource, indication = null) {
                haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                onClick()
            },
        contentAlignment = Alignment.Center,
    ) {
        Row(
            modifier = Modifier
                .shadow(3.dp, RoundedCornerShape(10.dp), ambientColor = color.copy(alpha = 0.4f))
                .clip(RoundedCornerShape(10.dp))
                .background(Brush.verticalGradient(listOf(Color(0xFF0F2248), FragOutline)))
                .border(2.dp, color.copy(alpha = 0.65f), RoundedCornerShape(10.dp))
                .padding(start = 8.dp, end = 4.dp, top = 3.dp, bottom = 3.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(5.dp),
        ) {
            Box(
                modifier = Modifier
                    .size(18.dp)
                    .clip(CircleShape)
                    .background(color),
                contentAlignment = Alignment.Center,
            ) {
                Icon(icon, contentDescription = null, tint = FragOutline, modifier = Modifier.size(12.dp))
            }
            Text(
                text = formatCompact(amount),
                fontFamily = DisplayFont,
                fontWeight = FontWeight.Black,
                fontSize = 14.sp,
                color = color,
                maxLines = 1,
            )
            Box(
                modifier = Modifier
                    .size(14.dp)
                    .clip(RoundedCornerShape(4.dp))
                    .background(FragEmerald),
                contentAlignment = Alignment.Center,
            ) {
                Icon(Icons.Filled.Add, contentDescription = null, tint = FragOutline, modifier = Modifier.size(10.dp))
            }
        }
    }
}

private fun formatCompact(value: Int): String = when {
    value >= 100_000 -> "${value / 1000}K"
    value >= 10_000 -> String.format(java.util.Locale.US, "%.1fK", value / 1000f)
    else -> value.toString()
}

/**
 * Crisp comic-arcade outlined text matching CSS frag-text-stroke-sm / frag-play-stroke.
 */
@Composable
fun OutlinedFragText(
    text: String,
    fontSize: TextUnit,
    color: Color = Color.White,
    strokeColor: Color = FragOutline,
    strokeWidthPx: Float = 5f,
    fontStyle: FontStyle = FontStyle.Normal,
    letterSpacing: TextUnit = 0.4.sp,
    modifier: Modifier = Modifier,
) {
    Box(modifier = modifier, contentAlignment = Alignment.Center) {
        Text(
            text = text,
            fontFamily = DisplayFont,
            fontWeight = FontWeight.Black,
            fontStyle = fontStyle,
            fontSize = fontSize,
            letterSpacing = letterSpacing,
            color = strokeColor,
            maxLines = 1,
            style = androidx.compose.ui.text.TextStyle(
                drawStyle = Stroke(width = strokeWidthPx, join = StrokeJoin.Round, cap = StrokeCap.Round),
            ),
        )
        Text(
            text = text,
            fontFamily = DisplayFont,
            fontWeight = FontWeight.Black,
            fontStyle = fontStyle,
            fontSize = fontSize,
            letterSpacing = letterSpacing,
            color = color,
            maxLines = 1,
        )
    }
}

/**
 * Glowing purple Arena Chest matching <ArenaChestPurple /> from commit 76483f68.
 */
@Composable
fun ArenaChestPurpleGraphic(
    isReady: Boolean,
    modifier: Modifier = Modifier,
    width: Dp = 54.dp,
    height: Dp = 44.dp,
) {
    Canvas(modifier = modifier.size(width, height)) {
        val w = size.width
        val h = size.height
        // Soft purple/amber aura glow
        drawOval(
            color = (if (isReady) FragAmber else Color(0xFFC026D3)).copy(alpha = 0.48f),
            topLeft = Offset(w * 0.08f, h * 0.62f),
            size = Size(w * 0.84f, h * 0.36f),
        )
        // Base box
        drawRoundRect(
            brush = Brush.verticalGradient(listOf(Color(0xFF9333EA), Color(0xFF4C1D95))),
            topLeft = Offset(w * 0.14f, h * 0.42f),
            size = Size(w * 0.72f, h * 0.46f),
            cornerRadius = CornerRadius(w * 0.10f),
        )
        drawRoundRect(
            color = FragOutline,
            topLeft = Offset(w * 0.14f, h * 0.42f),
            size = Size(w * 0.72f, h * 0.46f),
            cornerRadius = CornerRadius(w * 0.10f),
            style = Stroke(width = w * 0.065f),
        )
        // Domed lid
        val lid = Path().apply {
            moveTo(w * 0.12f, h * 0.45f)
            cubicTo(w * 0.12f, h * 0.10f, w * 0.88f, h * 0.10f, w * 0.88f, h * 0.45f)
            close()
        }
        drawPath(
            path = lid,
            brush = Brush.verticalGradient(listOf(Color(0xFFE879F9), Color(0xFF9333EA))),
        )
        drawPath(lid, FragOutline, style = Stroke(width = w * 0.065f, join = StrokeJoin.Round))
        // Gold vertical straps
        val gold = Brush.verticalGradient(listOf(Color(0xFFFEF08A), FragAmberWarm))
        drawRoundRect(gold, topLeft = Offset(w * 0.22f, h * 0.22f), size = Size(w * 0.11f, h * 0.66f), cornerRadius = CornerRadius(2f))
        drawRoundRect(gold, topLeft = Offset(w * 0.67f, h * 0.22f), size = Size(w * 0.11f, h * 0.66f), cornerRadius = CornerRadius(2f))
        // Rim highlight
        drawArc(
            color = Color.White.copy(alpha = 0.55f),
            startAngle = 205f,
            sweepAngle = 70f,
            useCenter = false,
            topLeft = Offset(w * 0.22f, h * 0.18f),
            size = Size(w * 0.56f, h * 0.28f),
            style = Stroke(width = w * 0.05f, cap = StrokeCap.Round),
        )
        // Gold front lock clasp
        drawRoundRect(
            brush = gold,
            topLeft = Offset(w * 0.40f, h * 0.36f),
            size = Size(w * 0.20f, h * 0.24f),
            cornerRadius = CornerRadius(w * 0.05f),
        )
        drawRoundRect(
            color = FragOutline,
            topLeft = Offset(w * 0.40f, h * 0.36f),
            size = Size(w * 0.20f, h * 0.24f),
            cornerRadius = CornerRadius(w * 0.05f),
            style = Stroke(width = w * 0.05f),
        )
        drawCircle(if (isReady) Color.White else FragOutline, radius = w * 0.045f, center = Offset(w * 0.5f, h * 0.48f))
    }
}

/**
 * Dark silhouette for empty chest slots matching <LockedChestSilhouette /> from commit 76483f68.
 */
@Composable
fun LockedChestSilhouetteGraphic(
    modifier: Modifier = Modifier,
    width: Dp = 46.dp,
    height: Dp = 38.dp,
) {
    Canvas(modifier = modifier.size(width, height)) {
        val w = size.width
        val h = size.height
        val dark = Color(0xCC0A1938)
        val rim = Color(0x6638BDF8)
        drawRoundRect(
            color = dark,
            topLeft = Offset(w * 0.14f, h * 0.44f),
            size = Size(w * 0.72f, h * 0.44f),
            cornerRadius = CornerRadius(w * 0.10f),
        )
        val lid = Path().apply {
            moveTo(w * 0.14f, h * 0.46f)
            cubicTo(w * 0.14f, h * 0.14f, w * 0.86f, h * 0.14f, w * 0.86f, h * 0.46f)
            close()
        }
        drawPath(lid, dark)
        drawPath(lid, rim, style = Stroke(width = w * 0.04f, join = StrokeJoin.Round))
        drawRoundRect(
            color = rim,
            topLeft = Offset(w * 0.14f, h * 0.44f),
            size = Size(w * 0.72f, h * 0.44f),
            cornerRadius = CornerRadius(w * 0.10f),
            style = Stroke(width = w * 0.04f),
        )
        // Small padlock in center
        drawRoundRect(
            color = Color(0xFF1E3A5F),
            topLeft = Offset(w * 0.41f, h * 0.38f),
            size = Size(w * 0.18f, h * 0.22f),
            cornerRadius = CornerRadius(w * 0.04f),
        )
    }
}

/**
 * 1-2-3 Leaderboard Podium icon matching <PodiumIcon /> from commit 76483f68.
 */
@Composable
fun PodiumGraphic(modifier: Modifier = Modifier, size: Dp = 26.dp) {
    Canvas(modifier = modifier.size(size)) {
        val w = this.size.width
        val h = this.size.height
        // 2nd (left)
        drawRoundRect(Color(0xFFE2E8F0), Offset(w * 0.08f, h * 0.44f), Size(w * 0.26f, h * 0.48f), CornerRadius(3f))
        drawRoundRect(FragOutline, Offset(w * 0.08f, h * 0.44f), Size(w * 0.26f, h * 0.48f), CornerRadius(3f), style = Stroke(2f))
        // 1st (center)
        drawRoundRect(FragAmber, Offset(w * 0.37f, h * 0.20f), Size(w * 0.26f, h * 0.72f), CornerRadius(3f))
        drawRoundRect(FragOutline, Offset(w * 0.37f, h * 0.20f), Size(w * 0.26f, h * 0.72f), CornerRadius(3f), style = Stroke(2f))
        // 3rd (right)
        drawRoundRect(Color(0xFFFB923C), Offset(w * 0.66f, h * 0.56f), Size(w * 0.26f, h * 0.36f), CornerRadius(3f))
        drawRoundRect(FragOutline, Offset(w * 0.66f, h * 0.56f), Size(w * 0.26f, h * 0.36f), CornerRadius(3f), style = Stroke(2f))
    }
}

/**
 * Target bullseye event badge matching <TargetBadgeIcon /> from commit 76483f68.
 */
@Composable
fun TargetBadgeGraphic(modifier: Modifier = Modifier, size: Dp = 28.dp) {
    Canvas(modifier = modifier.size(size)) {
        val c = center
        val r = this.size.minDimension * 0.46f
        drawCircle(Color(0xFFEF4444), r, c)
        drawCircle(Color.White, r * 0.68f, c)
        drawCircle(Color(0xFFEF4444), r * 0.36f, c)
        drawCircle(FragOutline, r, c, style = Stroke(2.5f))
    }
}

/**
 * Cute Piggy Bank graphic matching <PiggyBankIcon /> from commit 76483f68.
 */
@Composable
fun PiggyBankGraphic(modifier: Modifier = Modifier, size: Dp = 36.dp) {
    Canvas(modifier = modifier.size(size)) {
        val w = this.size.width
        val h = this.size.height
        // Body
        drawOval(
            brush = Brush.verticalGradient(listOf(Color(0xFFF9A8D4), Color(0xFFDB2777))),
            topLeft = Offset(w * 0.14f, h * 0.28f),
            size = Size(w * 0.72f, h * 0.54f),
        )
        drawOval(
            color = FragOutline,
            topLeft = Offset(w * 0.14f, h * 0.28f),
            size = Size(w * 0.72f, h * 0.54f),
            style = Stroke(width = w * 0.06f),
        )
        // Snout
        drawOval(Color(0xFFFBCFE8), Offset(w * 0.76f, h * 0.46f), Size(w * 0.18f, h * 0.20f))
        drawOval(FragOutline, Offset(w * 0.76f, h * 0.46f), Size(w * 0.18f, h * 0.20f), style = Stroke(width = w * 0.05f))
        // Coin slot on top + peeking gold coin
        drawCircle(FragAmber, w * 0.13f, Offset(w * 0.50f, h * 0.24f))
        drawCircle(FragOutline, w * 0.13f, Offset(w * 0.50f, h * 0.24f), style = Stroke(width = w * 0.045f))
        drawLine(FragOutline, Offset(w * 0.38f, h * 0.32f), Offset(w * 0.62f, h * 0.32f), strokeWidth = w * 0.06f, cap = StrokeCap.Round)
        // Eye
        drawCircle(FragOutline, w * 0.045f, Offset(w * 0.66f, h * 0.46f))
    }
}


