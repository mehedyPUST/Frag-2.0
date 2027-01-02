package com.example.ui.lobby

import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.example.data.*
import com.example.ui.FraggoUiState
import com.example.ui.FraggoViewModel
import com.example.ui.components.ChestGraphic
import com.example.ui.components.FragButton
import com.example.ui.components.abilityVector
import com.example.ui.theme.*
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import kotlin.math.roundToInt

@Composable
private fun FragDialogFrame(
    title: String,
    subtitle: String? = null,
    borderColor: Color = FragAmber,
    onDismiss: () -> Unit,
    content: @Composable ColumnScope.() -> Unit,
) {
    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(usePlatformDefaultWidth = false),
    ) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(Color(0xD8020617))
                .padding(14.dp),
            contentAlignment = Alignment.Center,
        ) {
            Column(
                modifier = Modifier
                    .widthIn(max = 560.dp)
                    .fillMaxWidth()
                    .heightIn(max = 360.dp)
                    .clip(RoundedCornerShape(22.dp))
                    .background(FragNavyPanel)
                    .border(3.5.dp, borderColor, RoundedCornerShape(22.dp))
                    .padding(14.dp),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = title.uppercase(),
                            fontFamily = DisplayFont,
                            fontWeight = FontWeight.Black,
                            fontStyle = FontStyle.Italic,
                            fontSize = 24.sp,
                            color = borderColor,
                            lineHeight = 24.sp,
                        )
                        if (subtitle != null) {
                            Text(subtitle, fontFamily = BodyFont, fontSize = 11.sp, color = Color(0xFF94A3B8))
                        }
                    }
                    IconButton(
                        onClick = onDismiss,
                        modifier = Modifier
                            .clip(RoundedCornerShape(10.dp))
                            .background(FragOutline)
                            .border(1.5.dp, Color(0xFF334155), RoundedCornerShape(10.dp)),
                    ) {
                        Icon(Icons.Filled.Close, contentDescription = "Close", tint = Color.White, modifier = Modifier.size(18.dp))
                    }
                }
                Spacer(Modifier.height(8.dp))
                content()
            }
        }
    }
}

@Composable
fun LobbyModalsHost(state: FraggoUiState, vm: FraggoViewModel) {
    // Chest Reveal
    state.chestReveal?.let { roll ->
        FragDialogFrame(
            title = roll.chestName,
            subtitle = "Loot Unlocked!",
            borderColor = Color(roll.tier.colorHex),
            onDismiss = { vm.closeChestReveal() },
        ) {
            Column(
                modifier = Modifier.fillMaxWidth(),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                ChestGraphic(roll.tier, size = 68.dp)
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    RewardPill("+${roll.coins} Coins", FragAmber)
                    RewardPill("+${roll.gems} Gems", FragFuchsia)
                    RewardPill("+${roll.gifts} Gifts", FragPink)
                }
                LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    items(roll.cards.entries.toList()) { (heroId, amt) ->
                        val h = FraggoData.heroById(heroId)
                        Row(
                            modifier = Modifier
                                .clip(RoundedCornerShape(10.dp))
                                .background(FragSlateCard)
                                .border(2.dp, Color(h.rarity.hex), RoundedCornerShape(10.dp))
                                .padding(horizontal = 8.dp, vertical = 5.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                        ) {
                            Image(
                                painter = painterResource(h.portraitRes),
                                contentDescription = h.name,
                                contentScale = ContentScale.Crop,
                                modifier = Modifier.size(28.dp).clip(RoundedCornerShape(6.dp)),
                            )
                            Text("${h.name} +$amt", fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 13.sp, color = Color.White)
                        }
                    }
                }
                FragButton(
                    text = "Awesome!",
                    modifier = Modifier.width(160.dp),
                    gradient = Brush.verticalGradient(listOf(FragLime, FragGreen)),
                    textColor = FragOutline,
                    onClick = { vm.closeChestReveal() },
                )
            }
        }
    }

    // Missions & FRAG Pass
    if (state.showMissions) {
        FragDialogFrame(
            title = if (state.missionSubTab == "pass") "FRAG Pass" else "Daily Quests",
            subtitle = "Season XP: ${state.lobby.seasonXp} · Tier ${1 + state.lobby.seasonXp / 250}",
            borderColor = FragSky,
            onDismiss = { vm.setShowMissions(false) },
        ) {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                FragButton(
                    text = "Daily Quests",
                    modifier = Modifier.weight(1f),
                    height = 36.dp,
                    gradient = if (state.missionSubTab == "daily") Brush.verticalGradient(listOf(FragAmber, FragOrangeDeep))
                    else Brush.verticalGradient(listOf(FragSlateCard, FragOutline)),
                    textColor = if (state.missionSubTab == "daily") FragOutline else Color.White,
                    onClick = { vm.setMissionSubTab("daily") },
                )
                FragButton(
                    text = "FRAG Pass",
                    modifier = Modifier.weight(1f),
                    height = 36.dp,
                    gradient = if (state.missionSubTab == "pass") Brush.verticalGradient(listOf(FragSky, FragBlueDeep))
                    else Brush.verticalGradient(listOf(FragSlateCard, FragOutline)),
                    onClick = { vm.setMissionSubTab("pass") },
                )
            }
            Spacer(Modifier.height(8.dp))
            LazyColumn(verticalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.weight(1f)) {
                if (state.missionSubTab == "daily") {
                    items(FraggoData.DAILY_MISSIONS) { m ->
                        val cur = m.currentValue(state.profile).coerceAtMost(m.goal)
                        val claimed = m.id in state.lobby.claimedMissions
                        val ready = cur >= m.goal && !claimed
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(12.dp))
                                .background(FragSlateCard)
                                .border(1.5.dp, if (ready) FragLime else Color(0xFF334155), RoundedCornerShape(12.dp))
                                .padding(10.dp),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text(m.title, fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 15.sp, color = Color.White)
                                Text("$cur/${m.goal} · +${m.coins}C +${m.gems}G +${m.gifts} Gifts", fontFamily = BodyFont, fontSize = 10.sp, color = Color(0xFF94A3B8))
                            }
                            FragButton(
                                text = if (claimed) "Done" else if (ready) "Claim" else "$cur/${m.goal}",
                                enabled = ready,
                                modifier = Modifier.width(88.dp),
                                height = 34.dp,
                                gradient = Brush.verticalGradient(listOf(FragLime, FragGreen)),
                                textColor = FragOutline,
                                onClick = { vm.claimMission(m) },
                            )
                        }
                    }
                } else {
                    items(FraggoData.SEASON_PASS_TIERS) { t ->
                        val claimed = t.id in state.lobby.claimedSeasonTiers
                        val ready = state.lobby.seasonXp >= t.xpRequired && !claimed
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(12.dp))
                                .background(FragSlateCard)
                                .border(1.5.dp, if (ready) FragAmber else Color(0xFF334155), RoundedCornerShape(12.dp))
                                .padding(10.dp),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Column(modifier = Modifier.weight(1f)) {
                                Text("${t.xpRequired} XP · ${t.label}", fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 15.sp, color = Color.White)
                            }
                            FragButton(
                                text = if (claimed) "Done" else if (ready) "Claim" else "Locked",
                                enabled = ready,
                                modifier = Modifier.width(88.dp),
                                height = 34.dp,
                                gradient = Brush.verticalGradient(listOf(FragAmber, FragOrangeDeep)),
                                textColor = FragOutline,
                                onClick = { vm.claimSeasonTier(t) },
                            )
                        }
                    }
                }
            }
        }
    }

    // Trophy Road
    if (state.showTrophyModal) {
        FragDialogFrame(
            title = "Trophy Road",
            subtitle = "Current Trophies: ${state.profile.trophies} · ${FraggoData.getArenaForTrophies(state.profile.trophies).first}",
            borderColor = FragAmber,
            onDismiss = { vm.setShowTrophyModal(false) },
        ) {
            LazyColumn(verticalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.weight(1f)) {
                items(FraggoData.TROPHY_ROAD) { t ->
                    val claimed = t.id in state.lobby.claimedTrophyTiers
                    val ready = state.profile.trophies >= t.trophies && !claimed
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(12.dp))
                            .background(FragSlateCard)
                            .border(1.5.dp, if (ready) FragAmber else Color(0xFF334155), RoundedCornerShape(12.dp))
                            .padding(10.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text("${t.trophies}", fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 18.sp, color = FragAmber, modifier = Modifier.width(46.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text("${t.arena} · ${t.label}", fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 15.sp, color = Color.White)
                        }
                        FragButton(
                            text = if (claimed) "Done" else if (ready) "Claim" else "Locked",
                            enabled = ready,
                            modifier = Modifier.width(88.dp),
                            height = 34.dp,
                            gradient = Brush.verticalGradient(listOf(FragAmber, FragOrangeDeep)),
                            textColor = FragOutline,
                            onClick = { vm.claimTrophyTier(t) },
                        )
                    }
                }
            }
        }
    }

    // Gifts Hunt
    if (state.showGiftsModal) {
        FragDialogFrame(
            title = "Gifts Hunt Event",
            subtitle = "Collected Gifts: ${state.lobby.gifts}",
            borderColor = FragPink,
            onDismiss = { vm.setShowGiftsModal(false) },
        ) {
            LazyColumn(verticalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.weight(1f)) {
                items(FraggoData.GIFTS_HUNT_TIERS) { t ->
                    val claimed = t.id in state.lobby.claimedGiftsTiers
                    val ready = state.lobby.gifts >= t.giftsRequired && !claimed
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(12.dp))
                            .background(FragSlateCard)
                            .border(1.5.dp, if (ready) FragPink else Color(0xFF334155), RoundedCornerShape(12.dp))
                            .padding(10.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text("${t.giftsRequired}", fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 18.sp, color = FragPink, modifier = Modifier.width(46.dp))
                        Text(t.label, fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 15.sp, color = Color.White, modifier = Modifier.weight(1f))
                        FragButton(
                            text = if (claimed) "Done" else if (ready) "Claim" else "Locked",
                            enabled = ready,
                            modifier = Modifier.width(88.dp),
                            height = 34.dp,
                            gradient = Brush.verticalGradient(listOf(FragPink, Color(0xFF9D174D))),
                            onClick = { vm.claimGiftsTier(t) },
                        )
                    }
                }
            }
        }
    }

    // Lottery Wheel
    if (state.showLotteryModal) {
        val freeAvail = state.lobby.lotteryFreeUsedDate != vm.todayKey()
        val animatedAngle by animateFloatAsState(
            targetValue = state.lotteryRotation,
            animationSpec = tween(durationMillis = 2000, easing = FastOutSlowInEasing),
            label = "wheel_spin",
        )
        FragDialogFrame(
            title = "Lucky Lottery Wheel",
            subtitle = "Win Coins & Gems daily!",
            borderColor = FragAmber,
            onDismiss = { vm.setShowLotteryModal(false) },
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(18.dp),
            ) {
                Box(modifier = Modifier.size(168.dp), contentAlignment = Alignment.Center) {
                    Canvas(
                        modifier = Modifier
                            .size(156.dp)
                            .graphicsLayer { rotationZ = animatedAngle },
                    ) {
                        val sweep = 360f / FraggoData.LOTTERY_SLICES.size
                        FraggoData.LOTTERY_SLICES.forEachIndexed { idx, slice ->
                            drawArc(
                                color = Color(slice.colorHex),
                                startAngle = idx * sweep - 90f,
                                sweepAngle = sweep,
                                useCenter = true,
                                size = Size(size.width, size.height),
                            )
                            drawArc(
                                color = FragOutline,
                                startAngle = idx * sweep - 90f,
                                sweepAngle = sweep,
                                useCenter = true,
                                style = Stroke(width = 3f),
                            )
                        }
                        drawCircle(FragAmber, radius = 16f, center = center)
                        drawCircle(FragOutline, radius = 16f, center = center, style = Stroke(width = 4f))
                    }
                    // Top pointer triangle
                    Canvas(modifier = Modifier.align(Alignment.TopCenter).size(20.dp)) {
                        val p = Path().apply {
                            moveTo(0f, 0f)
                            lineTo(size.width, 0f)
                            lineTo(size.width / 2f, size.height)
                            close()
                        }
                        drawPath(p, Color.White)
                        drawPath(p, FragOutline, style = Stroke(width = 2.5f))
                    }
                }
                Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(
                        text = state.lotteryResult ?: "Tap Spin to win Coins or Gems!",
                        fontFamily = DisplayFont,
                        fontWeight = FontWeight.Black,
                        fontSize = 18.sp,
                        color = if (state.lotteryResult != null) FragLime else Color.White,
                    )
                    FragButton(
                        text = if (state.lotterySpinning) "Spinning..." else if (freeAvail) "Free Spin!" else "Spin (25 Gems)",
                        enabled = !state.lotterySpinning,
                        gradient = if (freeAvail) Brush.verticalGradient(listOf(FragLime, FragGreen))
                        else Brush.verticalGradient(listOf(FragFuchsia, FragViolet)),
                        textColor = FragOutline,
                        onClick = { vm.spinLottery(freeAvail) },
                    )
                    Text(
                        "Prizes: 120C · 250C · 500C · 8G · 15G · 30G",
                        fontFamily = BodyFont,
                        fontSize = 10.sp,
                        color = Color(0xFF94A3B8),
                    )
                }
            }
        }
    }

    // Piggy Gem Bank
    if (state.showPiggyModal) {
        val bonus = ((20 + state.profile.matches * 15 + state.profile.wins * 20).coerceAtMost(120) - state.lobby.piggyClaimedCount).coerceAtLeast(0)
        FragDialogFrame(
            title = "Piggy Gem Bank",
            subtitle = "Fills up as you play matches & earn wins!",
            borderColor = FragFuchsia,
            onDismiss = { vm.setShowPiggyModal(false) },
        ) {
            Column(
                modifier = Modifier.fillMaxWidth(),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Box(
                    modifier = Modifier
                        .size(64.dp)
                        .clip(CircleShape)
                        .background(FragFuchsia.copy(alpha = 0.2f))
                        .border(3.dp, FragFuchsia, CircleShape),
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(Icons.Filled.Savings, contentDescription = null, tint = FragFuchsia, modifier = Modifier.size(36.dp))
                }
                Text("+$bonus GEMS READY", fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 28.sp, color = FragAmber)
                FragButton(
                    text = if (bonus > 0) "Smash & Claim" else "Play More Matches",
                    enabled = bonus > 0,
                    modifier = Modifier.width(200.dp),
                    gradient = Brush.verticalGradient(listOf(FragFuchsia, FragViolet)),
                    textColor = FragOutline,
                    onClick = { vm.claimPiggyBank() },
                )
            }
        }
    }

    // Friends & Social
    if (state.showFriendsModal) {
        var friendInput by remember { mutableStateOf("") }
        FragDialogFrame(
            title = "Friends & Social",
            subtitle = "${state.lobby.friends.count { it.online }} online now",
            borderColor = FragSky,
            onDismiss = { vm.setShowFriendsModal(false) },
        ) {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                OutlinedTextField(
                    value = friendInput,
                    onValueChange = { if (it.length <= 16) friendInput = it },
                    placeholder = { Text("Add pilot name...") },
                    singleLine = true,
                    modifier = Modifier.weight(1f),
                )
                FragButton(
                    text = "Add",
                    modifier = Modifier.width(78.dp),
                    onClick = {
                        vm.addFriend(friendInput)
                        friendInput = ""
                    },
                )
            }
            Spacer(Modifier.height(8.dp))
            LazyColumn(verticalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.weight(1f)) {
                items(state.lobby.friends) { f ->
                    val h = FraggoData.heroById(f.heroId)
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(10.dp))
                            .background(FragSlateCard)
                            .padding(horizontal = 10.dp, vertical = 6.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        Image(painterResource(h.portraitRes), f.name, contentScale = ContentScale.Crop, modifier = Modifier.size(34.dp).clip(RoundedCornerShape(8.dp)))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(f.name, fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 15.sp, color = Color.White)
                            Text(if (f.online) "Online · ${f.trophies} Trophies" else "Offline · ${f.trophies} Trophies", fontSize = 10.sp, color = if (f.online) FragEmerald else Color(0xFF94A3B8))
                        }
                        Box(modifier = Modifier.size(8.dp).clip(CircleShape).background(if (f.online) FragEmerald else Color(0xFF64748B)))
                        FragButton(
                            text = "1v1",
                            modifier = Modifier.width(62.dp),
                            height = 32.dp,
                            fontSize = 12.sp,
                            gradient = Brush.verticalGradient(listOf(FragAmber, FragOrangeDeep)),
                            textColor = Color.White,
                            onClick = { vm.challengeFriend1v1(f.name) },
                        )
                    }
                }
            }
        }
    }

    // Game Modes Picker (triggered by blue GAME MODES button beside PLAY)
    if (state.showGameModesModal) {
        FragDialogFrame(
            title = "Game Modes",
            subtitle = "Choose your Arena mode or host a 1v1 custom room",
            borderColor = FragSky,
            onDismiss = { vm.setShowGameModesModal(false) },
        ) {
            LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp), modifier = Modifier.weight(1f)) {
                items(MatchMode.entries) { mode ->
                    val active = state.selectedMode == mode
                    val accent = when (mode) {
                        MatchMode.CLASSIC -> FragSky
                        MatchMode.SUDDEN_DEATH -> FragAmber
                        MatchMode.DUEL_1V1 -> FragPink
                        MatchMode.PRACTICE -> FragEmerald
                    }
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(14.dp))
                            .background(Brush.horizontalGradient(listOf(Color(0xFF0F3688).copy(alpha = 0.85f), FragOutline)))
                            .border(2.5.dp, if (active) FragAmber else accent.copy(alpha = 0.65f), RoundedCornerShape(14.dp))
                            .clickable {
                                vm.setShowGameModesModal(false)
                                if (mode == MatchMode.DUEL_1V1) {
                                    vm.setShowDuelModal(true)
                                } else {
                                    vm.setSelectedMode(mode)
                                }
                            }
                            .padding(10.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        Box(
                            modifier = Modifier
                                .size(44.dp)
                                .clip(RoundedCornerShape(11.dp))
                                .background(accent.copy(alpha = 0.2f))
                                .border(2.dp, accent, RoundedCornerShape(11.dp)),
                            contentAlignment = Alignment.Center,
                        ) {
                            Icon(
                                imageVector = when (mode) {
                                    MatchMode.CLASSIC -> Icons.Filled.Shield
                                    MatchMode.SUDDEN_DEATH -> Icons.Filled.Bolt
                                    MatchMode.DUEL_1V1 -> Icons.Filled.SportsKabaddi
                                    MatchMode.PRACTICE -> Icons.Filled.TrackChanges
                                },
                                contentDescription = mode.label,
                                tint = accent,
                                modifier = Modifier.size(24.dp),
                            )
                        }
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = mode.label.uppercase(),
                                fontFamily = DisplayFont,
                                fontWeight = FontWeight.Black,
                                fontStyle = FontStyle.Italic,
                                fontSize = 18.sp,
                                color = if (active) FragAmber else Color.White,
                            )
                            Text(mode.subtitle, fontFamily = BodyFont, fontSize = 11.sp, color = Color(0xFFCBD5E1))
                        }
                        FragButton(
                            text = if (mode == MatchMode.DUEL_1V1) "Room" else if (active) "Active" else "Select",
                            modifier = Modifier.width(86.dp),
                            height = 36.dp,
                            fontSize = 12.sp,
                            gradient = if (mode == MatchMode.DUEL_1V1) Brush.verticalGradient(listOf(FragPink, FragViolet))
                            else if (active) Brush.verticalGradient(listOf(FragLime, FragGreen))
                            else Brush.verticalGradient(listOf(FragSky, FragBlueDeep)),
                            textColor = if (active) FragOutline else Color.White,
                            onClick = {
                                vm.setShowGameModesModal(false)
                                if (mode == MatchMode.DUEL_1V1) {
                                    vm.setShowDuelModal(true)
                                } else {
                                    vm.setSelectedMode(mode)
                                }
                            },
                        )
                    }
                }
            }
        }
    }

    // Gift Codes
    if (state.showGiftModal) {
        var code by remember { mutableStateOf("") }
        FragDialogFrame(
            title = "Redeem Gift Codes",
            subtitle = "Unlock free coins, gems, and exclusive skins!",
            borderColor = FragPurple,
            onDismiss = { vm.setShowGiftModal(false) },
        ) {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                OutlinedTextField(
                    value = code,
                    onValueChange = { code = it.uppercase() },
                    placeholder = { Text("Enter FRAGGO / FREESKIN / SOLARIS") },
                    singleLine = true,
                    modifier = Modifier.weight(1f),
                )
                FragButton(
                    text = "Redeem",
                    modifier = Modifier.width(96.dp),
                    gradient = Brush.verticalGradient(listOf(FragPurple, FragViolet)),
                    onClick = { vm.redeemCode(code) },
                )
            }
            if (state.codeError.isNotEmpty()) {
                Spacer(Modifier.height(4.dp))
                Text(state.codeError, fontSize = 11.sp, color = FragRose, fontWeight = FontWeight.Bold)
            }
            Spacer(Modifier.height(8.dp))
            FraggoData.GIFT_CODES.forEach { g ->
                val done = g.code in state.profile.redeemedCodes
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(vertical = 3.dp)
                        .clip(RoundedCornerShape(10.dp))
                        .background(FragSlateCard)
                        .clickable(enabled = !done) { code = g.code }
                        .padding(horizontal = 10.dp, vertical = 6.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(g.code, fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 15.sp, color = FragAmber, modifier = Modifier.width(86.dp))
                    Text(g.label, fontSize = 11.sp, color = Color(0xFFCBD5E1), modifier = Modifier.weight(1f))
                    Text(if (done) "USED" else "TAP", fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 11.sp, color = if (done) Color(0xFF64748B) else FragLime)
                }
            }
        }
    }

    // Settings & Local Save Management
    if (state.showSettings) {
        var confirmReset by remember { mutableStateOf(false) }
        val savedLabel = remember(state.lastSavedAtMs, state.nowMs) {
            if (state.lastSavedAtMs <= 0L) "Not saved yet"
            else {
                val ageSec = ((state.nowMs - state.lastSavedAtMs) / 1000L).coerceAtLeast(0L)
                when {
                    ageSec < 15L -> "Saved just now"
                    ageSec < 60L -> "Saved ${ageSec}s ago"
                    else -> "Saved ${SimpleDateFormat("HH:mm", Locale.US).format(Date(state.lastSavedAtMs))}"
                }
            }
        }
        FragDialogFrame(
            title = "Settings & Save",
            subtitle = "Audio, Controls, Camera & Local Device Storage",
            borderColor = FragSky,
            onDismiss = {
                confirmReset = false
                vm.setShowSettings(false)
            },
        ) {
            Column(
                modifier = Modifier
                    .weight(1f)
                    .verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    FragButton(
                        text = if (state.lobby.muted) "SFX: MUTED" else "SFX: ON",
                        icon = if (state.lobby.muted) Icons.Filled.VolumeOff else Icons.Filled.VolumeUp,
                        modifier = Modifier.weight(1f),
                        gradient = if (state.lobby.muted) Brush.verticalGradient(listOf(FragCrimson, Color(0xFF7F1D1D)))
                        else Brush.verticalGradient(listOf(FragLime, FragGreen)),
                        textColor = if (state.lobby.muted) Color.White else FragOutline,
                        onClick = { vm.toggleMute() },
                    )
                    FragButton(
                        text = if (state.lobby.autoFire) "AUTO-FIRE: ON" else "AUTO-FIRE: OFF",
                        modifier = Modifier.weight(1f),
                        gradient = if (state.lobby.autoFire) Brush.verticalGradient(listOf(FragAmber, FragOrangeDeep))
                        else Brush.verticalGradient(listOf(FragSlateCard, FragOutline)),
                        textColor = if (state.lobby.autoFire) FragOutline else Color.White,
                        onClick = { vm.toggleAutoFire() },
                    )
                }
                FragButton(
                    text = "AIM VIEW: ${if (state.lobby.cameraMode == CameraMode.FIRST) "FIRST-PERSON" else "THIRD-PERSON"}",
                    icon = Icons.Filled.Videocam,
                    gradient = Brush.verticalGradient(listOf(FragSky, FragBlueDeep)),
                    onClick = { vm.toggleCameraMode() },
                )
                Column {
                    Text(
                        "LOOK SENSITIVITY: ${(state.lobby.sensitivity * 100).roundToInt()}%",
                        fontFamily = DisplayFont,
                        fontWeight = FontWeight.Black,
                        fontSize = 14.sp,
                        color = FragAmber,
                    )
                    Slider(
                        value = state.lobby.sensitivity,
                        onValueChange = { vm.setSensitivity(it) },
                        valueRange = 0.4f..2.0f,
                    )
                }

                // Local Device Save Storage Card
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(14.dp))
                        .background(FragOutline.copy(alpha = 0.90f))
                        .border(1.5.dp, FragEmerald.copy(alpha = 0.65f), RoundedCornerShape(14.dp))
                        .padding(10.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        Icon(
                            imageVector = Icons.Filled.Storage,
                            contentDescription = "Local Save Storage",
                            tint = FragEmerald,
                            modifier = Modifier.size(22.dp),
                        )
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = "LOCAL AUTO-SAVE ACTIVE",
                                fontFamily = DisplayFont,
                                fontWeight = FontWeight.Black,
                                fontSize = 14.sp,
                                color = FragEmerald,
                            )
                            Text(
                                text = "$savedLabel · ${state.profile.matches} matches · ${state.profile.heroLevels.values.sum()} hero LV",
                                fontFamily = BodyFont,
                                fontSize = 10.sp,
                                color = Color(0xFFCBD5E1),
                            )
                        }
                        Box(
                            modifier = Modifier
                                .clip(RoundedCornerShape(6.dp))
                                .background(FragEmerald.copy(alpha = 0.18f))
                                .border(1.dp, FragEmerald, RoundedCornerShape(6.dp))
                                .padding(horizontal = 6.dp, vertical = 2.dp),
                        ) {
                            Text("SQLITE + BAK", fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 9.sp, color = FragEmerald)
                        }
                    }

                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        FragButton(
                            text = "Save Now",
                            icon = Icons.Filled.Save,
                            height = 38.dp,
                            fontSize = 13.sp,
                            modifier = Modifier.weight(1f),
                            gradient = Brush.verticalGradient(listOf(FragCyan, FragBlueDeep)),
                            textColor = FragOutline,
                            onClick = {
                                confirmReset = false
                                vm.saveGameNow()
                            },
                        )
                        FragButton(
                            text = if (confirmReset) "Tap to Confirm" else "Reset Save",
                            icon = Icons.Filled.DeleteForever,
                            height = 38.dp,
                            fontSize = 13.sp,
                            modifier = Modifier.weight(1f),
                            gradient = if (confirmReset) Brush.verticalGradient(listOf(FragAmber, FragCrimson))
                            else Brush.verticalGradient(listOf(FragCrimson, Color(0xFF7F1D1D))),
                            textColor = Color.White,
                            onClick = {
                                if (confirmReset) {
                                    confirmReset = false
                                    vm.resetAllProgress()
                                } else {
                                    confirmReset = true
                                }
                            },
                        )
                    }
                }

                // Recent Saved Match History
                if (state.matchHistory.isNotEmpty()) {
                    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text(
                            text = "RECENT MATCHES (${state.matchHistory.size})",
                            fontFamily = DisplayFont,
                            fontWeight = FontWeight.Black,
                            fontSize = 13.sp,
                            color = FragSky,
                        )
                        state.matchHistory.take(5).forEach { rec ->
                            val hero = FraggoData.heroById(rec.heroId)
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(10.dp))
                                    .background(FragSlateCard)
                                    .border(1.dp, (if (rec.victory) FragEmerald else FragRose).copy(alpha = 0.55f), RoundedCornerShape(10.dp))
                                    .padding(horizontal = 8.dp, vertical = 5.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                Image(
                                    painter = painterResource(hero.portraitRes),
                                    contentDescription = hero.name,
                                    contentScale = ContentScale.Crop,
                                    modifier = Modifier.size(28.dp).clip(RoundedCornerShape(7.dp)),
                                )
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(
                                        text = "${if (rec.victory) "WIN" else "LOSS"} · ${rec.mode.uppercase()}",
                                        fontFamily = DisplayFont,
                                        fontWeight = FontWeight.Black,
                                        fontSize = 12.sp,
                                        color = if (rec.victory) FragEmerald else FragRose,
                                    )
                                    Text(
                                        text = "${hero.name} · ${rec.blueScore}–${rec.redScore} · ${rec.kills}/${rec.deaths} K/D",
                                        fontFamily = BodyFont,
                                        fontSize = 10.sp,
                                        color = Color(0xFFCBD5E1),
                                    )
                                }
                                val trSign = if (rec.trophiesDelta >= 0) "+" else ""
                                Text(
                                    text = "$trSign${rec.trophiesDelta} 🏆",
                                    fontFamily = DisplayFont,
                                    fontWeight = FontWeight.Black,
                                    fontSize = 12.sp,
                                    color = if (rec.trophiesDelta >= 0) FragAmber else FragRose,
                                )
                            }
                        }
                    }
                }
            }
        }
    }

    // Hero Inspector & Skin Unlocker
    state.showHeroInspector?.let { heroId ->
        val h = FraggoData.heroById(heroId)
        val lvl = state.profile.heroLevels[heroId] ?: 1
        val bonus = FraggoData.getLevelBonus(lvl)
        val upgradeCost = FraggoData.getUpgradeCost(lvl)
        val cardCost = FraggoData.getCardsNeededForLevel(lvl)
        val ownedCards = state.lobby.heroCards[heroId] ?: 0
        val skins = FraggoData.HERO_SKINS[heroId] ?: emptyList()
        val unlockedSkins = state.profile.unlockedSkins[heroId] ?: listOf("default")
        val equippedSkin = state.profile.equippedSkins[heroId] ?: "default"

        FragDialogFrame(
            title = h.name,
            subtitle = "${h.tagline} · ${h.role.label} · ${h.rarity.label}",
            borderColor = h.accent,
            onDismiss = { vm.setShowHeroInspector(null) },
        ) {
            Row(modifier = Modifier.fillMaxWidth().weight(1f), horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                // Interactive 3D Hero Viewer Column
                Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.width(142.dp)) {
                    Box(
                        modifier = Modifier
                            .size(width = 136.dp, height = 148.dp)
                            .clip(RoundedCornerShape(14.dp))
                            .background(Brush.verticalGradient(listOf(Color(h.gradFrom), Color(h.gradTo))))
                            .border(2.5.dp, h.accent, RoundedCornerShape(14.dp)),
                    ) {
                        com.example.gl.LobbyGLStageView(
                            selectedHeroId = h.id,
                            battleDeck = state.lobby.battleDeck,
                            profile = state.profile,
                            showSquad = false,
                            inspectorMode = true,
                            modifier = Modifier.fillMaxSize(),
                        )
                        Text(
                            text = "3D · DRAG",
                            fontFamily = DisplayFont,
                            fontWeight = FontWeight.Black,
                            fontSize = 8.sp,
                            color = Color.White.copy(alpha = 0.9f),
                            modifier = Modifier
                                .align(Alignment.TopEnd)
                                .padding(5.dp)
                                .clip(RoundedCornerShape(4.dp))
                                .background(FragOutline.copy(alpha = 0.75f))
                                .padding(horizontal = 4.dp, vertical = 1.dp),
                        )
                    }
                    Spacer(Modifier.height(6.dp))
                    FragButton(
                        text = "UP LV${lvl + 1} (${upgradeCost}C)",
                        fontSize = 12.sp,
                        height = 36.dp,
                        gradient = Brush.verticalGradient(listOf(FragAmber, FragOrangeDeep)),
                        textColor = FragOutline,
                        onClick = { vm.upgradeHero(heroId) },
                    )
                    Text(
                        text = "CARDS: $ownedCards / $cardCost",
                        fontFamily = DisplayFont,
                        fontWeight = FontWeight.Black,
                        fontSize = 10.sp,
                        color = if (ownedCards >= cardCost) FragLime else Color(0xFF94A3B8),
                    )
                }
                // Stats + Abilities + Skins
                LazyColumn(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    item { Text(h.bio, fontSize = 11.sp, color = Color(0xFFCBD5E1)) }
                    item {
                        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            RewardPill("HP ${(h.maxHp * bonus).roundToInt()}", FragEmerald)
                            RewardPill("DMG ${(h.damage * bonus).roundToInt()}", FragRose)
                            RewardPill("SPD ${h.speed.roundToInt()}", FragSky)
                        }
                    }
                    item {
                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .clip(RoundedCornerShape(10.dp))
                                .background(FragSlateCard)
                                .padding(8.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            Icon(abilityVector(h.abilityIcon), null, tint = h.accent, modifier = Modifier.size(22.dp))
                            Column {
                                Text("SKILL: ${h.abilityName}", fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 13.sp, color = h.accent)
                                Text(h.abilityDesc, fontSize = 10.sp, color = Color(0xFFCBD5E1))
                            }
                        }
                    }
                    item {
                        Text("SKINS", fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 13.sp, color = FragAmber)
                        Spacer(Modifier.height(4.dp))
                        LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                            items(skins) { skin ->
                                val isUnlocked = skin.id in unlockedSkins
                                val isEq = equippedSkin == skin.id
                                Column(
                                    modifier = Modifier
                                        .width(102.dp)
                                        .clip(RoundedCornerShape(10.dp))
                                        .background(FragSlateCard)
                                        .border(2.dp, if (isEq) FragAmber else Color(skin.auraHex).copy(alpha = 0.6f), RoundedCornerShape(10.dp))
                                        .clickable { vm.unlockOrEquipSkin(heroId, skin) }
                                        .padding(6.dp),
                                    horizontalAlignment = Alignment.CenterHorizontally,
                                ) {
                                    Text(skin.name, fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 11.sp, color = Color.White, maxLines = 1, textAlign = TextAlign.Center)
                                    Text(
                                        text = when {
                                            isEq -> "EQUIPPED"
                                            isUnlocked -> "EQUIP"
                                            skin.unlockType == "coins" -> "${skin.cost} COINS"
                                            skin.unlockType == "gems" -> "${skin.cost} GEMS"
                                            else -> "CODE: ${skin.codeName}"
                                        },
                                        fontFamily = DisplayFont,
                                        fontWeight = FontWeight.Black,
                                        fontSize = 10.sp,
                                        color = if (isEq) FragAmber else if (isUnlocked) FragLime else Color(skin.auraHex),
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun RewardPill(label: String, color: Color) {
    Box(
        modifier = Modifier
            .clip(RoundedCornerShape(8.dp))
            .background(color.copy(alpha = 0.16f))
            .border(1.5.dp, color, RoundedCornerShape(8.dp))
            .padding(horizontal = 8.dp, vertical = 3.dp),
    ) {
        Text(label, fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 12.sp, color = color)
    }
}
