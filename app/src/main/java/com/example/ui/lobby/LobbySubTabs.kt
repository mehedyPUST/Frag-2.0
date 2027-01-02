package com.example.ui.lobby

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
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
import com.example.data.*
import com.example.ui.FraggoUiState
import com.example.ui.FraggoViewModel
import com.example.ui.components.ChestGraphic
import com.example.ui.components.FragButton
import com.example.ui.components.FragHeroCard
import com.example.ui.theme.*

@Composable
private fun PanelHeader(title: String, subtitle: String, onBack: () -> Unit) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(bottom = 8.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        IconButton(
            onClick = onBack,
            modifier = Modifier
                .clip(RoundedCornerShape(10.dp))
                .background(FragOutline)
                .border(2.dp, FragSky.copy(alpha = 0.6f), RoundedCornerShape(10.dp)),
        ) {
            Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back to Home", tint = Color.White, modifier = Modifier.size(20.dp))
        }
        Column {
            Text(
                text = title.uppercase(),
                fontFamily = DisplayFont,
                fontWeight = FontWeight.Black,
                fontStyle = FontStyle.Italic,
                fontSize = 24.sp,
                color = FragAmber,
                lineHeight = 24.sp,
            )
            Text(
                text = subtitle,
                fontFamily = BodyFont,
                fontSize = 11.sp,
                color = Color(0xFF94A3B8),
            )
        }
    }
}

@Composable
fun ShopPanel(state: FraggoUiState, vm: FraggoViewModel, onBack: () -> Unit) {
    val today = vm.todayKey()
    val freeChestReady = state.lobby.freeChestClaimedDate != today
    val dailyCrateReady = state.profile.dailyClaimedDate != today

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 12.dp, vertical = 4.dp)
            .clip(RoundedCornerShape(18.dp))
            .background(FragNavyPanel.copy(alpha = 0.94f))
            .border(3.dp, FragOutline, RoundedCornerShape(18.dp))
            .padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        item { PanelHeader("FRAGGO Shop", "Daily crates, card deals, chests & currency exchange", onBack) }

        item {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                // Daily Free Chest
                Column(
                    modifier = Modifier
                        .weight(1f)
                        .clip(RoundedCornerShape(14.dp))
                        .background(Brush.verticalGradient(listOf(Color(0xFF14532D), FragSlateCard)))
                        .border(2.dp, if (freeChestReady) FragLime else Color(0xFF334155), RoundedCornerShape(14.dp))
                        .padding(10.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    ChestGraphic(ChestTier.WOOD, size = 44.dp)
                    Text("DAILY FREE CHEST", fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 14.sp, color = Color.White)
                    Spacer(Modifier.height(4.dp))
                    FragButton(
                        text = if (freeChestReady) "Claim Free" else "Claimed",
                        enabled = freeChestReady,
                        gradient = Brush.verticalGradient(listOf(FragLime, FragGreen)),
                        textColor = FragOutline,
                        height = 36.dp,
                        onClick = { vm.claimFreeChest() },
                    )
                }
                // Daily Login Crate
                Column(
                    modifier = Modifier
                        .weight(1f)
                        .clip(RoundedCornerShape(14.dp))
                        .background(Brush.verticalGradient(listOf(Color(0xFF78350F), FragSlateCard)))
                        .border(2.dp, if (dailyCrateReady) FragAmber else Color(0xFF334155), RoundedCornerShape(14.dp))
                        .padding(10.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                ) {
                    Icon(Icons.Filled.CardGiftcard, contentDescription = null, tint = FragAmber, modifier = Modifier.size(40.dp))
                    Text("150 COINS + 10 GEMS", fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 14.sp, color = Color.White)
                    Spacer(Modifier.height(4.dp))
                    FragButton(
                        text = if (dailyCrateReady) "Claim Crate" else "Claimed",
                        enabled = dailyCrateReady,
                        gradient = Brush.verticalGradient(listOf(FragAmber, FragOrangeDeep)),
                        textColor = FragOutline,
                        height = 36.dp,
                        onClick = { vm.claimDailyCrate() },
                    )
                }
            }
        }

        item {
            Text("DAILY HERO CARD DEALS", fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 16.sp, color = FragSky)
            Spacer(Modifier.height(6.dp))
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                FraggoData.DAILY_DEALS.forEach { deal ->
                    val h = FraggoData.heroById(deal.heroId)
                    val bought = deal.id in state.lobby.claimedDealIds
                    Column(
                        modifier = Modifier
                            .weight(1f)
                            .clip(RoundedCornerShape(12.dp))
                            .background(FragSlateCard)
                            .border(2.dp, Color(h.rarity.hex).copy(alpha = 0.6f), RoundedCornerShape(12.dp))
                            .padding(6.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                    ) {
                        Image(
                            painter = painterResource(h.portraitRes),
                            contentDescription = h.name,
                            contentScale = ContentScale.Crop,
                            modifier = Modifier
                                .size(52.dp)
                                .clip(RoundedCornerShape(10.dp)),
                        )
                        Text("${h.name} x${deal.amount}", fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 12.sp, color = Color.White, maxLines = 1)
                        FragButton(
                            text = if (bought) "Sold" else "${deal.costCoins} C",
                            enabled = !bought,
                            fontSize = 12.sp,
                            height = 32.dp,
                            gradient = Brush.verticalGradient(listOf(FragAmber, FragAmberWarm)),
                            textColor = FragOutline,
                            onClick = { vm.buyCardDeal(deal) },
                        )
                    }
                }
            }
        }

        item {
            Text("ARENA CHESTS", fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 16.sp, color = FragPurple)
            Spacer(Modifier.height(6.dp))
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf(
                    Triple(ChestTier.WOOD, 120, 0),
                    Triple(ChestTier.SILVER, 260, 0),
                    Triple(ChestTier.GOLD, 0, 28),
                    Triple(ChestTier.INFERNO, 0, 55),
                ).forEach { (tier, coins, gems) ->
                    Column(
                        modifier = Modifier
                            .weight(1f)
                            .clip(RoundedCornerShape(12.dp))
                            .background(FragSlateCard)
                            .border(2.dp, Color(tier.colorHex).copy(alpha = 0.7f), RoundedCornerShape(12.dp))
                            .padding(6.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                    ) {
                        ChestGraphic(tier, size = 40.dp)
                        Text(tier.title.replace(" Chest", ""), fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 12.sp, color = Color.White)
                        FragButton(
                            text = if (coins > 0) "$coins C" else "$gems G",
                            fontSize = 12.sp,
                            height = 32.dp,
                            gradient = if (coins > 0) Brush.verticalGradient(listOf(FragAmber, FragOrangeDeep))
                            else Brush.verticalGradient(listOf(FragFuchsia, FragViolet)),
                            textColor = FragOutline,
                            onClick = { vm.buyShopChest(tier, coins, gems) },
                        )
                    }
                }
            }
        }

        item {
            Text("EXCHANGE GEMS FOR COINS", fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 16.sp, color = FragAmber)
            Spacer(Modifier.height(6.dp))
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                listOf(10 to 250, 25 to 700, 50 to 1600).forEach { (gems, coins) ->
                    FragButton(
                        text = "$gems G -> $coins C",
                        modifier = Modifier.weight(1f),
                        fontSize = 12.sp,
                        height = 36.dp,
                        gradient = Brush.verticalGradient(listOf(FragSky, FragBlueDeep)),
                        onClick = { vm.exchangeGemsForCoins(gems, coins) },
                    )
                }
            }
        }
    }
}

@Composable
fun DeckPanel(state: FraggoUiState, vm: FraggoViewModel, onBack: () -> Unit) {
    var selectedSlot by remember { mutableIntStateOf(0) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 12.dp, vertical = 4.dp)
            .clip(RoundedCornerShape(18.dp))
            .background(FragNavyPanel.copy(alpha = 0.94f))
            .border(3.dp, FragOutline, RoundedCornerShape(18.dp))
            .padding(12.dp),
    ) {
        PanelHeader("Battle Deck (4 Heroes)", "Tap a slot, then tap any hero below to swap into your squad", onBack)

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            state.lobby.battleDeck.forEachIndexed { idx, heroId ->
                val h = FraggoData.heroById(heroId)
                FragHeroCard(
                    hero = h,
                    level = state.profile.heroLevels[heroId] ?: 1,
                    selected = selectedSlot == idx,
                    width = 104.dp,
                    height = 126.dp,
                    footerSlot = "#${idx + 1}",
                    onClick = {
                        selectedSlot = idx
                        vm.selectHero(heroId)
                    },
                )
            }
        }

        Spacer(Modifier.height(10.dp))
        Text(
            text = "TAP A HERO TO PUT IN SLOT #${selectedSlot + 1}",
            fontFamily = DisplayFont,
            fontWeight = FontWeight.Black,
            fontSize = 14.sp,
            color = FragSky,
        )
        Spacer(Modifier.height(6.dp))

        LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            items(FraggoData.HEROES, key = { it.id }) { h ->
                val inSlot = state.lobby.battleDeck.indexOf(h.id)
                val lvl = state.profile.heroLevels[h.id] ?: 1
                FragHeroCard(
                    hero = h,
                    level = lvl,
                    selected = inSlot != -1,
                    width = 90.dp,
                    height = 112.dp,
                    cardCount = state.lobby.heroCards[h.id] ?: 0,
                    cardsNeeded = FraggoData.getCardsNeededForLevel(lvl),
                    footerSlot = if (inSlot != -1) "IN #${inSlot + 1}" else null,
                    onClick = { vm.swapDeckSlot(selectedSlot, h.id) },
                )
            }
        }
    }
}

@Composable
fun HeroesPanel(state: FraggoUiState, vm: FraggoViewModel, onBack: () -> Unit) {
    val roles: List<HeroRoleClass?> = listOf(null) + HeroRoleClass.entries
    val filtered = if (state.roleFilter == null) FraggoData.HEROES else FraggoData.HEROES.filter { it.role == state.roleFilter }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 12.dp, vertical = 4.dp)
            .clip(RoundedCornerShape(18.dp))
            .background(FragNavyPanel.copy(alpha = 0.94f))
            .border(3.dp, FragOutline, RoundedCornerShape(18.dp))
            .padding(12.dp),
    ) {
        PanelHeader("Hero Roster (${FraggoData.HEROES.size})", "LUNA + 5 LUNA copy cards unlocked · Tap any card to inspect, upgrade & equip skins", onBack)

        LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            items(roles) { role ->
                val active = state.roleFilter == role
                Box(
                    modifier = Modifier
                        .heightIn(min = 48.dp)
                        .clickable { vm.setRoleFilter(role) },
                    contentAlignment = Alignment.Center,
                ) {
                    Box(
                        modifier = Modifier
                            .clip(RoundedCornerShape(9.dp))
                            .background(if (active) FragAmber else FragSlateCard)
                            .border(2.dp, if (active) FragOutline else Color(0xFF334155), RoundedCornerShape(9.dp))
                            .padding(horizontal = 12.dp, vertical = 6.dp),
                    ) {
                        Text(
                            text = (role?.label ?: "All").uppercase(),
                            fontFamily = DisplayFont,
                            fontWeight = FontWeight.Black,
                            fontSize = 12.sp,
                            color = if (active) FragOutline else Color.White,
                        )
                    }
                }
            }
        }

        Spacer(Modifier.height(6.dp))
        LazyVerticalGrid(
            columns = GridCells.Adaptive(minSize = 108.dp),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
            modifier = Modifier.fillMaxSize(),
        ) {
            items(filtered, key = { it.id }) { h ->
                val lvl = state.profile.heroLevels[h.id] ?: 1
                val skin = FraggoData.getEquippedSkin(state.profile, h.id)
                FragHeroCard(
                    hero = h,
                    level = lvl,
                    selected = state.lobby.selectedHeroId == h.id,
                    width = 112.dp,
                    height = 144.dp,
                    cardCount = state.lobby.heroCards[h.id] ?: 0,
                    cardsNeeded = FraggoData.getCardsNeededForLevel(lvl),
                    skinTint = skin.tintHex?.let { Color(it) },
                    onClick = {
                        vm.selectHero(h.id)
                        vm.setShowHeroInspector(h.id)
                    },
                )
            }
        }
    }
}

@Composable
fun EventsPanel(state: FraggoUiState, vm: FraggoViewModel, onBack: () -> Unit) {
    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 12.dp, vertical = 4.dp)
            .clip(RoundedCornerShape(18.dp))
            .background(FragNavyPanel.copy(alpha = 0.94f))
            .border(3.dp, FragOutline, RoundedCornerShape(18.dp))
            .padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        item { PanelHeader("Events & Live Ops", "Trophy Road, Gifts Hunt, FRAG Pass, Lottery & Gift Codes", onBack) }
        item {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                FragButton("Trophy Road", onClick = { vm.setShowTrophyModal(true) }, icon = Icons.Filled.EmojiEvents, modifier = Modifier.weight(1f), gradient = Brush.verticalGradient(listOf(FragAmber, FragOrangeDeep)), textColor = FragOutline)
                FragButton("Gifts Hunt", onClick = { vm.setShowGiftsModal(true) }, icon = Icons.Filled.CardGiftcard, modifier = Modifier.weight(1f), gradient = Brush.verticalGradient(listOf(FragPink, Color(0xFF9D174D))))
                FragButton("FRAG Pass", onClick = { vm.setShowMissions(true, "pass") }, icon = Icons.Filled.Star, modifier = Modifier.weight(1f), gradient = Brush.verticalGradient(listOf(FragSky, FragBlueDeep)))
            }
        }
        item {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                FragButton("Spin Lottery", onClick = { vm.setShowLotteryModal(true) }, icon = Icons.Filled.Casino, modifier = Modifier.weight(1f), gradient = Brush.verticalGradient(listOf(FragLime, FragGreen)), textColor = FragOutline)
                FragButton("Gift Codes", onClick = { vm.setShowGiftModal(true) }, icon = Icons.Filled.ConfirmationNumber, modifier = Modifier.weight(1f), gradient = Brush.verticalGradient(listOf(FragPurple, FragViolet)))
                FragButton("1v1 Room", onClick = { vm.setShowDuelModal(true) }, icon = Icons.Filled.SportsKabaddi, modifier = Modifier.weight(1f), gradient = Brush.verticalGradient(listOf(FragCrimson, Color(0xFF7F1D1D))))
            }
        }
        item {
            Text("QUICK MILESTONE STATUS", fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 15.sp, color = FragSky)
            Spacer(Modifier.height(4.dp))
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                StatChip("Trophies", "${state.profile.trophies}", FragAmber, Modifier.weight(1f))
                StatChip("Gifts", "${state.lobby.gifts}", FragPink, Modifier.weight(1f))
                StatChip("Pass XP", "${state.lobby.seasonXp}", FragCyan, Modifier.weight(1f))
                StatChip("Wins", "${state.profile.wins}", FragEmerald, Modifier.weight(1f))
            }
        }
    }
}

@Composable
fun ClubPanel(state: FraggoUiState, vm: FraggoViewModel, onBack: () -> Unit) {
    val pct = (state.lobby.clubChestProgress.toFloat() / state.lobby.clubChestMax).coerceIn(0f, 1f)
    val canClaim = state.lobby.clubChestProgress >= state.lobby.clubChestMax && !state.lobby.clubChestClaimed

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 12.dp, vertical = 4.dp)
            .clip(RoundedCornerShape(18.dp))
            .background(FragNavyPanel.copy(alpha = 0.94f))
            .border(3.dp, FragOutline, RoundedCornerShape(18.dp))
            .padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        item { PanelHeader("Solaris Vanguard Club", "Weekly Club Chest & Leaderboard", onBack) }
        item {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(14.dp))
                    .background(FragSlateCard)
                    .border(2.dp, FragAmber.copy(alpha = 0.6f), RoundedCornerShape(14.dp))
                    .padding(10.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                ChestGraphic(ChestTier.GOLD, size = 48.dp)
                Column(modifier = Modifier.weight(1f)) {
                    Text("CLUB GOLD CHEST", fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 16.sp, color = FragAmber)
                    Spacer(Modifier.height(4.dp))
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(14.dp)
                            .clip(RoundedCornerShape(7.dp))
                            .background(FragOutline),
                    ) {
                        Box(
                            modifier = Modifier
                                .fillMaxHeight()
                                .fillMaxWidth(pct)
                                .background(Brush.horizontalGradient(listOf(FragSky, FragAmber))),
                        )
                        Text(
                            "${state.lobby.clubChestProgress}/${state.lobby.clubChestMax} ELIMS",
                            fontFamily = DisplayFont,
                            fontWeight = FontWeight.Black,
                            fontSize = 9.sp,
                            color = Color.White,
                            modifier = Modifier.align(Alignment.Center),
                        )
                    }
                }
                FragButton(
                    text = if (state.lobby.clubChestClaimed) "Claimed" else if (canClaim) "Open!" else "Locked",
                    enabled = canClaim,
                    modifier = Modifier.width(96.dp),
                    height = 36.dp,
                    gradient = Brush.verticalGradient(listOf(FragLime, FragGreen)),
                    textColor = FragOutline,
                    onClick = { vm.claimClubChest() },
                )
            }
        }
        items(FraggoData.CLUB_MEMBERS) { m ->
            val h = FraggoData.heroById(m.heroId)
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(12.dp))
                    .background(FragSlateCard)
                    .border(1.5.dp, Color(0xFF334155), RoundedCornerShape(12.dp))
                    .padding(horizontal = 10.dp, vertical = 7.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Image(
                    painter = painterResource(h.portraitRes),
                    contentDescription = m.name,
                    contentScale = ContentScale.Crop,
                    modifier = Modifier
                        .size(38.dp)
                        .clip(RoundedCornerShape(8.dp)),
                )
                Column(modifier = Modifier.weight(1f)) {
                    Text(m.name, fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 15.sp, color = Color.White)
                    Text("${m.role} · +${m.contributed} Elims", fontFamily = BodyFont, fontSize = 10.sp, color = Color(0xFF94A3B8))
                }
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                    Icon(Icons.Filled.EmojiEvents, contentDescription = null, tint = FragAmber, modifier = Modifier.size(16.dp))
                    Text("${m.trophies}", fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 16.sp, color = FragAmber)
                }
            }
        }
    }
}

@Composable
fun ProfilePanel(state: FraggoUiState, vm: FraggoViewModel, onBack: () -> Unit) {
    var draft by remember(state.lobby.playerName) { mutableStateOf(state.lobby.playerName) }
    val activeHero = FraggoData.heroById(state.lobby.selectedHeroId)
    val arena = FraggoData.getArenaForTrophies(state.profile.trophies)
    val rank = FraggoData.getRankTier(state.profile.trophies)

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 12.dp, vertical = 4.dp)
            .clip(RoundedCornerShape(18.dp))
            .background(FragNavyPanel.copy(alpha = 0.94f))
            .border(3.dp, FragOutline, RoundedCornerShape(18.dp))
            .padding(12.dp),
        verticalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        PanelHeader("Pilot Profile", "$rank Division · ${arena.first}", onBack)

        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Image(
                painter = painterResource(activeHero.portraitRes),
                contentDescription = activeHero.name,
                contentScale = ContentScale.Crop,
                modifier = Modifier
                    .size(72.dp)
                    .clip(RoundedCornerShape(14.dp))
                    .border(3.dp, FragAmber, RoundedCornerShape(14.dp)),
            )
            Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = draft,
                        onValueChange = { if (it.length <= 16) draft = it },
                        singleLine = true,
                        label = { Text("Pilot Callsign") },
                        modifier = Modifier.weight(1f),
                    )
                    FragButton(
                        text = "Save",
                        modifier = Modifier.width(88.dp),
                        gradient = Brush.verticalGradient(listOf(FragSky, FragBlueDeep)),
                        onClick = { vm.updatePlayerName(draft) },
                    )
                }
            }
        }

        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            StatChip("Trophies", "${state.profile.trophies}", FragAmber, Modifier.weight(1f))
            StatChip("Wins", "${state.profile.wins}", FragEmerald, Modifier.weight(1f))
            StatChip("Matches", "${state.profile.matches}", FragSky, Modifier.weight(1f))
            StatChip("Elims", "${state.profile.totalElims}", FragRose, Modifier.weight(1f))
            StatChip("Best", "${state.profile.bestScore}", FragPurple, Modifier.weight(1f))
        }

        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            FragButton("Redeem Gift Code", onClick = { vm.setShowGiftModal(true) }, icon = Icons.Filled.ConfirmationNumber, modifier = Modifier.weight(1f), gradient = Brush.verticalGradient(listOf(FragPurple, FragViolet)))
            FragButton("Settings", onClick = { vm.setShowSettings(true) }, icon = Icons.Filled.Settings, modifier = Modifier.weight(1f), gradient = Brush.verticalGradient(listOf(Color(0xFF475569), Color(0xFF1E293B))))
        }
    }
}

@Composable
private fun StatChip(label: String, value: String, color: Color, modifier: Modifier = Modifier) {
    Column(
        modifier = modifier
            .clip(RoundedCornerShape(12.dp))
            .background(FragSlateCard)
            .border(1.5.dp, color.copy(alpha = 0.5f), RoundedCornerShape(12.dp))
            .padding(vertical = 8.dp, horizontal = 6.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Text(value, fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 20.sp, color = color)
        Text(label.uppercase(), fontFamily = BodyFont, fontWeight = FontWeight.Bold, fontSize = 9.sp, color = Color(0xFF94A3B8))
    }
}
