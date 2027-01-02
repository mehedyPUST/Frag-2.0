package com.fraggo.nativegame.render

import com.badlogic.gdx.graphics.PerspectiveCamera
import com.badlogic.gdx.math.MathUtils
import com.badlogic.gdx.math.Vector3
import kotlin.math.cos
import kotlin.math.exp
import kotlin.math.sin

enum class CameraRigMode(val label: String) {
    THIRD_PERSON("3P SHOOTER"),
    SHOWCASE_ORBIT("ORBIT"),
}

/**
 * Spring-damped over-the-shoulder third-person shooter camera rig with:
 * - Smooth yaw/pitch look with mobile-safe clamping
 * - Optional ADS (Aim Down Sights) zoom + FOV interpolation
 * - AABB obstacle collision pullback so walls never obscure the hero
 * - Showcase orbit mode for lobby/character inspection
 * - Micro screen-shake impulse hook for Phase 4 recoil & explosions
 */
class ThirdPersonCameraRig(val camera: PerspectiveCamera) {

    var mode: CameraRigMode = CameraRigMode.THIRD_PERSON
    var isAiming: Boolean = false

    var yawDeg: Float = 28f
    var pitchDeg: Float = 14f
    var orbitDistance: Float = 6.2f

    private var smoothDistance: Float = 4.6f
    private var smoothFov: Float = 60f
    private var shakeIntensity: Float = 0f
    private var shakeTime: Float = 0f

    private val desiredPos = Vector3()
    private val lookTarget = Vector3()
    private val raySample = Vector3()
    private val rightVec = Vector3()
    private val forwardVec = Vector3()

    fun addLookDelta(dxPx: Float, dyPx: Float, sensitivity: Float = 0.22f) {
        yawDeg -= dxPx * sensitivity
        pitchDeg = (pitchDeg + dyPx * sensitivity * 0.8f).coerceIn(-22f, 64f)
    }

    fun zoom(delta: Float) {
        orbitDistance = (orbitDistance + delta).coerceIn(2.6f, 14.0f)
    }

    fun addShake(amount: Float) {
        shakeIntensity = (shakeIntensity + amount).coerceAtMost(0.45f)
    }

    fun update(
        delta: Float,
        anchor: Vector3,
        colliders: List<BoxCollider>,
    ) {
        val dt = delta.coerceIn(0.001f, 0.05f)
        val damp = 1f - exp(-10f * dt)

        val targetDist = when {
            mode == CameraRigMode.SHOWCASE_ORBIT -> orbitDistance
            isAiming -> 2.45f
            else -> 4.65f
        }
        val targetFov = if (mode == CameraRigMode.THIRD_PERSON && isAiming) 42f else 60f

        smoothDistance = MathUtils.lerp(smoothDistance, targetDist, damp)
        smoothFov = MathUtils.lerp(smoothFov, targetFov, damp)

        val yawRad = yawDeg * MathUtils.degreesToRadians
        val pitchRad = pitchDeg * MathUtils.degreesToRadians

        val shoulderRight = when {
            mode == CameraRigMode.SHOWCASE_ORBIT -> 0f
            isAiming -> 0.58f
            else -> 0.72f
        }
        val targetHeight = when {
            mode == CameraRigMode.SHOWCASE_ORBIT -> 1.15f
            isAiming -> 1.56f
            else -> 1.48f
        }

        // Camera forward basis on XZ plane
        forwardVec.set(-sin(yawRad), 0f, -cos(yawRad)).nor()
        rightVec.set(cos(yawRad), 0f, -sin(yawRad)).nor()

        lookTarget.set(
            anchor.x + rightVec.x * shoulderRight,
            anchor.y + targetHeight,
            anchor.z + rightVec.z * shoulderRight,
        )

        val horiz = cos(pitchRad) * smoothDistance
        val vert = sin(pitchRad) * smoothDistance

        desiredPos.set(
            lookTarget.x + sin(yawRad) * horiz,
            (lookTarget.y + vert).coerceAtLeast(0.45f),
            lookTarget.z + cos(yawRad) * horiz,
        )

        // Wall-collision pullback: march from target -> desiredPos and stop before solid geometry
        val safePos = resolveCollision(lookTarget, desiredPos, colliders)

        // Decay screen-shake impulse
        if (shakeIntensity > 0.001f) {
            shakeTime += dt * 42f
            val sx = sin(shakeTime * 1.9f) * shakeIntensity
            val sy = cos(shakeTime * 2.5f) * shakeIntensity * 0.7f
            safePos.add(rightVec.x * sx, sy, rightVec.z * sx)
            shakeIntensity *= exp(-9f * dt)
        } else {
            shakeIntensity = 0f
        }

        camera.position.lerp(safePos, damp.coerceAtLeast(0.35f))
        camera.fieldOfView = smoothFov
        camera.lookAt(lookTarget)
        camera.up.set(Vector3.Y)
        camera.update()
    }

    private fun resolveCollision(origin: Vector3, desired: Vector3, colliders: List<BoxCollider>): Vector3 {
        val steps = 16
        var bestT = 1f
        for (s in 1..steps) {
            val t = s.toFloat() / steps
            raySample.set(
                MathUtils.lerp(origin.x, desired.x, t),
                MathUtils.lerp(origin.y, desired.y, t),
                MathUtils.lerp(origin.z, desired.z, t),
            )
            var hit = false
            for (c in colliders) {
                if (c.contains(raySample, pad = 0.28f)) {
                    hit = true
                    break
                }
            }
            if (hit) {
                bestT = ((s - 1).toFloat() / steps).coerceAtLeast(0.18f)
                break
            }
        }
        return Vector3(
            MathUtils.lerp(origin.x, desired.x, bestT),
            MathUtils.lerp(origin.y, desired.y, bestT),
            MathUtils.lerp(origin.z, desired.z, bestT),
        )
    }

    fun resize(width: Int, height: Int) {
        if (width <= 0 || height <= 0) return
        camera.viewportWidth = width.toFloat()
        camera.viewportHeight = height.toFloat()
        camera.update()
    }
}
