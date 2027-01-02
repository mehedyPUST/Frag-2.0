package com.fraggo.nativegame.character

import com.badlogic.gdx.math.MathUtils
import com.badlogic.gdx.math.Vector3
import com.fraggo.nativegame.render.BoxCollider
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.sin

data class JumpPad(val x: Float, val z: Float, val radius: Float = 2.0f, val launchVelY: Float = 13.5f)

/**
 * Physics-driven character locomotion controller with:
 * - Smooth acceleration/deceleration and sprint
 * - Gravity, jump buffering, and coyote time
 * - Jump-pad launches
 * - Solid axis-separated AABB wall sliding & platform top landing
 */
class CharacterController(
    val position: Vector3,
    val radius: Float = 0.48f,
    val height: Float = 1.80f,
) {
    val velocity = Vector3()
    var yawDeg: Float = 0f
    var grounded: Boolean = true
    var coyoteTimer: Float = 0f
    var speedBoostTimer: Float = 0f

    private val gravity = -26f
    private val jumpVelocity = 9.4f

    fun speedRatio(maxSpeed: Float): Float =
        (hypot(velocity.x.toDouble(), velocity.z.toDouble()).toFloat() / maxSpeed.coerceAtLeast(1f))
            .coerceIn(0f, 1.3f)

    fun reset(spawnX: Float, spawnY: Float, spawnZ: Float, facingYawDeg: Float) {
        position.set(spawnX, spawnY, spawnZ)
        velocity.setZero()
        yawDeg = facingYawDeg
        grounded = true
        coyoteTimer = 0f
        speedBoostTimer = 0f
    }

    fun dashForward(distanceSpeed: Float) {
        val rad = yawDeg * MathUtils.degreesToRadians
        velocity.x = -sin(rad) * distanceSpeed
        velocity.z = -cos(rad) * distanceSpeed
    }

    /**
     * Updates movement relative to camera [yawDeg].
     * @param moveRight -1 (left) to +1 (right)
     * @param moveForward -1 (back) to +1 (forward)
     */
    fun step(
        dt: Float,
        moveRight: Float,
        moveForward: Float,
        baseSpeed: Float,
        wantJump: Boolean,
        colliders: List<BoxCollider>,
        jumpPads: List<JumpPad>,
        arenaHalfW: Float,
        arenaHalfL: Float,
    ) {
        if (speedBoostTimer > 0f) speedBoostTimer = (speedBoostTimer - dt).coerceAtLeast(0f)
        val effSpeed = baseSpeed * if (speedBoostTimer > 0f) 1.35f else 1.0f

        val rad = yawDeg * MathUtils.degreesToRadians
        val fwdX = -sin(rad)
        val fwdZ = -cos(rad)
        val rgtX = cos(rad)
        val rgtZ = -sin(rad)

        var desiredX = fwdX * moveForward + rgtX * moveRight
        var desiredZ = fwdZ * moveForward + rgtZ * moveRight
        val len = hypot(desiredX.toDouble(), desiredZ.toDouble()).toFloat()
        if (len > 1f) {
            desiredX /= len
            desiredZ /= len
        }
        desiredX *= effSpeed
        desiredZ *= effSpeed

        val accel = if (grounded) 14f else 6f
        val blend = (accel * dt).coerceIn(0f, 1f)
        velocity.x = MathUtils.lerp(velocity.x, desiredX, blend)
        velocity.z = MathUtils.lerp(velocity.z, desiredZ, blend)

        if (grounded) coyoteTimer = 0.12f else coyoteTimer = (coyoteTimer - dt).coerceAtLeast(0f)
        if (wantJump && coyoteTimer > 0f) {
            velocity.y = jumpVelocity
            grounded = false
            coyoteTimer = 0f
        }

        // Jump pads check
        for (pad in jumpPads) {
            val dx = position.x - pad.x
            val dz = position.z - pad.z
            if (grounded && dx * dx + dz * dz <= pad.radius * pad.radius) {
                velocity.y = pad.launchVelY
                grounded = false
                coyoteTimer = 0f
                break
            }
        }

        velocity.y += gravity * dt

        // Move X with solid wall sliding
        position.x += velocity.x * dt
        for (c in colliders) {
            if (overlapsHorizontal(c) && position.y + height > c.minY + 0.08f && position.y < c.maxY - 0.15f) {
                if (velocity.x > 0f) position.x = c.minX - radius
                else if (velocity.x < 0f) position.x = c.maxX + radius
                velocity.x = 0f
            }
        }

        // Move Z with solid wall sliding
        position.z += velocity.z * dt
        for (c in colliders) {
            if (overlapsHorizontal(c) && position.y + height > c.minY + 0.08f && position.y < c.maxY - 0.15f) {
                if (velocity.z > 0f) position.z = c.minZ - radius
                else if (velocity.z < 0f) position.z = c.maxZ + radius
                velocity.z = 0f
            }
        }

        // Move Y (floor + standable platform tops)
        position.y += velocity.y * dt
        var floorY = 0f
        for (c in colliders) {
            if (overlapsHorizontal(c) && position.y >= c.maxY - 0.45f && velocity.y <= 0f) {
                if (c.maxY > floorY) floorY = c.maxY
            }
        }
        if (position.y <= floorY) {
            position.y = floorY
            velocity.y = 0f
            grounded = true
        } else {
            grounded = false
        }

        // Clamp strictly inside arena bounds
        position.x = position.x.coerceIn(-arenaHalfW + radius + 0.6f, arenaHalfW - radius - 0.6f)
        position.z = position.z.coerceIn(-arenaHalfL + radius + 0.6f, arenaHalfL - radius - 0.6f)
    }

    private fun overlapsHorizontal(c: BoxCollider): Boolean =
        position.x + radius > c.minX &&
            position.x - radius < c.maxX &&
            position.z + radius > c.minZ &&
            position.z - radius < c.maxZ
}
