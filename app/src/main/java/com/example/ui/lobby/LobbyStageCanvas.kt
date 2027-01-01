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

        // Crisp nameplate pill floating under the center 3D hero pedestal
        if (showSquad && !dimmed) {
            Row(
                modifier = Modifier
                    .align(Alignment.BottomCenter)
                    .padding(bottom = 86.dp)
                    .clip(RoundedCornerShape(12.dp))
                    .background(FragOutline.copy(alpha = 0.88f))
                    .border(2.dp, accent, RoundedCornerShape(12.dp))
                    .clickable { onInspectHero(activeHero.id) }
                    .padding(horizontal = 12.dp, vertical = 4.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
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
                Text(
                    text = "3D · DRAG TO SPIN",
                    fontFamily = DisplayFont,
                    fontWeight = FontWeight.Bold,
                    fontSize = 9.sp,
                    color = FragSky,
                )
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
