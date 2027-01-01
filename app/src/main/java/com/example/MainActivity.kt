package com.example

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.*
import androidx.compose.animation.fadeOut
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

        // Cinematic Animated FRAGGO Boot Splash with smooth fade-out
        androidx.compose.animation.AnimatedVisibility(
            visible = state.showBoot,
            exit = androidx.compose.animation.fadeOut(androidx.compose.animation.core.tween(320)),
        ) {
            BootSplashOverlay(
                progress = state.bootProgress,
                onSkip = { vm.dismissBoot() },
            )
        }
    }
}

@Composable
private fun BootSplashOverlay(progress: Int, onSkip: () -> Unit) {
    val inf = androidx.compose.animation.core.rememberInfiniteTransition(label = "boot")
    val ringRot by inf.animateFloat(
        initialValue = 0f,
        targetValue = 360f,
        animationSpec = androidx.compose.animation.core.infiniteRepeatable(
            androidx.compose.animation.core.tween(4200, easing = androidx.compose.animation.core.LinearEasing),
        ),
        label = "ring_rot",
    )
    val glowPulse by inf.animateFloat(
        initialValue = 0.88f,
        targetValue = 1.08f,
        animationSpec = androidx.compose.animation.core.infiniteRepeatable(
            androidx.compose.animation.core.tween(1100, easing = androidx.compose.animation.core.FastOutSlowInEasing),
            androidx.compose.animation.core.RepeatMode.Reverse,
        ),
        label = "glow_pulse",
    )

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(
                Brush.radialGradient(
                    colors = listOf(Color(0xFF1E40AF), FragNavy, FragNavyDeep),
                )
            )
            .clickable(onClick = onSkip),
        contentAlignment = Alignment.Center,
    ) {
        // Rotating orbital arena ring behind logo
        androidx.compose.foundation.Canvas(modifier = Modifier.size(310.dp)) {
            val r = size.minDimension * 0.44f
            val c = androidx.compose.ui.geometry.Offset(size.width * 0.5f, size.height * 0.5f)
            drawCircle(
                color = FragSky.copy(alpha = 0.16f),
                radius = r * glowPulse,
                center = c,
                style = androidx.compose.ui.graphics.drawscope.Stroke(width = 3f),
            )
            drawArc(
                color = FragAmber.copy(alpha = 0.72f),
                startAngle = ringRot,
                sweepAngle = 72f,
                useCenter = false,
                topLeft = androidx.compose.ui.geometry.Offset(c.x - r, c.y - r),
                size = androidx.compose.ui.geometry.Size(r * 2f, r * 2f),
                style = androidx.compose.ui.graphics.drawscope.Stroke(width = 6f, cap = androidx.compose.ui.graphics.StrokeCap.Round),
            )
            drawArc(
                color = FragSky.copy(alpha = 0.65f),
                startAngle = ringRot + 180f,
                sweepAngle = 60f,
                useCenter = false,
                topLeft = androidx.compose.ui.geometry.Offset(c.x - r, c.y - r),
                size = androidx.compose.ui.geometry.Size(r * 2f, r * 2f),
                style = androidx.compose.ui.graphics.drawscope.Stroke(width = 5f, cap = androidx.compose.ui.graphics.StrokeCap.Round),
            )
        }

        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Box(
                modifier = Modifier
                    .clip(RoundedCornerShape(8.dp))
                    .background(FragOutline.copy(alpha = 0.75f))
                    .border(1.5.dp, FragSky.copy(alpha = 0.6f), RoundedCornerShape(8.dp))
                    .padding(horizontal = 12.dp, vertical = 3.dp),
            ) {
                Text(
                    text = "SEASON 1 · SOLARIS ARENA",
                    fontFamily = DisplayFont,
                    fontWeight = FontWeight.Black,
                    fontSize = 11.sp,
                    color = FragSky,
                    letterSpacing = 2.sp,
                )
            }
            Text(
                text = "FRAGGO",
                fontFamily = DisplayFont,
                fontWeight = FontWeight.Black,
                fontStyle = FontStyle.Italic,
                fontSize = 72.sp,
                color = FragAmber,
                letterSpacing = 3.sp,
            )
            Spacer(Modifier.height(4.dp))
            Box(
                modifier = Modifier
                    .width(256.dp)
                    .height(14.dp)
                    .clip(RoundedCornerShape(8.dp))
                    .background(FragOutline)
                    .border(2.dp, FragSky.copy(alpha = 0.7f), RoundedCornerShape(8.dp)),
            ) {
                Box(
                    modifier = Modifier
                        .fillMaxHeight()
                        .fillMaxWidth((progress / 100f).coerceIn(0.05f, 1f))
                        .background(Brush.horizontalGradient(listOf(FragSky, FragCyan, FragAmber))),
                )
            }
            Text(
                text = "DEPLOYING 3D SQUAD... $progress%",
                fontFamily = DisplayFont,
                fontWeight = FontWeight.Bold,
                fontSize = 12.sp,
                color = Color(0xFFCBD5E1),
                letterSpacing = 1.sp,
            )
            Spacer(Modifier.height(8.dp))
            Text(
                text = "TIP: Switch heroes mid-fight to outplay enemy bunkers & cores",
                fontFamily = BodyFont,
                fontWeight = FontWeight.Medium,
                fontSize = 11.sp,
                color = FragSky.copy(alpha = 0.8f),
            )
        }
    }
}

