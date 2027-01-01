package com.example.data

import android.content.Context
import android.util.Log
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json

class FraggoRepository(context: Context) {
    private val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    private val lock = Any()
    private val json = Json {
        ignoreUnknownKeys = true
        encodeDefaults = true
        coerceInputValues = true
    }

    fun loadProfile(): PlayerProfile = synchronized(lock) {
        val raw = prefs.getString(KEY_PROFILE, null)
        val hasBackup = prefs.contains(KEY_BACKUP_COINS) || prefs.contains(KEY_BACKUP_GEMS)
        if (raw == null) {
            return if (hasBackup) restoreProfileFromBackup(PlayerProfile()) else PlayerProfile()
        }
        return runCatching {
            val loaded = json.decodeFromString<PlayerProfile>(raw)
            loaded.copy(
                coins = if (loaded.coins < 0 && hasBackup) prefs.getInt(KEY_BACKUP_COINS, 450) else loaded.coins,
                gems = if (loaded.gems < 0 && hasBackup) prefs.getInt(KEY_BACKUP_GEMS, 40) else loaded.gems,
                heroLevels = FraggoData.defaultHeroLevels() + loaded.heroLevels,
                unlockedSkins = FraggoData.defaultUnlockedSkins().mapValues { (id, def) ->
                    (def + (loaded.unlockedSkins[id] ?: emptyList())).distinct()
                },
                equippedSkins = FraggoData.defaultEquippedSkins() + loaded.equippedSkins,
            )
        }.getOrElse { err ->
            Log.e(TAG, "Failed to decode profile JSON; recovering currency/stats from backup keys", err)
            restoreProfileFromBackup(PlayerProfile())
        }
    }

    private fun restoreProfileFromBackup(base: PlayerProfile): PlayerProfile = base.copy(
        coins = prefs.getInt(KEY_BACKUP_COINS, base.coins),
        gems = prefs.getInt(KEY_BACKUP_GEMS, base.gems),
        trophies = prefs.getInt(KEY_BACKUP_TROPHIES, base.trophies),
        bestScore = prefs.getInt(KEY_BACKUP_BEST_SCORE, base.bestScore),
        wins = prefs.getInt(KEY_BACKUP_WINS, base.wins),
        matches = prefs.getInt(KEY_BACKUP_MATCHES, base.matches),
        totalElims = prefs.getInt(KEY_BACKUP_TOTAL_ELIMS, base.totalElims),
        dailyClaimedDate = prefs.getString(KEY_BACKUP_DAILY_DATE, base.dailyClaimedDate) ?: base.dailyClaimedDate,
    )

    fun saveProfile(profile: PlayerProfile) = synchronized(lock) {
        val safeProfile = profile.copy(
            coins = profile.coins.coerceAtLeast(0),
            gems = profile.gems.coerceAtLeast(0),
            trophies = profile.trophies.coerceAtLeast(0),
        )
        runCatching {
            val encoded = json.encodeToString(safeProfile)
            prefs.edit()
                .putString(KEY_PROFILE, encoded)
                .putInt(KEY_BACKUP_COINS, safeProfile.coins)
                .putInt(KEY_BACKUP_GEMS, safeProfile.gems)
                .putInt(KEY_BACKUP_TROPHIES, safeProfile.trophies)
                .putInt(KEY_BACKUP_BEST_SCORE, safeProfile.bestScore)
                .putInt(KEY_BACKUP_WINS, safeProfile.wins)
                .putInt(KEY_BACKUP_MATCHES, safeProfile.matches)
                .putInt(KEY_BACKUP_TOTAL_ELIMS, safeProfile.totalElims)
                .putString(KEY_BACKUP_DAILY_DATE, safeProfile.dailyClaimedDate)
                .commit()
        }.onFailure { err ->
            Log.e(TAG, "Failed to persist profile", err)
            // Always flush primitive currency/stats even if JSON encoding failed
            prefs.edit()
                .putInt(KEY_BACKUP_COINS, safeProfile.coins)
                .putInt(KEY_BACKUP_GEMS, safeProfile.gems)
                .putInt(KEY_BACKUP_TROPHIES, safeProfile.trophies)
                .putInt(KEY_BACKUP_BEST_SCORE, safeProfile.bestScore)
                .putInt(KEY_BACKUP_WINS, safeProfile.wins)
                .putInt(KEY_BACKUP_MATCHES, safeProfile.matches)
                .putInt(KEY_BACKUP_TOTAL_ELIMS, safeProfile.totalElims)
                .putString(KEY_BACKUP_DAILY_DATE, safeProfile.dailyClaimedDate)
                .commit()
        }
    }

    fun loadLobby(): LobbyState = synchronized(lock) {
        val raw = prefs.getString(KEY_LOBBY, null)
            ?: return LobbyState(
                chestSlots = FraggoData.defaultChestSlots(),
                gifts = prefs.getInt(KEY_BACKUP_GIFTS, 14),
                seasonXp = prefs.getInt(KEY_BACKUP_SEASON_XP, 140),
            )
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
        }.getOrElse { err ->
            Log.e(TAG, "Failed to decode lobby JSON; recovering gifts/seasonXp from backup keys", err)
            LobbyState(
                chestSlots = FraggoData.defaultChestSlots(),
                gifts = prefs.getInt(KEY_BACKUP_GIFTS, 14),
                seasonXp = prefs.getInt(KEY_BACKUP_SEASON_XP, 140),
                playerName = prefs.getString(KEY_BACKUP_PLAYER_NAME, "Pilot") ?: "Pilot",
            )
        }
    }

    fun saveLobby(lobby: LobbyState) = synchronized(lock) {
        runCatching {
            val encoded = json.encodeToString(lobby)
            prefs.edit()
                .putString(KEY_LOBBY, encoded)
                .putInt(KEY_BACKUP_GIFTS, lobby.gifts)
                .putInt(KEY_BACKUP_SEASON_XP, lobby.seasonXp)
                .putString(KEY_BACKUP_PLAYER_NAME, lobby.playerName)
                .commit()
        }.onFailure { err ->
            Log.e(TAG, "Failed to persist lobby", err)
            prefs.edit()
                .putInt(KEY_BACKUP_GIFTS, lobby.gifts)
                .putInt(KEY_BACKUP_SEASON_XP, lobby.seasonXp)
                .putString(KEY_BACKUP_PLAYER_NAME, lobby.playerName)
                .commit()
        }
    }

    fun loadOfflineRooms(): Map<String, StoredDuelRoom> = synchronized(lock) {
        val raw = prefs.getString(KEY_ROOMS, null) ?: return emptyMap()
        return runCatching {
            json.decodeFromString<Map<String, StoredDuelRoom>>(raw)
        }.getOrDefault(emptyMap())
    }

    fun saveOfflineRooms(rooms: Map<String, StoredDuelRoom>) = synchronized(lock) {
        runCatching {
            prefs.edit().putString(KEY_ROOMS, json.encodeToString(rooms)).commit()
        }.onFailure { err ->
            Log.e(TAG, "Failed to persist offline rooms", err)
        }
    }

    companion object {
        private const val TAG = "FraggoRepository"
        private const val PREFS_NAME = "fraggo_prefs_v1"
        private const val KEY_PROFILE = "profile_json"
        private const val KEY_LOBBY = "lobby_json"
        private const val KEY_ROOMS = "offline_rooms_json"

        // Primitive backup keys ensure coins, gems, and stats survive even if JSON decoding fails
        private const val KEY_BACKUP_COINS = "backup_coins"
        private const val KEY_BACKUP_GEMS = "backup_gems"
        private const val KEY_BACKUP_TROPHIES = "backup_trophies"
        private const val KEY_BACKUP_BEST_SCORE = "backup_best_score"
        private const val KEY_BACKUP_WINS = "backup_wins"
        private const val KEY_BACKUP_MATCHES = "backup_matches"
        private const val KEY_BACKUP_TOTAL_ELIMS = "backup_total_elims"
        private const val KEY_BACKUP_DAILY_DATE = "backup_daily_date"
        private const val KEY_BACKUP_GIFTS = "backup_gifts"
        private const val KEY_BACKUP_SEASON_XP = "backup_season_xp"
        private const val KEY_BACKUP_PLAYER_NAME = "backup_player_name"
    }
}
