package com.example.data

import android.content.Context
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json

class FraggoRepository(context: Context) {
    private val prefs = context.getSharedPreferences("fraggo_prefs_v1", Context.MODE_PRIVATE)
    private val json = Json {
        ignoreUnknownKeys = true
        encodeDefaults = true
    }

    fun loadProfile(): PlayerProfile {
        val raw = prefs.getString(KEY_PROFILE, null) ?: return PlayerProfile()
        return runCatching {
            val loaded = json.decodeFromString<PlayerProfile>(raw)
            loaded.copy(
                heroLevels = FraggoData.defaultHeroLevels() + loaded.heroLevels,
                unlockedSkins = FraggoData.defaultUnlockedSkins().mapValues { (id, def) ->
                    (def + (loaded.unlockedSkins[id] ?: emptyList())).distinct()
                },
                equippedSkins = FraggoData.defaultEquippedSkins() + loaded.equippedSkins,
            )
        }.getOrDefault(PlayerProfile())
    }

    fun saveProfile(profile: PlayerProfile) {
        prefs.edit().putString(KEY_PROFILE, json.encodeToString(profile)).apply()
    }

    fun loadLobby(): LobbyState {
        val raw = prefs.getString(KEY_LOBBY, null)
            ?: return LobbyState(chestSlots = FraggoData.defaultChestSlots())
        return runCatching {
            val loaded = json.decodeFromString<LobbyState>(raw)
            val validIds = FraggoData.HEROES.map { it.id }.toSet()
            val cleanedDeck = loaded.battleDeck.filter { it in validIds }.distinct().toMutableList()
            for (h in FraggoData.HEROES) {
                if (cleanedDeck.size >= 4) break
                if (h.id !in cleanedDeck) cleanedDeck.add(h.id)
            }
            val slots = (0..3).map { i -> loaded.chestSlots.getOrNull(i) }
            loaded.copy(
                battleDeck = cleanedDeck.take(4),
                selectedHeroId = if (loaded.selectedHeroId in validIds) loaded.selectedHeroId else "longshot",
                chestSlots = slots,
                heroCards = FraggoData.defaultHeroCards() + loaded.heroCards,
                playerName = loaded.playerName.trim().ifEmpty { "Pilot" },
            )
        }.getOrDefault(LobbyState(chestSlots = FraggoData.defaultChestSlots()))
    }

    fun saveLobby(lobby: LobbyState) {
        prefs.edit().putString(KEY_LOBBY, json.encodeToString(lobby)).apply()
    }

    fun loadOfflineRooms(): Map<String, StoredDuelRoom> {
        val raw = prefs.getString(KEY_ROOMS, null) ?: return emptyMap()
        return runCatching {
            json.decodeFromString<Map<String, StoredDuelRoom>>(raw)
        }.getOrDefault(emptyMap())
    }

    fun saveOfflineRooms(rooms: Map<String, StoredDuelRoom>) {
        prefs.edit().putString(KEY_ROOMS, json.encodeToString(rooms)).apply()
    }

    companion object {
        private const val KEY_PROFILE = "profile_json"
        private const val KEY_LOBBY = "lobby_json"
        private const val KEY_ROOMS = "offline_rooms_json"
    }
}
