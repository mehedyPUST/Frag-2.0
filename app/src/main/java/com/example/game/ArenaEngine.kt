package com.example.game

import com.example.audio.FraggoAudio
import com.example.data.*
import com.example.ui.ActiveMatchConfig
import kotlin.math.*
import kotlin.random.Random

class ArenaUnit(
    val id: String,
    val hero: HeroSpec,
    val team: Team,
    val level: Int,
    var isPlayer: Boolean,
    var x: Float,
    var z: Float,
    var yaw: Float,
) {
    val maxHp: Int = (hero.maxHp * FraggoData.getLevelBonus(level)).roundToInt()
    val damage: Int = (hero.damage * FraggoData.getLevelBonus(level)).roundToInt()
    var hp: Int = maxHp
    var y: Float = 0f
    var vy: Float = 0f
    var vx: Float = 0f
    var vz: Float = 0f
    var knockVx: Float = 0f
    var knockVz: Float = 0f
    var coyoteTimer: Float = 0f
    var jumpBufferTimer: Float = 0f
    var wasAirborne: Boolean = false
    var alive: Boolean = true
    var respawnTimer: Float = 0f
    var respawnDuration: Float = 5f
    var ammo: Int = hero.magSize
    var reloadTimer: Float = 0f
    var fireCooldown: Float = 0f
    var abilityCooldown: Float = 0f
    var ultimateCharge: Float = 0.25f
    var ultimateActiveTimer: Float = 0f
    var overchargeTimer: Float = 0f
    var hurtFlash: Float = 0f
    var muzzleFlash: Float = 0f
    var kills: Int = 0
    var deaths: Int = 0
    var damageDealt: Int = 0
    var aiStrafeDir: Float = if (Random.nextBoolean()) 1f else -1f
    var aiStrafeTimer: Float = 1.5f
    val levelBonus: Float get() = FraggoData.getLevelBonus(level)
}

class ArenaStructure(
    val id: String,
    val team: Team,
    val kind: String, // "bunker" or "core"
    val x: Float,
    val z: Float,
    val radius: Float,
    val maxHp: Int,
) {
    var hp: Int = maxHp
    var alive: Boolean = true
    var hurtFlash: Float = 0f
}

class ArenaTurret(
    val team: Team,
    val x: Float,
    val z: Float,
    var life: Float,
    var fireCd: Float = 0f,
    val damage: Int,
    val colorHex: Long,
)

class ArenaProjectile(
    val team: Team,
    val ownerId: String,
    var x: Float,
    var y: Float,
    var z: Float,
    var vx: Float,
    var vy: Float,
    var vz: Float,
    val damage: Int,
    val splashRadius: Float,
    val colorHex: Long,
    var life: Float,
    val lifeInit: Float = life,
    val gravity: Float = 4.2f,
)

class ArenaTracer(
    val x1: Float,
    val z1: Float,
    val x2: Float,
    val z2: Float,
    val colorHex: Long,
    var life: Float,
    val maxLife: Float,
    val width: Float = 3f,
)

class ArenaWave(
    val x: Float,
    val z: Float,
    val colorHex: Long,
    val maxRadius: Float,
    var life: Float,
    val maxLife: Float,
)

class ArenaSpark(
    var x: Float,
    var y: Float,
    var z: Float,
    var vx: Float,
    var vy: Float,
    var vz: Float,
    val colorHex: Long,
    var life: Float,
    val maxLife: Float,
    val size: Float = 0.22f,
)

data class KillFeedEntry(
    val id: Long,
    val killerName: String,
    val killerTeam: Team,
    val victimName: String,
    val victimTeam: Team,
    val kind: String,
)

data class FloatingDamage(
    val id: Long,
    val screenXFrac: Float,
    val screenYFrac: Float,
    val value: Int,
    val crit: Boolean,
    val colorHex: Long,
    var life: Float,
)

data class RadarBlip(
    val id: String,
    val x: Float,
    val z: Float,
    val team: Team,
    val kind: String,
    val isPlayer: Boolean,
    val yaw: Float,
)

data class ScoreboardEntry(
    val id: String,
    val name: String,
    val heroId: String,
    val team: Team,
    val kills: Int,
    val deaths: Int,
    val damage: Int,
    val alive: Boolean,
    val isPlayer: Boolean,
)

data class SquadHudSlot(
    val id: String,
    val heroId: String,
    val name: String,
    val level: Int,
    val hp: Int,
    val maxHp: Int,
    val alive: Boolean,
    val respawnIn: Int,
    val isControlled: Boolean,
    val keyHint: Int,
)

data class MatchHudSnapshot(
    val timeRemaining: Float,
    val blueScore: Int,
    val redScore: Int,
    val blueKills: Int,
    val redKills: Int,
    val controlledHeroId: String,
    val controlledName: String,
    val controlledRole: String,
    val weaponName: String,
    val abilityName: String,
    val hp: Int,
    val maxHp: Int,
    val ammo: Int,
    val maxAmmo: Int,
    val reloading: Boolean,
    val reloadProgress: Float,
    val abilityReadyPct: Float,
    val ultimatePct: Float,
    val ultimateActive: Boolean,
    val overcharged: Boolean,
    val targetLocked: Boolean,
    val scopeType: String,
    val isAiming: Boolean,
    val respawnSeconds: Int,
    val respawnProgress: Float,
    val lastKillerName: String,
    val lastKillerHeroId: String,
    val bannerText: String,
    val bannerSub: String,
    val bannerColorHex: Long,
    val multiKillStreak: Int,
    val screenShake: Float,
    val hitIndicatorAngle: Float?,
    val hitIndicatorAlpha: Float,
    val squad: List<SquadHudSlot>,
    val blueBunkersAlive: List<Boolean>,
    val redBunkersAlive: List<Boolean>,
    val blueCoreAlive: Boolean,
    val redCoreAlive: Boolean,
    val blueCoreHpFrac: Float,
    val redCoreHpFrac: Float,
    val killFeed: List<KillFeedEntry>,
    val radarBlips: List<RadarBlip>,
    val scoreboard: List<ScoreboardEntry>,
    val popups: List<FloatingDamage>,
    val hitMarkerId: Long,
    val hitMarkerCrit: Boolean,
    val hitMarkerElim: Boolean,
    val hurtFlashId: Long,
)

/**
 * Pure Kotlin real-time arena combat simulation engine.
 * Preserves FRAGGO's 4v4 squad switching, Bunkers & Cores, Jump Pads, solid AABB cover,
 * 2x Mayhem, Practice Range, and 1v1 Duel (first to 5 KOs).
 */
class ArenaEngine(
    val config: ActiveMatchConfig,
    val profile: PlayerProfile,
    private val audio: FraggoAudio,
    private val onFinished: (ArenaMatchResult) -> Unit,
) {
    val units = mutableListOf<ArenaUnit>()
    val structures = mutableListOf<ArenaStructure>()
    val turrets = mutableListOf<ArenaTurret>()
    val projectiles = mutableListOf<ArenaProjectile>()
    val tracers = mutableListOf<ArenaTracer>()
    val waves = mutableListOf<ArenaWave>()
    val sparks = mutableListOf<ArenaSpark>()
    val killFeed = mutableListOf<KillFeedEntry>()
    val popups = mutableListOf<FloatingDamage>()

    var playerUnit: ArenaUnit
        private set

    var timeRemaining: Float = if (config.mode == MatchMode.DUEL_1V1) 120f else FraggoData.MATCH_DURATION_SEC
    var blueScore = 0
    var redScore = 0
    var blueKills = 0
    var redKills = 0
    var bunkersDestroyed = 0
    var finished = false
    var inputFrozen = false

    // Player inputs & smooth physics feel
    var moveX = 0f
    var moveY = 0f
    var firing = false
    var autoFire = false
    var isAiming = false
    var sensitivity = 1.0f
    var cameraPitch = 0f
    var cameraRoll = 0f
    var cameraDip = 0f
    var fovSurge = 0f
    var shotKick = 0f
    var screenShake = 0f
    var walkBobPhase = 0f
    private var lookVelYaw = 0f
    private var lookVelPitch = 0f
    private var lastKillerName = ""
    private var lastKillerHeroId = ""
    private var hitstopTimer = 0f
    var renderTick = 0L

    // Feedback state
    private var hitMarkerId = 0L
    private var hitMarkerCrit = false
    private var hitMarkerElim = false
    private var hurtFlashId = 0L
    private var hitIndicatorAngle: Float? = null
    private var hitIndicatorAlpha = 0f
    private var bannerText = ""
    private var bannerSub = ""
    private var bannerColorHex = 0xFFFACC15L
    private var bannerTimer = 0f
    private var nextEventId = 1L
    private var multiKillStreak = 0
    private var multiKillTimer = 0f
    private var targetLocked = false

    val isMayhem = config.mode == MatchMode.SUDDEN_DEATH
    val isDuel = config.mode == MatchMode.DUEL_1V1
    val isPractice = config.mode == MatchMode.PRACTICE
    private val damageMult = if (isMayhem) 2f else 1f
    private val speedMult = if (isMayhem) 1.25f else 1f

    init {
        if (isDuel) {
            val leadHero = FraggoData.heroById(config.playerHeroId)
            val rivalHero = FraggoData.heroById(config.duelRivalHeroId ?: "titan")
            val p = ArenaUnit("blue_0", leadHero, Team.BLUE, profile.heroLevels[leadHero.id] ?: 1, true, 0f, 26f, 0f)
            val r = ArenaUnit("red_0", rivalHero, Team.RED, profile.heroLevels[leadHero.id] ?: 1, false, 0f, -26f, PI.toFloat())
            units.add(p)
            units.add(r)
            playerUnit = p
            setBanner("1v1 DUEL", "FIRST TO 5 KOs", 0xFFE879F9L, 2.2f)
        } else {
            val blueSpawns = listOf(-8f to 31f, -2.5f to 33f, 2.5f to 33f, 8f to 31f)
            config.squadHeroIds.take(4).forEachIndexed { idx, heroId ->
                val h = FraggoData.heroById(heroId)
                val (sx, sz) = blueSpawns[idx]
                val u = ArenaUnit("blue_$idx", h, Team.BLUE, profile.heroLevels[h.id] ?: 1, heroId == config.playerHeroId, sx, sz, 0f)
                units.add(u)
            }
            if (units.none { it.isPlayer }) units.first().isPlayer = true
            playerUnit = units.first { it.isPlayer }

            val enemyPool = FraggoData.HEROES.filter { it.id !in config.squadHeroIds }.shuffled() + FraggoData.HEROES
            val redSpawns = listOf(-8f to -31f, -2.5f to -33f, 2.5f to -33f, 8f to -31f)
            val redCount = if (isPractice) 3 else 4
            for (idx in 0 until redCount) {
                val h = enemyPool[idx % enemyPool.size]
                val (sx, sz) = redSpawns[idx]
                units.add(ArenaUnit("red_$idx", h, Team.RED, (profile.heroLevels[playerUnit.hero.id] ?: 1).coerceAtLeast(1), false, sx, sz, PI.toFloat()))
            }

            if (!isPractice) {
                structures.add(ArenaStructure("b_bunk_l", Team.BLUE, "bunker", -13f, 27f, 2.8f, 950))
                structures.add(ArenaStructure("b_bunk_r", Team.BLUE, "bunker", 13f, 27f, 2.8f, 950))
                structures.add(ArenaStructure("b_core", Team.BLUE, "core", 0f, 41f, 3.6f, 2200))
                structures.add(ArenaStructure("r_bunk_l", Team.RED, "bunker", -13f, -27f, 2.8f, 950))
                structures.add(ArenaStructure("r_bunk_r", Team.RED, "bunker", 13f, -27f, 2.8f, 950))
                structures.add(ArenaStructure("r_core", Team.RED, "core", 0f, -41f, 3.6f, 2200))
            }
            setBanner(
                when (config.mode) {
                    MatchMode.SUDDEN_DEATH -> "2X MAYHEM"
                    MatchMode.PRACTICE -> "PRACTICE RANGE"
                    else -> "SOLARIS ARENA"
                },
                if (isPractice) "TEST ALL 4 HEROES" else "DESTROY ENEMY CORE",
                0xFFFACC15L,
                2.2f,
            )
        }
    }

    fun setBanner(text: String, sub: String, color: Long, duration: Float) {
        bannerText = text
        bannerSub = sub
        bannerColorHex = color
        bannerTimer = duration
    }

    fun addLookDelta(dx: Float, dy: Float) {
        if (inputFrozen || finished) return
        val adsMult = if (isAiming && playerUnit.hero.scopeType == "scope") 0.44f else if (isAiming) 0.72f else 1f
        val speedMag = hypot(dx, dy)
        // Smooth subtle flick acceleration like modern mobile AAA shooters
        val accel = (0.92f + (speedMag * 0.012f).coerceAtMost(0.65f))
        val factor = 0.0044f * sensitivity * adsMult * accel
        lookVelYaw += dx * factor
        lookVelPitch -= dy * factor * 0.56f
    }

    fun triggerJump() {
        if (inputFrozen || finished || !playerUnit.alive) return
        // Jump buffer makes jumping feel instant even right before touching ground
        playerUnit.jumpBufferTimer = 0.14f
    }

    fun triggerReload() {
        val u = playerUnit
        if (inputFrozen || finished || !u.alive || u.reloadTimer > 0f || u.ammo >= u.hero.magSize) return
        u.reloadTimer = u.hero.reloadTime
        audio.playReload()
    }

    fun triggerAbility() {
        if (inputFrozen || finished || !playerUnit.alive) return
        castAbility(playerUnit)
    }

    fun triggerUltimate() {
        if (inputFrozen || finished || !playerUnit.alive) return
        val u = playerUnit
        if (u.ultimateCharge < 1f) return
        u.ultimateCharge = 0f
        u.ultimateActiveTimer = 5.5f
        u.overchargeTimer = 5.5f
        audio.playUltimate()
        setBanner(u.hero.ultimateName.uppercase(), u.hero.name, u.hero.accentColor, 1.8f)

        val dirX = sin(u.yaw)
        val dirZ = -cos(u.yaw)
        when (u.hero.id) {
            "longshot", "vex" -> {
                for (ang in listOf(-0.08f, 0f, 0.08f)) {
                    val sy = u.yaw + ang
                    fireHitscanRay(u, sin(sy), -cos(sy), (u.damage * 2.1f).roundToInt(), u.hero.accentColor, 6f, piercing = true)
                }
            }
            "drcrow", "ronin", "titan", "bolt" -> {
                waves.add(ArenaWave(u.x, u.z, u.hero.accentColor, 16f, 0.55f, 0.55f))
                u.hp = (u.hp + 180).coerceAtMost(u.maxHp)
                audio.playExplosion()
                damageArea(u, u.x, u.z, 15f, (u.damage * 2.6f).roundToInt(), u.hero.accentColor)
            }
            "luna" -> {
                waves.add(ArenaWave(u.x, u.z, 0xFF22D3EEL, 22f, 0.65f, 0.65f))
                units.filter { it.team == u.team && it.alive }.forEach { ally ->
                    ally.hp = ally.maxHp
                    ally.overchargeTimer = 5f
                }
            }
            "drake" -> {
                turrets.add(ArenaTurret(u.team, u.x - 2.5f, u.z + dirZ * 3f, 14f, 0f, 22, u.hero.accentColor))
                turrets.add(ArenaTurret(u.team, u.x + 2.5f, u.z + dirZ * 3f, 14f, 0f, 22, u.hero.accentColor))
                waves.add(ArenaWave(u.x, u.z, u.hero.accentColor, 10f, 0.45f, 0.45f))
            }
            else -> {
                // Andrometa / Ranger overdrive + heal
                u.hp = (u.hp + 150).coerceAtMost(u.maxHp)
                u.ammo = u.hero.magSize
                waves.add(ArenaWave(u.x, u.z, u.hero.accentColor, 11f, 0.45f, 0.45f))
            }
        }
    }

    fun switchHero(heroId: String) {
        if (finished || isDuel) return
        val target = units.firstOrNull { it.team == Team.BLUE && it.hero.id == heroId && it.alive } ?: return
        if (target === playerUnit) return
        val prev = playerUnit
        prev.isPlayer = false
        target.isPlayer = true
        playerUnit = target
        cameraPitch = 0f
        cameraRoll = 0f
        cameraDip = 0f
        lookVelYaw = 0f
        lookVelPitch = 0f
        isAiming = false
        audio.playSwitch()
        setBanner(target.hero.name, "SQUAD SWITCH", target.hero.accentColor, 1.0f)
    }

    fun addShake(amount: Float) {
        screenShake = (screenShake + amount).coerceAtMost(1.25f)
    }

    private fun spawnBurst(x: Float, y: Float, z: Float, colorHex: Long, count: Int, speed: Float = 8f, size: Float = 0.20f) {
        repeat(count) {
            val ang = Random.nextFloat() * 2f * PI.toFloat()
            val spd = (0.35f + Random.nextFloat() * 0.65f) * speed
            sparks.add(
                ArenaSpark(
                    x = x,
                    y = y,
                    z = z,
                    vx = cos(ang) * spd,
                    vy = 2.5f + Random.nextFloat() * 6.5f,
                    vz = sin(ang) * spd,
                    colorHex = colorHex,
                    life = 0.35f + Random.nextFloat() * 0.25f,
                    maxLife = 0.60f,
                    size = size,
                )
            )
        }
        while (sparks.size > 72) sparks.removeAt(0)
    }

    fun step(dtRaw: Float) {
        if (finished) return
        val dt = dtRaw.coerceIn(0.001f, 0.05f)
        renderTick++

        // Hitstop micro-freeze for crisp KO & explosion impact feel
        if (hitstopTimer > 0f) {
            hitstopTimer = (hitstopTimer - dt).coerceAtLeast(0f)
            screenShake = (screenShake - dt * 1.4f).coerceAtLeast(0f)
            return
        }

        if (bannerTimer > 0f) {
            bannerTimer -= dt
            if (bannerTimer <= 0f) {
                bannerText = ""
                bannerSub = ""
            }
        }
        if (multiKillTimer > 0f) {
            multiKillTimer -= dt
            if (multiKillTimer <= 0f) multiKillStreak = 0
        }
        shotKick = (shotKick - dt * 6.8f).coerceAtLeast(0f)
        screenShake = (screenShake - dt * 4.2f).coerceAtLeast(0f)
        cameraDip *= (1f - dt * 9.5f).coerceIn(0f, 1f)
        hitIndicatorAlpha = (hitIndicatorAlpha - dt * 1.35f).coerceAtLeast(0f)

        // Exponentially smoothed camera look inertia + soft aim assist
        if (inputFrozen || !playerUnit.alive) {
            lookVelYaw = 0f
            lookVelPitch = 0f
        } else {
            val lookApply = (dt * 26f).coerceAtMost(1f)
            playerUnit.yaw += lookVelYaw * lookApply
            cameraPitch = (cameraPitch + lookVelPitch * lookApply).coerceIn(-0.32f, 0.32f)
            lookVelYaw *= (1f - lookApply)
            lookVelPitch *= (1f - lookApply)
            applySoftAimAssist(playerUnit, dt)
        }

        val playerSpeed = hypot(playerUnit.vx, playerUnit.vz)
        val normSpeed = (playerSpeed / playerUnit.hero.speed.coerceAtLeast(1f)).coerceIn(0f, 1.4f)
        if (playerSpeed > 0.6f && playerUnit.y <= 0.1f) {
            walkBobPhase += dt * (7.2f + normSpeed * 5.2f)
        }
        // Subtle dynamic FOV surge & strafe camera roll banking
        val targetFovSurge = (normSpeed * 4.5f) - (if (isAiming) 3f else 0f) + (if (playerUnit.overchargeTimer > 0f) 4f else 0f)
        fovSurge += (targetFovSurge - fovSurge) * (dt * 8f).coerceAtMost(1f)
        val targetRoll = (-moveX * 2.2f).coerceIn(-3.0f, 3.0f)
        cameraRoll += (targetRoll - cameraRoll) * (dt * 10f).coerceAtMost(1f)

        if (!inputFrozen) {
            timeRemaining -= dt
            if (timeRemaining <= 0f) {
                timeRemaining = 0f
                finishMatch(blueScore >= redScore)
                return
            }
        }

        // Update units
        units.forEach { u ->
            u.hurtFlash = (u.hurtFlash - dt * 4f).coerceAtLeast(0f)
            u.muzzleFlash = (u.muzzleFlash - dt * 10f).coerceAtLeast(0f)
            if (u.overchargeTimer > 0f) u.overchargeTimer = (u.overchargeTimer - dt).coerceAtLeast(0f)
            if (u.ultimateActiveTimer > 0f) u.ultimateActiveTimer = (u.ultimateActiveTimer - dt).coerceAtLeast(0f)
            if (u.abilityCooldown > 0f) u.abilityCooldown = (u.abilityCooldown - dt).coerceAtLeast(0f)
            if (u.fireCooldown > 0f) u.fireCooldown = (u.fireCooldown - dt).coerceAtLeast(0f)

            if (!u.alive) {
                u.respawnTimer -= dt
                if (u.respawnTimer <= 0f) {
                    respawnUnit(u)
                }
                return@forEach
            }

            if (u.reloadTimer > 0f) {
                u.reloadTimer -= dt
                if (u.reloadTimer <= 0f) {
                    u.ammo = u.hero.magSize
                }
            }

            // Passive ultimate charge
            u.ultimateCharge = (u.ultimateCharge + dt * 0.028f).coerceAtMost(1f)

            // Coyote time + jump buffer + gravity physics + landing dip & dust burst
            val grounded = u.y <= 0.04f && u.vy <= 0.01f
            if (grounded) {
                u.coyoteTimer = 0.12f
                if (u.wasAirborne) {
                    u.wasAirborne = false
                    spawnBurst(u.x, 0.12f, u.z, 0xFFE2E8F0L, 6, speed = 4.2f, size = 0.15f)
                    if (u.isPlayer) {
                        cameraDip = -0.36f
                        addShake(0.12f)
                    }
                }
            } else {
                u.coyoteTimer = (u.coyoteTimer - dt).coerceAtLeast(0f)
                u.wasAirborne = true
            }
            if (u.jumpBufferTimer > 0f) {
                u.jumpBufferTimer = (u.jumpBufferTimer - dt).coerceAtLeast(0f)
                if (u.coyoteTimer > 0f) {
                    u.vy = 14.2f
                    u.coyoteTimer = 0f
                    u.jumpBufferTimer = 0f
                    u.wasAirborne = true
                    spawnBurst(u.x, 0.1f, u.z, 0xFFE2E8F0L, 5, speed = 3.5f, size = 0.13f)
                    if (u.isPlayer) audio.playJump()
                }
            }
            if (u.y > 0f || u.vy > 0f) {
                u.y += u.vy * dt
                u.vy -= 31.5f * dt
                if (u.y <= 0f) {
                    u.y = 0f
                    u.vy = 0f
                }
            }
            for (pad in FraggoData.JUMP_PADS) {
                if (hypot(u.x - pad.x, u.z - pad.z) < pad.radius && u.y <= 0.25f && u.vy <= 1.0f) {
                    u.vy = 19.8f
                    u.wasAirborne = true
                    spawnBurst(pad.x, 0.25f, pad.z, 0xFF22D3EEL, 10, speed = 6.5f, size = 0.18f)
                    if (u.isPlayer) {
                        audio.playJump()
                        addShake(0.20f)
                    }
                }
            }

            // Damped knockback momentum transfer
            if (abs(u.knockVx) > 0.05f || abs(u.knockVz) > 0.05f) {
                moveWithCollision(u, u.knockVx * dt, u.knockVz * dt)
                val kd = (1f - dt * 7.5f).coerceIn(0f, 1f)
                u.knockVx *= kd
                u.knockVz *= kd
            }

            if (u.isPlayer) {
                updatePlayerControl(u, dt)
            } else if (!inputFrozen) {
                updateAiControl(u, dt)
            }
        }
        // Soft elastic body separation so characters have solid physical presence
        resolveUnitSeparation()

        // Structures flash
        structures.forEach { it.hurtFlash = (it.hurtFlash - dt * 4f).coerceAtLeast(0f) }

        // Turrets
        val turretIter = turrets.iterator()
        while (turretIter.hasNext()) {
            val t = turretIter.next()
            t.life -= dt
            t.fireCd -= dt
            if (t.life <= 0f) {
                turretIter.remove()
                continue
            }
            if (t.fireCd <= 0f) {
                val target = findNearestEnemyUnit(t.team, t.x, t.z, 24f)
                if (target != null) {
                    t.fireCd = 0.55f
                    tracers.add(ArenaTracer(t.x, t.z, target.x, target.z, t.colorHex, 0.14f, 0.14f, 2.5f))
                    val owner = units.firstOrNull { it.team == t.team }
                    if (owner != null) applyUnitDamage(owner, target, t.damage, crit = false)
                }
            }
        }

        // Projectiles
        val projIter = projectiles.iterator()
        while (projIter.hasNext()) {
            val p = projIter.next()
            p.life -= dt
            if (p.life <= 0f) {
                projIter.remove()
                continue
            }
            val nx = p.x + p.vx * dt
            val nz = p.z + p.vz * dt
            p.vy -= p.gravity * dt
            p.y += p.vy * dt
            val hitGround = p.y <= 0.14f
            if (isPointBlocked(nx, nz, 0.3f) || hitGround) {
                val impactY = maxOf(0.2f, p.y)
                if (p.splashRadius > 0f) {
                    waves.add(ArenaWave(p.x, p.z, p.colorHex, p.splashRadius, 0.32f, 0.32f))
                    spawnBurst(p.x, impactY, p.z, p.colorHex, 10, speed = 8.5f, size = 0.20f)
                    val owner = units.firstOrNull { it.id == p.ownerId }
                    if (owner != null) damageArea(owner, p.x, p.z, p.splashRadius, p.damage, p.colorHex)
                } else {
                    spawnBurst(p.x, impactY, p.z, p.colorHex, 5, speed = 5.5f, size = 0.14f)
                }
                projIter.remove()
                continue
            }
            p.x = nx
            p.z = nz
            var hit = false
            for (u in units) {
                if (u.team == p.team || !u.alive) continue
                if (hypot(u.x - p.x, u.z - p.z) < 1.35f && abs(p.y - (u.y + 1.35f)) < 2.2f) {
                    val owner = units.firstOrNull { it.id == p.ownerId }
                    if (owner != null) {
                        if (p.splashRadius > 0f) {
                            waves.add(ArenaWave(p.x, p.z, p.colorHex, p.splashRadius, 0.32f, 0.32f))
                            damageArea(owner, p.x, p.z, p.splashRadius, p.damage, p.colorHex)
                        } else {
                            applyUnitDamage(owner, u, p.damage, crit = false)
                        }
                    }
                    hit = true
                    break
                }
            }
            if (!hit) {
                for (st in structures) {
                    if (st.team == p.team || !st.alive) continue
                    if (hypot(st.x - p.x, st.z - p.z) < st.radius + 0.5f) {
                        val owner = units.firstOrNull { it.id == p.ownerId }
                        if (owner != null) applyStructureDamage(owner, st, p.damage)
                        hit = true
                        break
                    }
                }
            }
            if (hit) projIter.remove()
        }

        // Visuals decay + 3D spark physics
        tracers.removeAll { it.life -= dt; it.life <= 0f }
        waves.removeAll { it.life -= dt; it.life <= 0f }
        popups.removeAll { it.life -= dt; it.life <= 0f }
        val sparkIt = sparks.iterator()
        while (sparkIt.hasNext()) {
            val sp = sparkIt.next()
            sp.life -= dt
            if (sp.life <= 0f) {
                sparkIt.remove()
                continue
            }
            sp.x += sp.vx * dt
            sp.y += sp.vy * dt
            sp.z += sp.vz * dt
            sp.vy -= 18f * dt
            if (sp.y < 0.08f) {
                sp.y = 0.08f
                sp.vy = -sp.vy * 0.3f
            }
        }
    }

    private fun updatePlayerControl(u: ArenaUnit, dt: Float) {
        if (!inputFrozen) {
            val spd = u.hero.speed * speedMult * (if (u.overchargeTimer > 0f) 1.32f else 1f) * (if (isAiming) 0.72f else 1f)
            val fwdX = sin(u.yaw)
            val fwdZ = -cos(u.yaw)
            val rightX = cos(u.yaw)
            val rightZ = sin(u.yaw)
            val targetVx = (fwdX * moveY + rightX * moveX) * spd
            val targetVz = (fwdZ * moveY + rightZ * moveX) * spd
            // Weighty GTA-style ground acceleration vs smooth air control
            val isGrounded = u.y <= 0.05f
            val accel = if (isGrounded) (if (hypot(moveX, moveY) > 0.05f) 13.5f else 10.5f) else 4.2f
            val blend = (dt * accel).coerceIn(0f, 1f)
            u.vx += (targetVx - u.vx) * blend
            u.vz += (targetVz - u.vz) * blend
            moveWithCollision(u, u.vx * dt, u.vz * dt)
        } else {
            u.vx *= 0.8f
            u.vz *= 0.8f
        }

        // Target lock detection for crosshair & auto-fire
        targetLocked = checkCrosshairTarget(u)
        if (!inputFrozen && (firing || (autoFire && targetLocked))) {
            tryFire(u)
        }
    }

    private fun updateAiControl(u: ArenaUnit, dt: Float) {
        val nearestEnemy = findNearestEnemyUnit(u.team, u.x, u.z, 90f)
        val enemyStruct = structures.filter { it.team != u.team && it.alive }
            .minByOrNull { hypot(it.x - u.x, it.z - u.z) }

        val targetX: Float
        val targetZ: Float
        val targetDist: Float
        val hasUnitTarget = nearestEnemy != null && (enemyStruct == null || hypot(nearestEnemy.x - u.x, nearestEnemy.z - u.z) < 26f)
        if (hasUnitTarget && nearestEnemy != null) {
            targetX = nearestEnemy.x
            targetZ = nearestEnemy.z
            targetDist = hypot(targetX - u.x, targetZ - u.z)
        } else if (enemyStruct != null) {
            targetX = enemyStruct.x
            targetZ = enemyStruct.z
            targetDist = hypot(targetX - u.x, targetZ - u.z)
        } else {
            return
        }

        val desiredYaw = atan2(targetX - u.x, -(targetZ - u.z))
        var diff = desiredYaw - u.yaw
        while (diff > PI) diff -= (2 * PI).toFloat()
        while (diff < -PI) diff += (2 * PI).toFloat()
        u.yaw += diff * (dt * 4.5f).coerceAtMost(1f)

        u.aiStrafeTimer -= dt
        if (u.aiStrafeTimer <= 0f) {
            u.aiStrafeDir = -u.aiStrafeDir
            u.aiStrafeTimer = 1.4f + Random.nextFloat() * 1.4f
        }

        val prefDist = if (u.hero.role == HeroRoleClass.SNIPER) 24f else if (u.hero.role == HeroRoleClass.TANK) 9f else 15f
        val moveFwd = when {
            targetDist > prefDist + 3f -> 1f
            targetDist < prefDist - 3f -> -0.6f
            else -> 0f
        }
        val fwdX = sin(u.yaw)
        val fwdZ = -cos(u.yaw)
        val rightX = cos(u.yaw)
        val rightZ = sin(u.yaw)
        val spd = u.hero.speed * speedMult * 0.78f
        moveWithCollision(
            u,
            (fwdX * moveFwd + rightX * u.aiStrafeDir * 0.55f) * spd * dt,
            (fwdZ * moveFwd + rightZ * u.aiStrafeDir * 0.55f) * spd * dt,
        )

        if (abs(diff) < 0.25f && targetDist < u.hero.range * 0.88f && hasLineOfSight(u.x, u.z, targetX, targetZ)) {
            if (!isPractice || u.team == Team.BLUE || targetDist < 22f) {
                tryFire(u)
            }
            if (u.abilityCooldown <= 0f && Random.nextFloat() < dt * 0.35f) {
                castAbility(u)
            }
        }
    }

    private fun tryFire(u: ArenaUnit) {
        if (!u.alive || u.fireCooldown > 0f || u.reloadTimer > 0f) return
        if (u.ammo <= 0) {
            u.reloadTimer = u.hero.reloadTime
            return
        }
        val rateMult = if (u.overchargeTimer > 0f) 1.45f else 1f
        u.fireCooldown = 1f / (u.hero.fireRate * rateMult)
        u.ammo--
        u.muzzleFlash = 1f
        if (u.isPlayer) {
            val isSniper = u.hero.role == HeroRoleClass.SNIPER
            val isHeavy = u.hero.role == HeroRoleClass.TANK
            shotKick = (shotKick + if (isSniper) 0.95f else if (isHeavy) 0.8f else 0.58f).coerceAtMost(1f)
            addShake(if (isSniper) 0.34f else if (isHeavy) 0.28f else 0.14f)
            audio.playShoot(isSniper = isSniper, isHeavy = isHeavy)
        }

        val spread = u.hero.spread * (if (u.isPlayer && isAiming) 0.25f else 1f)
        val shotYaw = u.yaw + (Random.nextFloat() - 0.5f) * spread * 2f
        val dirX = sin(shotYaw)
        val dirZ = -cos(shotYaw)

        if (u.hero.projectileSpeed > 0f) {
            val flightTime = (u.hero.range / u.hero.projectileSpeed).coerceIn(0.35f, 1.8f)
            val grav = 4.2f
            projectiles.add(
                ArenaProjectile(
                    team = u.team,
                    ownerId = u.id,
                    x = u.x + dirX * 1.15f,
                    y = u.y + 1.48f,
                    z = u.z + dirZ * 1.15f,
                    vx = dirX * u.hero.projectileSpeed,
                    vy = (grav * flightTime * 0.34f).coerceIn(0.6f, 2.2f),
                    vz = dirZ * u.hero.projectileSpeed,
                    damage = (u.damage * damageMult).roundToInt(),
                    splashRadius = u.hero.splashRadius,
                    colorHex = u.hero.accentColor,
                    life = flightTime,
                    lifeInit = flightTime,
                    gravity = grav,
                )
            )
        } else {
            fireHitscanRay(u, dirX, dirZ, (u.damage * damageMult).roundToInt(), u.hero.accentColor, width = if (u.hero.role == HeroRoleClass.SNIPER) 4.2f else 2.6f, piercing = false)
        }
        if (u.ammo <= 0) {
            u.reloadTimer = u.hero.reloadTime
        }
    }

    private fun fireHitscanRay(
        owner: ArenaUnit,
        dirX: Float,
        dirZ: Float,
        dmg: Int,
        colorHex: Long,
        width: Float,
        piercing: Boolean,
    ) {
        val maxRange = owner.hero.range
        var endX = owner.x + dirX * maxRange
        var endZ = owner.z + dirZ * maxRange
        val step = 1.0f
        var dist = 1.4f
        val hitIds = mutableSetOf<String>()

        while (dist <= maxRange) {
            val px = owner.x + dirX * dist
            val pz = owner.z + dirZ * dist
            if (isPointBlocked(px, pz, 0.1f)) {
                endX = px
                endZ = pz
                break
            }
            var stopped = false
            for (target in units) {
                if (target.team == owner.team || !target.alive || target.id in hitIds) continue
                if (hypot(target.x - px, target.z - pz) < 1.35f) {
                    val crit = owner.isPlayer && (owner.hero.role == HeroRoleClass.SNIPER || isAiming)
                    applyUnitDamage(owner, target, if (crit) (dmg * 1.4f).roundToInt() else dmg, crit)
                    hitIds.add(target.id)
                    if (!piercing) {
                        endX = px
                        endZ = pz
                        stopped = true
                        break
                    }
                }
            }
            if (stopped) break
            for (st in structures) {
                if (st.team == owner.team || !st.alive || st.id in hitIds) continue
                if (hypot(st.x - px, st.z - pz) < st.radius) {
                    applyStructureDamage(owner, st, dmg)
                    hitIds.add(st.id)
                    endX = px
                    endZ = pz
                    stopped = true
                    break
                }
            }
            if (stopped) break
            dist += step
        }
        tracers.add(ArenaTracer(owner.x + dirX * 1.0f, owner.z + dirZ * 1.0f, endX, endZ, colorHex, 0.16f, 0.16f, width))
    }

    private fun castAbility(u: ArenaUnit) {
        if (u.abilityCooldown > 0f) return
        u.abilityCooldown = u.hero.abilityCooldown
        if (u.isPlayer) audio.playAbility()

        val dirX = sin(u.yaw)
        val dirZ = -cos(u.yaw)
        when (u.hero.id) {
            "longshot", "vex" -> {
                fireHitscanRay(u, dirX, dirZ, (u.damage * 2.2f * damageMult).roundToInt(), u.hero.accentColor, 5.2f, piercing = true)
            }
            "ranger", "andrometa" -> {
                moveWithCollision(u, dirX * 7.5f, dirZ * 7.5f)
                u.hp = (u.hp + 95).coerceAtMost(u.maxHp)
                waves.add(ArenaWave(u.x, u.z, u.hero.accentColor, 5.5f, 0.35f, 0.35f))
            }
            "titan", "ronin", "bolt", "drcrow" -> {
                waves.add(ArenaWave(u.x, u.z, u.hero.accentColor, 10.5f, 0.42f, 0.42f))
                damageArea(u, u.x + dirX * 2f, u.z + dirZ * 2f, 10f, (u.damage * 1.75f * damageMult).roundToInt(), u.hero.accentColor)
            }
            "luna" -> {
                waves.add(ArenaWave(u.x, u.z, 0xFF22D3EEL, 12f, 0.45f, 0.45f))
                units.filter { it.team == u.team && it.alive && hypot(it.x - u.x, it.z - u.z) < 15f }.forEach { ally ->
                    ally.hp = (ally.hp + 150).coerceAtMost(ally.maxHp)
                }
            }
            "drake" -> {
                turrets.add(ArenaTurret(u.team, u.x + dirX * 2.8f, u.z + dirZ * 2.8f, 10f, 0f, 18, u.hero.accentColor))
                waves.add(ArenaWave(u.x + dirX * 2.8f, u.z + dirZ * 2.8f, u.hero.accentColor, 5f, 0.3f, 0.3f))
            }
        }
    }

    private fun damageArea(owner: ArenaUnit, cx: Float, cz: Float, radius: Float, dmg: Int, colorHex: Long) {
        units.forEach { target ->
            if (target.team == owner.team || !target.alive) return@forEach
            val d = hypot(target.x - cx, target.z - cz)
            if (d <= radius) {
                val push = (1f - d / radius.coerceAtLeast(1f)) * 16f + 6f
                val nx = if (d > 0.05f) (target.x - cx) / d else sin(owner.yaw)
                val nz = if (d > 0.05f) (target.z - cz) / d else -cos(owner.yaw)
                target.knockVx += nx * push
                target.knockVz += nz * push
                if (target.y <= 0.1f) target.vy = maxOf(target.vy, 5.2f)
                applyUnitDamage(owner, target, dmg, crit = false)
            }
        }
        structures.forEach { st ->
            if (st.team == owner.team || !st.alive) return@forEach
            if (hypot(st.x - cx, st.z - cz) <= radius + st.radius) {
                applyStructureDamage(owner, st, dmg)
            }
        }
    }

    private fun applyUnitDamage(attacker: ArenaUnit, victim: ArenaUnit, amount: Int, crit: Boolean) {
        if (!victim.alive || finished) return
        val dmg = amount.coerceAtLeast(1)
        victim.hp -= dmg
        victim.hurtFlash = 1f
        attacker.damageDealt += dmg
        attacker.ultimateCharge = (attacker.ultimateCharge + dmg / 520f).coerceAtMost(1f)

        if (attacker.isPlayer) {
            hitMarkerId = nextEventId++
            hitMarkerCrit = crit
            hitMarkerElim = victim.hp <= 0
            audio.playHit(crit)
            popups.add(
                FloatingDamage(
                    id = nextEventId++,
                    screenXFrac = 0.5f + (Random.nextFloat() - 0.5f) * 0.12f,
                    screenYFrac = 0.44f + (Random.nextFloat() - 0.5f) * 0.08f,
                    value = dmg,
                    crit = crit,
                    colorHex = if (crit) 0xFFFACC15L else 0xFFFFFFFFL,
                    life = 0.72f,
                )
            )
            if (popups.size > 12) popups.removeAt(0)
        }
        spawnBurst(victim.x, victim.y + 1.4f, victim.z, if (crit) 0xFFFACC15L else victim.hero.accentColor, if (crit) 7 else 4, speed = 6.5f, size = 0.16f)
        if (victim.isPlayer) {
            hurtFlashId = nextEventId++
            addShake(0.32f)
            val angToAtk = atan2(attacker.x - victim.x, -(attacker.z - victim.z)) - victim.yaw
            hitIndicatorAngle = angToAtk
            hitIndicatorAlpha = 1f
        }

        if (victim.hp <= 0) {
            victim.hp = 0
            victim.alive = false
            victim.deaths++
            val rDur = if (isDuel) 2.5f else 5.0f
            victim.respawnTimer = rDur
            victim.respawnDuration = rDur
            if (victim.isPlayer) {
                lastKillerName = attacker.hero.name
                lastKillerHeroId = attacker.hero.id
            }
            attacker.kills++
            attacker.ultimateCharge = (attacker.ultimateCharge + 0.18f).coerceAtMost(1f)
            spawnBurst(victim.x, victim.y + 1.5f, victim.z, if (victim.team == Team.BLUE) 0xFF38BDF8L else 0xFFFB7185L, 18, speed = 11.5f, size = 0.25f)
            waves.add(ArenaWave(victim.x, victim.z, if (victim.team == Team.BLUE) 0xFF38BDF8L else 0xFFFB7185L, 6.8f, 0.40f, 0.40f))
            if (attacker.team == Team.BLUE) {
                blueKills++
                blueScore += FraggoData.SCORE_ELIM
            } else {
                redKills++
                redScore += FraggoData.SCORE_ELIM
            }
            pushKillFeed(attacker.hero.name, attacker.team, victim.hero.name, victim.team, "elim")

            if (attacker.isPlayer) {
                audio.playElim()
                hitstopTimer = 0.042f
                addShake(0.55f)
                multiKillStreak++
                multiKillTimer = 4.6f
                val title = when (multiKillStreak) {
                    1 -> "ELIMINATED!"
                    2 -> "DOUBLE KO!"
                    3 -> "TRIPLE KO!"
                    else -> "RAMPAGE!"
                }
                setBanner(title, victim.hero.name, if (multiKillStreak >= 2) 0xFFFACC15L else 0xFF38BDF8L, 1.45f)
            }

            if (isDuel) {
                if (blueKills >= 5) finishMatch(true)
                else if (redKills >= 5) finishMatch(false)
            }
        }
    }

    private fun applyStructureDamage(attacker: ArenaUnit, st: ArenaStructure, amount: Int) {
        if (!st.alive || finished) return
        val dmg = amount.coerceAtLeast(1)
        st.hp -= dmg
        st.hurtFlash = 1f
        attacker.damageDealt += dmg
        if (attacker.isPlayer) {
            hitMarkerId = nextEventId++
            hitMarkerCrit = false
            hitMarkerElim = st.hp <= 0
            audio.playHit(false)
        }
        if (st.hp <= 0) {
            st.hp = 0
            st.alive = false
            waves.add(ArenaWave(st.x, st.z, if (st.team == Team.BLUE) 0xFF38BDF8L else 0xFFFB7185L, 12f, 0.65f, 0.65f))
            spawnBurst(st.x, 2.2f, st.z, if (st.team == Team.BLUE) 0xFF38BDF8L else 0xFFFB7185L, 18, speed = 12f, size = 0.30f)
            audio.playExplosion()
            addShake(0.95f)
            hitstopTimer = 0.055f
            val pts = if (st.kind == "core") FraggoData.SCORE_CORE else FraggoData.SCORE_BUNKER
            if (attacker.team == Team.BLUE) {
                blueScore += pts
                if (st.kind == "bunker") bunkersDestroyed++
            } else {
                redScore += pts
            }
            pushKillFeed(attacker.hero.name, attacker.team, if (st.kind == "core") "CORE" else "BUNKER", st.team, st.kind)
            if (st.kind == "core") {
                finishMatch(st.team == Team.RED)
            } else {
                setBanner("BUNKER DOWN!", "+$pts PTS", 0xFFFACC15L, 1.8f)
            }
        }
    }

    private fun pushKillFeed(kName: String, kTeam: Team, vName: String, vTeam: Team, kind: String) {
        killFeed.add(0, KillFeedEntry(nextEventId++, kName, kTeam, vName, vTeam, kind))
        if (killFeed.size > 4) killFeed.removeAt(killFeed.lastIndex)
    }

    private fun respawnUnit(u: ArenaUnit) {
        u.alive = true
        u.hp = u.maxHp
        u.ammo = u.hero.magSize
        u.reloadTimer = 0f
        u.fireCooldown = 0f
        u.abilityCooldown = 0f
        u.hurtFlash = 0f
        u.muzzleFlash = 0f
        u.vx = 0f
        u.vz = 0f
        u.knockVx = 0f
        u.knockVz = 0f
        u.coyoteTimer = 0.12f
        u.jumpBufferTimer = 0f
        u.wasAirborne = false
        u.x = (Random.nextFloat() - 0.5f) * 14f
        u.z = if (u.team == Team.BLUE) 32f else -32f
        u.yaw = if (u.team == Team.BLUE) 0f else PI.toFloat()
        u.y = 0f
        u.vy = 0f
        if (u.isPlayer) {
            cameraPitch = 0f
            cameraRoll = 0f
            cameraDip = 0f
            fovSurge = 0f
            lookVelYaw = 0f
            lookVelPitch = 0f
            lastKillerName = ""
            lastKillerHeroId = ""
        }
    }

    private fun checkCrosshairTarget(u: ArenaUnit): Boolean {
        val dirX = sin(u.yaw)
        val dirZ = -cos(u.yaw)
        var d = 2f
        while (d <= u.hero.range) {
            val px = u.x + dirX * d
            val pz = u.z + dirZ * d
            if (isPointBlocked(px, pz, 0.1f)) return false
            if (units.any { it.team != u.team && it.alive && hypot(it.x - px, it.z - pz) < 1.6f }) return true
            if (structures.any { it.team != u.team && it.alive && hypot(it.x - px, it.z - pz) < it.radius }) return true
            d += 1.6f
        }
        return false
    }

    private fun findNearestEnemyUnit(team: Team, x: Float, z: Float, maxDist: Float): ArenaUnit? =
        units.filter { it.team != team && it.alive && hypot(it.x - x, it.z - z) <= maxDist }
            .minByOrNull { hypot(it.x - x, it.z - z) }

    private fun hasLineOfSight(x1: Float, z1: Float, x2: Float, z2: Float): Boolean {
        val dx = x2 - x1
        val dz = z2 - z1
        val dist = hypot(dx, dz)
        if (dist < 1f) return true
        val steps = (dist / 1.5f).toInt().coerceAtLeast(1)
        for (i in 1 until steps) {
            val t = i.toFloat() / steps
            if (isPointBlocked(x1 + dx * t, z1 + dz * t, 0.1f)) return false
        }
        return true
    }

    private fun applySoftAimAssist(u: ArenaUnit, dt: Float) {
        if (!u.alive || inputFrozen) return
        val maxPullAngle = if (isAiming) 0.11f else 0.08f
        var bestDiff = maxPullAngle
        var targetDiff = 0f
        var found = false
        for (e in units) {
            if (e.team == u.team || !e.alive) continue
            val d = hypot(e.x - u.x, e.z - u.z)
            if (d > u.hero.range * 0.9f || d < 2.5f) continue
            if (!hasLineOfSight(u.x, u.z, e.x, e.z)) continue
            val ang = atan2(e.x - u.x, -(e.z - u.z))
            var diff = ang - u.yaw
            while (diff > PI) diff -= (2f * PI.toFloat())
            while (diff < -PI) diff += (2f * PI.toFloat())
            if (abs(diff) < bestDiff) {
                bestDiff = abs(diff)
                targetDiff = diff
                found = true
            }
        }
        if (found) {
            val strength = if (firing || isAiming) 5.5f else 2.2f
            u.yaw += targetDiff * (dt * strength).coerceAtMost(0.35f)
        }
    }

    private fun resolveUnitSeparation() {
        val minDist = 1.65f
        for (i in units.indices) {
            val a = units[i]
            if (!a.alive) continue
            for (j in i + 1 until units.size) {
                val b = units[j]
                if (!b.alive) continue
                val dx = b.x - a.x
                val dz = b.z - a.z
                val dist = hypot(dx, dz)
                if (dist > 0.01f && dist < minDist) {
                    val push = (minDist - dist) * 0.5f
                    val nx = dx / dist
                    val nz = dz / dist
                    moveWithCollision(a, -nx * push, -nz * push, dampVelocity = false)
                    moveWithCollision(b, nx * push, nz * push, dampVelocity = false)
                }
            }
        }
    }

    private fun moveWithCollision(u: ArenaUnit, dx: Float, dz: Float, dampVelocity: Boolean = true) {
        val r = 0.85f
        val tryX = (u.x + dx).coerceIn(-FraggoData.ARENA_HALF_W + 1.5f, FraggoData.ARENA_HALF_W - 1.5f)
        if (!isPointBlocked(tryX, u.z, r)) {
            u.x = tryX
        } else if (dampVelocity && dx != 0f) {
            u.vx = 0f
            u.knockVx *= 0.25f
        }
        val tryZ = (u.z + dz).coerceIn(-FraggoData.ARENA_HALF_L + 1.5f, FraggoData.ARENA_HALF_L - 1.5f)
        if (!isPointBlocked(u.x, tryZ, r)) {
            u.z = tryZ
        } else if (dampVelocity && dz != 0f) {
            u.vz = 0f
            u.knockVz *= 0.25f
        }
    }

    private fun isPointBlocked(x: Float, z: Float, pad: Float): Boolean {
        if (abs(x) > FraggoData.ARENA_HALF_W - pad || abs(z) > FraggoData.ARENA_HALF_L - pad) return true
        return FraggoData.SOLID_WALLS.any { w ->
            x + pad > w.minX && x - pad < w.maxX && z + pad > w.minZ && z - pad < w.maxZ
        }
    }

    private fun finishMatch(victory: Boolean) {
        if (finished) return
        finished = true
        if (victory) audio.playVictory() else audio.playDefeat()
        val totalKills = units.filter { it.team == Team.BLUE }.sumOf { it.kills }
        val totalDmg = units.filter { it.team == Team.BLUE }.sumOf { it.damageDealt }
        val rewardCoins = if (victory) 160 + totalKills * 18 else 70 + totalKills * 10
        val rewardGems = if (victory) 12 else 4
        val rewardXp = if (victory) 120 + totalKills * 15 else 60 + totalKills * 8
        val rewardTrophies = if (isPractice) 0 else if (victory) 28 else -8
        val gifts = totalKills * 2 + if (victory) 10 else 3
        val chest = if (isPractice) null else if (victory) (if (totalKills >= 5) ChestTier.GOLD else ChestTier.SILVER) else ChestTier.WOOD
        onFinished(
            ArenaMatchResult(
                victory = victory,
                blueScore = blueScore,
                redScore = redScore,
                blueKills = blueKills,
                redKills = redKills,
                playerKills = playerUnit.kills,
                playerDeaths = playerUnit.deaths,
                playerDamage = totalDmg,
                bunkersDestroyed = bunkersDestroyed,
                rewardCoins = rewardCoins,
                rewardGems = rewardGems,
                rewardXp = rewardXp,
                rewardTrophies = rewardTrophies,
                giftsEarned = gifts,
                chestEarned = chest,
            )
        )
    }

    fun snapshot(): MatchHudSnapshot {
        val u = playerUnit
        val radar = buildList {
            structures.filter { it.alive }.forEach {
                add(RadarBlip(it.id, it.x, it.z, it.team, it.kind, false, 0f))
            }
            units.filter { it.alive }.forEach {
                add(RadarBlip(it.id, it.x, it.z, it.team, "hero", it.isPlayer, it.yaw))
            }
        }
        val sb = units.map {
            ScoreboardEntry(it.id, it.hero.name, it.hero.id, it.team, it.kills, it.deaths, it.damageDealt, it.alive, it.isPlayer)
        }
        val squadSlots = units.filter { it.team == Team.BLUE }.mapIndexed { idx, s ->
            SquadHudSlot(s.id, s.hero.id, s.hero.name, s.level, s.hp, s.maxHp, s.alive, ceil(s.respawnTimer).toInt(), s.isPlayer, idx + 1)
        }
        val blueCore = structures.firstOrNull { it.team == Team.BLUE && it.kind == "core" }
        val redCore = structures.firstOrNull { it.team == Team.RED && it.kind == "core" }
        return MatchHudSnapshot(
            timeRemaining = timeRemaining,
            blueScore = blueScore,
            redScore = redScore,
            blueKills = blueKills,
            redKills = redKills,
            controlledHeroId = u.hero.id,
            controlledName = u.hero.name,
            controlledRole = u.hero.role.label,
            weaponName = u.hero.weaponName,
            abilityName = u.hero.abilityName,
            hp = u.hp,
            maxHp = u.maxHp,
            ammo = u.ammo,
            maxAmmo = u.hero.magSize,
            reloading = u.reloadTimer > 0f,
            reloadProgress = if (u.reloadTimer > 0f) (1f - u.reloadTimer / u.hero.reloadTime.coerceAtLeast(0.1f)).coerceIn(0f, 1f) else 1f,
            abilityReadyPct = (1f - (u.abilityCooldown / u.hero.abilityCooldown)).coerceIn(0f, 1f),
            ultimatePct = u.ultimateCharge.coerceIn(0f, 1f),
            ultimateActive = u.ultimateActiveTimer > 0f,
            overcharged = u.overchargeTimer > 0f,
            targetLocked = targetLocked,
            scopeType = u.hero.scopeType,
            isAiming = isAiming,
            respawnSeconds = if (u.alive) 0 else ceil(u.respawnTimer).toInt(),
            respawnProgress = if (u.alive) 1f else (1f - u.respawnTimer / u.respawnDuration.coerceAtLeast(0.1f)).coerceIn(0f, 1f),
            lastKillerName = lastKillerName,
            lastKillerHeroId = lastKillerHeroId,
            bannerText = bannerText,
            bannerSub = bannerSub,
            bannerColorHex = bannerColorHex,
            multiKillStreak = multiKillStreak,
            screenShake = screenShake,
            hitIndicatorAngle = hitIndicatorAngle,
            hitIndicatorAlpha = hitIndicatorAlpha,
            squad = squadSlots,
            blueBunkersAlive = structures.filter { it.team == Team.BLUE && it.kind == "bunker" }.map { it.alive },
            redBunkersAlive = structures.filter { it.team == Team.RED && it.kind == "bunker" }.map { it.alive },
            blueCoreAlive = blueCore?.alive ?: false,
            redCoreAlive = redCore?.alive ?: false,
            blueCoreHpFrac = if (blueCore != null && blueCore.alive) (blueCore.hp.toFloat() / blueCore.maxHp.coerceAtLeast(1)).coerceIn(0f, 1f) else 0f,
            redCoreHpFrac = if (redCore != null && redCore.alive) (redCore.hp.toFloat() / redCore.maxHp.coerceAtLeast(1)).coerceIn(0f, 1f) else 0f,
            killFeed = killFeed.toList(),
            radarBlips = radar,
            scoreboard = sb,
            popups = popups.toList(),
            hitMarkerId = hitMarkerId,
            hitMarkerCrit = hitMarkerCrit,
            hitMarkerElim = hitMarkerElim,
            hurtFlashId = hurtFlashId,
        )
    }
}
