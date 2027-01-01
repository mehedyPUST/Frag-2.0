package com.example

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.lifecycle.viewmodel.compose.viewModel
import com.example.data.GamePhase
import com.example.data.LobbyNavTab
import com.example.ui.FraggoViewModel
import com.example.ui.components.FirstLoadSplashOverlay
import com.example.ui.components.PreMatchLoadingOverlay
import com.example.ui.game.FraggoMatchScreen
import com.example.ui.lobby.DuelRoomModal
import com.example.ui.lobby.FraggoLobbyScreen
import com.example.ui.theme.FragNavy
import com.example.ui.theme.FraggoTheme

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

    BackHandler(enabled = state.isMatchLoading || state.phase != GamePhase.TITLE || state.navTab != LobbyNavTab.HOME || hasModalOpen) {
        when {
            state.isMatchLoading -> vm.cancelMatchLoading()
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

        // 4-second Free Fire OB43+-style pre-match loading screen (3rd photo)
        AnimatedVisibility(
            visible = state.isMatchLoading && state.pendingMatchConfig != null,
            enter = fadeIn(tween(180)),
            exit = fadeOut(tween(260)),
        ) {
            state.pendingMatchConfig?.let { pendingCfg ->
                PreMatchLoadingOverlay(
                    config = pendingCfg,
                    profile = state.profile,
                    progress = state.matchLoadProgress,
                    onCancel = { vm.cancelMatchLoading() },
                )
            }
        }

        // Initial Free Fire OB43+-style boot splash screen (2nd photo)
        AnimatedVisibility(
            visible = state.showBoot,
            exit = fadeOut(tween(320)),
        ) {
            FirstLoadSplashOverlay(
                progress = state.bootProgress,
                onSkip = { vm.dismissBoot() },
            )
        }
    }
}
