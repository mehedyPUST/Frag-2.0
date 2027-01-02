package com.example.ui.lobby

import androidx.compose.animation.core.*
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.ChevronLeft
import androidx.compose.material.icons.filled.ChevronRight
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.R
import com.example.data.FraggoData
import com.example.data.PlayerProfile
import com.example.ui.theme.*
import kotlin.math.sin

/**
 * Full-bleed 16:9 golden-hour coastal Miami lobby stage matching Target Lobby (Image 2).
 * - Displays the high-detail photorealistic sunset plaza with all 4 semi-realistic squad heroes
 *   when LUNA is selected (default view), eliminating boxy mannequins and SurfaceSyncGroup stalls.
 * - Seamlessly swaps to the matching empty coastal sunset plaza with a sleek holographic hero
 *   showcase whenever the player switches lead hero, while keeping SPIN 3D hooked to the live
 *   360° 3D Hero Inspector modal.
 */
@Composable
fun LobbyStageBackdrop(
    selectedHeroId: String,
    battleDeck: List<String>,
    profile: PlayerProfile,
    showSquad: Boolean,
    dimmed: Boolean,
    onSelectHero: (String) -> Unit,
    onInspectHero: (String) -> Unit,
    onCycleHero: (Int) -> Unit = {},
    modifier: Modifier = Modifier,
) {
    val activeHero = FraggoData.heroById(selectedHeroId)
    val isTargetSquadHero = selectedHeroId == "luna"

    val ambient = rememberInfiniteTransition(label = "lobby_ambient")
    val pulse by ambient.animateFloat(
        initialValue = 0.25f,
        targetValue = 0.62f,
        animationSpec = infiniteRepeatable(tween(2400, easing = FastOutSlowInEasing), RepeatMode.Reverse),
        label = "pad_pulse",
    )
    val drift by ambient.animateFloat(
        initialValue = 0f,
        targetValue = 6.283185f,
        animationSpec = infiniteRepeatable(tween(9000, easing = LinearEasing), RepeatMode.Restart),
        label = "mote_drift",
    )

    Box(
        modifier = modifier
            .fillMaxSize()
            .background(Color(0xFF1A2232)),
    ) {
        // Full-bleed edge-to-edge 16:9 coastal sunset plaza (zero white borders / rounded frames)
        Image(
            painter = painterResource(
                id = if (isTargetSquadHero) R.drawable.img_lobby_sunset_squad else R.drawable.img_lobby_sunset_bg,
            ),
            contentDescription = "Sunset coastal city lobby plaza",
            contentScale = ContentScale.Crop,
            modifier = Modifier
                .fillMaxSize()
                .clickable(enabled = showSquad && !dimmed) { onInspectHero(activeHero.id) },
        )

        // Subtle live sunset dust motes & breathing cyan holographic glow over the center pad
        Canvas(modifier = Modifier.fillMaxSize()) {
            val w = size.width
            val h = size.height
            drawCircle(
                brush = Brush.radialGradient(
                    colors = listOf(Color(0xFF4FE7FF).copy(alpha = pulse * 0.22f), Color.Transparent),
                    center = Offset(w * 0.50f, h * 0.72f),
                    radius = w * 0.22f,
                ),
                center = Offset(w * 0.50f, h * 0.72f),
                radius = w * 0.22f,
            )
            // Soft golden-hour atmospheric motes
            val moteCount = 10
            for (i in 0 until moteCount) {
                val bx = ((i * 0.137f + 0.08f) % 0.92f) * w + sin(drift + i * 1.3f) * 14f
                val by = ((i * 0.193f + 0.12f) % 0.72f) * h + sin(drift * 0.8f + i) * 10f
                val r = (1.6f + (i % 3) * 1.0f) * density
                drawCircle(
                    color = Color(0xFFFFE4A8).copy(alpha = 0.22f + (i % 3) * 0.08f),
                    radius = r,
                    center = Offset(bx, by),
                )
            }
        }

        // Sleek holographic full-body showcase when another hero (not default LUNA) is selected
        if (!isTargetSquadHero && showSquad && !dimmed) {
            Box(
                modifier = Modifier
                    .align(Alignment.Center)
                    .padding(top = 6.dp, bottom = 92.dp)
                    .widthIn(max = 210.dp)
                    .fillMaxHeight(0.60f)
                    .shadow(18.dp, RoundedCornerShape(18.dp), ambientColor = activeHero.accent, spotColor = Color(0xFF4FE7FF))
                    .clip(RoundedCornerShape(18.dp))
                    .background(Color(0xCC0D1829))
                    .border(2.dp, activeHero.accent.copy(alpha = 0.85f), RoundedCornerShape(18.dp))
                    .clickable { onInspectHero(activeHero.id) },
            ) {
                Image(
                    painter = painterResource(activeHero.artRes),
                    contentDescription = activeHero.name,
                    contentScale = ContentScale.Crop,
                    alignment = Alignment.TopCenter,
                    modifier = Modifier.fillMaxSize(),
                )
                Box(
                    modifier = Modifier
                        .align(Alignment.BottomCenter)
                        .fillMaxWidth()
                        .height(44.dp)
                        .background(Brush.verticalGradient(listOf(Color.Transparent, Color(0xCC071122)))),
                )
            }
        }

        // Clean top & bottom readability vignettes matching Image 2's balanced contrast
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(82.dp)
                .align(Alignment.TopCenter)
                .background(Brush.verticalGradient(listOf(Color(0x9908111F), Color.Transparent))),
        )
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(108.dp)
                .align(Alignment.BottomCenter)
                .background(Brush.verticalGradient(listOf(Color.Transparent, Color(0xB8080E1B)))),
        )

        // Hero Spotlight Nameplate + Flanking Frosted Circular < > Arrows (raised cleanly above chest row!)
        if (showSquad && !dimmed) {
            val heroLevel = profile.heroLevels[activeHero.id] ?: 1
            val power = (activeHero.maxHp * 0.4f + activeHero.damage * 4.5f + heroLevel * 38).toInt()
            Column(
                modifier = Modifier
                    .align(Alignment.BottomCenter)
                    .windowInsetsPadding(WindowInsets.navigationBars)
                    .padding(bottom = 86.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(16.dp),
                ) {
                    // Left frosted circular arrow
                    IconButton(
                        onClick = { onCycleHero(-1) },
                        modifier = Modifier
                            .testTag("prev_hero_button")
                            .size(48.dp),
                    ) {
                        Box(
                            modifier = Modifier
                                .size(38.dp)
                                .shadow(6.dp, CircleShape)
                                .clip(CircleShape)
                                .background(Color(0xD90A1526))
                                .border(1.5.dp, Color(0x7780EEFF), CircleShape),
                            contentAlignment = Alignment.Center,
                        ) {
                            Icon(
                                Icons.Filled.ChevronLeft,
                                contentDescription = "Previous Hero",
                                tint = Color.White,
                                modifier = Modifier.size(22.dp),
                            )
                        }
                    }

                    // Translucent Navy Hero Nameplate with Cyan Glow Border (matches Image 2!)
                    Row(
                        modifier = Modifier
                            .shadow(12.dp, RoundedCornerShape(14.dp), ambientColor = Color(0xFF38BDF8))
                            .clip(RoundedCornerShape(14.dp))
                            .background(
                                Brush.horizontalGradient(
                                    listOf(
                                        Color(0xEB0A1628),
                                        Color(0xF510233E),
                                        Color(0xEB0A1628),
                                    ),
                                ),
                            )
                            .border(2.dp, Color(0xD94FE7FF), RoundedCornerShape(14.dp))
                            .testTag("hero_spotlight_plaque")
                            .clickable { onInspectHero(activeHero.id) }
                            .padding(horizontal = 8.dp, vertical = 6.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        Box(
                            modifier = Modifier
                                .clip(RoundedCornerShape(8.dp))
                                .background(Brush.verticalGradient(listOf(Color(0xFF38BDF8), Color(0xFF0284C7))))
                                .border(1.dp, Color(0xB3E0F2FE), RoundedCornerShape(8.dp))
                                .padding(horizontal = 8.dp, vertical = 4.dp),
                        ) {
                            Text(
                                text = activeHero.role.label.uppercase(),
                                fontFamily = DisplayFont,
                                fontWeight = FontWeight.Black,
                                fontSize = 10.sp,
                                color = Color.White,
                                letterSpacing = 0.4.sp,
                            )
                        }

                        Text(
                            text = activeHero.name.uppercase(),
                            fontFamily = DisplayFont,
                            fontWeight = FontWeight.Black,
                            fontStyle = FontStyle.Italic,
                            fontSize = 18.sp,
                            color = Color.White,
                            letterSpacing = 0.8.sp,
                        )

                        Text(
                            text = "LV $heroLevel - PWR $power",
                            fontFamily = DisplayFont,
                            fontWeight = FontWeight.Bold,
                            fontSize = 11.sp,
                            color = Color(0xFFDCE9F8),
                        )

                        Box(
                            modifier = Modifier
                                .clip(RoundedCornerShape(8.dp))
                                .background(Color(0xB3091628))
                                .border(1.2.dp, Color(0x9967E8F9), RoundedCornerShape(8.dp))
                                .padding(horizontal = 8.dp, vertical = 4.dp),
                        ) {
                            Text(
                                text = "SPIN 3D",
                                fontFamily = DisplayFont,
                                fontWeight = FontWeight.Black,
                                fontSize = 10.sp,
                                color = Color(0xFFCCFBF1),
                                letterSpacing = 0.3.sp,
                            )
                        }
                    }

                    // Right frosted circular arrow
                    IconButton(
                        onClick = { onCycleHero(1) },
                        modifier = Modifier
                            .testTag("next_hero_button")
                            .size(48.dp),
                    ) {
                        Box(
                            modifier = Modifier
                                .size(38.dp)
                                .shadow(6.dp, CircleShape)
                                .clip(CircleShape)
                                .background(Color(0xD90A1526))
                                .border(1.5.dp, Color(0x7780EEFF), CircleShape),
                            contentAlignment = Alignment.Center,
                        ) {
                            Icon(
                                Icons.Filled.ChevronRight,
                                contentDescription = "Next Hero",
                                tint = Color.White,
                                modifier = Modifier.size(22.dp),
                            )
                        }
                    }
                }
            }
        }

        if (dimmed) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(FragNavyDeep.copy(alpha = 0.72f)),
            )
        }
    }
}
