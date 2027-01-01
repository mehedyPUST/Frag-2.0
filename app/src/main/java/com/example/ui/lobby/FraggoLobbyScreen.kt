package com.example.ui.lobby

import androidx.compose.animation.*
import androidx.compose.animation.core.*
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
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.*
import com.example.ui.FraggoUiState
import com.example.ui.FraggoViewModel
import com.example.ui.components.*
import com.example.ui.theme.*

private val FragHardShadow = Color(0xFF071022)
private val FragPlayStroke = Color(0xFF4D2A00)

private fun formatCountdown(sec: Long): String {
    val s = sec.coerceAtLeast(0L)
    val m = s / 60L
    val r = s % 60L
    return "$m:${r.toString().padStart(2, '0')}"
}

@Composable
fun FraggoLobbyScreen(
    state: FraggoUiState,
    vm: FraggoViewModel,
    modifier: Modifier = Modifier,
) {
    val activeHero = FraggoData.heroById(state.lobby.selectedHeroId)
    val titanHero = FraggoData.heroById("titan")
    val playerLevel = 1 + state.profile.trophies / 55 + state.profile.wins / 2
    val xpValue = (state.profile.totalElims * 180 + state.profile.trophies * 15 + state.profile.matches * 90) % 1000
    val arena = FraggoData.getArenaForTrophies(state.profile.trophies)
    val today = vm.todayKey()
    val freeReady = state.lobby.freeChestClaimedDate != today || state.profile.dailyClaimedDate != today
    val freeLottery = state.lobby.lotteryFreeUsedDate != today
    val readyMissions = FraggoData.DAILY_MISSIONS.count { it.currentValue(state.profile) >= it.goal && it.id !in state.lobby.claimedMissions }
    val readySeason = FraggoData.SEASON_PASS_TIERS.count { state.lobby.seasonXp >= it.xpRequired && it.id !in state.lobby.claimedSeasonTiers }
    val readyGifts = FraggoData.GIFTS_HUNT_TIERS.count { state.lobby.gifts >= it.giftsRequired && it.id !in state.lobby.claimedGiftsTiers }
    val readyTrophy = FraggoData.TROPHY_ROAD.count { state.profile.trophies >= it.trophies && it.id !in state.lobby.claimedTrophyTiers }
    val clubChestReady = state.lobby.clubChestProgress >= state.lobby.clubChestMax && !state.lobby.clubChestClaimed
    val piggyGems = ((20 + state.profile.matches * 15 + state.profile.wins * 20).coerceAtMost(120) - state.lobby.piggyClaimedCount).coerceAtLeast(0)
    val anyUnlocking = state.lobby.chestSlots.any { it != null && it.unlockEndsAtMs != null && it.unlockEndsAtMs > state.nowMs }

    Box(modifier = modifier.fillMaxSize()) {
        // Live GPU 3D Solaris Hangar & Squad Pedestal
        LobbyStageBackdrop(
            selectedHeroId = state.lobby.selectedHeroId,
            battleDeck = state.lobby.battleDeck,
            profile = state.profile,
            showSquad = state.navTab == LobbyNavTab.HOME,
            dimmed = state.navTab != LobbyNavTab.HOME,
            onSelectHero = { vm.selectHero(it) },
            onInspectHero = { vm.setShowHeroInspector(it) },
        )

        Column(
            modifier = Modifier
                .fillMaxSize()
                .windowInsetsPadding(WindowInsets.safeDrawing)
                .padding(horizontal = 8.dp, vertical = 4.dp),
            verticalArrangement = Arrangement.SpaceBetween,
        ) {
            // ==================== TOP BAR (REFERENCE COMMIT LAYOUT) ====================
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                // TOP-LEFT: Green-backed Avatar + Name + Blue Level + X/50 XP Bar + White Friends Bubble
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(5.dp)) {
                    Row(
                        modifier = Modifier
                            .heightIn(min = 48.dp)
                            .testTag("profile_button")
                            .clickable { vm.setNavTab(LobbyNavTab.PROFILE) },
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        Box(
                            modifier = Modifier
                                .size(40.dp)
                                .offset(y = 0.dp)
                                .clip(RoundedCornerShape(9.dp))
                                .background(Color(0xFF059669))
                                .border(2.5.dp, FragOutline, RoundedCornerShape(9.dp)),
                        ) {
                            Image(
                                painter = painterResource(activeHero.portraitRes),
                                contentDescription = activeHero.name,
                                contentScale = ContentScale.Crop,
                                alignment = Alignment.TopCenter,
                                modifier = Modifier.fillMaxSize(),
                            )
                        }
                        Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                            OutlinedFragText(
                                text = state.lobby.playerName,
                                fontSize = 14.sp,
                                strokeWidthPx = 4f,
                                letterSpacing = 0.3.sp,
                            )
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(3.dp)) {
                                Box(
                                    modifier = Modifier
                                        .size(width = 19.dp, height = 18.dp)
                                        .clip(RoundedCornerShape(5.dp))
                                        .background(Brush.verticalGradient(listOf(Color(0xFF7DD3FC), Color(0xFF2563EB))))
                                        .border(1.8.dp, FragOutline, RoundedCornerShape(5.dp)),
                                    contentAlignment = Alignment.Center,
                                ) {
                                    Text(
                                        text = "$playerLevel",
                                        fontFamily = DisplayFont,
                                        fontWeight = FontWeight.Black,
                                        fontSize = 10.sp,
                                        color = Color.White,
                                    )
                                }
                                Box(
                                    modifier = Modifier
                                        .width(62.dp)
                                        .height(15.dp)
                                        .clip(RoundedCornerShape(5.dp))
                                        .background(FragOutline)
                                        .border(1.8.dp, FragOutline, RoundedCornerShape(5.dp)),
                                ) {
                                    Box(
                                        modifier = Modifier
                                            .fillMaxHeight()
                                            .fillMaxWidth((xpValue / 1000f).coerceIn(0.18f, 1f))
                                            .background(Brush.horizontalGradient(listOf(FragSky, Color(0xFF3B82F6)))),
                                    )
                                    OutlinedFragText(
                                        text = "${xpValue / 20}/50",
                                        fontSize = 9.sp,
                                        strokeWidthPx = 3f,
                                        modifier = Modifier.align(Alignment.Center),
                                    )
                                }
                            }
                        }
                    }
                    // White rounded-square Friends speech-bubble button
                    IconButton(
                        onClick = { vm.setShowFriendsModal(true) },
                        modifier = Modifier.testTag("friends_top_button"),
                    ) {
                        Box(
                            modifier = Modifier
                                .size(34.dp)
                                .shadow(3.dp, RoundedCornerShape(9.dp), ambientColor = FragHardShadow)
                                .clip(RoundedCornerShape(9.dp))
                                .background(Brush.verticalGradient(listOf(Color.White, Color(0xFFE2E8F0))))
                                .border(2.5.dp, FragOutline, RoundedCornerShape(9.dp)),
                            contentAlignment = Alignment.Center,
                        ) {
                            Icon(Icons.Filled.Forum, contentDescription = "Friends", tint = Color(0xFF0284C7), modifier = Modifier.size(19.dp))
                        }
                    }
                }

                // TOP-CENTER: ARENA Tile + 5-Segment REWARDS Bar + Hanging Card + 1-2-3 Podium + Event Target
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Box(contentAlignment = Alignment.Center) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            // ARENA hexagon/rounded tile
                            Column(
                                modifier = Modifier
                                    .heightIn(min = 42.dp)
                                    .clip(RoundedCornerShape(10.dp))
                                    .background(Brush.verticalGradient(listOf(Color(0xFF1E3A8A), Color(0xFF0A193F))))
                                    .border(2.5.dp, FragOutline, RoundedCornerShape(10.dp))
                                    .clickable { vm.setShowTrophyModal(true) }
                                    .padding(horizontal = 8.dp, vertical = 2.dp),
                                horizontalAlignment = Alignment.CenterHorizontally,
                                verticalArrangement = Arrangement.Center,
                            ) {
                                Text("ARENA", fontFamily = DisplayFont, fontWeight = FontWeight.ExtraBold, fontSize = 8.sp, color = Color(0xFFBAE6FD), lineHeight = 8.sp)
                                Text("${arena.second}", fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 18.sp, color = Color.White, lineHeight = 18.sp)
                            }
                            // Connected 5-segment REWARDS bar
                            Box(
                                modifier = Modifier
                                    .offset(x = (-4).dp)
                                    .width(126.dp)
                                    .height(34.dp)
                                    .clip(RoundedCornerShape(4.dp))
                                    .background(Color(0xFF0B2352))
                                    .border(2.5.dp, FragOutline, RoundedCornerShape(4.dp))
                                    .testTag("rewards_track_button")
                                    .clickable { vm.setShowTrophyModal(true) }
                                    .padding(start = 8.dp, end = 8.dp, top = 2.dp, bottom = 3.dp),
                            ) {
                                Column(
                                    modifier = Modifier.fillMaxSize(),
                                    horizontalAlignment = Alignment.CenterHorizontally,
                                    verticalArrangement = Arrangement.SpaceBetween,
                                ) {
                                    OutlinedFragText(
                                        text = "REWARDS",
                                        fontSize = 14.sp,
                                        color = Color(0xFFFDE047),
                                        strokeWidthPx = 4f,
                                        fontStyle = FontStyle.Italic,
                                    )
                                    val pct = (state.profile.trophies.toFloat() / arena.third.coerceAtLeast(1) * 100f).coerceIn(0f, 100f)
                                    Row(
                                        modifier = Modifier.fillMaxWidth().height(7.dp),
                                        horizontalArrangement = Arrangement.spacedBy(2.dp),
                                    ) {
                                        for (seg in 0 until 5) {
                                            val filled = pct >= (seg + 1) * 18f
                                            Box(
                                                modifier = Modifier
                                                    .weight(1f)
                                                    .fillMaxHeight()
                                                    .clip(RoundedCornerShape(2.dp))
                                                    .background(
                                                        if (filled) Brush.verticalGradient(listOf(Color(0xFF7DD3FC), Color(0xFF3B82F6)))
                                                        else Brush.verticalGradient(listOf(Color(0xFF071636), Color(0xFF071636)))
                                                    )
                                                    .border(1.dp, FragOutline, RoundedCornerShape(2.dp)),
                                            )
                                        }
                                    }
                                }
                                if (readyTrophy > 0) {
                                    Box(
                                        modifier = Modifier
                                            .align(Alignment.TopEnd)
                                            .size(14.dp)
                                            .clip(CircleShape)
                                            .background(FragCrimson)
                                            .border(1.dp, FragOutline, CircleShape),
                                        contentAlignment = Alignment.Center,
                                    ) {
                                        Text("$readyTrophy", fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 8.sp, color = Color.White)
                                    }
                                }
                            }
                            // 1-2-3 Leaderboard Podium button (Club)
                            Box(
                                modifier = Modifier
                                    .offset(x = (-8).dp)
                                    .size(width = 38.dp, height = 38.dp)
                                    .clip(RoundedCornerShape(10.dp))
                                    .background(Brush.verticalGradient(listOf(Color(0xFF7DD3FC), Color(0xFF2563EB))))
                                    .border(2.5.dp, FragOutline, RoundedCornerShape(10.dp))
                                    .testTag("podium_club_button")
                                    .clickable { vm.setNavTab(LobbyNavTab.CLUB) },
                                contentAlignment = Alignment.Center,
                            ) {
                                PodiumGraphic(size = 24.dp)
                            }
                        }
                    }

                    // Circular Target Event badge next to Podium
                    Box(
                        modifier = Modifier
                            .minimumInteractiveComponentSize()
                            .clickable { vm.setShowGiftsModal(true) },
                        contentAlignment = Alignment.Center,
                    ) {
                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                            Box(
                                modifier = Modifier
                                    .size(30.dp)
                                    .clip(CircleShape)
                                    .background(Brush.verticalGradient(listOf(FragSky, Color(0xFF1D4ED8))))
                                    .border(2.dp, FragOutline, CircleShape),
                                contentAlignment = Alignment.Center,
                            ) {
                                TargetBadgeGraphic(size = 21.dp)
                            }
                            Box(
                                modifier = Modifier
                                    .offset(y = (-4).dp)
                                    .clip(RoundedCornerShape(4.dp))
                                    .background(FragOutline)
                                    .padding(horizontal = 3.dp, vertical = 0.5.dp),
                            ) {
                                Text("3d 5h", fontFamily = DisplayFont, fontWeight = FontWeight.ExtraBold, fontSize = 7.sp, color = Color.White)
                            }
                        }
                    }
                }

                // TOP-RIGHT: Green + · Gold Coins Pill · Purple Gems Pill · White Settings Gear
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                    Box(
                        modifier = Modifier
                            .minimumInteractiveComponentSize()
                            .size(26.dp)
                            .clip(RoundedCornerShape(7.dp))
                            .background(Brush.verticalGradient(listOf(Color(0xFFBEF264), FragGreen)))
                            .border(2.dp, FragOutline, RoundedCornerShape(7.dp))
                            .clickable { vm.setNavTab(LobbyNavTab.SHOP) },
                        contentAlignment = Alignment.Center,
                    ) {
                        Text("+", fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 18.sp, color = FragOutline, lineHeight = 18.sp)
                    }
                    CompactCurrencyPill(
                        amount = state.profile.coins,
                        textColor = Color(0xFFFDE047),
                        iconTint = FragAmber,
                        icon = Icons.Filled.MonetizationOn,
                        onClick = { vm.setNavTab(LobbyNavTab.SHOP) },
                    )
                    CompactCurrencyPill(
                        amount = state.profile.gems,
                        textColor = Color(0xFFF5D0FE),
                        iconTint = FragFuchsia,
                        icon = Icons.Filled.Diamond,
                        onClick = { vm.setNavTab(LobbyNavTab.SHOP) },
                    )
                    IconButton(
                        onClick = { vm.setShowSettings(true) },
                        modifier = Modifier.testTag("settings_button"),
                    ) {
                        Icon(Icons.Filled.Settings, contentDescription = "Settings", tint = Color.White, modifier = Modifier.size(24.dp))
                    }
                }
            }

            // ==================== CENTER AREA ====================
            Box(
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth(),
            ) {
                AnimatedContent(
                    targetState = state.navTab,
                    transitionSpec = {
                        (fadeIn(tween(170)) + scaleIn(initialScale = 0.96f, animationSpec = tween(170))) togetherWith
                            (fadeOut(tween(110)) + scaleOut(targetScale = 0.98f, animationSpec = tween(110)))
                    },
                    label = "lobby_tab",
                ) { tab ->
                    Box(modifier = Modifier.fillMaxSize()) {
                        when (tab) {
                            LobbyNavTab.HOME -> {
                                // LEFT VERTICAL NAV STACK (Exact 6 rows matching commit 76483f68!)
                                Column(
                                    modifier = Modifier
                                        .align(Alignment.CenterStart)
                                        .padding(vertical = 1.dp),
                                    verticalArrangement = Arrangement.spacedBy(2.dp),
                                ) {
                                    // 1. Events Medal Button + Featured Event Card
                                    Row(horizontalArrangement = Arrangement.spacedBy(4.dp), verticalAlignment = Alignment.CenterVertically) {
                                        Box(
                                            modifier = Modifier
                                                .size(width = 44.dp, height = 36.dp)
                                                .testTag("events_nav_button"),
                                            contentAlignment = Alignment.Center,
                                        ) {
                                            Box(
                                                modifier = Modifier
                                                    .fillMaxSize()
                                                    .shadow(3.dp, RoundedCornerShape(10.dp), ambientColor = FragHardShadow)
                                                    .clip(RoundedCornerShape(10.dp))
                                                    .background(Brush.verticalGradient(listOf(Color(0xFFFDE047), FragAmber, FragOrangeDeep)))
                                                    .border(2.5.dp, FragOutline, RoundedCornerShape(10.dp))
                                                    .clickable { vm.setNavTab(LobbyNavTab.EVENTS) },
                                                contentAlignment = Alignment.Center,
                                            ) {
                                                Icon(Icons.Filled.MilitaryTech, contentDescription = "Events", tint = Color.White, modifier = Modifier.size(22.dp))
                                            }
                                            PulsingBadge("NEW", FragCrimson, modifier = Modifier.align(Alignment.TopEnd).offset(x = 4.dp, y = (-4).dp))
                                        }
                                        // Featured Event Banner Card (3d 23h + Titan Portrait)
                                        Row(
                                            modifier = Modifier
                                                .height(36.dp)
                                                .width(78.dp)
                                                .shadow(3.dp, RoundedCornerShape(10.dp), ambientColor = FragHardShadow)
                                                .clip(RoundedCornerShape(10.dp))
                                                .background(Brush.horizontalGradient(listOf(Color(0xFFB45309), Color(0xFFF59E0B), Color(0xFFFDE047))))
                                                .border(2.5.dp, FragOutline, RoundedCornerShape(10.dp))
                                                .clickable { vm.setShowGiftsModal(true) }
                                                .padding(start = 5.dp, end = 2.dp, top = 2.dp, bottom = 2.dp),
                                            verticalAlignment = Alignment.CenterVertically,
                                            horizontalArrangement = Arrangement.SpaceBetween,
                                        ) {
                                            OutlinedFragText(text = "3d 23h", fontSize = 9.sp, strokeWidthPx = 3f)
                                            Image(
                                                painter = painterResource(titanHero.portraitRes),
                                                contentDescription = "Featured Event",
                                                contentScale = ContentScale.Crop,
                                                alignment = Alignment.TopCenter,
                                                modifier = Modifier
                                                    .size(28.dp)
                                                    .clip(RoundedCornerShape(6.dp))
                                                    .border(1.dp, FragOutline.copy(alpha = 0.5f), RoundedCornerShape(6.dp)),
                                            )
                                        }
                                    }

                                    // 2. SHOP
                                    RefNavButton(
                                        label = "SHOP",
                                        icon = Icons.Filled.ShoppingBag,
                                        iconTint = Color(0xFFFDE047),
                                        gradient = Brush.verticalGradient(listOf(Color(0xFFFEF08A), FragAmber, FragOrangeDeep)),
                                        badge = if (freeReady) "FREE" else null,
                                        badgeColor = FragGreen,
                                        onClick = { vm.setNavTab(LobbyNavTab.SHOP) },
                                    )
                                    // 3. LOTTERY
                                    RefNavButton(
                                        label = "LOTTERY",
                                        icon = Icons.Filled.Casino,
                                        iconTint = Color(0xFFEA580C),
                                        gradient = Brush.verticalGradient(listOf(Color.White, Color(0xFFFFFBEB), Color(0xFFFDE68A))),
                                        badge = if (freeLottery) "1" else null,
                                        badgeColor = FragCrimson,
                                        onClick = { vm.setShowLotteryModal(true) },
                                    )
                                    // 4. DECK
                                    RefNavButton(
                                        label = "DECK",
                                        icon = Icons.Filled.Style,
                                        iconTint = Color.White,
                                        gradient = Brush.verticalGradient(listOf(Color(0xFF38BDF8), Color(0xFF0284C7), Color(0xFF1D4ED8))),
                                        onClick = { vm.setNavTab(LobbyNavTab.DECK) },
                                    )
                                    // 5. CLUB
                                    RefNavButton(
                                        label = "CLUB",
                                        icon = Icons.Filled.Shield,
                                        iconTint = Color(0xFFFDE047),
                                        gradient = Brush.verticalGradient(listOf(Color(0xFF38BDF8), Color(0xFF0284C7), Color(0xFF1D4ED8))),
                                        badge = if (clubChestReady) "!" else null,
                                        badgeColor = FragCrimson,
                                        onClick = { vm.setNavTab(LobbyNavTab.CLUB) },
                                    )
                                    // 6. FRIENDS (matching commit left stack!)
                                    RefNavButton(
                                        label = "FRIENDS",
                                        icon = Icons.Filled.Groups,
                                        iconTint = Color(0xFFBAE6FD),
                                        gradient = Brush.verticalGradient(listOf(Color(0xFF38BDF8), Color(0xFF0284C7), Color(0xFF1D4ED8))),
                                        onClick = { vm.setShowFriendsModal(true) },
                                    )
                                }

                                // RIGHT FLOATING SIDE ICONS (Target Event · Piggy Bank · Heroes)
                                Column(
                                    modifier = Modifier
                                        .align(Alignment.CenterEnd)
                                        .padding(end = 4.dp),
                                    horizontalAlignment = Alignment.CenterHorizontally,
                                    verticalArrangement = Arrangement.spacedBy(8.dp),
                                ) {
                                    // FRAG Target Event
                                    Box(
                                        modifier = Modifier
                                            .minimumInteractiveComponentSize()
                                            .clickable { vm.setShowGiftsModal(true) },
                                        contentAlignment = Alignment.Center,
                                    ) {
                                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                            OutlinedFragText(text = "FRAG", fontSize = 11.sp, fontStyle = FontStyle.Italic, strokeWidthPx = 4f)
                                            TargetBadgeGraphic(size = 32.dp, modifier = Modifier.offset(y = (-3).dp))
                                            Box(
                                                modifier = Modifier
                                                    .offset(y = (-6).dp)
                                                    .clip(RoundedCornerShape(4.dp))
                                                    .background(FragOutline)
                                                    .padding(horizontal = 5.dp, vertical = 1.dp),
                                            ) {
                                                Text("3d 23h left", fontFamily = DisplayFont, fontWeight = FontWeight.ExtraBold, fontSize = 8.sp, color = Color.White)
                                            }
                                        }
                                        if (readyGifts > 0) {
                                            PulsingBadge("$readyGifts", FragEmerald, modifier = Modifier.align(Alignment.TopEnd))
                                        }
                                    }

                                    // Piggy Gem Bank
                                    Box(
                                        modifier = Modifier
                                            .minimumInteractiveComponentSize()
                                            .clickable { vm.setShowPiggyModal(true) },
                                        contentAlignment = Alignment.Center,
                                    ) {
                                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                            PiggyBankGraphic(size = 38.dp)
                                            if (piggyGems > 0) {
                                                Box(
                                                    modifier = Modifier
                                                        .offset(y = (-5).dp)
                                                        .clip(RoundedCornerShape(5.dp))
                                                        .background(Color(0xFFC026D3))
                                                        .border(1.5.dp, FragOutline, RoundedCornerShape(5.dp))
                                                        .padding(horizontal = 5.dp, vertical = 0.5.dp),
                                                ) {
                                                    Text("+$piggyGems", fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 9.sp, color = Color.White)
                                                }
                                            }
                                        }
                                    }

                                    // Heroes 3D Roster pill
                                    Column(
                                        modifier = Modifier
                                            .minimumInteractiveComponentSize()
                                            .clip(RoundedCornerShape(10.dp))
                                            .background(FragOutline.copy(alpha = 0.88f))
                                            .border(2.dp, FragSky.copy(alpha = 0.65f), RoundedCornerShape(10.dp))
                                            .testTag("heroes_nav_button")
                                            .clickable { vm.setNavTab(LobbyNavTab.HEROES) }
                                            .padding(horizontal = 8.dp, vertical = 4.dp),
                                        horizontalAlignment = Alignment.CenterHorizontally,
                                    ) {
                                        Icon(Icons.Filled.AutoAwesome, contentDescription = "Heroes", tint = FragAmber, modifier = Modifier.size(16.dp))
                                        Text("HEROES", fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 8.sp, color = Color.White)
                                    }
                                }

                                // Subtle Hero Cycle Arrows framing the 3D lead pedestal
                                Row(
                                    modifier = Modifier
                                        .align(Alignment.BottomCenter)
                                        .padding(bottom = 12.dp)
                                        .widthIn(max = 280.dp)
                                        .fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                ) {
                                    IconButton(
                                        onClick = { vm.cycleHero(-1) },
                                        modifier = Modifier
                                            .clip(CircleShape)
                                            .background(FragOutline.copy(alpha = 0.60f))
                                            .border(1.5.dp, FragSky.copy(alpha = 0.55f), CircleShape),
                                    ) {
                                        Icon(Icons.Filled.ChevronLeft, contentDescription = "Previous Hero", tint = Color.White)
                                    }
                                    IconButton(
                                        onClick = { vm.cycleHero(1) },
                                        modifier = Modifier
                                            .clip(CircleShape)
                                            .background(FragOutline.copy(alpha = 0.60f))
                                            .border(1.5.dp, FragSky.copy(alpha = 0.55f), CircleShape),
                                    ) {
                                        Icon(Icons.Filled.ChevronRight, contentDescription = "Next Hero", tint = Color.White)
                                    }
                                }
                            }

                            LobbyNavTab.SHOP -> ShopPanel(state, vm) { vm.setNavTab(LobbyNavTab.HOME) }
                            LobbyNavTab.DECK -> DeckPanel(state, vm) { vm.setNavTab(LobbyNavTab.HOME) }
                            LobbyNavTab.HEROES -> HeroesPanel(state, vm) { vm.setNavTab(LobbyNavTab.HOME) }
                            LobbyNavTab.EVENTS -> EventsPanel(state, vm) { vm.setNavTab(LobbyNavTab.HOME) }
                            LobbyNavTab.CLUB -> ClubPanel(state, vm) { vm.setNavTab(LobbyNavTab.HOME) }
                            LobbyNavTab.PROFILE -> ProfilePanel(state, vm) { vm.setNavTab(LobbyNavTab.HOME) }
                        }
                    }
                }
            }

            // ==================== BOTTOM BAR (HOME — EXACT REFERENCE COMMIT) ====================
            if (state.navTab == LobbyNavTab.HOME) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.Bottom,
                ) {
                    // BOTTOM-LEFT: Sky-Blue FRAG PASS card with tilted overhanging yellow FRAG / PASS tag
                    Box(
                        modifier = Modifier
                            .width(154.dp)
                            .height(62.dp)
                            .testTag("frag_pass_button")
                            .clickable { vm.setShowMissions(true, "pass") },
                    ) {
                        Box(
                            modifier = Modifier
                                .fillMaxWidth()
                                .height(54.dp)
                                .align(Alignment.BottomStart)
                                .shadow(5.dp, RoundedCornerShape(14.dp), ambientColor = FragHardShadow)
                                .clip(RoundedCornerShape(14.dp))
                                .background(Brush.linearGradient(listOf(Color(0xFFE0F2FE), Color(0xFFBAE6FD), Color(0xFF38BDF8))))
                                .border(3.dp, FragOutline, RoundedCornerShape(14.dp))
                                .padding(horizontal = 7.dp, vertical = 5.dp),
                        ) {
                            // Top-right Gem + Coin mini icons
                            Row(
                                modifier = Modifier.align(Alignment.TopEnd),
                                horizontalArrangement = Arrangement.spacedBy(2.dp),
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Icon(Icons.Filled.Diamond, contentDescription = null, tint = Color(0xFFC026D3), modifier = Modifier.size(16.dp))
                                Icon(Icons.Filled.MonetizationOn, contentDescription = null, tint = FragAmberWarm, modifier = Modifier.size(16.dp))
                            }
                            // Bottom XP bar + square tier number box
                            Row(
                                modifier = Modifier.align(Alignment.BottomCenter).fillMaxWidth(),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(4.dp),
                            ) {
                                Box(
                                    modifier = Modifier
                                        .weight(1f)
                                        .height(16.dp)
                                        .clip(RoundedCornerShape(5.dp))
                                        .background(FragOutline)
                                        .border(1.5.dp, FragOutline, RoundedCornerShape(5.dp)),
                                ) {
                                    Box(
                                        modifier = Modifier
                                            .fillMaxHeight()
                                            .fillMaxWidth(((state.lobby.seasonXp % 250) / 250f).coerceIn(0.15f, 1f))
                                            .background(Brush.horizontalGradient(listOf(Color(0xFF38BDF8), Color(0xFF67E8F9)))),
                                    )
                                    OutlinedFragText(
                                        text = "XP",
                                        fontSize = 9.sp,
                                        strokeWidthPx = 3f,
                                        modifier = Modifier.align(Alignment.CenterStart).padding(start = 5.dp),
                                    )
                                }
                                Box(
                                    modifier = Modifier
                                        .size(20.dp)
                                        .clip(RoundedCornerShape(5.dp))
                                        .background(FragOutline)
                                        .border(1.5.dp, Color(0xFF64748B), RoundedCornerShape(5.dp)),
                                    contentAlignment = Alignment.Center,
                                ) {
                                    Text(
                                        text = "${1 + state.lobby.seasonXp / 250}",
                                        fontFamily = DisplayFont,
                                        fontWeight = FontWeight.Black,
                                        fontSize = 11.sp,
                                        color = Color.White,
                                    )
                                }
                            }
                        }
                        // Tilted overhanging yellow FRAG / PASS badge
                        Column(
                            modifier = Modifier
                                .align(Alignment.TopStart)
                                .offset(x = 2.dp, y = (-2).dp)
                                .rotate(-4f)
                                .shadow(2.dp, RoundedCornerShape(6.dp), ambientColor = FragHardShadow)
                                .clip(RoundedCornerShape(6.dp))
                                .background(Brush.verticalGradient(listOf(Color(0xFFFEF08A), FragAmberWarm)))
                                .border(2.dp, FragOutline, RoundedCornerShape(6.dp))
                                .padding(horizontal = 6.dp, vertical = 1.dp),
                            horizontalAlignment = Alignment.CenterHorizontally,
                        ) {
                            Text("FRAG", fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontStyle = FontStyle.Italic, fontSize = 10.sp, color = FragOutline, lineHeight = 9.sp)
                            Text("PASS", fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontStyle = FontStyle.Italic, fontSize = 9.sp, color = FragOutline, lineHeight = 8.sp)
                        }
                        if (readyMissions + readySeason > 0) {
                            PulsingBadge(
                                text = "${readyMissions + readySeason}",
                                color = FragCrimson,
                                modifier = Modifier.align(Alignment.TopEnd).offset(x = 3.dp, y = 2.dp),
                            )
                        }
                    }

                    // BOTTOM-CENTER: 4 Floating Purple Arena Chests + Dark Locked Silhouettes
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                        verticalAlignment = Alignment.Bottom,
                        modifier = Modifier.padding(bottom = 1.dp),
                    ) {
                        state.lobby.chestSlots.forEachIndexed { i, slot ->
                            if (slot == null) {
                                Box(
                                    modifier = Modifier.width(50.dp).height(50.dp),
                                    contentAlignment = Alignment.BottomCenter,
                                ) {
                                    LockedChestSilhouetteGraphic(width = 44.dp, height = 36.dp)
                                }
                            } else {
                                val endsAt = slot.unlockEndsAtMs
                                val isReady = endsAt != null && endsAt <= state.nowMs
                                val isUnlocking = endsAt != null && endsAt > state.nowMs
                                val secsLeft = if (isUnlocking && endsAt != null) (endsAt - state.nowMs) / 1000L else 0L
                                val topLabel = when {
                                    isReady -> "OPEN!"
                                    isUnlocking -> formatCountdown(secsLeft)
                                    else -> "${(slot.unlockDurationSec / 60f).toInt().coerceAtLeast(1)}m"
                                }
                                val botLabel = if (isReady) "READY" else "ARENA ${arena.second}"
                                Column(
                                    modifier = Modifier
                                        .width(58.dp)
                                        .minimumInteractiveComponentSize()
                                        .clickable {
                                            when {
                                                isReady -> vm.openReadyChest(i)
                                                isUnlocking -> vm.gemOpenChest(i)
                                                !anyUnlocking -> vm.startChestUnlock(i)
                                                else -> vm.gemOpenChest(i)
                                            }
                                        },
                                    horizontalAlignment = Alignment.CenterHorizontally,
                                    verticalArrangement = Arrangement.Bottom,
                                ) {
                                    OutlinedFragText(
                                        text = topLabel,
                                        fontSize = 10.sp,
                                        color = if (isReady) Color(0xFF86EFAC) else Color.White,
                                        strokeWidthPx = 3.5f,
                                    )
                                    ArenaChestPurpleGraphic(isReady = isReady, width = 50.dp, height = 40.dp)
                                    OutlinedFragText(
                                        text = botLabel,
                                        fontSize = 9.sp,
                                        strokeWidthPx = 3.5f,
                                    )
                                }
                            }
                        }
                    }

                    // BOTTOM-RIGHT: Pro Chamfered GAME MODES Button + Giant Esports PLAY Button
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalAlignment = Alignment.Bottom,
                    ) {
                        val haptic = LocalHapticFeedback.current
                        val modesInteraction = remember { MutableInteractionSource() }
                        val modesPressed by modesInteraction.collectIsPressedAsState()
                        val modesOffset by animateDpAsState(
                            targetValue = if (modesPressed) 3.dp else 0.dp,
                            animationSpec = spring(stiffness = Spring.StiffnessHigh),
                            label = "modes_y",
                        )
                        val modeShape = remember { ChamferedShape(cutTopRight = 10.dp, cutBottomLeft = 10.dp) }

                        // Pro Chamfered Tactical GAME MODES Button
                        Box(
                            modifier = Modifier
                                .width(76.dp)
                                .height(62.dp),
                            contentAlignment = Alignment.Center,
                        ) {
                            Box(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(58.dp)
                                    .offset(y = 3.5.dp)
                                    .clip(modeShape)
                                    .background(Color(0xFF040A18)),
                            )
                            Box(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(58.dp)
                                    .offset(y = modesOffset)
                                    .clip(modeShape)
                                    .background(Brush.verticalGradient(listOf(Color(0xFF38BDF8), Color(0xFF0369A1), Color(0xFF0B2352))))
                                    .border(
                                        width = 1.8.dp,
                                        brush = Brush.verticalGradient(listOf(Color(0xFFBAE6FD), Color(0xFF0C4A6E))),
                                        shape = modeShape,
                                    )
                                    .testTag("game_modes_button")
                                    .clickable(interactionSource = modesInteraction, indication = null) {
                                        haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                                        vm.setShowGameModesModal(true)
                                    },
                                contentAlignment = Alignment.Center,
                            ) {
                                Box(
                                    modifier = Modifier
                                        .align(Alignment.TopCenter)
                                        .fillMaxWidth()
                                        .height(22.dp)
                                        .background(Brush.verticalGradient(listOf(Color.White.copy(alpha = 0.34f), Color.Transparent))),
                                )
                                Box(
                                    modifier = Modifier
                                        .align(Alignment.BottomCenter)
                                        .fillMaxWidth()
                                        .height(3.dp)
                                        .background(FragCyan.copy(alpha = 0.8f)),
                                )
                                Column(
                                    horizontalAlignment = Alignment.CenterHorizontally,
                                    verticalArrangement = Arrangement.Center,
                                ) {
                                    Icon(Icons.Filled.SportsKabaddi, contentDescription = "Game Modes", tint = FragAmber, modifier = Modifier.size(24.dp))
                                    Text(
                                        text = "MODES",
                                        fontFamily = DisplayFont,
                                        fontWeight = FontWeight.Black,
                                        fontStyle = FontStyle.Italic,
                                        fontSize = 10.sp,
                                        color = Color.White,
                                        letterSpacing = 0.9.sp,
                                    )
                                }
                            }
                        }

                        // Giant Pro Esports PLAY Button (Free Fire OB43+ × FRAG chamfered metallic CTA)
                        val playInteraction = remember { MutableInteractionSource() }
                        val playPressed by playInteraction.collectIsPressedAsState()
                        val playBreath by rememberInfiniteTransition(label = "play_breath").animateFloat(
                            initialValue = 1f,
                            targetValue = 1.032f,
                            animationSpec = infiniteRepeatable(tween(980, easing = FastOutSlowInEasing), RepeatMode.Reverse),
                            label = "play_b",
                        )
                        val playScale by animateFloatAsState(
                            targetValue = if (playPressed) 0.955f else playBreath,
                            animationSpec = spring(stiffness = Spring.StiffnessHigh, dampingRatio = Spring.DampingRatioMediumBouncy),
                            label = "play_s",
                        )
                        val playOffset by animateDpAsState(
                            targetValue = if (playPressed) 4.dp else 0.dp,
                            animationSpec = spring(stiffness = Spring.StiffnessHigh),
                            label = "play_y",
                        )
                        val playShape = remember { ChamferedShape(cutTopRight = 13.dp, cutBottomLeft = 13.dp) }

                        Box(
                            modifier = Modifier
                                .graphicsLayer {
                                    scaleX = playScale
                                    scaleY = playScale
                                }
                                .width(168.dp)
                                .height(62.dp),
                            contentAlignment = Alignment.Center,
                        ) {
                            // Deep hard extruded amber-brown base lip
                            Box(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(58.dp)
                                    .offset(y = 4.dp)
                                    .shadow(12.dp, playShape, ambientColor = FragAmberWarm, spotColor = FragHardShadow)
                                    .clip(playShape)
                                    .background(Color(0xFF7C2D00)),
                            )
                            Box(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(58.dp)
                                    .offset(y = playOffset)
                                    .clip(playShape)
                                    .background(
                                        Brush.linearGradient(
                                            listOf(
                                                Color(0xFFFFF394),
                                                Color(0xFFFACC15),
                                                Color(0xFFF59E0B),
                                                Color(0xFFEA580C),
                                            )
                                        )
                                    )
                                    .border(
                                        width = 2.dp,
                                        brush = Brush.verticalGradient(listOf(Color(0xFFFFFBEB), Color(0xFF92400E))),
                                        shape = playShape,
                                    )
                                    .shimmerSheen(enabled = true, durationMs = 2100, delayMs = 700, alpha = 0.45f)
                                    .testTag("play_button")
                                    .clickable(interactionSource = playInteraction, indication = null) {
                                        haptic.performHapticFeedback(HapticFeedbackType.LongPress)
                                        vm.startMatch()
                                    },
                                contentAlignment = Alignment.Center,
                            ) {
                                // Upper metallic specular glaze
                                Box(
                                    modifier = Modifier
                                        .align(Alignment.TopCenter)
                                        .fillMaxWidth()
                                        .height(23.dp)
                                        .background(Brush.verticalGradient(listOf(Color.White.copy(alpha = 0.56f), Color.Transparent))),
                                )
                                // Crisp side energy slashes
                                Box(
                                    modifier = Modifier
                                        .align(Alignment.CenterStart)
                                        .width(5.dp)
                                        .fillMaxHeight(0.58f)
                                        .background(Color.White.copy(alpha = 0.72f)),
                                )
                                Box(
                                    modifier = Modifier
                                        .align(Alignment.CenterEnd)
                                        .width(5.dp)
                                        .fillMaxHeight(0.58f)
                                        .background(Color(0xFFFEF08A).copy(alpha = 0.75f)),
                                )
                                // Grounding bottom bevel bar
                                Box(
                                    modifier = Modifier
                                        .align(Alignment.BottomCenter)
                                        .fillMaxWidth()
                                        .height(3.5.dp)
                                        .background(Color(0xFFB45309)),
                                )
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(5.dp),
                                ) {
                                    OutlinedFragText(
                                        text = "PLAY",
                                        fontSize = 33.sp,
                                        color = Color.White,
                                        strokeColor = FragPlayStroke,
                                        strokeWidthPx = 8f,
                                        letterSpacing = 2.sp,
                                        fontStyle = FontStyle.Italic,
                                    )
                                    Icon(
                                        imageVector = Icons.Filled.PlayArrow,
                                        contentDescription = null,
                                        tint = Color.White,
                                        modifier = Modifier.size(26.dp),
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }

        // Animated Toast Notification
        AnimatedVisibility(
            visible = state.toast != null,
            enter = slideInVertically(initialOffsetY = { -it }) + fadeIn(tween(140)),
            exit = slideOutVertically(targetOffsetY = { -it }) + fadeOut(tween(160)),
            modifier = Modifier
                .align(Alignment.TopCenter)
                .padding(top = 56.dp),
        ) {
            state.toast?.let { toast ->
                val toastShape = remember { ChamferedShape(cutTopRight = 8.dp, cutBottomLeft = 8.dp) }
                Row(
                    modifier = Modifier
                        .shadow(8.dp, toastShape, ambientColor = FragAmber)
                        .clip(toastShape)
                        .background(Color(0xEE061028))
                        .border(1.5.dp, FragAmber, toastShape)
                        .padding(horizontal = 16.dp, vertical = 6.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    Icon(Icons.Filled.AutoAwesome, contentDescription = null, tint = FragAmber, modifier = Modifier.size(14.dp))
                    Text(
                        text = toast.text.uppercase(),
                        fontFamily = DisplayFont,
                        fontWeight = FontWeight.Black,
                        fontStyle = FontStyle.Italic,
                        fontSize = 14.sp,
                        color = FragAmber,
                        letterSpacing = 0.8.sp,
                    )
                }
            }
        }

        // All modals (Chest Reveal, Missions/Pass, Trophy Road, Gifts Hunt, Lottery, Friends+1v1, Piggy, Game Modes, Codes, Settings, Hero Inspector)
        LobbyModalsHost(state, vm)
    }
}

@Composable
private fun CompactCurrencyPill(
    amount: Int,
    textColor: Color,
    iconTint: Color,
    icon: ImageVector,
    onClick: () -> Unit,
) {
    val shape = remember { ChamferedShape(cutTopRight = 6.dp, cutBottomLeft = 6.dp) }
    Row(
        modifier = Modifier
            .heightIn(min = 48.dp)
            .clickable { onClick() },
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Row(
            modifier = Modifier
                .clip(shape)
                .background(Brush.horizontalGradient(listOf(Color(0xEE071329), Color(0xDD10244E))))
                .border(1.2.dp, iconTint.copy(alpha = 0.58f), shape)
                .padding(start = 8.dp, end = 5.dp, top = 3.dp, bottom = 3.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(4.dp),
        ) {
            Text(
                text = amount.toString(),
                fontFamily = DisplayFont,
                fontWeight = FontWeight.Black,
                fontStyle = FontStyle.Italic,
                fontSize = 13.sp,
                color = textColor,
                maxLines = 1,
            )
            Icon(icon, contentDescription = null, tint = iconTint, modifier = Modifier.size(15.dp))
        }
    }
}

@Composable
private fun RefNavButton(
    label: String,
    icon: ImageVector,
    iconTint: Color,
    gradient: Brush,
    onClick: () -> Unit,
    badge: String? = null,
    badgeColor: Color = FragGreen,
) {
    val haptic = LocalHapticFeedback.current
    val interactionSource = remember { MutableInteractionSource() }
    val pressed by interactionSource.collectIsPressedAsState()
    val scale by animateFloatAsState(
        targetValue = if (pressed) 0.95f else 1f,
        animationSpec = spring(stiffness = Spring.StiffnessHigh, dampingRatio = Spring.DampingRatioMediumBouncy),
        label = "ref_nav_s",
    )
    val pressOffset by animateDpAsState(
        targetValue = if (pressed) 2.dp else 0.dp,
        animationSpec = spring(stiffness = Spring.StiffnessHigh),
        label = "ref_nav_y",
    )
    val shape = remember { ChamferedShape(cutTopRight = 9.dp, cutBottomLeft = 9.dp) }

    Box(
        modifier = Modifier
            .minimumInteractiveComponentSize()
            .width(128.dp)
            .height(36.dp)
            .graphicsLayer {
                scaleX = scale
                scaleY = scale
            },
        contentAlignment = Alignment.Center,
    ) {
        // Extruded dark base lip
        Box(
            modifier = Modifier
                .fillMaxSize()
                .offset(y = 2.5.dp)
                .clip(shape)
                .background(Color(0xFF040A18)),
        )
        // Metallic beveled interactive face
        Box(
            modifier = Modifier
                .fillMaxSize()
                .offset(y = pressOffset)
                .clip(shape)
                .background(gradient)
                .border(
                    width = 1.5.dp,
                    brush = Brush.verticalGradient(listOf(Color.White.copy(alpha = 0.65f), FragOutline)),
                    shape = shape,
                )
                .clickable(interactionSource = interactionSource, indication = null) {
                    haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
                    onClick()
                },
            contentAlignment = Alignment.CenterStart,
        ) {
            // Glossy upper sheen
            Box(
                modifier = Modifier
                    .align(Alignment.TopCenter)
                    .fillMaxWidth()
                    .height(14.dp)
                    .background(Brush.verticalGradient(listOf(Color.White.copy(alpha = 0.36f), Color.Transparent))),
            )
            // Left accent stripe
            Box(
                modifier = Modifier
                    .align(Alignment.CenterStart)
                    .width(3.dp)
                    .fillMaxHeight(0.66f)
                    .background(Color.White.copy(alpha = 0.62f)),
            )
            // Grounding bottom dark bevel
            Box(
                modifier = Modifier
                    .align(Alignment.BottomCenter)
                    .fillMaxWidth()
                    .height(2.5.dp)
                    .background(Color.Black.copy(alpha = 0.30f)),
            )
            Row(
                modifier = Modifier.padding(horizontal = 8.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(7.dp),
            ) {
                Box(
                    modifier = Modifier
                        .size(23.dp)
                        .clip(ChamferedShape(cutTopRight = 5.dp, cutBottomLeft = 5.dp))
                        .background(Color(0x66050D1E))
                        .border(1.dp, Color.White.copy(alpha = 0.25f), ChamferedShape(cutTopRight = 5.dp, cutBottomLeft = 5.dp)),
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(icon, contentDescription = null, tint = iconTint, modifier = Modifier.size(15.dp))
                }
                OutlinedFragText(
                    text = label,
                    fontSize = 13.5.sp,
                    fontStyle = FontStyle.Italic,
                    strokeWidthPx = 4f,
                    letterSpacing = 0.9.sp,
                )
            }
        }
        if (badge != null) {
            PulsingBadge(
                text = badge,
                color = badgeColor,
                modifier = Modifier.align(Alignment.TopEnd).offset(x = 4.dp, y = (-4).dp),
            )
        }
    }
}
