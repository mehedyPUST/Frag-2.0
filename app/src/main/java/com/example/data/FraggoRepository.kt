package com.example.data

import android.content.Context
import android.util.Log
import androidx.core.content.edit
import kotlinx.serialization.Serializable
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import java.io.File
import java.io.FileOutputStream
import java.util.concurrent.Executors

@Serializable
private data class FraggoBackupSnapshot(
    val schemaVersion: Int = 2,
    val savedAtMs: Long = 0L,
    val profile: PlayerProfile? = null,
    val lobby: LobbyState? = null,
)

data class InitialSaveSnapshot(
    val profile: PlayerProfile,
    val lobby: LobbyState,
    val lastSavedAtMs: Long,
    val matchHistory: List<MatchHistoryRecord>,
)

/**
 * 3-tier durable local storage repository:
 *  1. Primary: On-device SQLite database (fraggo_progress.db, WAL + SHA-256 checksum)
 *  2. Secondary: Atomic internal JSON backup file (filesDir/fraggo_save_backup.json)
 *  3. Tertiary: Legacy SharedPreferences (auto-migrated into SQLite on first run)
 */
class FraggoRepository(context: Context) {
    private val appContext = context.applicationContext
    private val db by lazy(LazyThreadSafetyMode.SYNCHRONIZED) { FraggoLocalDatabase(appContext) }
    private val prefs by lazy(LazyThreadSafetyMode.SYNCHRONIZED) {
        appContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    }
    private val backupFile by lazy { File(appContext.filesDir, BACKUP_FILE_NAME) }
    private val backupTmpFile by lazy { File(appContext.filesDir, "$BACKUP_FILE_NAME.tmp") }
    private val lock = Any()
    private val writeExecutor = Executors.newSingleThreadExecutor()
    private val json = Json {
        ignoreUnknownKeys = true
        encodeDefaults = true
        coerceInputValues = true
    }

    @Volatile private var cachedProfile: PlayerProfile? = null
    @Volatile private var cachedLobby: LobbyState? = null
    @Volatile var lastSavedAtMs: Long = 0L
        private set

    fun loadInitialSnapshot(): InitialSaveSnapshot = synchronized(lock) {
        lastSavedAtMs = maxOf(
            db.getLatestSaveTimestamp(),
            prefs.getLong(KEY_LAST_SAVED_MS, 0L),
        )
        val profile = loadProfile()
        val lobby = loadLobby()
        val history = loadMatchHistory(15)
        InitialSaveSnapshot(
            profile = profile,
            lobby = lobby,
            lastSavedAtMs = lastSavedAtMs,
            matchHistory = history,
        )
    }

    fun loadProfile(): PlayerProfile = synchronized(lock) {
        // 1. Primary: SQLite with checksum verification
        val sqlRecord = db.readSave(FraggoLocalDatabase.KEY_PROFILE)
        if (sqlRecord != null && sqlRecord.checksumValid) {
            decodeProfile(sqlRecord.payload)?.let { sanitized ->
                cachedProfile = sanitized
                lastSavedAtMs = maxOf(lastSavedAtMs, sqlRecord.updatedAtMs)
                return sanitized
            }
        } else if (sqlRecord != null && !sqlRecord.checksumValid) {
            Log.w(TAG, "Profile checksum mismatch in SQLite; attempting backup recovery")
        }

        // 2. Secondary: Atomic backup JSON file
        readBackupSnapshot()?.profile?.let { backupProf ->
            val sanitized = sanitizeProfile(backupProf)
            cachedProfile = sanitized
            writeProfileToAllStores(sanitized, System.currentTimeMillis())
            return sanitized
        }

        // 3. Tertiary: Legacy SharedPreferences (auto-migrate to SQLite!)
        val rawPref = prefs.getString(KEY_PROFILE, null)
        val hasPrimitiveBackup = prefs.contains(KEY_BACKUP_COINS) || prefs.contains(KEY_BACKUP_GEMS)
        val recovered = when {
            rawPref != null -> decodeProfile(rawPref) ?: restoreProfileFromBackup(PlayerProfile())
            hasPrimitiveBackup -> restoreProfileFromBackup(PlayerProfile())
            else -> PlayerProfile()
        }
        val sanitized = sanitizeProfile(recovered)
        cachedProfile = sanitized
        // Migrate existing prefs into SQLite so all subsequent loads come from SQLite
        if (rawPref != null || hasPrimitiveBackup) {
            writeProfileToAllStores(sanitized, lastSavedAtMs.takeIf { it > 0L } ?: System.currentTimeMillis())
        }
        return sanitized
    }

    private fun decodeProfile(raw: String): PlayerProfile? = runCatching {
        sanitizeProfile(json.decodeFromString<PlayerProfile>(raw))
    }.onFailure { err ->
        Log.e(TAG, "Failed to decode profile JSON", err)
    }.getOrNull()

    private fun sanitizeProfile(loaded: PlayerProfile): PlayerProfile {
        val validIds = FraggoData.HEROES.map { it.id }.toSet()
        val hasBackup = prefs.contains(KEY_BACKUP_COINS) || prefs.contains(KEY_BACKUP_GEMS)
        val safeCoins = if (loaded.coins < 0 && hasBackup) prefs.getInt(KEY_BACKUP_COINS, 450) else loaded.coins.coerceAtLeast(0)
        val safeGems = if (loaded.gems < 0 && hasBackup) prefs.getInt(KEY_BACKUP_GEMS, 40) else loaded.gems.coerceAtLeast(0)
        val mergedUnlocked = FraggoData.defaultUnlockedSkins().mapValues { (id, def) ->
            (def + (loaded.unlockedSkins[id] ?: emptyList())).distinct()
        }
        val mergedEquipped = FraggoData.defaultEquippedSkins().mapValues { (heroId, defSkin) ->
            val skinId = loaded.equippedSkins[heroId] ?: defSkin
            val allowed = mergedUnlocked[heroId] ?: listOf("default")
            if (skinId in allowed) skinId else "default"
        }
        val filteredLevels = loaded.heroLevels
            .filterKeys { it in validIds }
            .mapValues { (_, lvl) -> lvl.coerceAtLeast(1) }
        return loaded.copy(
            coins = safeCoins,
            gems = safeGems,
            trophies = loaded.trophies.coerceAtLeast(0),
            bestScore = loaded.bestScore.coerceAtLeast(0),
            wins = loaded.wins.coerceAtLeast(0),
            matches = loaded.matches.coerceAtLeast(0),
            totalElims = loaded.totalElims.coerceAtLeast(0),
            heroLevels = FraggoData.defaultHeroLevels() + filteredLevels,
            unlockedSkins = mergedUnlocked,
            equippedSkins = mergedEquipped,
        )
    }

    private fun restoreProfileFromBackup(base: PlayerProfile): PlayerProfile = base.copy(
        coins = prefs.getInt(KEY_BACKUP_COINS, base.coins).coerceAtLeast(0),
        gems = prefs.getInt(KEY_BACKUP_GEMS, base.gems).coerceAtLeast(0),
        trophies = prefs.getInt(KEY_BACKUP_TROPHIES, base.trophies).coerceAtLeast(0),
        bestScore = prefs.getInt(KEY_BACKUP_BEST_SCORE, base.bestScore).coerceAtLeast(0),
        wins = prefs.getInt(KEY_BACKUP_WINS, base.wins).coerceAtLeast(0),
        matches = prefs.getInt(KEY_BACKUP_MATCHES, base.matches).coerceAtLeast(0),
        totalElims = prefs.getInt(KEY_BACKUP_TOTAL_ELIMS, base.totalElims).coerceAtLeast(0),
        dailyClaimedDate = prefs.getString(KEY_BACKUP_DAILY_DATE, base.dailyClaimedDate) ?: base.dailyClaimedDate,
    )

    fun saveProfile(profile: PlayerProfile): Long {
        val safeProfile = sanitizeProfile(profile)
        val ts = System.currentTimeMillis()
        cachedProfile = safeProfile
        lastSavedAtMs = ts
        writeExecutor.execute {
            synchronized(lock) {
                writeProfileToAllStores(safeProfile, ts)
            }
        }
        return ts
    }

    private fun writeProfileToAllStores(safeProfile: PlayerProfile, ts: Long) {
        runCatching {
            val encoded = json.encodeToString(safeProfile)
            db.writeSave(FraggoLocalDatabase.KEY_PROFILE, encoded, ts)
            prefs.edit {
                putString(KEY_PROFILE, encoded)
                putLong(KEY_LAST_SAVED_MS, ts)
                putInt(KEY_BACKUP_COINS, safeProfile.coins)
                putInt(KEY_BACKUP_GEMS, safeProfile.gems)
                putInt(KEY_BACKUP_TROPHIES, safeProfile.trophies)
                putInt(KEY_BACKUP_BEST_SCORE, safeProfile.bestScore)
                putInt(KEY_BACKUP_WINS, safeProfile.wins)
                putInt(KEY_BACKUP_MATCHES, safeProfile.matches)
                putInt(KEY_BACKUP_TOTAL_ELIMS, safeProfile.totalElims)
                putString(KEY_BACKUP_DAILY_DATE, safeProfile.dailyClaimedDate)
            }
            writeAtomicBackupFile(safeProfile, cachedLobby, ts)
        }.onFailure { err ->
            Log.e(TAG, "Failed to persist profile", err)
            prefs.edit(commit = true) {
                putInt(KEY_BACKUP_COINS, safeProfile.coins)
                putInt(KEY_BACKUP_GEMS, safeProfile.gems)
                putInt(KEY_BACKUP_TROPHIES, safeProfile.trophies)
                putInt(KEY_BACKUP_BEST_SCORE, safeProfile.bestScore)
                putInt(KEY_BACKUP_WINS, safeProfile.wins)
                putInt(KEY_BACKUP_MATCHES, safeProfile.matches)
                putInt(KEY_BACKUP_TOTAL_ELIMS, safeProfile.totalElims)
                putString(KEY_BACKUP_DAILY_DATE, safeProfile.dailyClaimedDate)
            }
        }
    }

    fun loadLobby(): LobbyState = synchronized(lock) {
        // 1. Primary: SQLite with checksum verification
        val sqlRecord = db.readSave(FraggoLocalDatabase.KEY_LOBBY)
        if (sqlRecord != null && sqlRecord.checksumValid) {
            decodeLobby(sqlRecord.payload)?.let { sanitized ->
                cachedLobby = sanitized
                lastSavedAtMs = maxOf(lastSavedAtMs, sqlRecord.updatedAtMs)
                return sanitized
            }
        } else if (sqlRecord != null && !sqlRecord.checksumValid) {
            Log.w(TAG, "Lobby checksum mismatch in SQLite; attempting backup recovery")
        }

        // 2. Secondary: Atomic backup JSON file
        readBackupSnapshot()?.lobby?.let { backupLobby ->
            val sanitized = sanitizeLobby(backupLobby)
            cachedLobby = sanitized
            writeLobbyToAllStores(sanitized, System.currentTimeMillis())
            return sanitized
        }

        // 3. Tertiary: Legacy SharedPreferences (auto-migrate to SQLite!)
        val rawPref = prefs.getString(KEY_LOBBY, null)
        val recovered = if (rawPref != null) {
            decodeLobby(rawPref) ?: LobbyState(
                chestSlots = FraggoData.defaultChestSlots(),
                gifts = prefs.getInt(KEY_BACKUP_GIFTS, 14),
                seasonXp = prefs.getInt(KEY_BACKUP_SEASON_XP, 140),
                playerName = prefs.getString(KEY_BACKUP_PLAYER_NAME, "Pilot") ?: "Pilot",
            )
        } else {
            LobbyState(
                chestSlots = FraggoData.defaultChestSlots(),
                gifts = prefs.getInt(KEY_BACKUP_GIFTS, 14),
                seasonXp = prefs.getInt(KEY_BACKUP_SEASON_XP, 140),
                playerName = prefs.getString(KEY_BACKUP_PLAYER_NAME, "Pilot") ?: "Pilot",
            )
        }
        val sanitized = sanitizeLobby(recovered)
        cachedLobby = sanitized
        if (rawPref != null) {
            writeLobbyToAllStores(sanitized, lastSavedAtMs.takeIf { it > 0L } ?: System.currentTimeMillis())
        }
        return sanitized
    }

    private fun decodeLobby(raw: String): LobbyState? = runCatching {
        sanitizeLobby(json.decodeFromString<LobbyState>(raw))
    }.onFailure { err ->
        Log.e(TAG, "Failed to decode lobby JSON", err)
    }.getOrNull()

    private fun sanitizeLobby(loaded: LobbyState): LobbyState {
        val validIds = FraggoData.HEROES.map { it.id }.toSet()
        val cleanedDeck = loaded.battleDeck.filter { it in validIds }.distinct().toMutableList()
        for (h in FraggoData.HEROES) {
            if (cleanedDeck.size >= 4) break
            if (h.id !in cleanedDeck) cleanedDeck.add(h.id)
        }
        val slots = (0..3).map { i -> loaded.chestSlots.getOrNull(i) }
        val filteredCards = loaded.heroCards.filterKeys { it in validIds }
        val cleanedFriends = loaded.friends.map { f ->
            if (f.heroId in validIds) f else f.copy(heroId = "luna")
        }
        return loaded.copy(
            battleDeck = cleanedDeck.take(4),
            selectedHeroId = if (loaded.selectedHeroId in validIds) loaded.selectedHeroId else "luna",
            chestSlots = slots,
            heroCards = FraggoData.defaultHeroCards() + filteredCards,
            friends = cleanedFriends,
            playerName = loaded.playerName.trim().ifEmpty { "Pilot" },
            sensitivity = loaded.sensitivity.coerceIn(0.4f, 2.0f),
        )
    }

    fun saveLobby(lobby: LobbyState): Long {
        val safeLobby = sanitizeLobby(lobby)
        val ts = System.currentTimeMillis()
        cachedLobby = safeLobby
        lastSavedAtMs = ts
        writeExecutor.execute {
            synchronized(lock) {
                writeLobbyToAllStores(safeLobby, ts)
            }
        }
        return ts
    }

    private fun writeLobbyToAllStores(safeLobby: LobbyState, ts: Long) {
        runCatching {
            val encoded = json.encodeToString(safeLobby)
            db.writeSave(FraggoLocalDatabase.KEY_LOBBY, encoded, ts)
            prefs.edit {
                putString(KEY_LOBBY, encoded)
                putLong(KEY_LAST_SAVED_MS, ts)
                putInt(KEY_BACKUP_GIFTS, safeLobby.gifts)
                putInt(KEY_BACKUP_SEASON_XP, safeLobby.seasonXp)
                putString(KEY_BACKUP_PLAYER_NAME, safeLobby.playerName)
            }
            writeAtomicBackupFile(cachedProfile, safeLobby, ts)
        }.onFailure { err ->
            Log.e(TAG, "Failed to persist lobby", err)
            prefs.edit(commit = true) {
                putInt(KEY_BACKUP_GIFTS, safeLobby.gifts)
                putInt(KEY_BACKUP_SEASON_XP, safeLobby.seasonXp)
                putString(KEY_BACKUP_PLAYER_NAME, safeLobby.playerName)
            }
        }
    }

    /**
     * Immediately persists both profile and lobby synchronously across SQLite,
     * the atomic backup file, and SharedPreferences.
     */
    fun saveSnapshotNow(profile: PlayerProfile, lobby: LobbyState): Long = synchronized(lock) {
        val safeProfile = sanitizeProfile(profile)
        val safeLobby = sanitizeLobby(lobby)
        val ts = System.currentTimeMillis()
        cachedProfile = safeProfile
        cachedLobby = safeLobby
        lastSavedAtMs = ts
        writeProfileToAllStores(safeProfile, ts)
        writeLobbyToAllStores(safeLobby, ts)
        return ts
    }

    fun loadOfflineRooms(): Map<String, StoredDuelRoom> = synchronized(lock) {
        val sqlRecord = db.readSave(FraggoLocalDatabase.KEY_ROOMS)
        if (sqlRecord != null && sqlRecord.checksumValid) {
            runCatching {
                return json.decodeFromString<Map<String, StoredDuelRoom>>(sqlRecord.payload)
            }.onFailure { err ->
                Log.e(TAG, "Failed decoding SQLite offline rooms", err)
            }
        }
        val raw = prefs.getString(KEY_ROOMS, null) ?: return emptyMap()
        return runCatching {
            json.decodeFromString<Map<String, StoredDuelRoom>>(raw)
        }.getOrDefault(emptyMap())
    }

    fun saveOfflineRooms(rooms: Map<String, StoredDuelRoom>) {
        writeExecutor.execute {
            synchronized(lock) {
                runCatching {
                    val encoded = json.encodeToString(rooms)
                    db.writeSave(FraggoLocalDatabase.KEY_ROOMS, encoded, System.currentTimeMillis())
                    prefs.edit { putString(KEY_ROOMS, encoded) }
                }.onFailure { err ->
                    Log.e(TAG, "Failed to persist offline rooms", err)
                }
            }
        }
    }

    fun recordMatchHistory(record: MatchHistoryRecord) {
        writeExecutor.execute {
            synchronized(lock) {
                db.insertMatchRecord(record)
            }
        }
    }

    fun loadMatchHistory(limit: Int = 15): List<MatchHistoryRecord> = synchronized(lock) {
        db.loadMatchHistory(limit)
    }

    fun resetAllProgress(): Long = synchronized(lock) {
        db.clearAll()
        prefs.edit { clear() }
        runCatching {
            if (backupFile.exists()) backupFile.delete()
            if (backupTmpFile.exists()) backupTmpFile.delete()
        }
        val freshProfile = PlayerProfile()
        val freshLobby = LobbyState(chestSlots = FraggoData.defaultChestSlots())
        cachedProfile = freshProfile
        cachedLobby = freshLobby
        val ts = System.currentTimeMillis()
        lastSavedAtMs = ts
        writeProfileToAllStores(freshProfile, ts)
        writeLobbyToAllStores(freshLobby, ts)
        return ts
    }

    private fun readBackupSnapshot(): FraggoBackupSnapshot? = runCatching {
        if (!backupFile.exists()) return null
        val text = backupFile.readText(Charsets.UTF_8)
        if (text.isBlank()) return null
        json.decodeFromString<FraggoBackupSnapshot>(text)
    }.onFailure { err ->
        Log.e(TAG, "Failed reading backup snapshot file", err)
    }.getOrNull()

    private fun writeAtomicBackupFile(profile: PlayerProfile?, lobby: LobbyState?, ts: Long) {
        runCatching {
            val snap = FraggoBackupSnapshot(
                schemaVersion = 2,
                savedAtMs = ts,
                profile = profile,
                lobby = lobby,
            )
            val bytes = json.encodeToString(snap).toByteArray(Charsets.UTF_8)
            FileOutputStream(backupTmpFile).use { fos ->
                fos.write(bytes)
                fos.flush()
                runCatching { fos.fd.sync() }
            }
            if (backupFile.exists()) backupFile.delete()
            backupTmpFile.renameTo(backupFile)
        }.onFailure { err ->
            Log.e(TAG, "Failed writing atomic backup file", err)
        }
    }

    companion object {
        private const val TAG = "FraggoRepository"
        private const val PREFS_NAME = "fraggo_prefs_v1"
        private const val BACKUP_FILE_NAME = "fraggo_save_backup.json"
        private const val KEY_PROFILE = "profile_json"
        private const val KEY_LOBBY = "lobby_json"
        private const val KEY_ROOMS = "offline_rooms_json"
        private const val KEY_LAST_SAVED_MS = "last_saved_at_ms"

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
