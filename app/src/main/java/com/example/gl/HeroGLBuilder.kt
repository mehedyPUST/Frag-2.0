package com.example.gl

import android.opengl.Matrix
import com.example.data.HeroSpec
import kotlin.math.*

/**
 * Seamless, continuously lofted human-anatomy OpenGL ES 3D hero rig (~7.6-head ratio).
 * Origin at ground between feet (y = 0), crown ~y = 1.92m, facing +Z.
 */
class HeroGLRig(
    val body: GLMesh,
    val head: GLMesh,
    val leftLeg: GLMesh,
    val rightLeg: GLMesh,
    val leftArm: GLMesh,
    val rightArmWeapon: GLMesh,
    val hipOffsetX: Float,
    val shoulderOffsetX: Float,
    val hipY: Float,
    val shoulderY: Float,
    val neckY: Float,
) {
    private val tmpRoot = FloatArray(16)
    private val tmpPart = FloatArray(16)
    private val tmpMvp = FloatArray(16)

    fun draw(
        shader: FragGLShader,
        vpMatrix: FloatArray,
        worldX: Float,
        worldY: Float,
        worldZ: Float,
        yawDeg: Float,
        scale: Float,
        animTime: Float,
        walkAmp: Float,
        recoil: Float,
        tintHex: Long?,
        flash: Float,
        alpha: Float = 1f,
    ) {
        val tR = if (tintHex != null) ((tintHex shr 16) and 0xFF) / 255f else 0f
        val tG = if (tintHex != null) ((tintHex shr 8) and 0xFF) / 255f else 0f
        val tB = if (tintHex != null) (tintHex and 0xFF) / 255f else 0f
        val tStr = if (tintHex != null) 0.28f else 0f
        shader.setMaterial(flash = flash, tintR = tR, tintG = tG, tintB = tB, tintStrength = tStr, alpha = alpha)

        val isIdle = walkAmp < 0.22f
        val breath = sin(animTime * 2.0f) * 0.014f
        val stride = sin(animTime * 7.2f) * 26f * walkAmp
        val sway = sin(animTime * 2.4f) * 2.8f
        val headLook = sin(animTime * 0.85f) * 6.5f
        val headTilt = sin(animTime * 0.55f) * 2.4f
        val torsoTwist = if (isIdle) -6f + sin(animTime * 0.9f) * 2f else sin(animTime * 7.2f) * 5.5f * walkAmp

        Matrix.setIdentityM(tmpRoot, 0)
        Matrix.translateM(tmpRoot, 0, worldX, worldY, worldZ)
        Matrix.rotateM(tmpRoot, 0, yawDeg, 0f, 1f, 0f)
        Matrix.scaleM(tmpRoot, 0, scale, scale, scale)

        // Seamless Lofted Torso & Pelvis (natural contrapposto twist)
        System.arraycopy(tmpRoot, 0, tmpPart, 0, 16)
        Matrix.translateM(tmpPart, 0, 0f, breath, 0f)
        Matrix.rotateM(tmpPart, 0, torsoTwist, 0f, 1f, 0f)
        matMul(tmpMvp, vpMatrix, tmpPart)
        shader.setTransform(tmpMvp, tmpPart)
        body.draw(shader)

        // Sculpted Human Head & Neck
        System.arraycopy(tmpRoot, 0, tmpPart, 0, 16)
        Matrix.translateM(tmpPart, 0, 0f, neckY + breath * 1.1f, 0.01f)
        Matrix.rotateM(tmpPart, 0, headLook + (if (isIdle) 5f else 0f), 0f, 1f, 0f)
        Matrix.rotateM(tmpPart, 0, headTilt, 0f, 0f, 1f)
        matMul(tmpMvp, vpMatrix, tmpPart)
        shader.setTransform(tmpMvp, tmpPart)
        head.draw(shader)

        // Left Leg (natural slight forward/outward idle contrapposto stance)
        System.arraycopy(tmpRoot, 0, tmpPart, 0, 16)
        Matrix.translateM(tmpPart, 0, -hipOffsetX, hipY, if (isIdle) 0.045f else 0f)
        Matrix.rotateM(tmpPart, 0, if (isIdle) -3f else stride, 1f, 0f, 0f)
        Matrix.rotateM(tmpPart, 0, if (isIdle) -7f else 0f, 0f, 1f, 0f)
        matMul(tmpMvp, vpMatrix, tmpPart)
        shader.setTransform(tmpMvp, tmpPart)
        leftLeg.draw(shader)

        // Right Leg (grounded support leg)
        System.arraycopy(tmpRoot, 0, tmpPart, 0, 16)
        Matrix.translateM(tmpPart, 0, hipOffsetX, hipY, if (isIdle) -0.025f else 0f)
        Matrix.rotateM(tmpPart, 0, if (isIdle) 2f else -stride, 1f, 0f, 0f)
        Matrix.rotateM(tmpPart, 0, if (isIdle) 5f else 0f, 0f, 1f, 0f)
        matMul(tmpMvp, vpMatrix, tmpPart)
        shader.setTransform(tmpMvp, tmpPart)
        rightLeg.draw(shader)

        // Left Arm (smooth bent elbow, relaxed hand)
        System.arraycopy(tmpRoot, 0, tmpPart, 0, 16)
        Matrix.translateM(tmpPart, 0, -shoulderOffsetX, shoulderY + breath, 0f)
        Matrix.rotateM(tmpPart, 0, -stride * 0.5f + sway * 0.6f, 1f, 0f, 0f)
        Matrix.rotateM(tmpPart, 0, 6f, 0f, 0f, 1f)
        matMul(tmpMvp, vpMatrix, tmpPart)
        shader.setTransform(tmpMvp, tmpPart)
        leftArm.draw(shader)

        // Right Arm + Realistic Weapon (tucked shoulder stance + recoil)
        System.arraycopy(tmpRoot, 0, tmpPart, 0, 16)
        Matrix.translateM(tmpPart, 0, shoulderOffsetX, shoulderY + breath, -recoil * 0.10f)
        Matrix.rotateM(tmpPart, 0, -recoil * 8f + sway * 0.25f, 1f, 0f, 0f)
        Matrix.rotateM(tmpPart, 0, -3f, 0f, 0f, 1f)
        matMul(tmpMvp, vpMatrix, tmpPart)
        shader.setTransform(tmpMvp, tmpPart)
        rightArmWeapon.draw(shader)
    }

    fun dispose() {
        body.dispose(); head.dispose()
        leftLeg.dispose(); rightLeg.dispose()
        leftArm.dispose(); rightArmWeapon.dispose()
    }
}

private data class HumanProfile(
    val skin: Long,
    val skinShade: Long,
    val hair: Long,
    val hairLight: Long,
    val iris: Long,
    val lip: Long,
    val isFemale: Boolean,
    val isHeavy: Boolean,
    val hairStyle: String,
    val facialHair: Boolean = false,
)

object HeroGLBuilder {
    private fun profileFor(id: String): HumanProfile = when (id) {
        "longshot" -> HumanProfile(0xE3A47DL, 0xC4835EL, 0xE6ECF5L, 0xFFFFFFL, 0x0B95FFL, 0xBD6F5FL, false, false, "longshot_goggles")
        "drcrow" -> HumanProfile(0xD4AC90L, 0xB88B6FL, 0x1E2228L, 0x323944L, 0x4ADE80L, 0xA06B59L, false, false, "masked")
        "andrometa" -> HumanProfile(0xD89F7CL, 0xBA7E5CL, 0x1B142AL, 0x3A2454L, 0x22D3EEL, 0xBE5E6BL, true, false, "ponytail")
        "ronin" -> HumanProfile(0xE2B18CL, 0xC48E68L, 0x14171CL, 0x2B303AL, 0xFACC15L, 0xB66C5AL, false, false, "masked")
        "ranger" -> HumanProfile(0xDEA880L, 0xBE845FL, 0x3B2518L, 0x5A3A25L, 0x52341EL, 0xBA6E5AL, false, false, "short", true)
        "titan" -> HumanProfile(0xC88A65L, 0xA66B48L, 0x1C1917L, 0x342E2AL, 0x3B2618L, 0x9F5F50L, false, true, "short", true)
        "vex" -> HumanProfile(0xECCDB7L, 0xCFA88EL, 0x2B1738L, 0x4C2A63L, 0xC084FCL, 0xBD6074L, true, false, "swept")
        "luna" -> HumanProfile(0xF0C6ACL, 0xD2A086L, 0x6B4423L, 0x946236L, 0x22D3EEL, 0xCC707AL, true, false, "ponytail")
        "bolt" -> HumanProfile(0x9A684BL, 0x794E35L, 0x121318L, 0x282B36L, 0xFACC15L, 0x744434L, false, false, "spiky")
        else -> HumanProfile(0xE0AB84L, 0xBF8862L, 0x4A2E1BL, 0x6C4529L, 0x60A5FAL, 0xB56A58L, false, true, "swept", true)
    }

    /**
     * Adds an articulated 5-finger human hand (palm + thumb + 4 sculpted fingers) at wrist origin.
     */
    private fun addHumanHand(b: GLMeshBuilder, wx: Float, wy: Float, wz: Float, skin: Long, curledGrip: Boolean) {
        // Palm loft
        b.addLoftedSurface(
            listOf(
                LoftRing(wx, wy + 0.012f, wz, 0.028f, 0.018f, skin, squareness = 0.2f),
                LoftRing(wx, wy - 0.026f, wz + 0.008f, 0.036f, 0.016f, skin, squareness = 0.35f),
                LoftRing(wx, wy - 0.056f, wz + 0.014f, 0.034f, 0.014f, skin, squareness = 0.4f),
            ),
            segments = 12,
        )
        // Thumb angled forward
        b.addTaperedLimb(wx + 0.026f, wy - 0.018f, wz + 0.012f, wx + 0.038f, wy - 0.048f, wz + (if (curledGrip) 0.042f else 0.026f), 0.010f, 0.007f, skin, segments = 8)
        // 4 individual sculpted fingers (Index, Middle, Ring, Pinky)
        val fOffsets = floatArrayOf(0.024f, 0.008f, -0.008f, -0.023f)
        val fLens = floatArrayOf(0.052f, 0.058f, 0.054f, 0.043f)
        val curlZ = if (curledGrip) 0.036f else 0.016f
        for (i in 0 until 4) {
            val fx = wx + fOffsets[i]
            val fl = fLens[i]
            b.addTaperedLimb(fx, wy - 0.055f, wz + 0.014f, fx, wy - 0.055f - fl * 0.65f, wz + 0.014f + curlZ * 0.55f, 0.0082f, 0.0068f, skin, segments = 7)
            b.addTaperedLimb(fx, wy - 0.055f - fl * 0.65f, wz + 0.014f + curlZ * 0.55f, fx, wy - 0.055f - fl * (if (curledGrip) 0.85f else 1.0f), wz + 0.014f + curlZ, 0.0068f, 0.0052f, skin, segments = 6)
        }
    }

    fun build(hero: HeroSpec): HeroGLRig {
        val hp = profileFor(hero.id)
        val pri = hero.primaryColor and 0xFFFFFFL
        val sec = hero.secondaryColor and 0xFFFFFFL
        val acc = hero.accentColor and 0xFFFFFFL
        val pants = 0x1A2230L
        val leather = 0x2C211CL
        val steel = 0x334155L
        val darkMetal = 0x0F172AL
        val gold = 0xEAB308L
        val white = 0xF1F5F9L
        val halfPi = (PI / 2.0).toFloat()

        // True human athletic proportions (7.6-head ratio)
        val hipY = if (hp.isHeavy) 0.96f else if (hp.isFemale) 0.94f else 0.95f
        val shoulderY = hipY + 0.55f
        val neckY = hipY + 0.63f
        val hipX = if (hp.isHeavy) 0.130f else if (hp.isFemale) 0.112f else 0.106f
        val shoulderX = if (hp.isHeavy) 0.295f else if (hp.isFemale) 0.198f else 0.238f

        val hipRx = if (hp.isHeavy) 0.195f else if (hp.isFemale) 0.168f else 0.162f
        val hipRz = if (hp.isHeavy) 0.138f else if (hp.isFemale) 0.116f else 0.112f
        val waistRx = if (hp.isHeavy) 0.172f else if (hp.isFemale) 0.112f else 0.136f
        val waistRz = if (hp.isHeavy) 0.125f else if (hp.isFemale) 0.088f else 0.098f
        val chestRx = if (hp.isHeavy) 0.252f else if (hp.isFemale) 0.158f else 0.198f
        val chestRz = if (hp.isHeavy) 0.162f else if (hp.isFemale) 0.118f else 0.128f

        // ============================================================
        // 1. CONTINUOUS SEAMLESS LOFTED HUMAN TORSO (hips -> waist -> ribs -> chest -> shoulders -> neck base)
        // ============================================================
        val bodyB = GLMeshBuilder()
        val torsoRings = listOf(
            LoftRing(0f, hipY - 0.08f, -0.005f, hipRx * 0.72f, hipRz * 0.76f, pants, zBiasFront = 0.85f, zBiasBack = 1.05f),
            LoftRing(0f, hipY + 0.01f, -0.010f, hipRx * 0.98f, hipRz * 1.04f, pants, zBiasFront = 0.88f, zBiasBack = 1.24f), // sculpted glutes curve
            LoftRing(0f, hipY + 0.11f, 0.002f, hipRx * 0.92f, hipRz * 0.94f, leather, zBiasFront = 0.94f, zBiasBack = 1.02f), // iliac crest / belt line
            LoftRing(0f, hipY + 0.18f, 0.008f, waistRx * 1.00f, waistRz * 0.98f, pri, zBiasFront = 0.98f, zBiasBack = 0.92f), // narrow athletic waist
            LoftRing(0f, hipY + 0.28f, 0.008f, waistRx * 1.06f, waistRz * 1.06f, pri, zBiasFront = 1.06f, zBiasBack = 0.95f), // lower ribcage
            LoftRing(0f, hipY + 0.39f, 0.012f, chestRx * 0.95f, chestRz * 0.98f, sec, zBiasFront = 1.16f, zBiasBack = 1.00f, squareness = 0.18f), // lats & mid-chest
            LoftRing(0f, hipY + 0.48f, 0.014f, chestRx * 1.03f, chestRz * 1.02f, sec, zBiasFront = 1.18f, zBiasBack = 1.02f, squareness = 0.24f), // broad upper chest
            LoftRing(0f, hipY + 0.56f, 0.005f, chestRx * 0.86f, chestRz * 0.80f, pri, zBiasFront = 0.98f, zBiasBack = 0.95f), // collarbone / shoulder slope
            LoftRing(0f, neckY - 0.01f, 0.004f, 0.078f, 0.072f, pri, zBiasFront = 0.95f, zBiasBack = 0.95f), // trapezius into neck collar
        )
        bodyB.addLoftedSurface(torsoRings, segments = 24)

        // Subtle anatomical chest definition (natural pect/bust contour blended into jacket)
        val pecSpread = chestRx * 0.43f
        val pecY = hipY + 0.43f
        val pecZ = chestRz * 0.78f
        if (hp.isFemale) {
            bodyB.addEllipsoid(-pecSpread, pecY - 0.015f, pecZ + 0.018f, chestRx * 0.42f, 0.088f, 0.092f, sec, stacks = 9, slices = 14)
            bodyB.addEllipsoid(pecSpread, pecY - 0.015f, pecZ + 0.018f, chestRx * 0.42f, 0.088f, 0.092f, sec, stacks = 9, slices = 14)
        } else {
            bodyB.addEllipsoid(-pecSpread, pecY, pecZ, chestRx * 0.45f, 0.084f, 0.062f, sec, stacks = 8, slices = 14)
            bodyB.addEllipsoid(pecSpread, pecY, pecZ, chestRx * 0.45f, 0.084f, 0.062f, sec, stacks = 8, slices = 14)
        }
        // Subtle zipper / tactical chest seam + belt buckle & pouches
        bodyB.addBox(0f, hipY + 0.34f, chestRz * 0.99f, 0.022f, 0.34f, 0.018f, darkMetal)
        bodyB.addBox(0f, hipY + 0.11f, hipRz * 0.96f, 0.082f, 0.056f, 0.036f, gold, emissive = 0.25f)
        bodyB.addBox(-hipRx * 0.95f, hipY + 0.09f, 0.02f, 0.05f, 0.09f, 0.09f, leather)
        bodyB.addBox(hipRx * 0.95f, hipY + 0.09f, 0.02f, 0.05f, 0.09f, 0.09f, leather)
        // Diagonal tactical chest strap
        bodyB.addTaperedLimb(-chestRx * 0.56f, hipY + 0.54f, 0.08f, chestRx * 0.48f, hipY + 0.14f, chestRz * 0.85f, 0.019f, 0.019f, leather, segments = 8)
        // Glowing faction core dot on upper chest
        bodyB.addSphere(0f, hipY + 0.45f, chestRz * 1.12f, 0.026f, 0.026f, 0.014f, acc, emissive = 0.9f)

        // Smooth deltoid shoulder caps
        val dR = if (hp.isHeavy) 0.095f else if (hp.isFemale) 0.062f else 0.075f
        bodyB.addEllipsoid(-shoulderX * 0.96f, shoulderY, 0f, dR * 1.10f, dR * 1.06f, dR * 0.98f, sec, stacks = 9, slices = 14)
        bodyB.addEllipsoid(shoulderX * 0.96f, shoulderY, 0f, dR * 1.10f, dR * 1.06f, dR * 0.98f, sec, stacks = 9, slices = 14)

        // Signature Back Gear tailored cleanly to human spine
        when (hero.id) {
            "longshot" -> {
                val brightWhite = 0xF4F7FBL
                val goldTrim = 0xFACC15L
                val cyanGlow = 0x0B95FFL
                // White front racing stripe + gold chest edge piping + tall collar
                bodyB.addBox(0f, hipY + 0.34f, chestRz * 1.04f, 0.068f, 0.38f, 0.022f, brightWhite)
                bodyB.addBox(-0.044f, hipY + 0.34f, chestRz * 1.05f, 0.016f, 0.39f, 0.020f, goldTrim)
                bodyB.addBox(0.044f, hipY + 0.34f, chestRz * 1.05f, 0.016f, 0.39f, 0.020f, goldTrim)
                bodyB.addBox(0f, hipY + 0.56f, -0.02f, 0.19f, 0.09f, 0.14f, pri)
                bodyB.addBox(0f, hipY + 0.59f, -0.02f, 0.20f, 0.026f, 0.15f, goldTrim)
                // Flowing blue coat tail with gold hem
                bodyB.addBox(0f, hipY - 0.04f, -chestRz - 0.045f, chestRx * 1.72f, 0.62f, 0.032f, pri, rotX = 0.11f)
                bodyB.addBox(0f, hipY - 0.34f, -chestRz - 0.08f, chestRx * 1.76f, 0.048f, 0.036f, goldTrim, rotX = 0.11f)
                // Glowing blue sniper energy emblem on chest & back
                bodyB.addSphere(0f, hipY + 0.44f, chestRz * 1.15f, 0.026f, 0.026f, 0.014f, cyanGlow, emissive = 0.95f)
            }
            "drcrow" -> {
                bodyB.addBox(0f, hipY - 0.08f, -chestRz - 0.06f, chestRx * 1.75f, 0.84f, 0.03f, pants, rotX = 0.15f)
                bodyB.addCapsule(-0.075f, hipY + 0.42f, -chestRz - 0.08f, 0.038f, 0.18f, acc, emissive = 0.9f)
                bodyB.addCapsule(0.075f, hipY + 0.42f, -chestRz - 0.08f, 0.038f, 0.18f, acc, emissive = 0.9f)
            }
            "andrometa" -> {
                bodyB.addBox(-0.32f, hipY + 0.48f, -chestRz - 0.08f, 0.42f, 0.13f, 0.024f, acc, emissive = 0.78f, rotZ = 0.34f)
                bodyB.addBox(0.32f, hipY + 0.48f, -chestRz - 0.08f, 0.42f, 0.13f, 0.024f, acc, emissive = 0.78f, rotZ = -0.34f)
            }
            "ronin" -> {
                bodyB.addCylinder(0f, hipY + 0.44f, -chestRz - 0.06f, 0.02f, 0.02f, 0.84f, darkMetal, rotZ = 0.56f)
                bodyB.addCylinder(-0.19f, hipY + 0.76f, -chestRz - 0.06f, 0.028f, 0.028f, 0.055f, gold, emissive = 0.45f, rotZ = 0.56f)
            }
            "titan" -> {
                bodyB.addBox(0f, hipY + 0.44f, -chestRz - 0.11f, 0.34f, 0.36f, 0.16f, sec)
            }
            "luna" -> {
                bodyB.addBox(0f, hipY + 0.42f, -chestRz - 0.07f, 0.19f, 0.22f, 0.08f, white)
                bodyB.addTorusRing(0f, hipY + 0.49f, -chestRz - 0.13f, 0.18f, 0.018f, acc, emissive = 0.9f)
            }
            "bolt" -> {
                bodyB.addBox(-0.13f, hipY + 0.48f, -chestRz - 0.07f, 0.036f, 0.34f, 0.12f, acc, emissive = 0.8f, rotX = -0.38f)
                bodyB.addBox(0.13f, hipY + 0.48f, -chestRz - 0.07f, 0.036f, 0.34f, 0.12f, acc, emissive = 0.8f, rotX = -0.38f)
            }
            "drake" -> {
                bodyB.addCylinder(-0.13f, hipY + 0.54f, -chestRz - 0.08f, 0.036f, 0.05f, 0.24f, steel)
                bodyB.addCylinder(0.13f, hipY + 0.54f, -chestRz - 0.08f, 0.036f, 0.05f, 0.24f, steel)
                bodyB.addSphere(-0.13f, hipY + 0.67f, -chestRz - 0.08f, 0.032f, 0.032f, 0.032f, acc, emissive = 0.9f)
                bodyB.addSphere(0.13f, hipY + 0.67f, -chestRz - 0.08f, 0.032f, 0.032f, 0.032f, acc, emissive = 0.9f)
            }
            else -> bodyB.addBox(0f, hipY + 0.42f, -chestRz - 0.07f, 0.20f, 0.24f, 0.09f, leather)
        }

        // ============================================================
        // 2. SEAMLESS LOFTED HUMAN HEAD, NECK, FACE, EYELIDS, NOSTRILS, LIPS & LAYERED HAIR
        // ============================================================
        val headB = GLMeshBuilder()
        val hrX = if (hp.isFemale) 0.078f else 0.086f
        val hrZ = 0.096f

        // Single continuous loft from base of neck -> chin/jaw -> cheekbones -> eyes/temples -> forehead -> crown!
        val headRings = listOf(
            LoftRing(0f, -0.025f, -0.010f, 0.058f, 0.056f, hp.skinShade), // neck base
            LoftRing(0f, 0.045f, -0.004f, 0.050f, 0.050f, hp.skin),       // upper neck
            LoftRing(0f, 0.095f, 0.020f, hrX * 0.46f, hrZ * 0.52f, hp.skinShade, zBiasFront = 1.25f, zBiasBack = 0.65f), // chin tip
            LoftRing(0f, 0.132f, 0.012f, hrX * 0.72f, hrZ * 0.78f, hp.skin, zBiasFront = 1.16f, zBiasBack = 0.85f), // jawline
            LoftRing(0f, 0.180f, 0.002f, hrX * 0.92f, hrZ * 0.96f, hp.skin, zBiasFront = 1.06f, zBiasBack = 1.02f), // cheekbones
            LoftRing(0f, 0.222f, -0.004f, hrX * 0.96f, hrZ * 1.00f, hp.skin, zBiasFront = 0.96f, zBiasBack = 1.08f), // eye/temple line
            LoftRing(0f, 0.268f, -0.008f, hrX * 0.94f, hrZ * 0.98f, hp.skin, zBiasFront = 0.98f, zBiasBack = 1.06f), // forehead
            LoftRing(0f, 0.312f, -0.014f, hrX * 0.68f, hrZ * 0.74f, hp.hair), // upper cranium
            LoftRing(0f, 0.334f, -0.016f, 0.024f, 0.026f, hp.hair),           // crown apex
        )
        headB.addLoftedSurface(headRings, segments = 24)

        // Subtle collar seam at neck base
        headB.addCylinder(0f, -0.012f, -0.006f, 0.068f, 0.080f, 0.036f, sec, segments = 16)

        // Sculpted human ears (helix lobe & outer rim)
        for (s in listOf(-1f, 1f)) {
            headB.addEllipsoid(s * (hrX * 0.94f), 0.198f, -0.012f, 0.014f, 0.030f, 0.019f, hp.skin, stacks = 6, slices = 10, rotZ = s * -0.14f)
            headB.addEllipsoid(s * (hrX * 0.92f), 0.172f, -0.009f, 0.010f, 0.012f, 0.012f, hp.skinShade, stacks = 5, slices = 8)
        }

        if (hp.hairStyle == "masked") {
            headB.addEllipsoid(0f, 0.165f, 0.034f, hrX * 0.86f, 0.072f, hrZ * 0.80f, darkMetal, stacks = 10, slices = 16)
            headB.addEllipsoid(0f, 0.214f, 0.060f, hrX * 0.82f, 0.024f, 0.044f, acc, stacks = 6, slices = 14, emissive = 0.9f)
            if (hero.id == "drcrow") headB.addCylinder(0f, 0.160f, 0.130f, 0.009f, 0.038f, 0.12f, darkMetal, rotX = halfPi)
            if (hero.id == "ronin") {
                headB.addCylinder(-0.072f, 0.345f, 0.052f, 0.008f, 0.022f, 0.15f, gold, emissive = 0.55f, rotZ = -0.55f)
                headB.addCylinder(0.072f, 0.345f, 0.052f, 0.008f, 0.022f, 0.15f, gold, emissive = 0.55f, rotZ = 0.55f)
            }
        } else {
            // Sculpted nose bridge + tip + alar nostrils
            headB.addTaperedLimb(0f, 0.222f, 0.076f, 0f, 0.176f, 0.104f, 0.009f, 0.013f, hp.skin, segments = 10)
            headB.addEllipsoid(-0.012f, 0.170f, 0.094f, 0.009f, 0.007f, 0.009f, hp.skinShade, stacks = 5, slices = 8)
            headB.addEllipsoid(0.012f, 0.170f, 0.094f, 0.009f, 0.007f, 0.009f, hp.skinShade, stacks = 5, slices = 8)

            // Contoured upper & lower human lips
            headB.addEllipsoid(0f, 0.142f, 0.082f, 0.024f, 0.0065f, 0.012f, hp.lip, stacks = 6, slices = 12)
            headB.addEllipsoid(0f, 0.132f, 0.080f, 0.021f, 0.0072f, 0.012f, hp.lip, stacks = 6, slices = 12)

            // Detailed human eyes: eyelids, lashes, white sclera, colored iris, pupil, bright catchlight!
            for (s in listOf(-1f, 1f)) {
                val ex = s * 0.032f
                val ey = 0.214f
                // Eyebrow arched naturally
                headB.addTaperedLimb(ex - s * 0.018f, ey + 0.026f, 0.086f, ex + s * 0.016f, ey + 0.023f, 0.080f, 0.0045f, 0.0032f, hp.hair, segments = 6)
                // Sclera
                headB.addEllipsoid(ex, ey, 0.080f, 0.016f, 0.010f, 0.011f, 0xF8FAFCFL and 0xFFFFFFL, stacks = 7, slices = 10)
                // Upper eyelid crease / lash line
                headB.addEllipsoid(ex, ey + 0.008f, 0.083f, 0.017f, 0.0042f, 0.010f, 0x1E1818L, stacks = 5, slices = 10)
                // Iris + Pupil + Specular Catchlight dot
                headB.addSphere(ex, ey, 0.088f, 0.0078f, 0.0078f, 0.005f, hp.iris, stacks = 5, slices = 8)
                headB.addSphere(ex, ey, 0.091f, 0.0040f, 0.0040f, 0.003f, 0x090D16L, stacks = 4, slices = 6)
                headB.addSphere(ex + 0.0025f, ey + 0.0025f, 0.093f, 0.0018f, 0.0018f, 0.0015f, 0xFFFFFFL, stacks = 4, slices = 6, emissive = 1f)
            }

            if (hp.facialHair) {
                headB.addEllipsoid(0f, 0.126f, 0.036f, hrX * 0.64f, 0.036f, hrZ * 0.64f, hp.hair, stacks = 8, slices = 14)
            }
        }

        // Multi-strand layered realistic hairstyles
        headB.addEllipsoid(0f, 0.278f, -0.022f, hrX * 1.04f, 0.072f, hrZ * 1.06f, hp.hair, stacks = 10, slices = 18)
        when (hp.hairStyle) {
            "ponytail" -> {
                // Multi-strand sweeping bangs + flowing curved ponytail
                headB.addTaperedLimb(-0.03f, 0.295f, 0.06f, -0.074f, 0.19f, 0.03f, 0.026f, 0.010f, hp.hairLight, segments = 8)
                headB.addTaperedLimb(0.03f, 0.295f, 0.06f, 0.074f, 0.19f, 0.03f, 0.026f, 0.010f, hp.hairLight, segments = 8)
                headB.addLoftedSurface(
                    listOf(
                        LoftRing(0f, 0.24f, -0.095f, 0.034f, 0.032f, hp.hair),
                        LoftRing(0f, 0.16f, -0.145f, 0.042f, 0.038f, hp.hairLight),
                        LoftRing(0f, 0.06f, -0.162f, 0.032f, 0.028f, hp.hair),
                        LoftRing(0f, -0.04f, -0.172f, 0.014f, 0.012f, hp.hairLight),
                    ),
                    segments = 14,
                )
            }
            "swept" -> {
                for (k in -2..2) {
                    headB.addTaperedLimb(k * 0.024f, 0.30f, 0.03f, k * 0.028f + 0.024f, 0.27f, 0.088f, 0.022f, 0.010f, if (k % 2 == 0) hp.hair else hp.hairLight, segments = 8)
                }
                if (hero.id == "vex") {
                    headB.addTorusRing(0f, 0.38f, -0.01f, 0.13f, 0.010f, acc, majorSegs = 24, minorSegs = 6, emissive = 0.95f)
                }
            }
            "spiky" -> {
                for (k in -2..2) {
                    headB.addCylinder(k * 0.026f, 0.33f, 0.015f - abs(k) * 0.01f, 0.006f, 0.024f, 0.08f, if (k % 2 == 0) hp.hair else hp.hairLight, rotX = -0.35f, rotZ = -k * 0.16f)
                }
            }
            "longshot_goggles" -> {
                // Sleek slicked-back silver-white hair + dark tactical goggles with glowing cyan lenses
                for (k in -2..2) {
                    headB.addTaperedLimb(k * 0.022f, 0.305f, 0.055f, k * 0.025f, 0.29f, -0.095f, 0.024f, 0.012f, if (k % 2 == 0) hp.hair else hp.hairLight, segments = 8)
                }
                val goggleFrame = 0x191F2CL
                val cyanGlow = 0x0B95FFL
                headB.addBox(0f, 0.220f, 0.072f, 0.195f, 0.056f, 0.046f, goggleFrame)
                headB.addBox(-0.045f, 0.220f, 0.092f, 0.066f, 0.036f, 0.018f, cyanGlow, emissive = 0.95f)
                headB.addBox(0.045f, 0.220f, 0.092f, 0.066f, 0.036f, 0.018f, cyanGlow, emissive = 0.95f)
                headB.addBox(-0.088f, 0.220f, 0.005f, 0.018f, 0.022f, 0.145f, goggleFrame)
                headB.addBox(0.088f, 0.220f, 0.005f, 0.018f, 0.022f, 0.145f, goggleFrame)
            }
            "hood" -> {
                headB.addEllipsoid(0f, 0.235f, -0.036f, hrX * 1.22f, 0.13f, hrZ * 1.22f, sec, stacks = 10, slices = 18)
            }
            else -> {
                for (k in -2..2) {
                    headB.addEllipsoid(k * 0.024f, 0.306f, 0.036f - abs(k) * 0.012f, 0.028f, 0.022f, 0.044f, if (k == 0) hp.hairLight else hp.hair, stacks = 6, slices = 10)
                }
            }
        }

        // ============================================================
        // 3. CONTINUOUS SEAMLESS LOFTED HUMAN LEG (thigh -> knee -> calf -> Achilles -> ankle -> boot)
        // ============================================================
        fun buildHumanLeg(): GLMesh {
            val lb = GLMeshBuilder()
            val sc = if (hp.isHeavy) 1.18f else if (hp.isFemale) 0.94f else 1.0f
            val legRings = listOf(
                LoftRing(0f, -hipY + 0.08f, -0.008f, 0.042f * sc, 0.046f * sc, leather), // ankle
                LoftRing(0f, -hipY + 0.20f, -0.018f, 0.050f * sc, 0.056f * sc, pants),   // lower shin / Achilles
                LoftRing(0f, -hipY + 0.36f, -0.022f, 0.068f * sc, 0.078f * sc, pants, zBiasFront = 0.85f, zBiasBack = 1.22f), // gastrocnemius calf muscle
                LoftRing(0f, -hipY + 0.49f, 0.012f, 0.062f * sc, 0.064f * sc, pants, zBiasFront = 1.12f, zBiasBack = 0.90f), // knee cap
                LoftRing(0f, -hipY + 0.66f, 0.010f, 0.078f * sc, 0.082f * sc, pants, zBiasFront = 1.10f, zBiasBack = 1.05f), // lower quad
                LoftRing(0f, -0.14f, 0.004f, 0.092f * sc, 0.096f * sc, pants, zBiasFront = 1.08f, zBiasBack = 1.12f),         // upper thigh muscle
                LoftRing(0f, 0.02f, 0f, 0.086f * sc, 0.088f * sc, pants),                                                     // hip blend
            )
            lb.addLoftedSurface(legRings, segments = 18)
            // Subtle kneecap guard pad
            lb.addEllipsoid(0f, -hipY + 0.49f, 0.066f * sc, 0.048f * sc, 0.052f, 0.028f, sec, stacks = 6, slices = 10)
            // Realistic laced tactical boot & sole
            lb.addEllipsoid(0f, -hipY + 0.048f, 0.048f, 0.058f * sc, 0.046f, 0.128f, leather, stacks = 8, slices = 12)
            lb.addBox(0f, -hipY + 0.012f, 0.046f, 0.112f * sc, 0.024f, 0.236f, darkMetal)
            return lb.build()
        }

        // ============================================================
        // 4. CONTINUOUS SEAMLESS LOFTED ARMS + 5-FINGER HUMAN HANDS
        // ============================================================
        val armSc = if (hp.isHeavy) 1.24f else if (hp.isFemale) 0.86f else 1.0f
        val lArmB = GLMeshBuilder()
        lArmB.addLoftedSurface(
            listOf(
                LoftRing(0f, 0.02f, 0f, 0.058f * armSc, 0.058f * armSc, pri),          // deltoid blend
                LoftRing(-0.012f, -0.14f, 0.008f, 0.054f * armSc, 0.058f * armSc, pri), // bicep/tricep swell
                LoftRing(-0.022f, -0.26f, 0.016f, 0.042f * armSc, 0.044f * armSc, hp.skin), // elbow
                LoftRing(-0.010f, -0.34f, 0.058f, 0.048f * armSc, 0.046f * armSc, hp.skin), // forearm muscle
                LoftRing(0.006f, -0.47f, 0.125f, 0.032f * armSc, 0.026f * armSc, hp.skin),  // tapered wrist
            ),
            segments = 16,
        )
        lArmB.addCylinder(0.002f, -0.43f, 0.10f, 0.039f * armSc, 0.039f * armSc, 0.068f, leather, rotX = -0.46f)
        addHumanHand(lArmB, 0.008f, -0.485f, 0.132f, hp.skin, curledGrip = hero.id == "bolt")
        if (hero.id == "bolt") {
            lArmB.addBox(0.008f, -0.525f, 0.27f, 0.042f, 0.064f, 0.25f, darkMetal)
            lArmB.addCylinder(0.008f, -0.505f, 0.42f, 0.016f, 0.018f, 0.16f, steel, rotX = halfPi)
        }

        val rArmB = GLMeshBuilder()
        rArmB.addLoftedSurface(
            listOf(
                LoftRing(0f, 0.02f, 0f, 0.058f * armSc, 0.058f * armSc, pri),
                LoftRing(0.014f, -0.14f, 0.014f, 0.054f * armSc, 0.058f * armSc, pri),
                LoftRing(0.016f, -0.22f, 0.048f, 0.042f * armSc, 0.044f * armSc, hp.skin),
                LoftRing(0.004f, -0.23f, 0.16f, 0.046f * armSc, 0.044f * armSc, hp.skin),
                LoftRing(-0.008f, -0.24f, 0.28f, 0.032f * armSc, 0.026f * armSc, hp.skin),
            ),
            segments = 16,
        )
        rArmB.addCylinder(-0.004f, -0.235f, 0.24f, 0.039f * armSc, 0.039f * armSc, 0.068f, leather, rotX = halfPi)
        addHumanHand(rArmB, -0.008f, -0.225f, 0.30f, hp.skin, curledGrip = true)

        // Realistic Weapons scaled cleanly to human hands
        when (hero.id) {
            "longshot", "vex" -> {
                val isLs = hero.id == "longshot"
                val gunBody = if (isLs) 0x232936L else steel
                val gunTrim = if (isLs) 0xFACC15L else acc
                val lensCol = if (isLs) 0x0B95FFL else acc
                rArmB.addBox(-0.008f, -0.20f, 0.43f, 0.052f, 0.092f, 0.46f, gunBody)
                if (isLs) {
                    rArmB.addBox(-0.008f, -0.20f, 0.43f, 0.058f, 0.022f, 0.38f, gunTrim)
                    rArmB.addBox(-0.008f, -0.22f, 0.26f, 0.044f, 0.068f, 0.16f, 0xF4F7FBL)
                }
                rArmB.addCylinder(-0.008f, -0.18f, 0.88f, 0.015f, 0.021f, 0.56f, if (isLs) 0x9EA8B8L else darkMetal, rotX = halfPi)
                rArmB.addCylinder(-0.008f, -0.11f, 0.45f, 0.026f, 0.032f, 0.28f, darkMetal, rotX = halfPi)
                rArmB.addSphere(-0.008f, -0.11f, 0.595f, 0.024f, 0.024f, 0.014f, lensCol, emissive = 0.98f)
                rArmB.addBox(-0.008f, -0.28f, 0.41f, 0.036f, 0.105f, 0.068f, darkMetal, rotX = 0.18f)
            }
            "titan" -> {
                rArmB.addCylinder(-0.008f, -0.25f, 0.46f, 0.105f, 0.105f, 0.34f, steel, rotX = halfPi)
                for (k in 0 until 6) {
                    val ang = k * (PI.toFloat() / 3f)
                    rArmB.addCylinder(-0.008f + cos(ang) * 0.052f, -0.25f + sin(ang) * 0.052f, 0.78f, 0.015f, 0.015f, 0.44f, darkMetal, rotX = halfPi)
                }
                rArmB.addTorusRing(-0.008f, -0.25f, 0.94f, 0.072f, 0.013f, acc, emissive = 0.9f)
                rArmB.addCylinder(-0.09f, -0.37f, 0.42f, 0.074f, 0.074f, 0.17f, gold, rotX = halfPi)
            }
            "ronin" -> {
                rArmB.addCylinder(-0.008f, -0.24f, 0.36f, 0.020f, 0.020f, 0.22f, darkMetal, rotX = halfPi)
                rArmB.addCylinder(-0.008f, -0.24f, 0.47f, 0.056f, 0.056f, 0.016f, gold, emissive = 0.55f, rotX = halfPi)
                rArmB.addBox(-0.008f, -0.10f, 0.78f, 0.015f, 0.042f, 0.72f, acc, emissive = 0.92f, rotX = -0.28f)
            }
            "drcrow" -> {
                rArmB.addBox(-0.008f, -0.21f, 0.44f, 0.064f, 0.092f, 0.34f, steel)
                rArmB.addSphere(-0.008f, -0.21f, 0.64f, 0.058f, 0.058f, 0.058f, acc, emissive = 0.92f)
            }
            "luna" -> {
                rArmB.addBox(-0.008f, -0.21f, 0.44f, 0.056f, 0.084f, 0.34f, white)
                rArmB.addTorusRing(-0.008f, -0.20f, 0.66f, 0.048f, 0.013f, acc, emissive = 0.92f)
            }
            else -> {
                rArmB.addBox(-0.008f, -0.20f, 0.43f, 0.060f, 0.092f, 0.40f, steel)
                rArmB.addCylinder(-0.008f, -0.18f, 0.72f, 0.018f, 0.022f, 0.28f, darkMetal, rotX = halfPi)
                rArmB.addBox(-0.008f, -0.135f, 0.43f, 0.038f, 0.034f, 0.14f, darkMetal)
                rArmB.addBox(-0.008f, -0.155f, 0.52f, 0.064f, 0.018f, 0.15f, acc, emissive = 0.85f)
                rArmB.addBox(-0.008f, -0.29f, 0.43f, 0.038f, 0.105f, 0.060f, darkMetal, rotX = 0.22f)
            }
        }

        return HeroGLRig(
            body = bodyB.build(),
            head = headB.build(),
            leftLeg = buildHumanLeg(),
            rightLeg = buildHumanLeg(),
            leftArm = lArmB.build(),
            rightArmWeapon = rArmB.build(),
            hipOffsetX = hipX,
            shoulderOffsetX = shoulderX,
            hipY = hipY,
            shoulderY = shoulderY,
            neckY = neckY,
        )
    }
}
