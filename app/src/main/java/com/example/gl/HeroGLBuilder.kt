package com.example.gl

import android.opengl.Matrix
import com.example.data.HeroBodyBuild
import com.example.data.HeroHeadgear
import com.example.data.HeroSpec
import com.example.data.HeroWeaponStyle
import kotlin.math.*

/**
 * Realistic GTA VI-inspired adult athletic 3D character rig (~7.9-head natural proportions).
 * Origin sits cleanly on ground between feet (y = 0), crown ~y = 1.76m–1.98m, facing +Z.
 *
 * Uses each hero's centralized HeroVisualConfig (bodyBuild, headgear, weaponStyle, exact colors)
 * so every 3D character matches its portrait, hero card, and loadout identity.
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
        rimR: Float = 1.0f,
        rimG: Float = 0.42f,
        rimB: Float = 0.68f,
        rimStrength: Float = 0.46f,
    ) {
        val tR = if (tintHex != null) ((tintHex shr 16) and 0xFF) / 255f else 0f
        val tG = if (tintHex != null) ((tintHex shr 8) and 0xFF) / 255f else 0f
        val tB = if (tintHex != null) (tintHex and 0xFF) / 255f else 0f
        val tStr = if (tintHex != null) 0.26f else 0f
        shader.setMaterial(
            flash = flash,
            tintR = tR,
            tintG = tG,
            tintB = tB,
            tintStrength = tStr,
            alpha = alpha,
            rimR = rimR,
            rimG = rimG,
            rimB = rimB,
            rimStrength = rimStrength,
            surfaceMode = 0f,
            gloss = 0.44f,
        )

        val isIdle = walkAmp < 0.22f
        val breath = sin(animTime * 1.95f) * 0.009f
        val bobWalk = if (isIdle) 0f else abs(sin(animTime * 7.4f)) * 0.036f * walkAmp
        val stride = sin(animTime * 7.4f) * 26f * walkAmp
        val sway = sin(animTime * 1.9f) * 1.8f
        val headLook = sin(animTime * 0.72f) * 6.5f
        val headTilt = sin(animTime * 0.48f) * 1.8f
        // Relaxed GTA VI contrapposto idle twist & subtle athletic run lean
        val torsoTwist = if (isIdle) -6.5f + sin(animTime * 0.75f) * 1.8f else sin(animTime * 7.4f) * 5.8f * walkAmp
        val torsoLean = if (isIdle) 1.0f else 6.8f * walkAmp
        val hipRoll = if (isIdle) -1.6f else sin(animTime * 7.4f) * 1.8f * walkAmp

        Matrix.setIdentityM(tmpRoot, 0)
        Matrix.translateM(tmpRoot, 0, worldX, worldY + bobWalk, worldZ)
        Matrix.rotateM(tmpRoot, 0, yawDeg, 0f, 1f, 0f)
        Matrix.scaleM(tmpRoot, 0, scale, scale, scale)

        // Realistic V-Taper Torso & Tailored Outerwear/Armor
        System.arraycopy(tmpRoot, 0, tmpPart, 0, 16)
        Matrix.translateM(tmpPart, 0, 0f, breath, 0f)
        Matrix.rotateM(tmpPart, 0, torsoTwist, 0f, 1f, 0f)
        Matrix.rotateM(tmpPart, 0, torsoLean, 1f, 0f, 0f)
        Matrix.rotateM(tmpPart, 0, hipRoll, 0f, 0f, 1f)
        matMul(tmpMvp, vpMatrix, tmpPart)
        shader.setTransform(tmpMvp, tmpPart)
        body.draw(shader)

        // Adult-Proportioned Head & Headgear
        System.arraycopy(tmpRoot, 0, tmpPart, 0, 16)
        Matrix.translateM(tmpPart, 0, 0f, neckY + breath * 1.1f, if (isIdle) 0.008f else 0.025f)
        Matrix.rotateM(tmpPart, 0, headLook + (if (isIdle) 5.5f else 0f), 0f, 1f, 0f)
        Matrix.rotateM(tmpPart, 0, headTilt, 0f, 0f, 1f)
        matMul(tmpMvp, vpMatrix, tmpPart)
        shader.setTransform(tmpMvp, tmpPart)
        head.draw(shader)

        // Left Leg (relaxed stepped stance or athletic stride)
        System.arraycopy(tmpRoot, 0, tmpPart, 0, 16)
        Matrix.translateM(tmpPart, 0, -hipOffsetX, hipY, if (isIdle) 0.055f else 0f)
        Matrix.rotateM(tmpPart, 0, if (isIdle) -3.2f else stride, 1f, 0f, 0f)
        Matrix.rotateM(tmpPart, 0, if (isIdle) -6.5f else 0f, 0f, 1f, 0f)
        matMul(tmpMvp, vpMatrix, tmpPart)
        shader.setTransform(tmpMvp, tmpPart)
        leftLeg.draw(shader)

        // Right Leg (grounded contrapposto support leg)
        System.arraycopy(tmpRoot, 0, tmpPart, 0, 16)
        Matrix.translateM(tmpPart, 0, hipOffsetX, hipY, if (isIdle) -0.045f else 0f)
        Matrix.rotateM(tmpPart, 0, if (isIdle) 2.6f else -stride, 1f, 0f, 0f)
        Matrix.rotateM(tmpPart, 0, if (isIdle) 5.5f else 0f, 0f, 1f, 0f)
        matMul(tmpMvp, vpMatrix, tmpPart)
        shader.setTransform(tmpMvp, tmpPart)
        rightLeg.draw(shader)

        // Left Arm (natural athletic drape / counter-swing)
        System.arraycopy(tmpRoot, 0, tmpPart, 0, 16)
        Matrix.translateM(tmpPart, 0, -shoulderOffsetX, shoulderY + breath, 0.008f)
        Matrix.rotateM(tmpPart, 0, -stride * 0.52f + sway * 0.55f, 1f, 0f, 0f)
        Matrix.rotateM(tmpPart, 0, 4.5f, 0f, 0f, 1f)
        matMul(tmpMvp, vpMatrix, tmpPart)
        shader.setTransform(tmpMvp, tmpPart)
        leftArm.draw(shader)

        // Right Arm + Detailed Weapon (tactical ready stance + recoil kick)
        System.arraycopy(tmpRoot, 0, tmpPart, 0, 16)
        Matrix.translateM(tmpPart, 0, shoulderOffsetX, shoulderY + breath, -recoil * 0.085f)
        Matrix.rotateM(tmpPart, 0, -recoil * 8.5f + sway * 0.28f, 1f, 0f, 0f)
        Matrix.rotateM(tmpPart, 0, -3.5f, 0f, 0f, 1f)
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

object HeroGLBuilder {

    /**
     * Refined realistic fingerless tactical glove / human hand sized proportionally to adult wrists.
     */
    private fun addGlovedHand(
        b: GLMeshBuilder,
        wx: Float,
        wy: Float,
        wz: Float,
        skin: Long,
        gloveCol: Long,
        trimCol: Long,
        scale: Float,
        gripForward: Boolean,
    ) {
        val s = scale
        if (gripForward) {
            b.addEllipsoid(wx, wy, wz + 0.017f * s, 0.030f * s, 0.029f * s, 0.038f * s, gloveCol, stacks = 6, slices = 10)
            b.addBox(wx, wy + 0.004f * s, wz + 0.041f * s, 0.052f * s, 0.036f * s, 0.020f * s, gloveCol)
            b.addBox(wx, wy + 0.013f * s, wz + 0.049f * s, 0.050f * s, 0.012f * s, 0.011f * s, trimCol)
            b.addEllipsoid(wx - 0.024f * s, wy + 0.018f * s, wz + 0.022f * s, 0.012f * s, 0.013f * s, 0.023f * s, skin, stacks = 5, slices = 8)
        } else {
            b.addEllipsoid(wx, wy - 0.024f * s, wz + 0.007f * s, 0.029f * s, 0.041f * s, 0.018f * s, gloveCol, stacks = 6, slices = 10)
            b.addEllipsoid(wx, wy - 0.064f * s, wz + 0.017f * s, 0.026f * s, 0.030f * s, 0.015f * s, skin, stacks = 5, slices = 10, rotX = 0.24f)
            b.addBox(wx, wy - 0.035f * s, wz + 0.019f * s, 0.050f * s, 0.012f * s, 0.012f * s, trimCol)
            b.addEllipsoid(wx + 0.025f * s, wy - 0.026f * s, wz + 0.018f * s, 0.011f * s, 0.024f * s, 0.012f * s, skin, stacks = 5, slices = 8, rotZ = -0.30f, rotX = 0.34f)
        }
    }

    fun build(hero: HeroSpec): HeroGLRig {
        val v = hero.visual
        val pri = hero.primaryColor and 0xFFFFFFL
        val sec = hero.secondaryColor and 0xFFFFFFL
        val acc = hero.accentColor and 0xFFFFFFL
        val skin = v.skinColor and 0xFFFFFFL
        val skinShade = v.skinShadeColor and 0xFFFFFFL
        val hair = v.hairColor and 0xFFFFFFL
        val hairHi = v.hairHighlightColor and 0xFFFFFFL
        val iris = v.irisColor and 0xFFFFFFL
        val lip = v.lipColor and 0xFFFFFFL
        val pants = v.pantsColor and 0xFFFFFFL
        val boot = v.bootColor and 0xFFFFFFL
        val trim = v.trimColor and 0xFFFFFFL
        val glow = v.glowColor and 0xFFFFFFL
        val darkMetal = 0x161B26L
        val steel = 0x3D495CL
        val white = 0xF1F5F9L
        val gloveCol = if (v.bodyBuild == HeroBodyBuild.HEAVY_CYBORG) sec else darkMetal
        val halfPi = (PI / 2.0).toFloat()

        val isHeavy = v.bodyBuild == HeroBodyBuild.HEAVY_CYBORG
        val isSlim = v.bodyBuild == HeroBodyBuild.SLIM_FEMALE
        val isFem = isSlim || v.bodyBuild == HeroBodyBuild.ATHLETIC_FEMALE

        // ============================================================
        // GTA VI REALISTIC ~7.9-HEAD ADULT ATHLETIC PROPORTIONS
        // Tall long-legged silhouette, narrow waist, natural shoulder slope,
        // defined hip/glute curve, and slim sculpted limbs.
        // ============================================================
        val hipY = if (isHeavy) 1.01f else if (isSlim) 0.96f else if (isFem) 0.95f else 0.98f
        val shoulderY = if (isHeavy) hipY + 0.59f else if (isSlim) hipY + 0.47f else if (isFem) hipY + 0.49f else hipY + 0.54f
        val neckY = shoulderY + if (isHeavy) 0.088f else if (isFem) 0.072f else 0.082f
        val torsoH = shoulderY - hipY

        val hipX = if (isHeavy) 0.118f else if (isSlim) 0.094f else if (isFem) 0.098f else 0.098f
        val shoulderX = if (isHeavy) 0.278f else if (isSlim) 0.172f else if (isFem) 0.184f else 0.220f

        val hipRx = if (isHeavy) 0.184f else if (isSlim) 0.148f else if (isFem) 0.158f else 0.148f
        val hipRz = if (isHeavy) 0.130f else if (isSlim) 0.106f else if (isFem) 0.114f else 0.106f
        val waistRx = if (isHeavy) 0.166f else if (isSlim) 0.098f else if (isFem) 0.106f else 0.128f
        val waistRz = if (isHeavy) 0.118f else if (isSlim) 0.074f else if (isFem) 0.080f else 0.094f
        val chestRx = if (isHeavy) 0.246f else if (isSlim) 0.146f else if (isFem) 0.156f else 0.194f
        val chestRz = if (isHeavy) 0.152f else if (isSlim) 0.096f else if (isFem) 0.104f else 0.122f

        val gluteBackBias = if (isFem) 1.32f else 1.14f

        // ============================================================
        // 1. MULTI-RING ANATOMICAL TORSO (Pelvis → Glutes → Waist → Lats → Chest → Traps)
        // ============================================================
        val bodyB = GLMeshBuilder()
        bodyB.addLoftedSurface(
            listOf(
                // Pelvis floor
                LoftRing(0f, hipY - 0.075f, -0.004f, hipRx * 0.72f, hipRz * 0.74f, pants, zBiasFront = 0.88f, zBiasBack = 1.08f),
                // Sculpted glute / lower hip fullness
                LoftRing(0f, hipY + 0.005f, -0.010f, hipRx * 1.02f, hipRz * 1.05f, pants, zBiasFront = 0.92f, zBiasBack = gluteBackBias),
                // Mid-hip / iliac crest
                LoftRing(0f, hipY + 0.068f, -0.004f, hipRx * 0.98f, hipRz * 0.98f, pants, zBiasFront = 0.96f, zBiasBack = if (isFem) 1.18f else 1.06f),
                // Tailored beltline
                LoftRing(0f, hipY + 0.110f, 0.004f, (hipRx * 0.56f + waistRx * 0.44f), (hipRz * 0.54f + waistRz * 0.46f), darkMetal, zBiasFront = 0.98f, zBiasBack = 1.00f, squareness = 0.16f),
                // Narrow athletic natural waist / obliques
                LoftRing(0f, hipY + torsoH * 0.34f, 0.010f, waistRx * 0.98f, waistRz * 0.98f, pri, zBiasFront = 1.00f, zBiasBack = 0.94f, squareness = 0.14f),
                // Lower ribcage flare
                LoftRing(0f, hipY + torsoH * 0.52f, 0.012f, waistRx * 0.42f + chestRx * 0.58f, waistRz * 0.40f + chestRz * 0.60f, pri, zBiasFront = 1.06f, zBiasBack = 0.98f, squareness = 0.18f),
                // Mid-torso / lat spread
                LoftRing(0f, hipY + torsoH * 0.70f, 0.012f, chestRx * 0.94f, chestRz * 0.96f, pri, zBiasFront = 1.12f, zBiasBack = 1.04f, squareness = 0.22f),
                // Broad chest / pectoral line
                LoftRing(0f, shoulderY - 0.088f, 0.010f, chestRx * 1.02f, chestRz * 1.00f, pri, zBiasFront = 1.14f, zBiasBack = 1.02f, squareness = 0.24f),
                // Clavicle / shoulder shelf
                LoftRing(0f, shoulderY - 0.010f, 0.004f, chestRx * 0.98f, chestRz * 0.88f, sec, zBiasFront = 1.06f, zBiasBack = 1.00f, squareness = 0.22f),
                // Sloped trapezius muscles tapering smoothly toward neck
                LoftRing(0f, shoulderY + 0.044f, 0.000f, chestRx * 0.58f, chestRz * 0.70f, sec, zBiasFront = 0.94f, zBiasBack = 1.04f),
                // Neck collar junction
                LoftRing(0f, neckY - 0.008f, 0.002f, if (isHeavy) 0.084f else if (isFem) 0.056f else 0.068f, if (isHeavy) 0.078f else if (isFem) 0.056f else 0.066f, sec, zBiasFront = 0.96f, zBiasBack = 0.96f),
            ),
            segments = 22,
        )

        // Smooth organic chest / pectoral or bust volume (zero brick slabs!)
        val pecSpread = chestRx * 0.40f
        val pecY = shoulderY - 0.105f
        val pecZ = chestRz * 0.68f
        if (isFem) {
            bodyB.addEllipsoid(-pecSpread, pecY - 0.012f, pecZ + 0.022f, chestRx * 0.39f, 0.066f, 0.074f, pri, stacks = 8, slices = 12)
            bodyB.addEllipsoid(pecSpread, pecY - 0.012f, pecZ + 0.022f, chestRx * 0.39f, 0.066f, 0.074f, pri, stacks = 8, slices = 12)
        } else {
            bodyB.addEllipsoid(-pecSpread, pecY + 0.006f, pecZ + 0.016f, chestRx * 0.45f, 0.066f, 0.046f, sec, stacks = 7, slices = 10, rotY = -0.14f, rotX = 0.08f)
            bodyB.addEllipsoid(pecSpread, pecY + 0.006f, pecZ + 0.016f, chestRx * 0.45f, 0.066f, 0.046f, sec, stacks = 7, slices = 10, rotY = 0.14f, rotX = 0.08f)
            // Subtle upper-ab / sternum line
            bodyB.addEllipsoid(0f, hipY + torsoH * 0.56f, chestRz * 0.88f, waistRx * 0.42f, 0.068f, 0.024f, pri, stacks = 5, slices = 8)
        }

        // Clean sculpted shoulder deltoid caps blending torso into arms
        val dR = if (isHeavy) 0.106f else if (isSlim) 0.064f else if (isFem) 0.068f else 0.082f
        bodyB.addEllipsoid(-shoulderX * 0.90f, shoulderY - 0.008f, 0f, dR * 1.12f, dR * 1.04f, dR * 0.98f, sec, stacks = 7, slices = 12, rotZ = 0.18f)
        bodyB.addEllipsoid(shoulderX * 0.90f, shoulderY - 0.008f, 0f, dR * 1.12f, dR * 1.04f, dR * 0.98f, sec, stacks = 7, slices = 12, rotZ = -0.18f)
        // Sleek tapered shoulder trim accent
        bodyB.addBox(-shoulderX * 0.94f, shoulderY + dR * 0.48f, 0f, dR * 1.16f, 0.020f, dR * 0.98f, trim, emissive = 0.35f, rotZ = 0.28f)
        bodyB.addBox(shoulderX * 0.94f, shoulderY + dR * 0.48f, 0f, dR * 1.16f, 0.020f, dR * 0.98f, trim, emissive = 0.35f, rotZ = -0.28f)

        // Tailored belt buckle, slim front zipper, side utility pouches & chest core
        bodyB.addBox(0f, hipY + torsoH * 0.55f, chestRz * 0.96f, 0.022f, torsoH * 0.62f, 0.020f, darkMetal)
        bodyB.addBox(0f, hipY + 0.110f, hipRz * 0.96f, 0.072f, 0.048f, 0.032f, trim, emissive = 0.28f)
        bodyB.addBox(-hipRx * 0.96f, hipY + 0.085f, 0.008f, 0.042f, 0.076f, 0.082f, darkMetal)
        bodyB.addBox(hipRx * 0.96f, hipY + 0.085f, 0.008f, 0.042f, 0.076f, 0.082f, darkMetal)
        bodyB.addSphere(0f, shoulderY - 0.10f, chestRz * 1.07f, 0.026f, 0.026f, 0.013f, glow, stacks = 5, slices = 8, emissive = 0.95f)
        bodyB.addTaperedLimb(-chestRx * 0.56f, shoulderY + 0.01f, 0.055f, chestRx * 0.40f, hipY + 0.14f, waistRz * 0.90f, 0.018f, 0.018f, darkMetal, segments = 6)

        // Fitted standing collar / scarf neckline
        bodyB.addCylinder(0f, neckY - 0.010f, -0.006f, if (isFem) 0.076f else 0.088f, if (isFem) 0.094f else 0.108f, 0.058f, pri, segments = 16)

        // Signature Outfit & Back Gear per Hero (snugly fitted to GTA VI athletic torso!)
        when (hero.id) {
            "longshot" -> {
                bodyB.addBox(0f, shoulderY - 0.20f, chestRz * 1.00f, 0.058f, 0.36f, 0.020f, white)
                bodyB.addBox(-0.036f, shoulderY - 0.20f, chestRz * 1.01f, 0.013f, 0.37f, 0.018f, trim)
                bodyB.addBox(0.036f, shoulderY - 0.20f, chestRz * 1.01f, 0.013f, 0.37f, 0.018f, trim)
                bodyB.addBox(0f, neckY + 0.026f, -0.034f, 0.160f, 0.090f, 0.082f, pri)
                bodyB.addBox(0f, neckY + 0.068f, -0.034f, 0.168f, 0.020f, 0.088f, trim)
                bodyB.addBox(-chestRx * 0.42f, hipY - 0.20f, -chestRz - 0.022f, chestRx * 0.74f, 0.62f, 0.024f, pri, rotX = 0.10f, rotZ = -0.035f)
                bodyB.addBox(chestRx * 0.42f, hipY - 0.20f, -chestRz - 0.022f, chestRx * 0.74f, 0.62f, 0.024f, pri, rotX = 0.10f, rotZ = 0.035f)
                bodyB.addBox(0f, hipY - 0.49f, -chestRz - 0.052f, chestRx * 1.56f, 0.036f, 0.028f, trim, rotX = 0.10f)
            }
            "drcrow" -> {
                bodyB.addBox(0f, hipY - 0.20f, -chestRz - 0.032f, chestRx * 1.62f, 0.78f, 0.026f, pri, rotX = 0.12f)
                bodyB.addBox(0f, hipY - 0.56f, -chestRz - 0.075f, chestRx * 1.66f, 0.036f, 0.030f, trim, rotX = 0.12f)
                bodyB.addBox(0f, shoulderY - 0.14f, -chestRz - 0.052f, 0.18f, 0.20f, 0.078f, darkMetal)
                bodyB.addCapsule(-0.060f, shoulderY - 0.12f, -chestRz - 0.088f, 0.032f, 0.17f, glow, segments = 8, emissive = 0.95f)
                bodyB.addCapsule(0.060f, shoulderY - 0.12f, -chestRz - 0.088f, 0.032f, 0.17f, glow, segments = 8, emissive = 0.95f)
            }
            "andrometa" -> {
                bodyB.addBox(0f, shoulderY - 0.12f, -chestRz - 0.048f, 0.14f, 0.18f, 0.068f, sec)
                bodyB.addBox(-0.27f, shoulderY - 0.05f, -chestRz - 0.07f, 0.36f, 0.105f, 0.020f, acc, emissive = 0.82f, rotZ = 0.34f)
                bodyB.addBox(0.27f, shoulderY - 0.05f, -chestRz - 0.07f, 0.36f, 0.105f, 0.020f, acc, emissive = 0.82f, rotZ = -0.34f)
                bodyB.addBox(-0.22f, shoulderY - 0.15f, -chestRz - 0.078f, 0.25f, 0.060f, 0.018f, glow, emissive = 0.92f, rotZ = 0.22f)
                bodyB.addBox(0.22f, shoulderY - 0.15f, -chestRz - 0.078f, 0.25f, 0.060f, 0.018f, glow, emissive = 0.92f, rotZ = -0.22f)
            }
            "ronin" -> {
                bodyB.addBox(-0.14f, hipY + 0.02f, 0f, 0.062f, 0.16f, 0.14f, pri, rotZ = 0.18f)
                bodyB.addBox(0.14f, hipY + 0.02f, 0f, 0.062f, 0.16f, 0.14f, pri, rotZ = -0.18f)
                bodyB.addCylinder(0f, neckY - 0.014f, 0f, 0.098f, 0.112f, 0.072f, pri, segments = 14)
                bodyB.addBox(-0.07f, hipY - 0.05f, -chestRz - 0.075f, 0.076f, 0.28f, 0.022f, pri, rotX = 0.20f, rotZ = -0.16f)
                bodyB.addCylinder(0f, shoulderY - 0.14f, -chestRz - 0.055f, 0.019f, 0.018f, 0.92f, darkMetal, segments = 8, rotZ = 0.56f)
                bodyB.addCylinder(-0.21f, shoulderY + 0.21f, -chestRz - 0.055f, 0.028f, 0.028f, 0.055f, trim, emissive = 0.5f, rotZ = 0.56f)
            }
            "ranger" -> {
                bodyB.addBox(0f, shoulderY - 0.18f, chestRz * 0.98f, 0.078f, 0.36f, 0.020f, sec)
                bodyB.addSphere(0f, shoulderY - 0.07f, chestRz * 1.09f, 0.022f, 0.026f, 0.012f, glow, emissive = 0.95f)
                bodyB.addBox(-0.072f, shoulderY - 0.05f, chestRz * 1.02f, 0.042f, 0.15f, 0.020f, pri, rotZ = -0.25f)
                bodyB.addBox(0.072f, shoulderY - 0.05f, chestRz * 1.02f, 0.042f, 0.15f, 0.020f, pri, rotZ = 0.25f)
                bodyB.addBox(0f, shoulderY - 0.14f, -chestRz - 0.048f, 0.17f, 0.22f, 0.076f, sec)
            }
            "titan" -> {
                bodyB.addBox(0f, shoulderY - 0.12f, chestRz * 1.06f, 0.30f, 0.20f, 0.068f, pri)
                bodyB.addBox(0f, shoulderY - 0.12f, chestRz * 1.12f, 0.12f, 0.088f, 0.026f, glow, emissive = 0.95f)
                bodyB.addBox(0f, shoulderY - 0.10f, -chestRz - 0.11f, 0.30f, 0.36f, 0.15f, sec)
                bodyB.addCylinder(-0.095f, shoulderY + 0.08f, -chestRz - 0.14f, 0.044f, 0.052f, 0.17f, steel, segments = 8)
                bodyB.addCylinder(0.095f, shoulderY + 0.08f, -chestRz - 0.14f, 0.044f, 0.052f, 0.17f, steel, segments = 8)
                bodyB.addSphere(-0.095f, shoulderY + 0.18f, -chestRz - 0.14f, 0.034f, 0.034f, 0.034f, glow, emissive = 0.95f)
                bodyB.addSphere(0.095f, shoulderY + 0.18f, -chestRz - 0.14f, 0.034f, 0.034f, 0.034f, glow, emissive = 0.95f)
            }
            "vex" -> {
                bodyB.addBox(0f, shoulderY - 0.10f, -chestRz - 0.048f, 0.14f, 0.22f, 0.060f, sec)
                bodyB.addBox(-0.062f, shoulderY - 0.16f, chestRz * 1.00f, 0.017f, 0.28f, 0.016f, glow, emissive = 0.9f, rotZ = 0.24f)
                bodyB.addBox(0.062f, shoulderY - 0.16f, chestRz * 1.00f, 0.017f, 0.28f, 0.016f, trim, emissive = 0.9f, rotZ = -0.24f)
            }
            "luna" -> {
                bodyB.addBox(0f, shoulderY - 0.12f, -chestRz - 0.058f, 0.16f, 0.20f, 0.068f, white)
                bodyB.addTorusRing(0f, shoulderY - 0.02f, -chestRz - 0.11f, 0.15f, 0.015f, glow, majorSegs = 20, minorSegs = 5, emissive = 0.95f)
                bodyB.addBox(0f, shoulderY - 0.12f, -chestRz - 0.10f, 0.034f, 0.105f, 0.018f, glow, emissive = 0.95f)
                bodyB.addBox(0f, shoulderY - 0.12f, -chestRz - 0.10f, 0.105f, 0.034f, 0.018f, glow, emissive = 0.95f)
            }
            "bolt" -> {
                bodyB.addBox(-0.12f, shoulderY - 0.04f, -chestRz - 0.058f, 0.032f, 0.34f, 0.105f, glow, emissive = 0.85f, rotX = -0.40f, rotZ = -0.18f)
                bodyB.addBox(0.12f, shoulderY - 0.04f, -chestRz - 0.058f, 0.032f, 0.34f, 0.105f, glow, emissive = 0.85f, rotX = -0.40f, rotZ = 0.18f)
                bodyB.addBox(-chestRx * 0.40f, hipY - 0.16f, -chestRz - 0.025f, chestRx * 0.68f, 0.46f, 0.022f, sec, rotX = 0.14f)
                bodyB.addBox(chestRx * 0.40f, hipY - 0.16f, -chestRz - 0.025f, chestRx * 0.68f, 0.46f, 0.022f, sec, rotX = 0.14f)
            }
            "drake" -> {
                bodyB.addCylinder(-0.11f, shoulderY + 0.02f, -chestRz - 0.068f, 0.032f, 0.044f, 0.22f, steel, segments = 8)
                bodyB.addCylinder(0.11f, shoulderY + 0.02f, -chestRz - 0.068f, 0.032f, 0.044f, 0.22f, steel, segments = 8)
                bodyB.addSphere(-0.11f, shoulderY + 0.15f, -chestRz - 0.068f, 0.030f, 0.030f, 0.030f, glow, emissive = 0.95f)
                bodyB.addSphere(0.11f, shoulderY + 0.15f, -chestRz - 0.068f, 0.030f, 0.030f, 0.030f, glow, emissive = 0.95f)
                bodyB.addBox(0f, shoulderY - 0.12f, chestRz * 1.04f, 0.075f, 0.068f, 0.020f, glow, emissive = 0.95f, rotZ = 0.785f)
            }
        }

        // ============================================================
        // 2. ADULT-PROPORTIONED REALISTIC HEAD, SLIM NECK & HEADGEAR
        // ============================================================
        val headB = GLMeshBuilder()
        val hrX = if (isHeavy) 0.102f else if (isSlim) 0.086f else if (isFem) 0.088f else 0.094f
        val hrY = if (isHeavy) 0.120f else if (isSlim) 0.108f else if (isFem) 0.110f else 0.115f
        val hrZ = if (isHeavy) 0.110f else if (isSlim) 0.096f else if (isFem) 0.098f else 0.104f
        val hs = hrX / 0.114f // clean scale ratio so every headgear hugs the adult cranium snugly

        // Slender sculpted adult neck column
        headB.addCylinder(0f, 0.032f, -0.004f, if (isHeavy) 0.062f else if (isFem) 0.044f else 0.052f, if (isHeavy) 0.070f else if (isFem) 0.050f else 0.059f, 0.098f, if (v.hasMask) darkMetal else skinShade, segments = 14)

        val faceY = 0.152f
        // Natural adult cranium
        headB.addEllipsoid(0f, faceY + 0.015f, -0.008f, hrX, hrY, hrZ, if (v.hasMask) darkMetal else skin, stacks = 10, slices = 16)
        // Sharper adult jawline & chin
        headB.addEllipsoid(0f, faceY - 0.044f, 0.014f, hrX * 0.68f, 0.054f * hs.coerceAtLeast(0.85f), hrZ * 0.74f, if (v.hasMask) darkMetal else skin, stacks = 7, slices = 12)
        if (!v.hasMask) {
            // Subtle nose bridge & lips
            headB.addEllipsoid(0f, faceY - 0.006f, hrZ * 0.96f, 0.011f, 0.020f, 0.018f, skinShade, stacks = 5, slices = 8)
            headB.addEllipsoid(0f, faceY - 0.048f, hrZ * 0.78f, 0.022f, 0.007f, 0.010f, lip, stacks = 5, slices = 8)
            for (s in listOf(-1f, 1f)) {
                val earLen = if (v.headgear == HeroHeadgear.ELF_HIGH_BUN) 0.042f * hs else 0.017f
                headB.addEllipsoid(s * (hrX * 0.96f), faceY, -0.009f, earLen, 0.021f, 0.014f, skin, stacks = 5, slices = 8, rotZ = s * 0.24f)
                val ex = s * 0.028f
                val ey = faceY + 0.020f
                headB.addBox(ex, ey + 0.021f, hrZ * 0.88f, 0.029f, 0.007f, 0.010f, hair, rotZ = s * -0.08f)
                headB.addEllipsoid(ex, ey, hrZ * 0.85f, 0.013f, 0.0085f, 0.009f, white, stacks = 5, slices = 8)
                headB.addSphere(ex, ey, hrZ * 0.91f, 0.0065f, 0.0065f, 0.0045f, iris, stacks = 4, slices = 6, emissive = if (isHeavy) 0.85f else 0.18f)
                headB.addSphere(ex, ey, hrZ * 0.94f, 0.0032f, 0.0032f, 0.0026f, 0x090D16L, stacks = 3, slices = 5)
            }
        }

        // Hair cap & distinctive headgear scaled snugly to adult cranium
        when (v.headgear) {
            HeroHeadgear.LONGSHOT_GOGGLES -> {
                headB.addEllipsoid(0f, faceY + 0.056f, -0.016f, hrX * 1.07f, 0.062f, hrZ * 1.11f, hair, stacks = 8, slices = 14)
                for (k in -2..2) {
                    headB.addBox(k * 0.023f, faceY + 0.084f, -0.018f - abs(k) * 0.009f, 0.024f, 0.032f, 0.125f, if (k % 2 == 0) hairHi else hair, rotX = -0.18f)
                }
                headB.addBox(0f, faceY + 0.022f, hrZ * 0.72f, hrX * 2.08f, 0.044f, 0.042f, darkMetal)
                headB.addBox(-0.035f, faceY + 0.022f, hrZ * 0.95f, 0.056f, 0.028f, 0.014f, glow, emissive = 0.95f)
                headB.addBox(0.035f, faceY + 0.022f, hrZ * 0.95f, 0.056f, 0.028f, 0.014f, glow, emissive = 0.95f)
            }
            HeroHeadgear.PLAGUE_HAT -> {
                headB.addCylinder(0f, faceY + 0.078f, -0.004f, 0.185f, 0.205f, 0.019f, darkMetal, segments = 16)
                headB.addCylinder(0f, faceY + 0.138f, -0.004f, 0.078f, 0.092f, 0.112f, darkMetal, segments = 14)
                headB.addTorusRing(0f, faceY + 0.093f, -0.004f, 0.094f, 0.010f, trim, majorSegs = 20, minorSegs = 5, emissive = 0.65f)
                headB.addCylinder(0f, faceY - 0.014f, hrZ + 0.034f, 0.007f, 0.038f, 0.120f, white, segments = 10, rotX = halfPi + 0.18f)
                headB.addSphere(-0.030f, faceY + 0.022f, hrZ * 0.90f, 0.015f, 0.015f, 0.012f, glow, emissive = 0.98f)
                headB.addSphere(0.030f, faceY + 0.022f, hrZ * 0.90f, 0.015f, 0.015f, 0.012f, glow, emissive = 0.98f)
            }
            HeroHeadgear.SHORT_BOB_PINK -> {
                headB.addEllipsoid(0f, faceY + 0.054f, -0.015f, hrX * 1.12f, 0.068f, hrZ * 1.13f, hair, stacks = 8, slices = 14)
                headB.addEllipsoid(-hrX * 0.88f, faceY - 0.012f, -0.008f, 0.030f, 0.092f, 0.062f, hair, stacks = 6, slices = 10, rotZ = -0.10f)
                headB.addEllipsoid(hrX * 0.88f, faceY - 0.012f, -0.008f, 0.030f, 0.092f, 0.062f, hairHi, stacks = 6, slices = 10, rotZ = 0.10f)
                headB.addBox(0f, faceY + 0.052f, -hrZ * 0.92f, hrX * 1.62f, 0.115f, 0.048f, hair)
                headB.addBox(0.039f, faceY + 0.050f, hrZ * 0.84f, 0.032f, 0.014f, 0.019f, glow, emissive = 0.95f)
            }
            HeroHeadgear.KASA_HAT_ONI -> {
                headB.addCylinder(0f, faceY + 0.110f, 0f, 0.032f, 0.228f, 0.102f, pri, segments = 18)
                headB.addTorusRing(0f, faceY + 0.064f, 0f, 0.225f, 0.012f, trim, majorSegs = 22, minorSegs = 5, emissive = 0.65f)
                headB.addBox(0f, faceY - 0.022f, hrZ * 0.82f, hrX * 1.46f, 0.076f, 0.038f, trim, emissive = 0.35f)
                headB.addBox(-0.030f, faceY + 0.019f, hrZ * 0.94f, 0.032f, 0.012f, 0.014f, glow, emissive = 0.98f)
                headB.addBox(0.030f, faceY + 0.019f, hrZ * 0.94f, 0.032f, 0.012f, 0.014f, glow, emissive = 0.98f)
                headB.addCylinder(-0.056f, faceY + 0.086f, hrZ * 0.72f, 0.005f, 0.017f, 0.106f, trim, emissive = 0.55f, rotZ = 0.45f)
                headB.addCylinder(0.056f, faceY + 0.086f, hrZ * 0.72f, 0.005f, 0.017f, 0.106f, trim, emissive = 0.55f, rotZ = -0.45f)
            }
            HeroHeadgear.DREADS_SHADES -> {
                headB.addEllipsoid(0f, faceY + 0.054f, -0.018f, hrX * 1.06f, 0.060f, hrZ * 1.08f, hair, stacks = 7, slices = 12)
                for (k in -2..2) {
                    headB.addTaperedLimb(k * 0.027f, faceY + 0.078f, 0.008f, k * 0.036f, faceY - 0.036f, -0.086f, 0.016f, 0.010f, if (k == 0) hairHi else hair, segments = 6)
                }
                headB.addBox(0f, faceY + 0.019f, hrZ * 0.92f, hrX * 1.70f, 0.031f, 0.024f, 0xF59E0BL, emissive = 0.45f)
                headB.addBox(-hrX * 0.88f, faceY + 0.019f, 0.018f, 0.014f, 0.014f, 0.112f, darkMetal)
                headB.addBox(hrX * 0.88f, faceY + 0.019f, 0.018f, 0.014f, 0.014f, 0.112f, darkMetal)
            }
            HeroHeadgear.CYBORG_MOHAWK -> {
                headB.addBox(0f, faceY + 0.100f, -0.012f, 0.042f, 0.076f, 0.185f, hair)
                headB.addBox(0f, faceY + 0.135f, -0.012f, 0.019f, 0.024f, 0.160f, glow, emissive = 0.92f)
                headB.addBox(0f, faceY - 0.048f, hrZ * 0.72f, hrX * 1.34f, 0.048f, 0.058f, steel)
            }
            HeroHeadgear.ELF_HIGH_BUN -> {
                headB.addEllipsoid(0f, faceY + 0.052f, -0.014f, hrX * 1.06f, 0.058f, hrZ * 1.08f, hair, stacks = 7, slices = 12)
                headB.addSphere(0f, faceY + 0.118f, -0.058f, 0.050f, 0.048f, 0.048f, hairHi, stacks = 7, slices = 10)
                headB.addTorusRing(0f, faceY + 0.172f, -0.008f, 0.118f, 0.009f, glow, majorSegs = 22, minorSegs = 5, emissive = 0.95f)
                headB.addBox(-0.040f, faceY - 0.004f, hrZ * 0.85f, 0.020f, 0.006f, 0.007f, trim, emissive = 0.92f)
                headB.addBox(0.040f, faceY - 0.004f, hrZ * 0.85f, 0.020f, 0.006f, 0.007f, trim, emissive = 0.92f)
            }
            HeroHeadgear.MEDIC_HEADSET -> {
                headB.addEllipsoid(0f, faceY + 0.052f, -0.016f, hrX * 1.08f, 0.062f, hrZ * 1.11f, hair, stacks = 7, slices = 12)
                headB.addTorusRing(0f, faceY + 0.066f, 0f, hrX * 1.14f, 0.012f, white, majorSegs = 18, minorSegs = 5, emissive = 0.1f)
                headB.addCylinder(-hrX * 1.08f, faceY + 0.008f, -0.008f, 0.030f, 0.030f, 0.024f, white, segments = 10, rotZ = halfPi)
                headB.addCylinder(hrX * 1.08f, faceY + 0.008f, -0.008f, 0.030f, 0.030f, 0.024f, white, segments = 10, rotZ = halfPi)
                headB.addSphere(-hrX * 1.14f, faceY + 0.008f, -0.008f, 0.019f, 0.019f, 0.014f, glow, emissive = 0.95f)
                headB.addSphere(hrX * 1.14f, faceY + 0.008f, -0.008f, 0.019f, 0.019f, 0.014f, glow, emissive = 0.95f)
                headB.addBox(0f, faceY + 0.020f, hrZ * 0.90f, hrX * 1.72f, 0.025f, 0.016f, glow, emissive = 0.72f)
            }
            HeroHeadgear.SPIKY_WING_ANIME -> {
                headB.addEllipsoid(0f, faceY + 0.050f, -0.014f, hrX * 1.07f, 0.060f, hrZ * 1.08f, hair, stacks = 7, slices = 12)
                for (k in -2..2) {
                    headB.addCylinder(k * 0.025f, faceY + 0.112f, 0.017f - abs(k) * 0.014f, 0.005f, 0.022f, 0.086f, if (k % 2 == 0) hair else hairHi, segments = 6, rotX = -0.35f, rotZ = -k * 0.18f)
                }
                headB.addCylinder(0f, faceY + 0.092f, -0.078f, 0.007f, 0.026f, 0.090f, hairHi, segments = 6, rotX = -1.05f)
            }
            HeroHeadgear.SHADOW_HOOD -> {
                headB.addEllipsoid(0f, faceY + 0.040f, -0.024f, hrX * 1.26f, hrY * 1.24f, hrZ * 1.30f, pri, stacks = 9, slices = 14)
                headB.addTorusRing(0f, faceY + 0.026f, 0.058f, hrX * 1.02f, 0.012f, trim, majorSegs = 18, minorSegs = 5, emissive = 0.85f)
                headB.addBox(-0.030f, faceY + 0.018f, hrZ * 0.94f, 0.034f, 0.011f, 0.014f, glow, emissive = 1.0f)
                headB.addBox(0.030f, faceY + 0.018f, hrZ * 0.94f, 0.034f, 0.011f, 0.014f, glow, emissive = 1.0f)
            }
        }

        // ============================================================
        // 3. LONG, SLIM ATHLETIC LEGS (Ankle → Calf → Knee → Quad → Hip)
        // ============================================================
        fun buildLeg(): GLMesh {
            val lb = GLMeshBuilder()
            val sc = if (isHeavy) 1.22f else if (isSlim) 0.94f else if (isFem) 1.00f else 1.06f
            val calfBack = if (isFem) 1.24f else 1.20f
            lb.addLoftedSurface(
                listOf(
                    // Boot collar / ankle
                    LoftRing(0f, -hipY + 0.085f, -0.004f, 0.041f * sc, 0.045f * sc, boot),
                    // Lower Achilles tendon taper
                    LoftRing(0f, -hipY + 0.165f, -0.008f, 0.044f * sc, 0.049f * sc, pants, zBiasFront = 0.94f, zBiasBack = 1.12f),
                    // Defined gastrocnemius calf belly
                    LoftRing(0f, -hipY + 0.340f, -0.014f, 0.062f * sc, 0.068f * sc, pants, zBiasFront = 0.90f, zBiasBack = calfBack),
                    // Upper calf taper into knee
                    LoftRing(0f, -hipY + 0.445f, -0.002f, 0.056f * sc, 0.058f * sc, pants, zBiasFront = 1.02f, zBiasBack = 1.00f),
                    // Patella / knee joint
                    LoftRing(0f, -hipY + 0.515f, 0.008f, 0.054f * sc, 0.058f * sc, pants, zBiasFront = 1.14f, zBiasBack = 0.94f),
                    // Lower quad sweep
                    LoftRing(0f, -hipY + 0.655f, 0.006f, 0.070f * sc, 0.076f * sc, pants, zBiasFront = 1.12f, zBiasBack = 1.06f),
                    // Full athletic upper thigh & hamstring
                    LoftRing(0f, -hipY + 0.805f, 0.004f, 0.084f * sc, 0.090f * sc, pants, zBiasFront = 1.10f, zBiasBack = 1.16f),
                    // Upper hip socket blend
                    LoftRing(0f, -0.065f, 0.002f, 0.086f * sc, 0.090f * sc, pants, zBiasFront = 1.06f, zBiasBack = 1.14f),
                    LoftRing(0f, 0.025f, 0f, 0.080f * sc, 0.082f * sc, pants),
                ),
                segments = 18,
            )
            // Sleek tactical knee pad + subtle trim line
            lb.addEllipsoid(0f, -hipY + 0.510f, 0.060f * sc, 0.048f * sc, 0.048f, 0.026f, sec, stacks = 5, slices = 8)
            lb.addBox(0f, -hipY + 0.510f, 0.082f * sc, 0.058f * sc, 0.013f, 0.010f, trim, emissive = 0.52f)
            // Tailored realistic sneaker / combat boot (not chunky cartoon block!)
            lb.addEllipsoid(0f, -hipY + 0.056f, 0.048f, 0.056f * sc, 0.046f, 0.138f, boot, stacks = 6, slices = 12)
            lb.addBox(0f, -hipY + 0.018f, 0.054f, 0.108f * sc, 0.036f, 0.258f, darkMetal)
            lb.addBox(0f, -hipY + 0.036f, 0.056f, 0.112f * sc, 0.011f, 0.246f, trim, emissive = 0.35f)
            return lb.build()
        }

        // ============================================================
        // 4. LEAN SCULPTED ARMS (Deltoid → Bicep → Elbow → Forearm → Wrist)
        // ============================================================
        val armSc = if (isHeavy) 1.26f else if (isSlim) 0.90f else if (isFem) 0.96f else 1.06f
        val armSleeveCol = if (isHeavy) skin else pri
        val foreArmCol = if (v.hasMask) sec else skin

        val lArmB = GLMeshBuilder()
        lArmB.addLoftedSurface(
            listOf(
                LoftRing(0f, 0.02f, 0f, 0.056f * armSc, 0.056f * armSc, armSleeveCol),
                // Upper bicep/tricep fullness
                LoftRing(-0.012f, -0.145f, 0.004f, 0.051f * armSc, 0.056f * armSc, armSleeveCol),
                // Lower bicep taper
                LoftRing(-0.018f, -0.245f, 0.010f, 0.045f * armSc, 0.048f * armSc, foreArmCol),
                // Pinched realistic elbow joint
                LoftRing(-0.020f, -0.295f, 0.018f, 0.040f * armSc, 0.042f * armSc, foreArmCol),
                // Brachioradialis forearm swell
                LoftRing(-0.008f, -0.370f, 0.058f, 0.044f * armSc, 0.044f * armSc, foreArmCol),
                // Slender wrist
                LoftRing(0.006f, -0.505f, 0.120f, 0.031f * armSc, 0.030f * armSc, foreArmCol),
            ),
            segments = 16,
        )
        // Slim forearm cuff / tactical watch-bracer
        lArmB.addCylinder(0.002f, -0.458f, 0.098f, 0.039f * armSc, 0.039f * armSc, 0.064f, sec, segments = 12, rotX = -0.46f)
        addGlovedHand(lArmB, 0.008f, -0.512f, 0.126f, skin, gloveCol, trim, armSc, gripForward = hero.id == "bolt")

        val rArmB = GLMeshBuilder()
        rArmB.addLoftedSurface(
            listOf(
                LoftRing(0f, 0.02f, 0f, 0.056f * armSc, 0.056f * armSc, armSleeveCol),
                LoftRing(0.014f, -0.145f, 0.012f, 0.051f * armSc, 0.056f * armSc, armSleeveCol),
                LoftRing(0.018f, -0.235f, 0.038f, 0.044f * armSc, 0.047f * armSc, foreArmCol),
                LoftRing(0.016f, -0.255f, 0.064f, 0.040f * armSc, 0.042f * armSc, foreArmCol),
                LoftRing(0.008f, -0.262f, 0.175f, 0.044f * armSc, 0.043f * armSc, foreArmCol),
                LoftRing(-0.006f, -0.268f, 0.305f, 0.031f * armSc, 0.030f * armSc, foreArmCol),
            ),
            segments = 16,
        )
        rArmB.addCylinder(-0.002f, -0.266f, 0.258f, 0.039f * armSc, 0.039f * armSc, 0.064f, sec, segments = 12, rotX = halfPi)
        addGlovedHand(rArmB, -0.008f, -0.260f, 0.318f, skin, gloveCol, trim, armSc, gripForward = true)

        // Signature weapons locked cleanly onto the sculpted realistic right hand
        val wy = -0.252f
        val wz = 0.025f
        when (v.weaponStyle) {
            HeroWeaponStyle.RAIL_SNIPER, HeroWeaponStyle.STEALTH_SNIPER -> {
                val isLs = v.weaponStyle == HeroWeaponStyle.RAIL_SNIPER
                val gunBody = if (isLs) 0x202736L else 0x181B24L
                rArmB.addBox(-0.008f, wy + 0.010f, 0.44f + wz, 0.052f, 0.088f, 0.48f, gunBody)
                rArmB.addBox(-0.008f, wy - 0.010f, 0.23f + wz, 0.044f, 0.068f, 0.16f, if (isLs) white else steel)
                rArmB.addBox(-0.008f, wy + 0.020f, 0.48f + wz, 0.058f, 0.018f, 0.36f, trim, emissive = 0.72f)
                rArmB.addCylinder(-0.008f, wy + 0.030f, 0.90f + wz, 0.015f, 0.020f, 0.56f, steel, segments = 10, rotX = halfPi)
                rArmB.addCylinder(-0.008f, wy + 0.098f, 0.46f + wz, 0.026f, 0.030f, 0.28f, darkMetal, segments = 10, rotX = halfPi)
                rArmB.addSphere(-0.008f, wy + 0.098f, 0.605f + wz, 0.022f, 0.022f, 0.013f, glow, emissive = 1.0f)
                rArmB.addBox(-0.008f, wy - 0.072f, 0.41f + wz, 0.034f, 0.100f, 0.062f, darkMetal, rotX = 0.18f)
            }
            HeroWeaponStyle.ROTARY_CANNON -> {
                rArmB.addCylinder(-0.008f, wy - 0.028f, 0.46f + wz, 0.100f, 0.100f, 0.34f, steel, segments = 12, rotX = halfPi)
                for (k in 0 until 6) {
                    val ang = k * (PI.toFloat() / 3f)
                    rArmB.addCylinder(-0.008f + cos(ang) * 0.048f, wy - 0.028f + sin(ang) * 0.048f, 0.78f + wz, 0.014f, 0.014f, 0.46f, darkMetal, segments = 6, rotX = halfPi)
                }
                rArmB.addTorusRing(-0.008f, wy - 0.028f, 0.95f + wz, 0.068f, 0.013f, glow, majorSegs = 18, minorSegs = 5, emissive = 0.95f)
                rArmB.addCylinder(-0.090f, wy - 0.145f, 0.42f + wz, 0.068f, 0.068f, 0.16f, pri, segments = 10, rotX = halfPi)
            }
            HeroWeaponStyle.KATANA -> {
                rArmB.addCylinder(-0.008f, wy - 0.018f, 0.35f + wz, 0.020f, 0.020f, 0.22f, darkMetal, segments = 8, rotX = halfPi)
                rArmB.addCylinder(-0.008f, wy - 0.018f, 0.46f + wz, 0.056f, 0.056f, 0.016f, trim, segments = 12, emissive = 0.65f, rotX = halfPi)
                rArmB.addBox(-0.008f, wy + 0.125f, 0.78f + wz, 0.015f, 0.040f, 0.76f, glow, emissive = 0.96f, rotX = -0.28f)
            }
            HeroWeaponStyle.PLAGUE_LAUNCHER -> {
                rArmB.addBox(-0.008f, wy + 0.002f, 0.44f + wz, 0.060f, 0.088f, 0.34f, steel)
                rArmB.addCylinder(-0.008f, wy + 0.002f, 0.66f + wz, 0.046f, 0.038f, 0.14f, darkMetal, segments = 10, rotX = halfPi)
                rArmB.addSphere(-0.008f, wy + 0.002f, 0.71f + wz, 0.052f, 0.052f, 0.052f, glow, emissive = 0.96f)
            }
            HeroWeaponStyle.MED_BLASTER -> {
                rArmB.addBox(-0.008f, wy + 0.002f, 0.43f + wz, 0.054f, 0.082f, 0.34f, white)
                rArmB.addBox(-0.008f, wy + 0.056f, 0.46f + wz, 0.058f, 0.016f, 0.18f, sec)
                rArmB.addTorusRing(-0.008f, wy + 0.012f, 0.65f + wz, 0.044f, 0.012f, glow, majorSegs = 16, minorSegs = 5, emissive = 0.95f)
            }
            HeroWeaponStyle.VOLT_CANNON -> {
                rArmB.addBox(-0.008f, wy + 0.002f, 0.46f + wz, 0.084f, 0.108f, 0.44f, white)
                rArmB.addBox(-0.008f, wy + 0.022f, 0.56f + wz, 0.090f, 0.032f, 0.28f, glow, emissive = 0.95f)
                rArmB.addCylinder(-0.008f, wy + 0.012f, 0.76f + wz, 0.031f, 0.038f, 0.20f, steel, segments = 10, rotX = halfPi)
            }
            HeroWeaponStyle.PLASMA_PISTOL -> {
                rArmB.addBox(-0.008f, wy + 0.012f, 0.41f + wz, 0.048f, 0.078f, 0.26f, white)
                rArmB.addBox(-0.008f, wy + 0.058f, 0.42f + wz, 0.052f, 0.018f, 0.20f, acc, emissive = 0.9f)
                rArmB.addCylinder(-0.008f, wy + 0.020f, 0.58f + wz, 0.016f, 0.020f, 0.15f, glow, emissive = 0.9f, rotX = halfPi)
            }
            else -> {
                rArmB.addBox(-0.008f, wy + 0.010f, 0.44f + wz, 0.058f, 0.088f, 0.42f, steel)
                rArmB.addCylinder(-0.008f, wy + 0.030f, 0.74f + wz, 0.017f, 0.020f, 0.28f, darkMetal, segments = 8, rotX = halfPi)
                rArmB.addBox(-0.008f, wy + 0.074f, 0.44f + wz, 0.038f, 0.034f, 0.14f, darkMetal)
                rArmB.addBox(-0.008f, wy + 0.054f, 0.53f + wz, 0.062f, 0.016f, 0.16f, glow, emissive = 0.9f)
                rArmB.addBox(-0.008f, wy - 0.082f, 0.43f + wz, 0.034f, 0.105f, 0.058f, darkMetal, rotX = 0.22f)
            }
        }

        return HeroGLRig(
            body = bodyB.build(),
            head = headB.build(),
            leftLeg = buildLeg(),
            rightLeg = buildLeg(),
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
