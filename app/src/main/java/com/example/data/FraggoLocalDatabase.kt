package com.example.data

import android.content.ContentValues
import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper
import android.util.Log
import java.security.MessageDigest

data class SaveRecord(
    val key: String,
    val payload: String,
    val schemaVersion: Int,
    val updatedAtMs: Long,
    val checksumValid: Boolean,
)

data class MatchHistoryRecord(
    val id: Long = 0L,
    val mode: String,
    val heroId: String,
    val victory: Boolean,
    val blueScore: Int,
    val redScore: Int,
    val kills: Int,
    val deaths: Int,
    val damage: Int,
    val coinsEarned: Int,
    val gemsEarned: Int,
    val trophiesDelta: Int,
    val playedAtMs: Long = System.currentTimeMillis(),
)

/**
 * Durable on-device SQLite database storing FRAGGO game progress, settings,
 * offline duel rooms, and match history with SHA-256 integrity checks.
 */
class FraggoLocalDatabase(context: Context) : SQLiteOpenHelper(
    context.applicationContext,
    DB_NAME,
    null,
    DB_VERSION,
) {
    override fun onConfigure(db: SQLiteDatabase) {
        super.onConfigure(db)
        runCatching { db.enableWriteAheadLogging() }
    }

    override fun onCreate(db: SQLiteDatabase) {
        db.execSQL(
            """
            CREATE TABLE IF NOT EXISTS $TABLE_SAVE_STATE (
                save_key TEXT PRIMARY KEY,
                payload TEXT NOT NULL,
                schema_version INTEGER NOT NULL,
                updated_at_ms INTEGER NOT NULL,
                checksum TEXT NOT NULL
            )
            """.trimIndent()
        )
        db.execSQL(
            """
            CREATE TABLE IF NOT EXISTS $TABLE_MATCH_HISTORY (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                mode TEXT NOT NULL,
                hero_id TEXT NOT NULL,
                victory INTEGER NOT NULL,
                blue_score INTEGER NOT NULL,
                red_score INTEGER NOT NULL,
                kills INTEGER NOT NULL,
                deaths INTEGER NOT NULL,
                damage INTEGER NOT NULL,
                coins_earned INTEGER NOT NULL,
                gems_earned INTEGER NOT NULL,
                trophies_delta INTEGER NOT NULL,
                played_at_ms INTEGER NOT NULL
            )
            """.trimIndent()
        )
    }

    override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) {
        onCreate(db)
    }

    fun writeSave(key: String, payload: String, updatedAtMs: Long = System.currentTimeMillis()): Boolean {
        return runCatching {
            val db = writableDatabase
            val values = ContentValues().apply {
                put("save_key", key)
                put("payload", payload)
                put("schema_version", DB_VERSION)
                put("updated_at_ms", updatedAtMs)
                put("checksum", sha256(payload))
            }
            db.insertWithOnConflict(TABLE_SAVE_STATE, null, values, SQLiteDatabase.CONFLICT_REPLACE) != -1L
        }.onFailure { err ->
            Log.e(TAG, "Failed writing SQLite save for key=$key", err)
        }.getOrDefault(false)
    }

    fun readSave(key: String): SaveRecord? {
        return runCatching {
            val db = readableDatabase
            db.query(
                TABLE_SAVE_STATE,
                arrayOf("save_key", "payload", "schema_version", "updated_at_ms", "checksum"),
                "save_key = ?",
                arrayOf(key),
                null,
                null,
                null,
            ).use { cur ->
                if (!cur.moveToFirst()) return null
                val payload = cur.getString(1)
                val storedChecksum = cur.getString(4)
                val valid = sha256(payload) == storedChecksum
                SaveRecord(
                    key = cur.getString(0),
                    payload = payload,
                    schemaVersion = cur.getInt(2),
                    updatedAtMs = cur.getLong(3),
                    checksumValid = valid,
                )
            }
        }.onFailure { err ->
            Log.e(TAG, "Failed reading SQLite save for key=$key", err)
        }.getOrNull()
    }

    fun getLatestSaveTimestamp(): Long {
        return runCatching {
            readableDatabase.rawQuery(
                "SELECT MAX(updated_at_ms) FROM $TABLE_SAVE_STATE",
                null,
            ).use { cur ->
                if (cur.moveToFirst() && !cur.isNull(0)) cur.getLong(0) else 0L
            }
        }.getOrDefault(0L)
    }

    fun insertMatchRecord(record: MatchHistoryRecord) {
        runCatching {
            val db = writableDatabase
            val values = ContentValues().apply {
                put("mode", record.mode)
                put("hero_id", record.heroId)
                put("victory", if (record.victory) 1 else 0)
                put("blue_score", record.blueScore)
                put("red_score", record.redScore)
                put("kills", record.kills)
                put("deaths", record.deaths)
                put("damage", record.damage)
                put("coins_earned", record.coinsEarned)
                put("gems_earned", record.gemsEarned)
                put("trophies_delta", record.trophiesDelta)
                put("played_at_ms", record.playedAtMs)
            }
            db.insert(TABLE_MATCH_HISTORY, null, values)
            // Keep most recent 30 match records so local storage stays compact
            db.execSQL(
                """
                DELETE FROM $TABLE_MATCH_HISTORY
                WHERE id NOT IN (
                    SELECT id FROM $TABLE_MATCH_HISTORY ORDER BY played_at_ms DESC, id DESC LIMIT 30
                )
                """.trimIndent()
            )
        }.onFailure { err ->
            Log.e(TAG, "Failed inserting match history", err)
        }
    }

    fun loadMatchHistory(limit: Int = 20): List<MatchHistoryRecord> {
        return runCatching {
            val db = readableDatabase
            val out = mutableListOf<MatchHistoryRecord>()
            db.query(
                TABLE_MATCH_HISTORY,
                arrayOf(
                    "id", "mode", "hero_id", "victory", "blue_score", "red_score",
                    "kills", "deaths", "damage", "coins_earned", "gems_earned",
                    "trophies_delta", "played_at_ms",
                ),
                null,
                null,
                null,
                null,
                "played_at_ms DESC, id DESC",
                limit.coerceIn(1, 50).toString(),
            ).use { cur ->
                while (cur.moveToNext()) {
                    out.add(
                        MatchHistoryRecord(
                            id = cur.getLong(0),
                            mode = cur.getString(1),
                            heroId = cur.getString(2),
                            victory = cur.getInt(3) == 1,
                            blueScore = cur.getInt(4),
                            redScore = cur.getInt(5),
                            kills = cur.getInt(6),
                            deaths = cur.getInt(7),
                            damage = cur.getInt(8),
                            coinsEarned = cur.getInt(9),
                            gemsEarned = cur.getInt(10),
                            trophiesDelta = cur.getInt(11),
                            playedAtMs = cur.getLong(12),
                        )
                    )
                }
            }
            out
        }.onFailure { err ->
            Log.e(TAG, "Failed loading match history", err)
        }.getOrDefault(emptyList())
    }

    fun clearAll() {
        runCatching {
            val db = writableDatabase
            db.delete(TABLE_SAVE_STATE, null, null)
            db.delete(TABLE_MATCH_HISTORY, null, null)
        }.onFailure { err ->
            Log.e(TAG, "Failed clearing SQLite database", err)
        }
    }

    companion object {
        private const val TAG = "FraggoLocalDatabase"
        const val DB_NAME = "fraggo_progress.db"
        const val DB_VERSION = 1
        private const val TABLE_SAVE_STATE = "save_state"
        private const val TABLE_MATCH_HISTORY = "match_history"

        const val KEY_PROFILE = "profile_json"
        const val KEY_LOBBY = "lobby_json"
        const val KEY_ROOMS = "offline_rooms_json"

        fun sha256(input: String): String {
            val digest = MessageDigest.getInstance("SHA-256").digest(input.toByteArray(Charsets.UTF_8))
            val sb = StringBuilder(digest.size * 2)
            for (b in digest) {
                val hex = (b.toInt() and 0xFF).toString(16)
                if (hex.length == 1) sb.append('0')
                sb.append(hex)
            }
            return sb.toString()
        }
    }
}
