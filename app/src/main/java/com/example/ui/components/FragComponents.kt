package com.example.ui.components

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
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
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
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
) {
    Box(modifier = modifier.heightIn(min = 48.dp), contentAlignment = Alignment.Center) {
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(height)
                .shadow(4.dp, RoundedCornerShape(12.dp), ambientColor = FragOutline, spotColor = FragOutline)
                .clip(RoundedCornerShape(12.dp))
                .background(if (enabled) gradient else Brush.verticalGradient(listOf(Color(0xFF334155), Color(0xFF1E293B))))
                .border(2.5.dp, FragOutline, RoundedCornerShape(12.dp))
                .clickable(enabled = enabled, onClick = onClick)
                .padding(horizontal = 10.dp),
            contentAlignment = Alignment.Center,
        ) {
            Row(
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
                    fontSize = fontSize,
                    color = if (enabled) textColor else Color(0xFF94A3B8),
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
            }
        }
        if (badge != null) {
            Box(
                modifier = Modifier
                    .align(Alignment.TopEnd)
                    .offset(x = 4.dp, y = (-4).dp)
                    .clip(RoundedCornerShape(6.dp))
                    .background(badgeColor)
                    .border(1.5.dp, FragOutline, RoundedCornerShape(6.dp))
                    .padding(horizontal = 5.dp, vertical = 1.dp),
            ) {
                Text(
                    text = badge,
                    fontFamily = DisplayFont,
                    fontWeight = FontWeight.Black,
                    fontSize = 9.sp,
                    color = Color.White,
                    maxLines = 1,
                )
            }
        }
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
    Box(
        modifier = modifier
            .heightIn(min = 48.dp)
            .width(116.dp),
        contentAlignment = Alignment.Center,
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .height(38.dp)
                .shadow(3.dp, RoundedCornerShape(11.dp), ambientColor = FragOutline, spotColor = FragOutline)
                .clip(RoundedCornerShape(11.dp))
                .background(gradient)
                .border(2.5.dp, FragOutline, RoundedCornerShape(11.dp))
                .clickable(onClick = onClick)
                .padding(horizontal = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            Box(
                modifier = Modifier
                    .size(24.dp)
                    .clip(RoundedCornerShape(7.dp))
                    .background(FragOutline.copy(alpha = 0.35f)),
                contentAlignment = Alignment.Center,
            ) {
                Icon(icon, contentDescription = null, tint = iconTint, modifier = Modifier.size(16.dp))
            }
            Text(
                text = label,
                fontFamily = DisplayFont,
                fontWeight = FontWeight.Black,
                fontStyle = FontStyle.Italic,
                fontSize = 15.sp,
                color = Color.White,
                maxLines = 1,
            )
        }
        if (badge != null) {
            Box(
                modifier = Modifier
                    .align(Alignment.TopEnd)
                    .offset(x = 3.dp, y = (-2).dp)
                    .clip(RoundedCornerShape(6.dp))
                    .background(badgeColor)
                    .border(1.5.dp, FragOutline, RoundedCornerShape(6.dp))
                    .padding(horizontal = 5.dp, vertical = 1.dp),
            ) {
                Text(
                    text = badge,
                    fontFamily = DisplayFont,
                    fontWeight = FontWeight.Black,
                    fontSize = 9.sp,
                    color = if (badgeColor == FragLime) FragOutline else Color.White,
                    maxLines = 1,
                )
            }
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
    val borderColor = if (selected) FragAmber else FragOutline
    val borderWidth = if (selected) 3.dp else 2.5.dp
    Box(
        modifier = modifier
            .width(width)
            .height(height)
            .shadow(if (selected) 8.dp else 4.dp, RoundedCornerShape(14.dp), ambientColor = if (selected) FragAmber else FragOutline)
            .clip(RoundedCornerShape(14.dp))
            .background(Brush.verticalGradient(listOf(Color(hero.gradFrom), Color(hero.gradTo))))
            .border(borderWidth, borderColor, RoundedCornerShape(14.dp))
            .clickable(onClick = onClick),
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
        // Bottom dark scrim
        Box(
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .fillMaxWidth()
                .height(height * 0.45f)
                .background(Brush.verticalGradient(listOf(Color.Transparent, FragOutline.copy(alpha = 0.96f)))),
        )
        // Top row: level + ability icon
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
                    .background(Color(hero.rarity.hex))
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
                        .background(FragOutline.copy(alpha = 0.9f))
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
                        .size(20.dp)
                        .clip(RoundedCornerShape(5.dp))
                        .background(FragOutline.copy(alpha = 0.85f))
                        .border(1.dp, hero.accent.copy(alpha = 0.8f), RoundedCornerShape(5.dp)),
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(abilityVector(hero.abilityIcon), contentDescription = null, tint = hero.accent, modifier = Modifier.size(12.dp))
                }
            }
        }
        // Bottom nameplate
        Column(
            modifier = Modifier
                .align(Alignment.BottomStart)
                .fillMaxWidth()
                .padding(6.dp),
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
                color = Color(0xFFCBD5E1),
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
                            .background(if (pct >= 1f) FragEmerald else FragSky),
                    )
                    Text(
                        text = "$cardCount/$cardsNeeded",
                        fontFamily = DisplayFont,
                        fontWeight = FontWeight.Black,
                        fontSize = 8.sp,
                        color = Color.White,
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
    Box(
        modifier = modifier
            .heightIn(min = 48.dp)
            .clickable(onClick = onClick),
        contentAlignment = Alignment.Center,
    ) {
        Row(
            modifier = Modifier
                .clip(RoundedCornerShape(9.dp))
                .background(FragOutline.copy(alpha = 0.92f))
                .border(2.dp, color.copy(alpha = 0.55f), RoundedCornerShape(9.dp))
                .padding(start = 8.dp, end = 5.dp, top = 3.dp, bottom = 3.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(4.dp),
        ) {
            Text(
                text = amount.toString(),
                fontFamily = DisplayFont,
                fontWeight = FontWeight.Black,
                fontSize = 14.sp,
                color = color,
                maxLines = 1,
            )
            Box(
                modifier = Modifier
                    .size(18.dp)
                    .clip(CircleShape)
                    .background(color),
                contentAlignment = Alignment.Center,
            ) {
                Icon(icon, contentDescription = null, tint = FragOutline, modifier = Modifier.size(12.dp))
            }
        }
    }
}
