package com.fraggo.nativegame.match

import com.badlogic.gdx.graphics.Color
import com.badlogic.gdx.math.Vector3
import com.badlogic.gdx.utils.Disposable
import com.fraggo.nativegame.character.CharacterController
import com.fraggo.nativegame.character.HeroRig
import com.fraggo.nativegame.character.HeroSpec
import com.fraggo.nativegame.combat.WeaponCatalog
import com.fraggo.nativegame.combat.WeaponSpec

enum class TeamSide(val label: String, val color: Color) {
    BLUE("BLUE", Color(0.22f, 0.72f, 1.0f, 1f)),
    RED("RED", Color(1.0f, 0.28f, 0.40f, 1f)),
}

/**
 * Runtime combatant entity shared identically by the local player and AI bots.
 */
class CombatUnit(
    val id: String,
    val displayName: String,
    val team: TeamSide,
    val hero: HeroSpec,
    val isPlayer: Boolean,
    spawnPos: Vector3,
    facingYaw: Float,
) : Disposable {
    val controller = CharacterController(Vector3(spawnPos), height = hero.heightMeters)
    val rig = HeroRig(hero, team.color)

    val primaryWeapon: WeaponSpec = WeaponCatalog.byId(hero.primaryWeaponId)
    val secondaryWeapon: WeaponSpec = WeaponCatalog.byId(hero.secondaryWeaponId)
    var usingPrimary: Boolean = true
    val activeWeapon: WeaponSpec get() = if (usingPrimary) primaryWeapon else secondaryWeapon

    var primaryAmmo: Int = primaryWeapon.magSize
    var secondaryAmmo: Int = secondaryWeapon.magSize
    var activeAmmo: Int
        get() = if (usingPrimary) primaryAmmo else secondaryAmmo
        set(value) {
            if (usingPrimary) primaryAmmo = value else secondaryAmmo = value
        }

    var hp: Int = hero.maxHp
    var alive: Boolean = true
    var respawnTimer: Float = 0f
    var fireCooldown: Float = 0f
    var reloadTimer: Float = 0f
    var abilityCooldown: Float = 0f
    var overchargeTimer: Float = 0f
    var shootFlash: Float = 0f
    var abilityFlash: Float = 0f

    // Match statistics
    var kills: Int = 0
    var deaths: Int = 0
    var damageDealt: Int = 0
    var shotsFired: Int = 0
    var shotsHit: Int = 0

    // AI helper state
    var strafeSign: Float = if (Math.random() < 0.5) -1f else 1f
    var strafeSwitchTimer: Float = 1.6f
    var aiFireBurstTimer: Float = 0f

    init {
        controller.yawDeg = facingYaw
    }

    fun swapWeapon() {
        if (!alive) return
        usingPrimary = !usingPrimary
        reloadTimer = 0f
        fireCooldown = 0.16f
    }

    fun startReload() {
        if (!alive || reloadTimer > 0f) return
        if (activeAmmo >= activeWeapon.magSize) return
        reloadTimer = activeWeapon.reloadSec
    }

    fun respawn(spawn: Vector3, facingYaw: Float) {
        controller.reset(spawn.x, spawn.y, spawn.z, facingYaw)
        hp = hero.maxHp
        alive = true
        respawnTimer = 0f
        primaryAmmo = primaryWeapon.magSize
        secondaryAmmo = secondaryWeapon.magSize
        reloadTimer = 0f
        fireCooldown = 0f
        overchargeTimer = 0f
        shootFlash = 0f
        abilityFlash = 0f
    }

    override fun dispose() {
        rig.dispose()
    }
}
