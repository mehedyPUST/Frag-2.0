package com.example.ui.lobby

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.FraggoData
import com.example.data.PlayerProfile
import com.example.gl.LobbyGLStageView
import com.example.ui.theme.*

/**
 * Full GPU-accelerated OpenGL ES 3D Solaris Hangar Stage for the Lobby.
 * Renders all 4 squad heroes as smooth articulated 3D models on glowing pedestals
 * with drag-to-spin 360° interaction on the lead hero.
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
    modifier: Modifier = Modifier,
) {
    val activeHero = FraggoData.heroById(selectedHeroId)
    val accent = activeHero.accent

    Box(modifier = modifier.fillMaxSize().background(FragNavyDeep)) {
        // Real GPU OpenGL ES 3D Solaris Arena Stage + 4 Smooth 3D Hero Models
        LobbyGLStageView(
            selectedHeroId = selectedHeroId,
            battleDeck = battleDeck,
            profile = profile,
            showSquad = showSquad,
            inspectorMode = false,
            onTapHero = { onInspectHero(activeHero.id) },
            modifier = Modifier.fillMaxSize(),
        )

        // Crisp Hero Spotlight Plaque floating under the center 3D pedestal
        if (showSquad && !dimmed) {
            val heroLevel = profile.heroLevels[activeHero.id] ?: 1
            val power = (activeHero.maxHp * 0.4f + activeHero.damage * 4.5f + heroLevel * 38).toInt()
            val rarityColor = Color(activeHero.rarity.hex)
            Row(
                modifier = Modifier
                    .align(Alignment.BottomCenter)
                    .padding(bottom = 86.dp)
                    .clip(RoundedCornerShape(14.dp))
                    .background(Brush.horizontalGradient(listOf(FragOutline.copy(alpha = 0.92f), Color(0xEE10244D), FragOutline.copy(alpha = 0.92f))))
                    .border(2.dp, accent, RoundedCornerShape(14.dp))
                    .clickable { onInspectHero(activeHero.id) }
                    .padding(horizontal = 12.dp, vertical = 5.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Box(
                    modifier = Modifier
                        .clip(RoundedCornerShape(5.dp))
                        .background(rarityColor)
                        .padding(horizontal = 5.dp, vertical = 1.dp),
                ) {
                    Text(
                        text = activeHero.role.label.uppercase(),
                        fontFamily = DisplayFont,
                        fontWeight = FontWeight.Black,
                        fontSize = 9.sp,
                        color = FragOutline,
                    )
                }
                Text(
                    text = activeHero.name,
                    fontFamily = DisplayFont,
                    fontWeight = FontWeight.Black,
                    fontStyle = FontStyle.Italic,
                    fontSize = 16.sp,
                    color = Color.White,
                )
                Text(
                    text = "LV $heroLevel · PWR $power",
                    fontFamily = DisplayFont,
                    fontWeight = FontWeight.Black,
                    fontSize = 10.sp,
                    color = FragAmber,
                )
                Box(
                    modifier = Modifier
                        .clip(RoundedCornerShape(5.dp))
                        .background(FragSky.copy(alpha = 0.18f))
                        .border(1.dp, FragSky.copy(alpha = 0.55f), RoundedCornerShape(5.dp))
                        .padding(horizontal = 5.dp, vertical = 1.dp),
                ) {
                    Text(
                        text = "SPIN 3D",
                        fontFamily = DisplayFont,
                        fontWeight = FontWeight.Black,
                        fontSize = 9.sp,
                        color = FragSky,
                    )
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
