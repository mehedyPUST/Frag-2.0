package com.fraggo.nativegame.match

import com.badlogic.gdx.Gdx
import com.badlogic.gdx.graphics.Color
import com.badlogic.gdx.math.MathUtils
import com.badlogic.gdx.math.Vector3
import com.badlogic.gdx.utils.Disposable
import com.fraggo.nativegame.ai.BotBrain
import com.fraggo.nativegame.character.AbilityType
import com.fraggo.nativegame.character.HeroCatalog
import com.fraggo.nativegame.combat.CombatAudio
import com.fraggo.nativegame.combat.ParticleFxSystem
import com.fraggo.nativegame.world.BattleMap
import kotlin.math.cos
import kotlin.math.sin

enum class MatchPhase { COUNTDOWN, PLAYING, FINISHED }

data class KillfeedEntry(val text: String, val color: Color, var ttl: Float = 4.2f)

data class MatchResultSummary(
    val victory: Boolean,
    val mapName: String,
    val heroName: String,
    val blueKills: Int,
    val redKills: Int,
    val playerKills: Int,
    val playerDeaths: Int,
    val playerDamage: Int,
    val accuracyPct: Int,
    val careerWins: Int,
    val careerMatches: Int,
    val careerElims: Int,
)

/**
 * Authoritative on-device 3v3 match simulation driving movement, AI bots,
 * hitscan/AoE combat, hero abilities, respawn timers, killfeed, and saved stats.
 */
class MatchSession(
    playerHeroId: String,
    val map: BattleMap,
    val fx: ParticleFxSystem,
    val audio: CombatAudio,
) : Disposable {

    val targetKills = 15
    val matchDurationSec = 120f

    var phase: MatchPhase = MatchPhase.COUNTDOWN
        private set
    var countdownTimer: Float = 1.2f
        private set
    var timeRemaining: Float = matchDurationSec
        private set
    var blueKills: Int = 0
        private set
    var redKills: Int = 0
        private set

    var hitMarkerTimer: Float = 0f
        private set
    var hitMarkerCrit: Boolean = false
        private set
    var hitMarkerElim: Boolean = false
        private set
    var hurtFlashTimer: Float = 0f
        private set
    var shakeRequest: Float = 0f

    val killfeed = mutableListOf<KillfeedEntry>()
    val units = mutableListOf<CombatUnit>()
    val player: CombatUnit
    private val botBrain = BotBrain()

    private val tmpOrigin = Vector3()
    private val tmpDir = Vector3()
    private val tmpHit = Vector3()
    private val tmpMuzzle = Vector3()
    var resultSummary: MatchResultSummary? = null
        private set

    init {
        val chosen = HeroCatalog.byId(playerHeroId)
        val allyPool = HeroCatalog.HEROES.filter { it.id != chosen.id }.shuffled()
        val enemyPool = HeroCatalog.HEROES.shuffled()

        player = CombatUnit(
            id = "player",
            displayName = "YOU",
            team = TeamSide.BLUE,
            hero = chosen,
            isPlayer = true,
            spawnPos = map.def.blueSpawns[0],
            facingYaw = 0f,
        )
        units += player

        for (i in 1..2) {
            val h = allyPool[i - 1]
            units += CombatUnit(
                id = "ally_$i",
                displayName = h.name,
                team = TeamSide.BLUE,
                hero = h,
                isPlayer = false,
                spawnPos = map.def.blueSpawns[i],
                facingYaw = 0f,
            )
        }

        for (i in 0..2) {
            val h = enemyPool[i % enemyPool.size]
            units += CombatUnit(
                id = "enemy_$i",
                displayName = h.name,
                team = TeamSide.RED,
                hero = h,
                isPlayer = false,
                spawnPos = map.def.redSpawns[i],
                facingYaw = 180f,
            )
        }
    }

    fun consumeShake(): Float {
        val s = shakeRequest
        shakeRequest = 0f
        return s
    }

    fun update(
        dt: Float,
        moveRight: Float,
        moveForward: Float,
        cameraYawDeg: Float,
        cameraPitchDeg: Float,
        wantJump: Boolean,
        wantFire: Boolean,
        wantAbility: Boolean,
    ) {
        if (hitMarkerTimer > 0f) hitMarkerTimer = (hitMarkerTimer - dt).coerceAtLeast(0f)
        if (hurtFlashTimer > 0f) hurtFlashTimer = (hurtFlashTimer - dt).coerceAtLeast(0f)

        killfeed.removeAll {
            it.ttl -= dt
            it.ttl <= 0f
        }

        map.update(dt)
        fx.update(dt)

        if (phase == MatchPhase.COUNTDOWN) {
            countdownTimer -= dt
            if (countdownTimer <= 0f) {
                phase = MatchPhase.PLAYING
            }
            // Keep poses refreshed during countdown
            units.forEach { u ->
                u.rig.updatePose(
                    u.controller.position,
                    u.controller.yawDeg + 180f,
                    0f,
                    true,
                    0f,
                    0f,
                    false,
                    0f,
                    true,
                    dt,
                )
            }
            return
        }

        if (phase == MatchPhase.FINISHED) return

        timeRemaining = (timeRemaining - dt).coerceAtLeast(0f)
        if (timeRemaining <= 0f) {
            finishMatch()
            return
        }

        for (u in units) {
            if (u.fireCooldown > 0f) u.fireCooldown = (u.fireCooldown - dt).coerceAtLeast(0f)
            if (u.abilityCooldown > 0f) u.abilityCooldown = (u.abilityCooldown - dt).coerceAtLeast(0f)
            if (u.overchargeTimer > 0f) u.overchargeTimer = (u.overchargeTimer - dt).coerceAtLeast(0f)
            if (u.shootFlash > 0f) u.shootFlash = (u.shootFlash - dt * 5.5f).coerceAtLeast(0f)
            if (u.abilityFlash > 0f) u.abilityFlash = (u.abilityFlash - dt * 2.5f).coerceAtLeast(0f)

            if (!u.alive) {
                u.respawnTimer -= dt
                if (u.respawnTimer <= 0f) {
                    val spawns = if (u.team == TeamSide.BLUE) map.def.blueSpawns else map.def.redSpawns
                    val sp = spawns[(Math.random() * spawns.size).toInt()]
                    u.respawn(sp, if (u.team == TeamSide.BLUE) 0f else 180f)
                }
                u.rig.updatePose(u.controller.position, u.controller.yawDeg + 180f, 0f, true, 0f, 0f, false, 0f, false, dt)
                continue
            }

            if (u.reloadTimer > 0f) {
                u.reloadTimer -= dt
                if (u.reloadTimer <= 0f) {
                    u.activeAmmo = u.activeWeapon.magSize
                }
            }

            val mR: Float
            val mF: Float
            val j: Boolean
            val f: Boolean
            val ab: Boolean
            val aimPitch: Float

            if (u.isPlayer) {
                u.controller.yawDeg = cameraYawDeg
                mR = moveRight
                mF = moveForward
                j = wantJump
                f = wantFire
                ab = wantAbility
                aimPitch = cameraPitchDeg
            } else {
                val foes = units.filter { it.team != u.team }
                val cmd = botBrain.decide(u, foes, dt)
                u.controller.yawDeg = cmd.targetYawDeg
                mR = cmd.moveRight
                mF = cmd.moveForward
                j = cmd.wantJump
                f = cmd.wantFire
                ab = cmd.wantAbility
                aimPitch = 0f
            }

            val effSpeed = u.hero.speedBoost() * if (u.overchargeTimer > 0f) 1.28f else 1f
            u.controller.step(
                dt = dt,
                moveRight = mR,
                moveForward = mF,
                baseSpeed = effSpeed,
                wantJump = j,
                colliders = map.colliders,
                jumpPads = map.def.jumpPads,
                arenaHalfW = map.def.halfW,
                arenaHalfL = map.def.halfL,
            )

            u.rig.updatePose(
                position = u.controller.position,
                yawDeg = u.controller.yawDeg + 180f,
                speedRatio = u.controller.speedRatio(effSpeed),
                grounded = u.controller.grounded,
                velY = u.controller.velocity.y,
                shootFlash = u.shootFlash,
                reloading = u.reloadTimer > 0f,
                abilityFlash = u.abilityFlash,
                alive = u.alive,
                delta = dt,
            )

            if (ab && u.abilityCooldown <= 0f) {
                triggerAbility(u)
            }

            if (f && u.fireCooldown <= 0f && u.reloadTimer <= 0f) {
                if (u.activeAmmo <= 0) {
                    u.startReload()
                    if (u.isPlayer) audio.onReload()
                } else {
                    fireWeapon(u, aimPitch)
                }
            }
        }
    }

    private fun com.fraggo.nativegame.character.HeroSpec.speedBoost(): Float = moveSpeed

    private fun triggerAbility(u: CombatUnit) {
        u.abilityCooldown = u.hero.ability.cooldownSec
        u.abilityFlash = 1f
        if (u.isPlayer) {
            audio.onAbility()
            shakeRequest += 0.16f
        }
        val pos = u.controller.position
        when (u.hero.ability) {
            AbilityType.HEAL_PULSE -> {
                fx.spawnShockRing(pos, 7.5f, Color(0.18f, 0.96f, 0.72f, 1f), 0.6f)
                units.filter { it.team == u.team && it.alive && it.controller.position.dst(pos) <= 9.5f }.forEach { ally ->
                    ally.hp = (ally.hp + 95).coerceAtMost(ally.hero.maxHp)
                }
            }
            AbilityType.PHASE_SURGE -> {
                u.controller.dashForward(20f)
                u.controller.speedBoostTimer = 1.6f
                u.hp = (u.hp + 55).coerceAtMost(u.hero.maxHp)
                fx.spawnShockRing(pos, 3.6f, Color(0.96f, 0.28f, 0.62f, 1f))
            }
            AbilityType.SHIELD_SLAM -> {
                u.hp = (u.hp + 100).coerceAtMost(u.hero.maxHp)
                fx.spawnShockRing(pos, 6.2f, Color(1.0f, 0.60f, 0.18f, 1f))
                units.filter { it.team != u.team && it.alive && it.controller.position.dst(pos) <= 7.0f }.forEach { foe ->
                    applyDamage(u, foe, 68, crit = false)
                }
            }
            AbilityType.BLADE_GALE -> {
                fx.spawnShockRing(pos, 7.0f, Color(1.0f, 0.22f, 0.30f, 1f))
                units.filter { it.team != u.team && it.alive && it.controller.position.dst(pos) <= 7.8f }.forEach { foe ->
                    applyDamage(u, foe, 78, crit = false)
                }
            }
            AbilityType.PIERCING_LOCK -> {
                val foes = units.filter { it.team != u.team && it.alive }
                val closest = foes.minByOrNull { it.controller.position.dst2(pos) }
                if (closest != null) {
                    u.rig.getMuzzleWorldPosition(tmpMuzzle)
                    tmpHit.set(closest.controller.position.x, closest.controller.position.y + 1.25f, closest.controller.position.z)
                    fx.spawnTracer(tmpMuzzle, tmpHit, Color(0.22f, 0.92f, 1.0f, 1f), 0.24f)
                    fx.spawnImpact(tmpHit, Color(0.22f, 0.92f, 1.0f, 1f), 10)
                    applyDamage(u, closest, 105, crit = true)
                }
            }
            AbilityType.OVERCHARGE -> {
                u.overchargeTimer = 4.5f
                u.controller.speedBoostTimer = 4.5f
                fx.spawnShockRing(pos, 4.5f, Color(0.86f, 0.32f, 0.96f, 1f))
            }
        }
    }

    private fun fireWeapon(shooter: CombatUnit, pitchDeg: Float) {
        val weapon = shooter.activeWeapon
        val rateMult = if (shooter.overchargeTimer > 0f) 1.45f else 1f
        shooter.fireCooldown = 1f / (weapon.fireRate * rateMult)
        shooter.activeAmmo = (shooter.activeAmmo - 1).coerceAtLeast(0)
        shooter.shootFlash = 1f
        shooter.shotsFired++

        if (shooter.isPlayer) {
            audio.onShoot(true)
            shakeRequest += weapon.recoilShake
        }

        val yawRad = shooter.controller.yawDeg * MathUtils.degreesToRadians
        val pitchRad = -pitchDeg * MathUtils.degreesToRadians * 0.65f
        val spreadMult = if (shooter.isPlayer) 1f else 2.4f
        val yawSpread = ((Math.random() - 0.5) * 2.0 * weapon.spreadDeg * spreadMult).toFloat() * MathUtils.degreesToRadians
        val pitchSpread = ((Math.random() - 0.5) * 2.0 * weapon.spreadDeg * spreadMult).toFloat() * MathUtils.degreesToRadians

        val yR = yawRad + yawSpread
        val pR = pitchRad + pitchSpread
        tmpDir.set(
            -sin(yR) * cos(pR),
            sin(pR),
            -cos(yR) * cos(pR),
        ).nor()

        shooter.rig.getMuzzleWorldPosition(tmpMuzzle)
        tmpOrigin.set(
            shooter.controller.position.x,
            shooter.controller.position.y + 1.38f,
            shooter.controller.position.z,
        )

        // March ray vs walls and enemy hitboxes
        var hitUnit: CombatUnit? = null
        var isHeadshot = false
        val stepSize = 0.85f
        val maxSteps = (weapon.range / stepSize).toInt().coerceAtLeast(10)
        tmpHit.set(tmpOrigin).mulAdd(tmpDir, weapon.range)

        for (step in 1..maxSteps) {
            val dist = step * stepSize
            val sx = tmpOrigin.x + tmpDir.x * dist
            val sy = tmpOrigin.y + tmpDir.y * dist
            val sz = tmpOrigin.z + tmpDir.z * dist

            // Wall block check
            var wallHit = false
            for (c in map.colliders) {
                if (sx in c.minX..c.maxX && sy in c.minY..c.maxY && sz in c.minZ..c.maxZ) {
                    tmpHit.set(sx, sy, sz)
                    wallHit = true
                    break
                }
            }
            if (wallHit) break

            // Enemy cylinder/capsule check
            for (target in units) {
                if (target.team == shooter.team || !target.alive) continue
                val tx = target.controller.position.x
                val ty = target.controller.position.y
                val tz = target.controller.position.z
                val dx = sx - tx
                val dz = sz - tz
                if (dx * dx + dz * dz <= 0.72f * 0.72f && sy >= ty && sy <= ty + target.hero.heightMeters + 0.15f) {
                    hitUnit = target
                    isHeadshot = sy >= ty + target.hero.heightMeters * 0.72f
                    tmpHit.set(sx, sy, sz)
                    break
                }
            }
            if (hitUnit != null) break
        }

        fx.spawnTracer(tmpMuzzle, tmpHit, weapon.tracerColor, 0.085f)
        fx.spawnImpact(tmpHit, weapon.tracerColor, if (hitUnit != null) 8 else 4)

        if (hitUnit != null) {
            shooter.shotsHit++
            val dmg = (weapon.damage * if (isHeadshot) weapon.headshotMult else 1f).toInt()
            applyDamage(shooter, hitUnit, dmg, isHeadshot)
        }

        if (weapon.splashRadius > 0f && hitUnit == null) {
            for (foe in units) {
                if (foe.team == shooter.team || !foe.alive) continue
                if (foe.controller.position.dst(tmpHit) <= weapon.splashRadius) {
                    applyDamage(shooter, foe, (weapon.damage * 0.65f).toInt(), false)
                }
            }
        }

        if (shooter.activeAmmo <= 0) {
            shooter.startReload()
            if (shooter.isPlayer) audio.onReload()
        }
    }

    private fun applyDamage(attacker: CombatUnit, victim: CombatUnit, amount: Int, crit: Boolean) {
        if (!victim.alive) return
        val dmg = amount.coerceAtLeast(1)
        victim.hp = (victim.hp - dmg).coerceAtLeast(0)
        attacker.damageDealt += dmg

        if (victim.isPlayer) {
            hurtFlashTimer = 0.25f
            shakeRequest += 0.12f
            audio.onPlayerHurt()
        }

        val eliminated = victim.hp <= 0
        if (attacker.isPlayer) {
            hitMarkerTimer = if (eliminated) 0.28f else 0.16f
            hitMarkerCrit = crit
            hitMarkerElim = eliminated
            audio.onHitConfirm(eliminated)
        }

        if (eliminated) {
            victim.alive = false
            victim.respawnTimer = 3.2f
            victim.deaths++
            attacker.kills++

            if (attacker.team == TeamSide.BLUE) blueKills++ else redKills++

            val msg = "${attacker.displayName}  eliminated  ${victim.displayName}"
            killfeed.add(0, KillfeedEntry(msg, attacker.team.color))
            if (killfeed.size > 4) killfeed.removeAt(killfeed.lastIndex)

            if (blueKills >= targetKills || redKills >= targetKills) {
                finishMatch()
            }
        }
    }

    private fun finishMatch() {
        if (phase == MatchPhase.FINISHED) return
        phase = MatchPhase.FINISHED
        val victory = blueKills >= redKills

        // Persist career stats cleanly via LibGDX Preferences
        val prefs = Gdx.app.getPreferences("fraggo_native_stats")
        val nextMatches = prefs.getInteger("matches", 0) + 1
        val nextWins = prefs.getInteger("wins", 0) + if (victory) 1 else 0
        val nextElims = prefs.getInteger("elims", 0) + player.kills
        prefs.putInteger("matches", nextMatches)
        prefs.putInteger("wins", nextWins)
        prefs.putInteger("elims", nextElims)
        prefs.flush()

        val acc = if (player.shotsFired > 0) ((player.shotsHit * 100f) / player.shotsFired).toInt() else 0
        resultSummary = MatchResultSummary(
            victory = victory,
            mapName = map.def.name,
            heroName = player.hero.name,
            blueKills = blueKills,
            redKills = redKills,
            playerKills = player.kills,
            playerDeaths = player.deaths,
            playerDamage = player.damageDealt,
            accuracyPct = acc,
            careerWins = nextWins,
            careerMatches = nextMatches,
            careerElims = nextElims,
        )
    }

    override fun dispose() {
        units.forEach { it.dispose() }
        units.clear()
    }
}
