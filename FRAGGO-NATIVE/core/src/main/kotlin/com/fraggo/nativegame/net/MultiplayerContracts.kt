package com.fraggo.nativegame.net

/**
 * Multiplayer-ready & matchmaking-ready protocol contracts.
 *
 * Phase 5 architecture keeps gameplay simulation decoupled from the network
 * transport so a WebSocket / ENet / Nakama server can be plugged in later
 * without rewriting match logic, HUD, or character controllers.
 */
data class PlayerInputPacket(
    val seq: Int,
    val moveRight: Float,
    val moveForward: Float,
    val yawDeg: Float,
    val pitchDeg: Float,
    val jump: Boolean,
    val fire: Boolean,
    val aim: Boolean,
    val ability: Boolean,
)

data class EntitySnapshotPacket(
    val entityId: String,
    val heroId: String,
    val team: String,
    val x: Float,
    val y: Float,
    val z: Float,
    val yawDeg: Float,
    val hp: Int,
    val alive: Boolean,
)

data class MatchStatePacket(
    val tick: Long,
    val mapId: String,
    val blueKills: Int,
    val redKills: Int,
    val timeRemainingSec: Float,
    val entities: List<EntitySnapshotPacket>,
)

data class MatchmakingTicket(
    val ticketId: String,
    val region: String,
    val mode: String,
    val status: String,
)

interface MatchTransport {
    val isConnected: Boolean
    val modeLabel: String
    fun sendInput(packet: PlayerInputPacket)
    fun pollSnapshot(): MatchStatePacket?
    fun disconnect()
}

interface MatchmakingService {
    fun requestMatch(heroId: String, mapId: String): MatchmakingTicket
    fun cancelMatch(ticketId: String)
}

/**
 * Default offline transport running full 3v3 AI simulation on-device so the game
 * is 100% playable with zero backend server dependency.
 */
class LocalOfflineTransport : MatchTransport, MatchmakingService {
    override val isConnected: Boolean = false
    override val modeLabel: String = "OFFLINE 3v3 AI"

    override fun sendInput(packet: PlayerInputPacket) {
        // Consumed directly by the on-device MatchSession
    }

    override fun pollSnapshot(): MatchStatePacket? = null

    override fun disconnect() = Unit

    override fun requestMatch(heroId: String, mapId: String): MatchmakingTicket =
        MatchmakingTicket(
            ticketId = "local_${System.currentTimeMillis()}",
            region = "LOCAL",
            mode = "3V3_BOTS",
            status = "READY",
        )

    override fun cancelMatch(ticketId: String) = Unit
}
