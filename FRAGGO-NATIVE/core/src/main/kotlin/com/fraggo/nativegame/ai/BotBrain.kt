package com.fraggo.nativegame.ai

import com.badlogic.gdx.math.MathUtils
import com.fraggo.nativegame.character.AbilityType
import com.fraggo.nativegame.match.CombatUnit
import kotlin.math.atan2
import kotlin.math.hypot

data class BotCommand(
    val moveRight: Float,
    val moveForward: Float,
    val targetYawDeg: Float,
    val wantFire: Boolean,
    val wantJump: Boolean,
    val wantAbility: Boolean,
)

/**
 * Lightweight tactical AI brain for 3v3 team bots.
 *
 * Targets nearest living opponent, smoothly turns to engage, strafes inside
 * optimal weapon range, retreats briefly if low HP, and triggers abilities.
 */
class BotBrain {

    fun decide(unit: CombatUnit, enemies: List<CombatUnit>, dt: Float): BotCommand {
        val target = enemies
            .filter { it.alive }
            .minByOrNull { it.controller.position.dst2(unit.controller.position) }
            ?: return BotCommand(0f, 0f, unit.controller.yawDeg, wantFire = false, wantJump = false, wantAbility = false)

        val dx = target.controller.position.x - unit.controller.position.x
        val dz = target.controller.position.z - unit.controller.position.z
        val dist = hypot(dx.toDouble(), dz.toDouble()).toFloat().coerceAtLeast(0.01f)

        // Convert world vector -> controller yaw convention (0° looks down -Z)
        val desiredYaw = MathUtils.radiansToDegrees * atan2(-dx, -dz)
        val yawDiff = MathUtils.degreesToRadians * (desiredYaw - unit.controller.yawDeg)
        val wrappedDiff = MathUtils.radiansToDegrees * atan2(MathUtils.sin(yawDiff), MathUtils.cos(yawDiff))
        val newYaw = unit.controller.yawDeg + wrappedDiff.coerceIn(-210f * dt, 210f * dt)

        unit.strafeSwitchTimer -= dt
        if (unit.strafeSwitchTimer <= 0f) {
            unit.strafeSwitchTimer = 1.2f + (Math.random() * 1.8f).toFloat()
            unit.strafeSign *= -1f
        }

        val optimalDist = when {
            unit.hero.primaryWeaponId == "rail_sniper" -> 22f
            unit.hero.primaryWeaponId == "blade_wave" -> 11f
            else -> 14f
        }

        val moveFwd = when {
            unit.hp < unit.hero.maxHp * 0.25f && dist < 18f -> -0.6f
            dist > optimalDist + 3f -> 0.88f
            dist < optimalDist - 4f -> -0.35f
            else -> 0.1f
        }
        val moveStrafe = if (dist < 28f) unit.strafeSign * 0.65f else 0f

        val aligned = kotlin.math.abs(wrappedDiff) < 16f
        val inRange = dist <= unit.activeWeapon.range * 0.85f
        val wantFire = aligned && inRange && unit.reloadTimer <= 0f

        val wantAbility = unit.abilityCooldown <= 0f && when (unit.hero.ability) {
            AbilityType.HEAL_PULSE -> unit.hp < unit.hero.maxHp * 0.72f
            AbilityType.SHIELD_SLAM -> dist < 9f || unit.hp < unit.hero.maxHp * 0.5f
            AbilityType.PHASE_SURGE -> unit.hp < unit.hero.maxHp * 0.65f || dist > 16f
            else -> aligned && dist < 24f
        }

        val wantJump = Math.random() < dt * 0.22f
        return BotCommand(moveStrafe, moveFwd, newYaw, wantFire, wantJump, wantAbility)
    }
}
