package com.example.ui.lobby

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
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.*
import com.example.ui.FraggoUiState
import com.example.ui.FraggoViewModel
import com.example.ui.components.ChestGraphic
import com.example.ui.components.CurrencyBadge
import com.example.ui.components.FragIconPill
import com.example.ui.theme.*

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
    val piggyGems = ((20 + state.profile.matches * 15 + state.profile.wins * 20).coerceAtMost(120) - state.lobby.piggyClaimedCount).coerceAtLeast(0)
    val anyUnlocking = state.lobby.chestSlots.any { it != null && it.unlockEndsAtMs != null && it.unlockEndsAtMs > state.nowMs }

    Box(modifier = modifier.fillMaxSize()) {
        // Live animated Solaris arena & 4-hero pedestal stage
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
            // ---------- TOP BAR ----------
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                // Top-Left: Profile + Level/XP + Friends
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    Row(
                        modifier = Modifier
                            .heightIn(min = 48.dp)
                            .clickable { vm.setNavTab(LobbyNavTab.PROFILE) },
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        Image(
                            painter = painterResource(activeHero.portraitRes),
                            contentDescription = activeHero.name,
                            contentScale = ContentScale.Crop,
                            modifier = Modifier
                                .size(38.dp)
                                .clip(RoundedCornerShape(9.dp))
                                .border(2.5.dp, FragOutline, RoundedCornerShape(9.dp)),
                        )
                        Column {
                            Text(
                                text = state.lobby.playerName,
                                fontFamily = DisplayFont,
                                fontWeight = FontWeight.Black,
                                fontSize = 14.sp,
                                color = Color.White,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                            )
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                                Box(
                                    modifier = Modifier
                                        .clip(RoundedCornerShape(4.dp))
                                        .background(Brush.verticalGradient(listOf(FragSky, FragBlueDeep)))
                                        .border(1.5.dp, FragOutline, RoundedCornerShape(4.dp))
                                        .padding(horizontal = 5.dp),
                                ) {
                                    Text("$playerLevel", fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 10.sp, color = Color.White)
                                }
                                Box(
                                    modifier = Modifier
                                        .width(56.dp)
                                        .height(10.dp)
                                        .clip(RoundedCornerShape(4.dp))
                                        .background(FragOutline),
                                ) {
                                    Box(
                                        modifier = Modifier
                                            .fillMaxHeight()
                                            .fillMaxWidth((xpValue / 1000f).coerceIn(0.18f, 1f))
                                            .background(Brush.horizontalGradient(listOf(FragSky, FragCyan))),
                                    )
                                }
                            }
                        }
                    }
                    IconButton(
                        onClick = { vm.setShowFriendsModal(true) },
                        modifier = Modifier
                            .clip(RoundedCornerShape(10.dp))
                            .background(Color.White)
                            .border(2.dp, FragOutline, RoundedCornerShape(10.dp)),
                    ) {
                        Icon(Icons.Filled.Forum, contentDescription = "Friends", tint = FragBlueDeep, modifier = Modifier.size(20.dp))
                    }
                }

                // Top-Center: Arena Tier + Trophy Rewards Bar
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier
                        .heightIn(min = 48.dp)
                        .clickable { vm.setShowTrophyModal(true) },
                ) {
                    Column(
                        modifier = Modifier
                            .clip(RoundedCornerShape(10.dp))
                            .background(Brush.verticalGradient(listOf(Color(0xFF1E3A8A), Color(0xFF0A193F))))
                            .border(2.5.dp, FragOutline, RoundedCornerShape(10.dp))
                            .padding(horizontal = 8.dp, vertical = 2.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                    ) {
                        Text("ARENA", fontFamily = DisplayFont, fontWeight = FontWeight.Bold, fontSize = 8.sp, color = FragSky, lineHeight = 9.sp)
                        Text("${arena.second}", fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 18.sp, color = Color.White, lineHeight = 18.sp)
                    }
                    Box(
                        modifier = Modifier
                            .offset(x = (-4).dp)
                            .clip(RoundedCornerShape(topEnd = 10.dp, bottomEnd = 10.dp))
                            .background(Color(0xFF0B2352))
                            .border(2.5.dp, FragOutline, RoundedCornerShape(topEnd = 10.dp, bottomEnd = 10.dp))
                            .padding(horizontal = 12.dp, vertical = 3.dp),
                    ) {
                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                            Text(
                                text = "REWARDS",
                                fontFamily = DisplayFont,
                                fontWeight = FontWeight.Black,
                                fontStyle = FontStyle.Italic,
                                fontSize = 14.sp,
                                color = FragAmber,
                                lineHeight = 14.sp,
                            )
                            val pct = (state.profile.trophies.toFloat() / arena.third).coerceIn(0.1f, 1f)
                            Box(
                                modifier = Modifier
                                    .width(88.dp)
                                    .height(6.dp)
                                    .clip(RoundedCornerShape(3.dp))
                                    .background(FragOutline),
                            ) {
                                Box(modifier = Modifier.fillMaxHeight().fillMaxWidth(pct).background(FragSky))
                            }
                        }
                        if (readyTrophy > 0) {
                            Box(
                                modifier = Modifier
                                    .align(Alignment.TopEnd)
                                    .size(14.dp)
                                    .clip(CircleShape)
                                    .background(FragCrimson),
                                contentAlignment = Alignment.Center,
                            ) {
                                Text("$readyTrophy", fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 9.sp, color = Color.White)
                            }
                        }
                    }
                }

                // Top-Right: Coins + Gems + Settings
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(5.dp)) {
                    CurrencyBadge(state.profile.coins, FragAmber, Icons.Filled.MonetizationOn, onClick = { vm.setNavTab(LobbyNavTab.SHOP) })
                    CurrencyBadge(state.profile.gems, FragFuchsia, Icons.Filled.Diamond, onClick = { vm.setNavTab(LobbyNavTab.SHOP) })
                    IconButton(onClick = { vm.setShowSettings(true) }) {
                        Icon(Icons.Filled.Settings, contentDescription = "Settings", tint = Color.White, modifier = Modifier.size(22.dp))
                    }
                }
            }

            // ---------- CENTER AREA ----------
            Box(
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth(),
            ) {
                when (state.navTab) {
                    LobbyNavTab.HOME -> {
                        // Left vertical button stack
                        Column(
                            modifier = Modifier
                                .align(Alignment.CenterStart)
                                .padding(vertical = 2.dp),
                            verticalArrangement = Arrangement.spacedBy(0.dp),
                        ) {
                            FragIconPill("EVENTS", Icons.Filled.MilitaryTech, FragAmber, Brush.verticalGradient(listOf(FragAmber, FragOrangeDeep)), onClick = { vm.setNavTab(LobbyNavTab.EVENTS) }, badge = "NEW", badgeColor = FragCrimson)
                            FragIconPill("SHOP", Icons.Filled.ShoppingBag, Color.White, Brush.verticalGradient(listOf(Color(0xFFFEF08A), FragOrangeDeep)), onClick = { vm.setNavTab(LobbyNavTab.SHOP) }, badge = if (freeReady) "FREE" else null)
                            FragIconPill("LOTTERY", Icons.Filled.Casino, FragOutline, Brush.verticalGradient(listOf(Color.White, Color(0xFFFDE68A))), onClick = { vm.setShowLotteryModal(true) }, badge = if (freeLottery) "1" else null, badgeColor = FragCrimson)
                            FragIconPill("DECK", Icons.Filled.Style, Color.White, Brush.verticalGradient(listOf(FragSky, FragBlueDeep)), onClick = { vm.setNavTab(LobbyNavTab.DECK) })
                            FragIconPill("CLUB", Icons.Filled.Shield, FragAmber, Brush.verticalGradient(listOf(FragSky, FragBlueDeep)), onClick = { vm.setNavTab(LobbyNavTab.CLUB) })
                        }

                        // Right floating side badges (Gifts Hunt, Piggy Bank, 10-Hero Roster)
                        Column(
                            modifier = Modifier
                                .align(Alignment.CenterEnd)
                                .padding(end = 4.dp),
                            horizontalAlignment = Alignment.CenterHorizontally,
                            verticalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            SideCircleBadge(
                                label = "GIFTS",
                                icon = Icons.Filled.CardGiftcard,
                                color = FragPink,
                                badge = if (readyGifts > 0) "$readyGifts" else null,
                                onClick = { vm.setShowGiftsModal(true) },
                            )
                            SideCircleBadge(
                                label = if (piggyGems > 0) "+$piggyGems G" else "PIGGY",
                                icon = Icons.Filled.Savings,
                                color = FragFuchsia,
                                onClick = { vm.setShowPiggyModal(true) },
                            )
                            SideCircleBadge(
                                label = "HEROES",
                                icon = Icons.Filled.Groups,
                                color = FragSky,
                                onClick = { vm.setNavTab(LobbyNavTab.HEROES) },
                            )
                        }

                        // Hero cycle arrows around the central pedestal
                        Row(
                            modifier = Modifier
                                .align(Alignment.BottomCenter)
                                .padding(bottom = 14.dp)
                                .widthIn(max = 310.dp)
                                .fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                        ) {
                            IconButton(
                                onClick = { vm.cycleHero(-1) },
                                modifier = Modifier
                                    .clip(CircleShape)
                                    .background(FragOutline.copy(alpha = 0.72f))
                                    .border(1.5.dp, FragSky.copy(alpha = 0.6f), CircleShape),
                            ) {
                                Icon(Icons.Filled.ChevronLeft, contentDescription = "Previous Hero", tint = Color.White)
                            }
                            IconButton(
                                onClick = { vm.cycleHero(1) },
                                modifier = Modifier
                                    .clip(CircleShape)
                                    .background(FragOutline.copy(alpha = 0.72f))
                                    .border(1.5.dp, FragSky.copy(alpha = 0.6f), CircleShape),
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

            // ---------- BOTTOM BAR (HOME) ----------
            if (state.navTab == LobbyNavTab.HOME) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.Bottom,
                ) {
                    // Bottom-Left: FRAG PASS Banner Card
                    Box(
                        modifier = Modifier
                            .width(146.dp)
                            .height(58.dp)
                            .clip(RoundedCornerShape(14.dp))
                            .background(Brush.horizontalGradient(listOf(Color(0xFFBAE6FD), FragSky)))
                            .border(2.5.dp, FragOutline, RoundedCornerShape(14.dp))
                            .clickable { vm.setShowMissions(true, "pass") }
                            .padding(horizontal = 8.dp, vertical = 6.dp),
                    ) {
                        Column(modifier = Modifier.fillMaxSize(), verticalArrangement = Arrangement.SpaceBetween) {
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                                Box(
                                    modifier = Modifier
                                        .clip(RoundedCornerShape(5.dp))
                                        .background(Brush.verticalGradient(listOf(Color(0xFFFEF08A), FragAmberWarm)))
                                        .border(1.5.dp, FragOutline, RoundedCornerShape(5.dp))
                                        .padding(horizontal = 5.dp, vertical = 1.dp),
                                ) {
                                    Text("FRAG PASS", fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontStyle = FontStyle.Italic, fontSize = 11.sp, color = FragOutline)
                                }
                                Text("T${1 + state.lobby.seasonXp / 250}", fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 13.sp, color = FragOutline)
                            }
                            Box(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(14.dp)
                                    .clip(RoundedCornerShape(5.dp))
                                    .background(FragOutline),
                            ) {
                                Box(
                                    modifier = Modifier
                                        .fillMaxHeight()
                                        .fillMaxWidth(((state.lobby.seasonXp % 250) / 250f).coerceIn(0.15f, 1f))
                                        .background(Brush.horizontalGradient(listOf(FragSky, FragCyan))),
                                )
                                Text("XP ${state.lobby.seasonXp}", fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 9.sp, color = Color.White, modifier = Modifier.align(Alignment.Center))
                            }
                        }
                        if (readyMissions + readySeason > 0) {
                            Box(
                                modifier = Modifier
                                    .align(Alignment.TopEnd)
                                    .size(16.dp)
                                    .clip(CircleShape)
                                    .background(FragCrimson),
                                contentAlignment = Alignment.Center,
                            ) {
                                Text("${readyMissions + readySeason}", fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 10.sp, color = Color.White)
                            }
                        }
                    }

                    // Bottom-Center: 4 Live Chest Slots
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.Bottom) {
                        state.lobby.chestSlots.forEachIndexed { i, slot ->
                            if (slot == null) {
                                Box(
                                    modifier = Modifier
                                        .size(width = 58.dp, height = 56.dp)
                                        .clip(RoundedCornerShape(12.dp))
                                        .background(FragOutline.copy(alpha = 0.6f))
                                        .border(1.5.dp, Color.White.copy(alpha = 0.2f), RoundedCornerShape(12.dp)),
                                    contentAlignment = Alignment.Center,
                                ) {
                                    Icon(Icons.Filled.Inventory2, contentDescription = "Empty Chest Slot", tint = Color(0xFF475569), modifier = Modifier.size(20.dp))
                                }
                            } else {
                                val endsAt = slot.unlockEndsAtMs
                                val isReady = endsAt != null && endsAt <= state.nowMs
                                val isUnlocking = endsAt != null && endsAt > state.nowMs
                                val secsLeft = if (isUnlocking && endsAt != null) (endsAt - state.nowMs) / 1000L else 0L
                                Column(
                                    modifier = Modifier
                                        .size(width = 62.dp, height = 58.dp)
                                        .clip(RoundedCornerShape(12.dp))
                                        .background(
                                            when {
                                                isReady -> Brush.verticalGradient(listOf(FragAmberWarm, Color(0xFF9A3412)))
                                                isUnlocking -> Brush.verticalGradient(listOf(Color(0xFF0C4A6E), FragOutline))
                                                else -> Brush.verticalGradient(listOf(FragSlateCard, FragOutline))
                                            }
                                        )
                                        .border(2.dp, if (isReady) FragAmber else if (isUnlocking) FragSky else FragOutline, RoundedCornerShape(12.dp))
                                        .clickable {
                                            when {
                                                isReady -> vm.openReadyChest(i)
                                                isUnlocking -> vm.gemOpenChest(i)
                                                !anyUnlocking -> vm.startChestUnlock(i)
                                                else -> vm.gemOpenChest(i)
                                            }
                                        }
                                        .padding(3.dp),
                                    horizontalAlignment = Alignment.CenterHorizontally,
                                    verticalArrangement = Arrangement.SpaceBetween,
                                ) {
                                    ChestGraphic(slot.tier, size = 30.dp)
                                    Box(
                                        modifier = Modifier
                                            .fillMaxWidth()
                                            .clip(RoundedCornerShape(4.dp))
                                            .background(if (isReady) FragEmerald else if (isUnlocking) Color(0xFF0284C7) else FragAmber),
                                        contentAlignment = Alignment.Center,
                                    ) {
                                        Text(
                                            text = when {
                                                isReady -> "OPEN!"
                                                isUnlocking -> formatCountdown(secsLeft)
                                                anyUnlocking -> "${slot.tier.gemSkipCost}G"
                                                else -> "UNLOCK"
                                            },
                                            fontFamily = DisplayFont,
                                            fontWeight = FontWeight.Black,
                                            fontSize = 9.sp,
                                            color = FragOutline,
                                            maxLines = 1,
                                        )
                                    }
                                }
                            }
                        }
                    }

                    // Bottom-Right: Mode Switcher + Big Golden PLAY Button
                    Column(horizontalAlignment = Alignment.End, verticalArrangement = Arrangement.spacedBy(3.dp)) {
                        Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                            MatchMode.entries.forEach { mode ->
                                val active = state.selectedMode == mode
                                Box(
                                    modifier = Modifier
                                        .clip(RoundedCornerShape(7.dp))
                                        .background(if (active) FragSky else FragOutline.copy(alpha = 0.85f))
                                        .border(1.5.dp, if (active) Color.White else Color(0xFF334155), RoundedCornerShape(7.dp))
                                        .clickable {
                                            if (mode == MatchMode.DUEL_1V1) {
                                                vm.setShowDuelModal(true)
                                            } else {
                                                vm.setSelectedMode(mode)
                                            }
                                        }
                                        .padding(horizontal = 6.dp, vertical = 2.dp),
                                ) {
                                    Text(
                                        text = when (mode) {
                                            MatchMode.CLASSIC -> "4v4"
                                            MatchMode.SUDDEN_DEATH -> "2x"
                                            MatchMode.DUEL_1V1 -> "1v1"
                                            MatchMode.PRACTICE -> "BOT"
                                        },
                                        fontFamily = DisplayFont,
                                        fontWeight = FontWeight.Black,
                                        fontSize = 10.sp,
                                        color = if (active) FragOutline else Color(0xFFCBD5E1),
                                    )
                                }
                            }
                        }
                        Box(
                            modifier = Modifier
                                .width(152.dp)
                                .height(50.dp)
                                .shadow(6.dp, RoundedCornerShape(14.dp), ambientColor = FragAmberWarm)
                                .clip(RoundedCornerShape(14.dp))
                                .background(Brush.verticalGradient(listOf(Color(0xFFFEF08A), FragAmber, FragOrangeDeep)))
                                .border(3.dp, FragOutline, RoundedCornerShape(14.dp))
                                .clickable { vm.startMatch() },
                            contentAlignment = Alignment.Center,
                        ) {
                            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                Icon(Icons.Filled.PlayArrow, contentDescription = null, tint = Color(0xFF4D2A00), modifier = Modifier.size(28.dp))
                                Text(
                                    text = "PLAY",
                                    fontFamily = DisplayFont,
                                    fontWeight = FontWeight.Black,
                                    fontStyle = FontStyle.Italic,
                                    fontSize = 28.sp,
                                    color = Color(0xFF4D2A00),
                                )
                            }
                        }
                    }
                }
            }
        }

        // Toast notification
        state.toast?.let { toast ->
            Box(
                modifier = Modifier
                    .align(Alignment.TopCenter)
                    .padding(top = 56.dp)
                    .clip(RoundedCornerShape(12.dp))
                    .background(FragOutline)
                    .border(2.5.dp, FragAmber, RoundedCornerShape(12.dp))
                    .padding(horizontal = 16.dp, vertical = 6.dp),
            ) {
                Text(
                    text = toast.text.uppercase(),
                    fontFamily = DisplayFont,
                    fontWeight = FontWeight.Black,
                    fontStyle = FontStyle.Italic,
                    fontSize = 14.sp,
                    color = FragAmber,
                )
            }
        }

        // All modals
        LobbyModalsHost(state, vm)
    }
}

@Composable
private fun SideCircleBadge(
    label: String,
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    color: Color,
    badge: String? = null,
    onClick: () -> Unit,
) {
    Box(
        modifier = Modifier
            .heightIn(min = 48.dp)
            .clickable(onClick = onClick),
        contentAlignment = Alignment.Center,
    ) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Box(
                modifier = Modifier
                    .size(40.dp)
                    .clip(CircleShape)
                    .background(Brush.verticalGradient(listOf(color, FragOutline)))
                    .border(2.5.dp, FragOutline, CircleShape),
                contentAlignment = Alignment.Center,
            ) {
                Icon(icon, contentDescription = label, tint = Color.White, modifier = Modifier.size(21.dp))
            }
            Box(
                modifier = Modifier
                    .offset(y = (-5).dp)
                    .clip(RoundedCornerShape(4.dp))
                    .background(FragOutline)
                    .padding(horizontal = 5.dp, vertical = 1.dp),
            ) {
                Text(label, fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 9.sp, color = Color.White)
            }
        }
        if (badge != null) {
            Box(
                modifier = Modifier
                    .align(Alignment.TopEnd)
                    .size(16.dp)
                    .clip(CircleShape)
                    .background(FragEmerald)
                    .border(1.5.dp, FragOutline, CircleShape),
                contentAlignment = Alignment.Center,
            ) {
                Text(badge, fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 9.sp, color = FragOutline)
            }
        }
    }
}
