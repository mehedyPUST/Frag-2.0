package com.example.ui.game

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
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
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.*
import com.example.game.MatchHudSnapshot
import com.example.game.RadarBlip
import com.example.ui.components.ChestGraphic
import com.example.ui.components.FragButton
import com.example.ui.theme.*
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

@Composable
fun TacticalRadar(
    blips: List<RadarBlip>,
    modifier: Modifier = Modifier,
) {
    val halfW = FraggoData.ARENA_HALF_W
    val halfL = FraggoData.ARENA_HALF_L
    Box(
        modifier = modifier
            .size(width = 78.dp, height = 96.dp)
            .clip(RoundedCornerShape(10.dp))
            .background(FragOutline.copy(alpha = 0.80f))
            .border(1.5.dp, FragSky.copy(alpha = 0.55f), RoundedCornerShape(10.dp))
            .padding(4.dp),
    ) {
        Canvas(modifier = Modifier.fillMaxSize()) {
            val w = size.width
            val h = size.height
            // Subtle tactical radar grid
            for (g in 1..3) {
                val gy = h * (g / 4f)
                drawLine(FragSky.copy(alpha = 0.14f), Offset(0f, gy), Offset(w, gy), strokeWidth = 1f)
            }
            drawLine(FragSky.copy(alpha = 0.14f), Offset(w * 0.5f, 0f), Offset(w * 0.5f, h), strokeWidth = 1f)
            // Centerline
            drawLine(
                color = FragAmber.copy(alpha = 0.45f),
                start = Offset(0f, h * 0.5f),
                end = Offset(w, h * 0.5f),
                strokeWidth = 1.5f,
            )
            // Walls
            FraggoData.ARENA_OBSTACLES.forEach { obs ->
                val x1 = ((obs.minX + halfW) / (halfW * 2f)) * w
                val x2 = ((obs.maxX + halfW) / (halfW * 2f)) * w
                val y1 = ((obs.minZ + halfL) / (halfL * 2f)) * h
                val y2 = ((obs.maxZ + halfL) / (halfL * 2f)) * h
                drawRect(
                    color = Color(0xFF475569).copy(alpha = 0.55f),
                    topLeft = Offset(x1, y1),
                    size = Size((x2 - x1).coerceAtLeast(1.5f), (y2 - y1).coerceAtLeast(1.5f)),
                )
            }
            // Blips
            blips.forEach { b ->
                val bx = (((b.x + halfW) / (halfW * 2f)) * w).coerceIn(3f, w - 3f)
                val by = (((b.z + halfL) / (halfL * 2f)) * h).coerceIn(3f, h - 3f)
                val col = when {
                    b.isPlayer -> FragAmber
                    b.team == Team.BLUE -> FragSky
                    else -> FragRose
                }
                when (b.kind) {
                    "core" -> drawRect(col, topLeft = Offset(bx - 4f, by - 4f), size = Size(8f, 8f))
                    "bunker" -> drawRect(col, topLeft = Offset(bx - 3f, by - 3f), size = Size(6f, 6f))
                    else -> {
                        if (b.isPlayer) {
                            val dir = b.yaw - (PI / 2.0).toFloat()
                            val p = Path().apply {
                                moveTo(bx + cos(dir) * 6f, by + sin(dir) * 6f)
                                lineTo(bx + cos(dir + 2.3f) * 4.5f, by + sin(dir + 2.3f) * 4.5f)
                                lineTo(bx + cos(dir - 2.3f) * 4.5f, by + sin(dir - 2.3f) * 4.5f)
                                close()
                            }
                            drawPath(p, FragAmber)
                        } else {
                            drawCircle(col, radius = 3.2f, center = Offset(bx, by))
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun ScopeAdsOverlay(scopeType: String, accentColor: Color, modifier: Modifier = Modifier) {
    Canvas(modifier = modifier.fillMaxSize()) {
        val w = size.width
        val h = size.height
        val cx = w * 0.5f
        val cy = h * 0.5f
        if (scopeType == "scope") {
            val scopeR = minOf(w, h) * 0.41f
            // Heavy dark vignette outside circular scope lens
            val outer = Path().apply {
                addRect(androidx.compose.ui.geometry.Rect(0f, 0f, w, h))
                addOval(androidx.compose.ui.geometry.Rect(cx - scopeR, cy - scopeR, cx + scopeR, cy + scopeR))
                fillType = androidx.compose.ui.graphics.PathFillType.EvenOdd
            }
            drawPath(outer, Color(0xF0020617))
            drawCircle(accentColor.copy(alpha = 0.7f), radius = scopeR, center = Offset(cx, cy), style = Stroke(width = 4f))
            // Optical reticle lines
            drawLine(Color.Black.copy(alpha = 0.85f), Offset(cx - scopeR, cy), Offset(cx + scopeR, cy), strokeWidth = 2f)
            drawLine(Color.Black.copy(alpha = 0.85f), Offset(cx, cy - scopeR), Offset(cx, cy + scopeR), strokeWidth = 2f)
            // Range ticks
            for (t in -3..3) {
                if (t == 0) continue
                val tx = cx + t * (scopeR * 0.22f)
                val ty = cy + t * (scopeR * 0.22f)
                drawLine(accentColor.copy(alpha = 0.85f), Offset(tx, cy - 6f), Offset(tx, cy + 6f), strokeWidth = 2f)
                drawLine(accentColor.copy(alpha = 0.85f), Offset(cx - 6f, ty), Offset(cx + 6f, ty), strokeWidth = 2f)
            }
            drawCircle(FragCrimson, radius = 4f, center = Offset(cx, cy))
        } else {
            // Subtle red-dot reflex vignette
            drawRect(
                brush = Brush.radialGradient(
                    colors = listOf(Color.Transparent, Color(0x99020617)),
                    center = Offset(cx, cy),
                    radius = minOf(w, h) * 0.65f,
                ),
            )
            drawCircle(accentColor.copy(alpha = 0.65f), radius = 22f, center = Offset(cx, cy), style = Stroke(width = 2.5f))
            drawCircle(FragCrimson, radius = 3.5f, center = Offset(cx, cy))
        }
    }
}

@Composable
fun ScoreboardOverlay(
    hud: MatchHudSnapshot,
    onClose: () -> Unit,
) {
    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xB8020617))
            .clickable(onClick = onClose)
            .padding(16.dp),
        contentAlignment = Alignment.Center,
    ) {
        Column(
            modifier = Modifier
                .widthIn(max = 560.dp)
                .fillMaxWidth()
                .clip(RoundedCornerShape(20.dp))
                .background(FragNavyPanel)
                .border(3.dp, FragSky, RoundedCornerShape(20.dp))
                .clickable(enabled = false) {}
                .padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            Row(modifier = Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Filled.Leaderboard, contentDescription = null, tint = FragAmber, modifier = Modifier.size(22.dp))
                Spacer(Modifier.width(8.dp))
                Text(
                    text = "LIVE SCOREBOARD",
                    fontFamily = DisplayFont,
                    fontWeight = FontWeight.Black,
                    fontStyle = FontStyle.Italic,
                    fontSize = 22.sp,
                    color = Color.White,
                    modifier = Modifier.weight(1f),
                )
                Text(
                    text = "BLUE ${hud.blueKills}  –  ${hud.redKills} RED",
                    fontFamily = DisplayFont,
                    fontWeight = FontWeight.Black,
                    fontSize = 16.sp,
                    color = FragAmber,
                )
                IconButton(onClick = onClose) {
                    Icon(Icons.Filled.Close, contentDescription = "Close scoreboard", tint = Color.White)
                }
            }
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                ScoreboardTeamColumn(
                    title = "BLUE SQUAD",
                    color = FragSky,
                    entries = hud.scoreboard.filter { it.team == Team.BLUE },
                    modifier = Modifier.weight(1f),
                )
                ScoreboardTeamColumn(
                    title = "RED SQUAD",
                    color = FragRose,
                    entries = hud.scoreboard.filter { it.team == Team.RED },
                    modifier = Modifier.weight(1f),
                )
            }
        }
    }
}

@Composable
private fun ScoreboardTeamColumn(
    title: String,
    color: Color,
    entries: List<com.example.game.ScoreboardEntry>,
    modifier: Modifier = Modifier,
) {
    Column(
        modifier = modifier
            .clip(RoundedCornerShape(12.dp))
            .background(FragOutline)
            .border(1.5.dp, color.copy(alpha = 0.5f), RoundedCornerShape(12.dp))
            .padding(8.dp),
        verticalArrangement = Arrangement.spacedBy(4.dp),
    ) {
        Text(title, fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 13.sp, color = color)
        LazyColumn(modifier = Modifier.heightIn(max = 180.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            items(entries, key = { it.id }) { e ->
                val hero = FraggoData.heroById(e.heroId)
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(8.dp))
                        .background(if (e.isPlayer) color.copy(alpha = 0.22f) else FragSlateCard)
                        .padding(horizontal = 6.dp, vertical = 4.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    Image(
                        painter = painterResource(hero.portraitRes),
                        contentDescription = hero.name,
                        contentScale = ContentScale.Crop,
                        modifier = Modifier.size(26.dp).clip(CircleShape),
                    )
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = if (e.isPlayer) "${e.name} (YOU)" else e.name,
                            fontFamily = DisplayFont,
                            fontWeight = FontWeight.Black,
                            fontSize = 12.sp,
                            color = if (e.alive) Color.White else Color(0xFF94A3B8),
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                        )
                        Text("${e.damage} DMG", fontFamily = BodyFont, fontSize = 9.sp, color = Color(0xFF94A3B8))
                    }
                    Text(
                        text = "${e.kills}/${e.deaths}",
                        fontFamily = DisplayFont,
                        fontWeight = FontWeight.Black,
                        fontSize = 13.sp,
                        color = FragAmber,
                    )
                }
            }
        }
    }
}

@Composable
fun PauseOverlay(
    onResume: () -> Unit,
    onRestart: () -> Unit,
    onLobby: () -> Unit,
) {
    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xC8020617))
            .padding(20.dp),
        contentAlignment = Alignment.Center,
    ) {
        Column(
            modifier = Modifier
                .widthIn(max = 360.dp)
                .fillMaxWidth()
                .clip(RoundedCornerShape(22.dp))
                .background(FragNavyPanel)
                .border(3.dp, FragSky, RoundedCornerShape(22.dp))
                .padding(18.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Text(
                text = "MATCH PAUSED",
                fontFamily = DisplayFont,
                fontWeight = FontWeight.Black,
                fontStyle = FontStyle.Italic,
                fontSize = 30.sp,
                color = Color.White,
            )
            FragButton(
                text = "Resume",
                icon = Icons.Filled.PlayArrow,
                gradient = Brush.verticalGradient(listOf(FragAmber, FragOrangeDeep)),
                textColor = FragOutline,
                modifier = Modifier.fillMaxWidth().testTag("resume_button"),
                onClick = onResume,
            )
            FragButton(
                text = "Restart Match",
                icon = Icons.Filled.Refresh,
                gradient = Brush.verticalGradient(listOf(FragSky, FragBlueDeep)),
                modifier = Modifier.fillMaxWidth().testTag("restart_button"),
                onClick = onRestart,
            )
            FragButton(
                text = "Back to Lobby",
                icon = Icons.Filled.Home,
                gradient = Brush.verticalGradient(listOf(FragCrimson, Color(0xFF7F1D1D))),
                modifier = Modifier.fillMaxWidth().testTag("lobby_button"),
                onClick = onLobby,
            )
        }
    }
}

@Composable
fun MatchResultOverlay(
    result: ArenaMatchResult,
    mvpHeroId: String = "longshot",
    onPlayAgain: () -> Unit,
    onLobby: () -> Unit,
) {
    val isWin = result.victory
    val accent = if (isWin) FragAmber else FragRose
    val secondaryAccent = if (isWin) FragCyan else FragOrange
    val hero = FraggoData.heroById(mvpHeroId)
    val grade = when {
        isWin && result.playerKills >= 6 -> "S+"
        isWin && result.playerKills >= 4 -> "S"
        isWin -> "A"
        result.playerKills >= 3 -> "B"
        else -> "C"
    }
    val gradeColor = when (grade) {
        "S+" -> FragAmber
        "S" -> FragCyan
        "A" -> FragEmerald
        "B" -> FragSky
        else -> FragRose
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(
                Brush.radialGradient(
                    colors = if (isWin) {
                        listOf(Color(0xD811316E), Color(0xE80A193B), Color(0xF2040C20))
                    } else {
                        listOf(Color(0xDC6B0A24), Color(0xE8320619), Color(0xF4140410))
                    }
                )
            )
            .padding(14.dp),
        contentAlignment = Alignment.Center,
    ) {
        Column(
            modifier = Modifier
                .widthIn(max = 560.dp)
                .fillMaxWidth()
                .verticalScroll(rememberScrollState()),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            // Slanted FRAG Pro Shooter Broadcast Header Ribbon protruding above card
            Box(
                modifier = Modifier
                    .graphicsLayer { rotationZ = -2.2f }
                    .shadow(18.dp, RoundedCornerShape(14.dp), ambientColor = accent, spotColor = accent)
                    .clip(RoundedCornerShape(14.dp))
                    .background(
                        Brush.horizontalGradient(
                            if (isWin) {
                                listOf(FragOrangeDeep, FragAmber, Color(0xFFFFEC73), FragAmber, FragOrangeDeep)
                            } else {
                                listOf(Color(0xFF7F1D1D), FragCrimson, FragRose, FragCrimson, Color(0xFF7F1D1D))
                            }
                        )
                    )
                    .border(3.dp, Color.White.copy(alpha = 0.9f), RoundedCornerShape(14.dp))
                    .padding(horizontal = 32.dp, vertical = 6.dp),
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Icon(
                        imageVector = if (isWin) Icons.Filled.EmojiEvents else Icons.Filled.Warning,
                        contentDescription = null,
                        tint = if (isWin) FragOutline else FragAmber,
                        modifier = Modifier.size(30.dp),
                    )
                    Text(
                        text = if (isWin) "VICTORY!" else "DEFEAT",
                        fontFamily = DisplayFont,
                        fontWeight = FontWeight.Black,
                        fontStyle = FontStyle.Italic,
                        fontSize = 36.sp,
                        letterSpacing = 2.sp,
                        color = if (isWin) FragOutline else Color.White,
                        lineHeight = 34.sp,
                    )
                }
            }

            Spacer(Modifier.height(6.dp))

            // Main broadcast result card
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .shadow(16.dp, RoundedCornerShape(24.dp), ambientColor = accent, spotColor = accent)
                    .clip(RoundedCornerShape(24.dp))
                    .background(
                        Brush.verticalGradient(
                            listOf(
                                if (isWin) Color(0xFF15346F) else Color(0xFF4A0E20),
                                FragNavyDeep,
                                FragOutline,
                            )
                        )
                    )
                    .border(3.dp, accent, RoundedCornerShape(24.dp))
                    .padding(14.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        Box {
                            Image(
                                painter = painterResource(hero.portraitRes),
                                contentDescription = hero.name,
                                contentScale = ContentScale.Crop,
                                modifier = Modifier
                                    .size(56.dp)
                                    .clip(RoundedCornerShape(14.dp))
                                    .border(2.5.dp, accent, RoundedCornerShape(14.dp)),
                            )
                            Box(
                                modifier = Modifier
                                    .align(Alignment.BottomEnd)
                                    .clip(RoundedCornerShape(5.dp))
                                    .background(accent)
                                    .padding(horizontal = 5.dp, vertical = 1.dp),
                            ) {
                                Text(
                                    text = if (isWin) "MVP" else "BEST",
                                    fontFamily = DisplayFont,
                                    fontWeight = FontWeight.Black,
                                    fontSize = 8.sp,
                                    color = FragOutline,
                                )
                            }
                        }
                        Column {
                            Text(
                                text = hero.name.uppercase(),
                                fontFamily = DisplayFont,
                                fontWeight = FontWeight.Black,
                                fontStyle = FontStyle.Italic,
                                fontSize = 22.sp,
                                color = Color.White,
                                lineHeight = 22.sp,
                            )
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(6.dp),
                            ) {
                                Box(
                                    modifier = Modifier
                                        .clip(RoundedCornerShape(6.dp))
                                        .background(secondaryAccent.copy(alpha = 0.22f))
                                        .border(1.dp, secondaryAccent.copy(alpha = 0.65f), RoundedCornerShape(6.dp))
                                        .padding(horizontal = 7.dp, vertical = 2.dp),
                                ) {
                                    Text(
                                        text = "FINAL  ${result.blueScore} – ${result.redScore}",
                                        fontFamily = DisplayFont,
                                        fontWeight = FontWeight.Black,
                                        fontSize = 11.sp,
                                        color = secondaryAccent,
                                    )
                                }
                                Text(
                                    text = if (isWin) "ARENA DOMINATED" else "REMATCH READY",
                                    fontFamily = BodyFont,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 10.sp,
                                    color = Color(0xFFCBD5E1),
                                )
                            }
                        }
                    }
                    // Combat Grade Medal
                    Column(
                        modifier = Modifier
                            .clip(RoundedCornerShape(14.dp))
                            .background(
                                Brush.verticalGradient(listOf(gradeColor.copy(alpha = 0.28f), FragOutline))
                            )
                            .border(2.5.dp, gradeColor, RoundedCornerShape(14.dp))
                            .padding(horizontal = 14.dp, vertical = 6.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                    ) {
                        Text("GRADE", fontFamily = DisplayFont, fontWeight = FontWeight.Bold, fontSize = 9.sp, color = Color(0xFFCBD5E1), lineHeight = 9.sp)
                        Text(grade, fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontStyle = FontStyle.Italic, fontSize = 26.sp, color = gradeColor, lineHeight = 26.sp)
                    }
                }

                // Stats Strip
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    ResultStatChip("SCORE", "${result.blueScore} – ${result.redScore}", FragSky, Modifier.weight(1f))
                    ResultStatChip("ELIMS", "${result.playerKills} / ${result.playerDeaths}D", FragAmber, Modifier.weight(1f))
                    ResultStatChip("BUNKERS", "${result.bunkersDestroyed}", FragEmerald, Modifier.weight(1f))
                    ResultStatChip("DAMAGE", "${result.playerDamage}", FragFuchsia, Modifier.weight(1f))
                }

                // Rewards Strip
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(14.dp))
                        .background(FragOutline.copy(alpha = 0.90f))
                        .border(1.5.dp, accent.copy(alpha = 0.45f), RoundedCornerShape(14.dp))
                        .padding(horizontal = 12.dp, vertical = 8.dp),
                    horizontalArrangement = Arrangement.SpaceEvenly,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    RewardBadge("+${result.rewardCoins}", "COINS", FragAmber)
                    RewardBadge("+${result.rewardGems}", "GEMS", FragFuchsia)
                    RewardBadge("+${result.rewardXp}", "XP", FragSky)
                    val trPrefix = if (result.rewardTrophies >= 0) "+" else ""
                    RewardBadge("$trPrefix${result.rewardTrophies}", "TROPHY", if (result.rewardTrophies >= 0) FragEmerald else FragRose)
                    RewardBadge("+${result.giftsEarned}", "GIFTS", FragPink)
                    result.chestEarned?.let { tier ->
                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                            ChestGraphic(tier, size = 32.dp)
                            Text(tier.title.uppercase(), fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 8.sp, color = FragAmber)
                        }
                    }
                }

                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    FragButton(
                        text = if (isWin) "Play Again" else "Rematch",
                        icon = Icons.Filled.PlayArrow,
                        gradient = Brush.verticalGradient(listOf(FragAmber, FragOrangeDeep)),
                        textColor = FragOutline,
                        modifier = Modifier.weight(1f).testTag("play_again_button"),
                        onClick = onPlayAgain,
                    )
                    FragButton(
                        text = "Lobby",
                        icon = Icons.Filled.Home,
                        gradient = Brush.verticalGradient(listOf(FragSky, FragBlueDeep)),
                        modifier = Modifier.weight(1f).testTag("result_lobby_button"),
                        onClick = onLobby,
                    )
                }
            }
        }
    }
}

@Composable
private fun ResultStatChip(label: String, value: String, color: Color, modifier: Modifier = Modifier) {
    Column(
        modifier = modifier
            .clip(RoundedCornerShape(10.dp))
            .background(FragOutline.copy(alpha = 0.85f))
            .border(1.5.dp, color.copy(alpha = 0.45f), RoundedCornerShape(10.dp))
            .padding(vertical = 6.dp, horizontal = 4.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Text(label, fontFamily = DisplayFont, fontWeight = FontWeight.Bold, fontSize = 9.sp, color = Color(0xFF94A3B8))
        Text(value, fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 15.sp, color = color, maxLines = 1)
    }
}

@Composable
private fun RewardBadge(value: String, label: String, color: Color) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Text(value, fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 17.sp, color = color)
        Text(label, fontFamily = DisplayFont, fontWeight = FontWeight.Bold, fontSize = 8.sp, color = Color(0xFFCBD5E1))
    }
}
