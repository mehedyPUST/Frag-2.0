package com.example

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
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
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.example.data.GamePhase
import com.example.data.LobbyNavTab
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

    // Back navigation handler
    val hasModalOpen = state.showMissions || state.showGiftModal || state.showSettings ||
        state.showGiftsModal || state.showTrophyModal || state.showLotteryModal ||
        state.showFriendsModal || state.showPiggyModal || state.showDuelModal ||
        state.showHeroInspector != null || state.chestReveal != null

    BackHandler(enabled = state.phase != GamePhase.TITLE || state.navTab != LobbyNavTab.HOME || hasModalOpen) {
        when {
            state.chestReveal != null -> vm.closeChestReveal()
            state.showHeroInspector != null -> vm.setShowHeroInspector(null)
            state.showDuelModal -> vm.setShowDuelModal(false)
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
        if (state.phase != GamePhase.TITLE && activeMatch != null) {
            FraggoMatchScreen(
                state = state,
                config = activeMatch,
                vm = vm,
            )
        } else {
            FraggoLobbyScreen(state = state, vm = vm)
            DuelRoomModal(state = state, vm = vm)
        }

        // Sleek FRAGGO Boot Splash
        if (state.showBoot) {
            BootSplashOverlay(
                progress = state.bootProgress,
                onSkip = { vm.dismissBoot() },
            )
        }
    }
}

@Composable
private fun BootSplashOverlay(progress: Int, onSkip: () -> Unit) {
    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(
                Brush.radialGradient(
                    colors = listOf(Color(0xFF1D4ED8), FragNavy, FragNavyDeep),
                )
            )
            .clickable(onClick = onSkip),
        contentAlignment = Alignment.Center,
    ) {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Text(
                text = "FRAGGO",
                fontFamily = DisplayFont,
                fontWeight = FontWeight.Black,
                fontStyle = FontStyle.Italic,
                fontSize = 68.sp,
                color = FragAmber,
                letterSpacing = 2.sp,
            )
            Text(
                text = "SOLARIS ARENA HERO SHOOTER",
                fontFamily = DisplayFont,
                fontWeight = FontWeight.Bold,
                fontSize = 14.sp,
                color = FragSky,
                letterSpacing = 2.sp,
            )
            Spacer(Modifier.height(6.dp))
            Box(
                modifier = Modifier
                    .width(240.dp)
                    .height(14.dp)
                    .clip(RoundedCornerShape(8.dp))
                    .background(FragOutline)
                    .border(2.dp, FragSky.copy(alpha = 0.6f), RoundedCornerShape(8.dp)),
            ) {
                Box(
                    modifier = Modifier
                        .fillMaxHeight()
                        .fillMaxWidth((progress / 100f).coerceIn(0.05f, 1f))
                        .background(Brush.horizontalGradient(listOf(FragSky, FragAmber))),
                )
            }
            Text(
                text = "LOADING ARENA... $progress%",
                fontFamily = DisplayFont,
                fontWeight = FontWeight.Bold,
                fontSize = 12.sp,
                color = Color(0xFFCBD5E1),
            )
        }
    }
}
