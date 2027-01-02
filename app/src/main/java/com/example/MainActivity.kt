package com.example

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.*
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.example.data.FraggoData
import com.example.data.GamePhase
import com.example.data.LobbyNavTab
import com.example.ui.ActiveMatchConfig
import com.example.ui.FraggoViewModel
import com.example.ui.game.FraggoMatchScreen
import com.example.ui.lobby.DuelRoomModal
import com.example.ui.lobby.FraggoLobbyScreen
import com.example.ui.theme.*

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        WindowCompat.getInsetsController(window, window.decorView).apply {
            systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            hide(WindowInsetsCompat.Type.systemBars())
        }
        setContent {
            FraggoTheme {
                FraggoAppRoot()
            }
        }
    }
}

@Composable
private fun FraggoAppRoot(vm: FraggoViewModel = viewModel()) {
    val state by vm.state.collectAsStateWithLifecycle()

    val hasModalOpen = state.showMissions || state.showGiftModal || state.showSettings ||
        state.showGiftsModal || state.showTrophyModal || state.showLotteryModal ||
        state.showFriendsModal || state.showPiggyModal || state.showDuelModal ||
        state.showGameModesModal || state.showHeroInspector != null || state.chestReveal != null

    BackHandler(
        enabled = state.showMatchLoading || state.phase != GamePhase.TITLE ||
            state.navTab != LobbyNavTab.HOME || hasModalOpen
    ) {
        when {
            state.showMatchLoading -> vm.returnToLobby()
            state.chestReveal != null -> vm.closeChestReveal()
            state.showHeroInspector != null -> vm.setShowHeroInspector(null)
            state.showDuelModal -> vm.setShowDuelModal(false)
            state.showGameModesModal -> vm.setShowGameModesModal(false)
            state.showMissions -> vm.setShowMissions(false)
            state.showGiftModal -> vm.setShowGiftModal(false)
            state.showSettings -> vm.setShowSettings(false)
            state.showGiftsModal -> vm.setShowGiftsModal(false)
            state.showTrophyModal -> vm.setShowTrophyModal(false)
            state.showLotteryModal -> vm.setShowLotteryModal(false)
            state.showFriendsModal -> vm.setShowFriendsModal(false)
            state.showPiggyModal -> vm.setShowPiggyModal(false)
            state.phase == GamePhase.PLAYING -> vm.pauseMatch()
            state.phase == GamePhase.PAUSED -> vm.returnToLobby()
            state.phase == GamePhase.VICTORY || state.phase == GamePhase.DEFEAT -> vm.returnToLobby()
            state.navTab != LobbyNavTab.HOME -> vm.setNavTab(LobbyNavTab.HOME)
        }
    }

    Box(modifier = Modifier.fillMaxSize().background(FragNavy)) {
        val activeMatch = state.activeMatch
        when {
            state.showBoot -> {
                BootSplashOverlay(
                    progress = state.bootProgress,
                    secsLeft = state.bootSecsLeft,
                )
            }
            state.showMatchLoading && activeMatch != null -> {
                MatchPrepLoadingOverlay(
                    config = activeMatch,
                    progress = state.matchLoadingProgress,
                    secsLeft = state.matchLoadingSecsLeft,
                )
            }
            state.phase != GamePhase.TITLE && activeMatch != null -> {
                FraggoMatchScreen(
                    state = state,
                    config = activeMatch,
                    vm = vm,
                )
            }
            else -> {
                FraggoLobbyScreen(state = state, vm = vm)
                DuelRoomModal(state = state, vm = vm)
            }
        }
    }
}

@Composable
private fun BootSplashOverlay(progress: Int, secsLeft: Int) {
    val tips = listOf(
        "TIP: Aim for the head to land critical rail hits.",
        "TIP: Use jump pads to seize high ground in the arena.",
        "TIP: Swap heroes mid-match to counter enemy bunkers & cores.",
        "TIP: Time your Ultimate to swing intense 3v3 pushes.",
    )
    val statusText = when {
        progress < 25 -> "INITIALIZING 3D ENGINE..."
        progress < 55 -> "LOADING HERO MODELS & PBR SHADERS..."
        progress < 82 -> "PREPARING SOLARIS ARENA..."
        progress < 98 -> "SYNCING SQUAD DATA..."
        else -> "ENTERING LOBBY..."
    }
    val tipIndex = ((progress / 25) % tips.size).coerceIn(0, tips.lastIndex)

    Box(modifier = Modifier.fillMaxSize().background(FragNavyDeep)) {
        Image(
            painter = painterResource(id = R.drawable.loading_boot_banner),
            contentDescription = "FRAGGO loading banner",
            contentScale = ContentScale.Crop,
            modifier = Modifier.fillMaxSize(),
        )

        // Sleek bottom vignette scrim for Free Fire-style HUD readability
        Box(
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .fillMaxWidth()
                .fillMaxHeight(0.36f)
                .background(
                    Brush.verticalGradient(
                        colors = listOf(Color.Transparent, Color(0xCC060D1F), Color(0xF2040814)),
                    )
                )
        )

        // Top-right ready countdown badge
        Box(
            modifier = Modifier
                .align(Alignment.TopEnd)
                .padding(18.dp)
                .clip(RoundedCornerShape(10.dp))
                .background(Color(0xB807112A))
                .border(1.5.dp, FragSky.copy(alpha = 0.72f), RoundedCornerShape(10.dp))
                .padding(horizontal = 14.dp, vertical = 6.dp),
        ) {
            Text(
                text = "READY IN ${secsLeft}s",
                fontFamily = DisplayFont,
                fontWeight = FontWeight.Black,
                fontSize = 13.sp,
                color = FragAmber,
                letterSpacing = 1.sp,
            )
        }

        // Bottom Free Fire-style progress bar + status + percentage + rotating tip
        Column(
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .fillMaxWidth()
                .padding(horizontal = 42.dp, vertical = 18.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.Bottom,
            ) {
                Text(
                    text = statusText,
                    fontFamily = DisplayFont,
                    fontWeight = FontWeight.Bold,
                    fontSize = 14.sp,
                    color = Color.White,
                    letterSpacing = 1.sp,
                )
                Text(
                    text = "$progress%",
                    fontFamily = DisplayFont,
                    fontWeight = FontWeight.Black,
                    fontStyle = FontStyle.Italic,
                    fontSize = 22.sp,
                    color = FragAmber,
                )
            }

            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(10.dp)
                    .clip(RoundedCornerShape(6.dp))
                    .background(Color(0xD90E1B36))
                    .border(1.dp, FragAmber.copy(alpha = 0.65f), RoundedCornerShape(6.dp)),
            ) {
                Box(
                    modifier = Modifier
                        .fillMaxHeight()
                        .fillMaxWidth((progress / 100f).coerceIn(0.02f, 1f))
                        .background(
                            Brush.horizontalGradient(
                                colors = listOf(Color(0xFFF97316), FragAmber, Color(0xFFFFF3B0)),
                            )
                        ),
                )
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = tips[tipIndex],
                    fontFamily = BodyFont,
                    fontWeight = FontWeight.Medium,
                    fontSize = 12.sp,
                    color = Color(0xFFD6E8FF),
                )
                Text(
                    text = "FRAGGO v2.0",
                    fontFamily = DisplayFont,
                    fontWeight = FontWeight.Bold,
                    fontSize = 11.sp,
                    color = FragSky.copy(alpha = 0.85f),
                    letterSpacing = 1.sp,
                )
            }
        }
    }
}

@Composable
private fun MatchPrepLoadingOverlay(
    config: ActiveMatchConfig,
    progress: Int,
    secsLeft: Int,
) {
    val hero = FraggoData.heroById(config.playerHeroId)
    val statusText = when {
        progress < 35 -> "PREPARING SQUADS..."
        progress < 70 -> "LOADING ARENA GEOMETRY & PBR MATERIALS..."
        progress < 95 -> "SPAWNING ${hero.name}..."
        else -> "DEPLOYING!"
    }

    Box(modifier = Modifier.fillMaxSize().background(Color(0xFF1A0A04))) {
        Image(
            painter = painterResource(id = R.drawable.loading_match_banner),
            contentDescription = "Match preparation banner",
            contentScale = ContentScale.Crop,
            modifier = Modifier.fillMaxSize(),
        )

        // Bottom warm dark scrim
        Box(
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .fillMaxWidth()
                .fillMaxHeight(0.36f)
                .background(
                    Brush.verticalGradient(
                        colors = listOf(Color.Transparent, Color(0xD4140702), Color(0xF50B0301)),
                    )
                )
        )

        // Top-left match info pill
        Column(
            modifier = Modifier
                .align(Alignment.TopStart)
                .padding(18.dp)
                .clip(RoundedCornerShape(12.dp))
                .background(Color(0xCC0A1124))
                .border(1.5.dp, hero.accent, RoundedCornerShape(12.dp))
                .padding(horizontal = 16.dp, vertical = 8.dp),
        ) {
            Text(
                text = config.mode.label.uppercase(),
                fontFamily = DisplayFont,
                fontWeight = FontWeight.Black,
                fontSize = 16.sp,
                color = FragAmber,
                letterSpacing = 1.2.sp,
            )
            Text(
                text = "HERO: ${hero.name} · PREPARING MATCH",
                fontFamily = BodyFont,
                fontWeight = FontWeight.SemiBold,
                fontSize = 12.sp,
                color = Color.White,
            )
        }

        // Top-right bold 5..1 countdown box
        Box(
            modifier = Modifier
                .align(Alignment.TopEnd)
                .padding(18.dp)
                .size(62.dp)
                .clip(RoundedCornerShape(14.dp))
                .background(Color(0xD91A0904))
                .border(2.dp, FragAmber, RoundedCornerShape(14.dp)),
            contentAlignment = Alignment.Center,
        ) {
            Text(
                text = "$secsLeft",
                fontFamily = DisplayFont,
                fontWeight = FontWeight.Black,
                fontStyle = FontStyle.Italic,
                fontSize = 32.sp,
                color = FragAmber,
            )
        }

        // Bottom match loading bar
        Column(
            modifier = Modifier
                .align(Alignment.BottomCenter)
                .fillMaxWidth()
                .padding(horizontal = 42.dp, vertical = 18.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.Bottom,
            ) {
                Text(
                    text = statusText,
                    fontFamily = DisplayFont,
                    fontWeight = FontWeight.Bold,
                    fontSize = 14.sp,
                    color = Color.White,
                    letterSpacing = 1.sp,
                )
                Text(
                    text = "$progress%",
                    fontFamily = DisplayFont,
                    fontWeight = FontWeight.Black,
                    fontStyle = FontStyle.Italic,
                    fontSize = 22.sp,
                    color = FragAmber,
                )
            }

            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(11.dp)
                    .clip(RoundedCornerShape(6.dp))
                    .background(Color(0xD9241106))
                    .border(1.dp, FragAmber.copy(alpha = 0.8f), RoundedCornerShape(6.dp)),
            ) {
                Box(
                    modifier = Modifier
                        .fillMaxHeight()
                        .fillMaxWidth((progress / 100f).coerceIn(0.02f, 1f))
                        .background(
                            Brush.horizontalGradient(
                                colors = listOf(Color(0xFFEF4444), Color(0xFFF97316), FragAmber),
                            )
                        ),
                )
            }

            Text(
                text = "MATCH STARTS IN ${secsLeft}s · GET READY TO DROP IN",
                fontFamily = BodyFont,
                fontWeight = FontWeight.SemiBold,
                fontSize = 12.sp,
                color = Color(0xFFFFF0D4),
            )
        }
    }
}
