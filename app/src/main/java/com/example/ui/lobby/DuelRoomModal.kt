package com.example.ui.lobby

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.example.data.FraggoData
import com.example.ui.FraggoUiState
import com.example.ui.FraggoViewModel
import com.example.ui.components.FragButton
import com.example.ui.theme.*

/**
 * 1v1 Custom Room Modal.
 * Fixes the original server.ts bug that only allowed 6 heroes — ALL 10 FRAGGO heroes work here!
 */
@Composable
fun DuelRoomModal(state: FraggoUiState, vm: FraggoViewModel) {
    if (!state.showDuelModal) return

    val context = LocalContext.current
    var tab by remember { mutableStateOf("host") }
    var hostRoomId by remember { mutableStateOf(FraggoData.generate8DigitRoomId()) }
    var hostPassword by remember { mutableStateOf("1234") }
    var joinRoomId by remember { mutableStateOf("") }
    var joinPassword by remember { mutableStateOf("") }
    var pickedHeroId by remember(state.lobby.selectedHeroId) { mutableStateOf(state.lobby.selectedHeroId) }

    Dialog(
        onDismissRequest = { vm.setShowDuelModal(false) },
        properties = DialogProperties(usePlatformDefaultWidth = false),
    ) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(Color(0xE0020617))
                .padding(14.dp),
            contentAlignment = Alignment.Center,
        ) {
            Column(
                modifier = Modifier
                    .widthIn(max = 580.dp)
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(22.dp))
                    .background(FragNavyPanel)
                    .border(3.5.dp, FragAmber, RoundedCornerShape(22.dp))
                    .padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.fillMaxWidth()) {
                    Box(
                        modifier = Modifier
                            .size(40.dp)
                            .clip(RoundedCornerShape(10.dp))
                            .background(Brush.verticalGradient(listOf(FragAmber, FragOrangeDeep)))
                            .border(2.dp, FragOutline, RoundedCornerShape(10.dp)),
                        contentAlignment = Alignment.Center,
                    ) {
                        Icon(Icons.Filled.SportsKabaddi, null, tint = FragOutline, modifier = Modifier.size(24.dp))
                    }
                    Spacer(Modifier.width(10.dp))
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = "1v1 CUSTOM ROOM",
                            fontFamily = DisplayFont,
                            fontWeight = FontWeight.Black,
                            fontStyle = FontStyle.Italic,
                            fontSize = 24.sp,
                            color = Color.White,
                            lineHeight = 24.sp,
                        )
                        Text(
                            text = "LUNA + 5 Copies · 8-Digit ID · 4-Digit Pass · First to 5 KOs",
                            fontFamily = BodyFont,
                            fontSize = 11.sp,
                            color = FragSky,
                        )
                    }
                    IconButton(onClick = { vm.setShowDuelModal(false) }) {
                        Icon(Icons.Filled.Close, contentDescription = "Close", tint = Color.White)
                    }
                }

                if (state.duelError.isNotEmpty()) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(10.dp))
                            .background(FragCrimson.copy(alpha = 0.2f))
                            .border(1.5.dp, FragRose, RoundedCornerShape(10.dp))
                            .padding(horizontal = 10.dp, vertical = 6.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text(state.duelError, fontSize = 11.sp, color = Color(0xFFFECDD3), modifier = Modifier.weight(1f))
                        IconButton(onClick = { vm.clearDuelError() }) {
                            Icon(Icons.Filled.Close, contentDescription = "Dismiss error", tint = FragRose, modifier = Modifier.size(16.dp))
                        }
                    }
                }

                val room = state.duelRoom
                if (room != null) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(14.dp))
                            .background(FragOutline)
                            .border(2.dp, FragSky.copy(alpha = 0.6f), RoundedCornerShape(14.dp))
                            .padding(12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween,
                    ) {
                        Column {
                            Text("ROOM ID: ${room.roomId}", fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 22.sp, color = FragAmber)
                            Text("PASSWORD: ${room.password}", fontFamily = DisplayFont, fontWeight = FontWeight.Bold, fontSize = 14.sp, color = Color.White)
                        }
                        FragButton(
                            text = "Copy",
                            icon = Icons.Filled.ContentCopy,
                            modifier = Modifier.width(102.dp),
                            height = 38.dp,
                            onClick = {
                                val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as ClipboardManager
                                cm.setPrimaryClip(ClipData.newPlainText("FRAGGO Room", "Room ID: ${room.roomId} | Pass: ${room.password}"))
                                vm.showToast("Room credentials copied!")
                            },
                        )
                    }

                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        FragButton(
                            text = "Start 1v1 vs AI Bot",
                            icon = Icons.Filled.SmartToy,
                            modifier = Modifier.weight(1f),
                            gradient = Brush.verticalGradient(listOf(FragAmber, FragOrangeDeep)),
                            textColor = FragOutline,
                            onClick = { vm.startDuelVsBot(pickedHeroId) },
                        )
                        FragButton(
                            text = "Leave",
                            modifier = Modifier.width(96.dp),
                            gradient = Brush.verticalGradient(listOf(FragCrimson, Color(0xFF7F1D1D))),
                            onClick = { vm.leaveDuelRoom() },
                        )
                    }
                } else {
                    // Host / Join Switcher
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        FragButton(
                            text = "Host Room",
                            modifier = Modifier.weight(1f),
                            height = 36.dp,
                            gradient = if (tab == "host") Brush.verticalGradient(listOf(FragSky, FragBlueDeep))
                            else Brush.verticalGradient(listOf(FragSlateCard, FragOutline)),
                            onClick = {
                                tab = "host"
                                vm.clearDuelError()
                            },
                        )
                        FragButton(
                            text = "Join Room",
                            modifier = Modifier.weight(1f),
                            height = 36.dp,
                            gradient = if (tab == "join") Brush.verticalGradient(listOf(FragCrimson, Color(0xFF9F1239)))
                            else Brush.verticalGradient(listOf(FragSlateCard, FragOutline)),
                            onClick = {
                                tab = "join"
                                vm.clearDuelError()
                            },
                        )
                    }

                    // LUNA + 5 Copy Cards Picker
                    LazyRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                        items(FraggoData.HEROES, key = { it.id }) { h ->
                            val selected = pickedHeroId == h.id
                            Column(
                                modifier = Modifier
                                    .width(58.dp)
                                    .clip(RoundedCornerShape(10.dp))
                                    .background(if (selected) FragAmber.copy(alpha = 0.2f) else FragOutline)
                                    .border(2.dp, if (selected) FragAmber else Color(0xFF334155), RoundedCornerShape(10.dp))
                                    .clickable {
                                        pickedHeroId = h.id
                                        vm.updateDuelHero(h.id)
                                    }
                                    .padding(3.dp),
                                horizontalAlignment = Alignment.CenterHorizontally,
                            ) {
                                Image(
                                    painter = painterResource(h.portraitRes),
                                    contentDescription = h.name,
                                    contentScale = ContentScale.Crop,
                                    modifier = Modifier.size(44.dp).clip(RoundedCornerShape(7.dp)),
                                )
                                Text(h.name, fontFamily = DisplayFont, fontWeight = FontWeight.Black, fontSize = 9.sp, color = Color.White, maxLines = 1)
                            }
                        }
                    }

                    if (tab == "host") {
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                            OutlinedTextField(
                                value = hostRoomId,
                                onValueChange = { hostRoomId = it.filter(Char::isDigit).take(8) },
                                label = { Text("8-Digit Room ID") },
                                singleLine = true,
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                modifier = Modifier.weight(1.4f),
                            )
                            IconButton(onClick = { hostRoomId = FraggoData.generate8DigitRoomId() }) {
                                Icon(Icons.Filled.Refresh, contentDescription = "Random ID", tint = FragSky)
                            }
                            OutlinedTextField(
                                value = hostPassword,
                                onValueChange = { hostPassword = it.filter(Char::isDigit).take(4) },
                                label = { Text("4-Digit Pass") },
                                singleLine = true,
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                modifier = Modifier.weight(0.9f),
                            )
                        }
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            FragButton(
                                text = "Create Room",
                                modifier = Modifier.weight(1f),
                                gradient = Brush.verticalGradient(listOf(FragSky, FragBlueDeep)),
                                onClick = { vm.hostDuelRoom(hostRoomId, hostPassword, pickedHeroId) },
                            )
                            FragButton(
                                text = "Instant 1v1 vs AI",
                                icon = Icons.Filled.SmartToy,
                                modifier = Modifier.weight(1f),
                                gradient = Brush.verticalGradient(listOf(FragAmber, FragOrangeDeep)),
                                textColor = FragOutline,
                                onClick = { vm.startDuelVsBot(pickedHeroId) },
                            )
                        }
                    } else {
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            OutlinedTextField(
                                value = joinRoomId,
                                onValueChange = { joinRoomId = it.filter(Char::isDigit).take(8) },
                                label = { Text("8-Digit Room ID") },
                                singleLine = true,
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                modifier = Modifier.weight(1.4f),
                            )
                            OutlinedTextField(
                                value = joinPassword,
                                onValueChange = { joinPassword = it.filter(Char::isDigit).take(4) },
                                label = { Text("4-Digit Pass") },
                                singleLine = true,
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                modifier = Modifier.weight(0.9f),
                            )
                        }
                        FragButton(
                            text = "Join Local Room",
                            gradient = Brush.verticalGradient(listOf(FragCrimson, Color(0xFF9F1239))),
                            onClick = { vm.joinDuelRoom(joinRoomId, joinPassword, pickedHeroId) },
                        )
                    }
                }
            }
        }
    }
}
