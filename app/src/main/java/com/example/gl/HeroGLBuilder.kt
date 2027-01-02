package com.example.gl

import android.opengl.Matrix
import com.example.data.HeroBodyBuild
import com.example.data.HeroHeadgear
import com.example.data.HeroSpec
import com.example.data.HeroWeaponStyle
import kotlin.math.*

/**
 * Stylized-AAA athletic hero-shooter 3D character rig (~7.5-head natural proportions).
 * Origin sits cleanly on ground between feet (y = 0), crown ~y = 1.94m, facing +Z.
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
            gloss = 0.42f,
        )

        val isAirborne = worldY > 0.25f
        val isIdle = walkAmp < 0.22f && !isAirborne
        val isRunning = walkAmp > 0.65f && !isAirborne
        val strideFreq = if (isRunning) 9.8f else 7.4f
        val breath = sin(animTime * 2.15f) * 0.013f
        val bobWalk = if (isIdle || isAirborne) 0f else abs(sin(animTime * strideFreq)) * (if (isRunning) 0.068f else 0.042f) * walkAmp
        val stride = if (isAirborne) 20f else sin(animTime * strideFreq) * (if (isRunning) 38f else 26f) * walkAmp
        val sway = sin(animTime * 2.2f) * 2.4f
        val headLook = if (recoil > 0.12f) 0f else sin(animTime * 0.85f) * 6.5f
        val headTilt = sin(animTime * 0.55f) * 2.0f
        val torsoTwist = when {
            recoil > 0.12f -> -11f
            isIdle -> -6f + sin(animTime * 0.85f) * 2.2f
            else -> sin(animTime * strideFreq) * (if (isRunning) 9.0f else 6.0f) * walkAmp
        }
        val torsoLean = when {
            isAirborne -> 14f
            isRunning -> 12.5f
            isIdle -> 1.5f
            else -> 7.0f * walkAmp
        } - recoil * 6.5f

        Matrix.setIdentityM(tmpRoot, 0)
        Matrix.translateM(tmpRoot, 0, worldX, worldY + bobWalk, worldZ)
        Matrix.rotateM(tmpRoot, 0, yawDeg, 0f, 1f, 0f)
        Matrix.scaleM(tmpRoot, 0, scale, scale, scale)

        // Athletic Torso & Armored Jacket (semi-metallic PBR response)
        shader.setMaterial(
            flash = flash, tintR = tR, tintG = tG, tintB = tB, tintStrength = tStr, alpha = alpha,
            rimR = rimR, rimG = rimG, rimB = rimB, rimStrength = rimStrength,
            surfaceMode = 0f, gloss = 0.52f, metallic = 0.36f, roughness = 0.36f,
        )
        System.arraycopy(tmpRoot, 0, tmpPart, 0, 16)
        Matrix.translateM(tmpPart, 0, 0f, breath, 0f)
        Matrix.rotateM(tmpPart, 0, torsoTwist, 0f, 1f, 0f)
        Matrix.rotateM(tmpPart, 0, torsoLean, 1f, 0f, 0f)
        matMul(tmpMvp, vpMatrix, tmpPart)
        shader.setTransform(tmpMvp, tmpPart)
        body.draw(shader)

        // Sculpted Head & Face (softer matte-satin skin PBR)
        shader.setMaterial(
            flash = flash, tintR = tR, tintG = tG, tintB = tB, tintStrength = tStr, alpha = alpha,
            rimR = rimR, rimG = rimG, rimB = rimB, rimStrength = rimStrength * 0.85f,
            surfaceMode = 0f, gloss = 0.28f, metallic = 0.08f, roughness = 0.56f,
        )
        System.arraycopy(tmpRoot, 0, tmpPart, 0, 16)
        Matrix.translateM(tmpPart, 0, 0f, neckY + breath * 1.15f, if (isIdle) 0.01f else 0.03f)
        Matrix.rotateM(tmpPart, 0, headLook + (if (isIdle) 5f else 0f), 0f, 1f, 0f)
        Matrix.rotateM(tmpPart, 0, headTilt + recoil * 3.5f, 0f, 0f, 1f)
        matMul(tmpMvp, vpMatrix, tmpPart)
        shader.setTransform(tmpMvp, tmpPart)
        head.draw(shader)

        // Legs (tactical fabric + glossy armored knee pads/boots)
        shader.setMaterial(
            flash = flash, tintR = tR, tintG = tG, tintB = tB, tintStrength = tStr, alpha = alpha,
            rimR = rimR, rimG = rimG, rimB = rimB, rimStrength = rimStrength * 0.78f,
            surfaceMode = 0f, gloss = 0.36f, metallic = 0.16f, roughness = 0.52f,
        )
        System.arraycopy(tmpRoot, 0, tmpPart, 0, 16)
        Matrix.translateM(tmpPart, 0, -hipOffsetX, hipY, if (isIdle) 0.05f else 0f)
        Matrix.rotateM(tmpPart, 0, if (isIdle) -4f else stride, 1f, 0f, 0f)
        Matrix.rotateM(tmpPart, 0, if (isIdle) -7f else 0f, 0f, 1f, 0f)
        matMul(tmpMvp, vpMatrix, tmpPart)
        shader.setTransform(tmpMvp, tmpPart)
        leftLeg.draw(shader)

        System.arraycopy(tmpRoot, 0, tmpPart, 0, 16)
        Matrix.translateM(tmpPart, 0, hipOffsetX, hipY, if (isIdle) -0.04f else 0f)
        Matrix.rotateM(tmpPart, 0, if (isIdle) 3f else if (isAirborne) -14f else -stride, 1f, 0f, 0f)
        Matrix.rotateM(tmpPart, 0, if (isIdle) 6f else 0f, 0f, 1f, 0f)
        matMul(tmpMvp, vpMatrix, tmpPart)
        shader.setTransform(tmpMvp, tmpPart)
        rightLeg.draw(shader)

        // Left Arm (bent heroic posture / sprint counter-swing)
        System.arraycopy(tmpRoot, 0, tmpPart, 0, 16)
        Matrix.translateM(tmpPart, 0, -shoulderOffsetX, shoulderY + breath, 0.01f)
        Matrix.rotateM(tmpPart, 0, if (isAirborne) -24f else -stride * 0.62f + sway * 0.7f, 1f, 0f, 0f)
        Matrix.rotateM(tmpPart, 0, 7f, 0f, 0f, 1f)
        matMul(tmpMvp, vpMatrix, tmpPart)
        shader.setTransform(tmpMvp, tmpPart)
        leftArm.draw(shader)

        // Right Arm + Weapon (high-metallic specular PBR response + crisp kick)
        shader.setMaterial(
            flash = (flash + recoil * 0.22f).coerceIn(0f, 1f),
            tintR = tR, tintG = tG, tintB = tB, tintStrength = tStr, alpha = alpha,
            rimR = rimR, rimG = rimG, rimB = rimB, rimStrength = rimStrength * 1.15f,
            surfaceMode = 0f, gloss = 0.76f, metallic = 0.68f, roughness = 0.26f,
        )
        System.arraycopy(tmpRoot, 0, tmpPart, 0, 16)
        Matrix.translateM(tmpPart, 0, shoulderOffsetX, shoulderY + breath, -recoil * 0.11f)
        Matrix.rotateM(tmpPart, 0, -recoil * 11f + sway * 0.3f, 1f, 0f, 0f)
        Matrix.rotateM(tmpPart, 0, -4f, 0f, 0f, 1f)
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
     * Sleek sculpted fingerless tactical glove / hand — cohesive, proportional, zero stick fingers!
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
            // Fist wrapped around weapon grip
            b.addEllipsoid(wx, wy, wz + 0.018f * s, 0.036f * s, 0.034f * s, 0.044f * s, gloveCol, stacks = 6, slices = 10)
            b.addBox(wx, wy + 0.004f * s, wz + 0.045f * s, 0.060f * s, 0.044f * s, 0.022f * s, gloveCol)
            b.addBox(wx, wy + 0.015f * s, wz + 0.054f * s, 0.058f * s, 0.014f * s, 0.012f * s, trimCol)
            b.addEllipsoid(wx - 0.028f * s, wy + 0.020f * s, wz + 0.025f * s, 0.014f * s, 0.015f * s, 0.026f * s, skin, stacks = 5, slices = 8)
        } else {
            // Relaxed open palm / semi-curled tactical glove
            b.addEllipsoid(wx, wy - 0.025f * s, wz + 0.008f * s, 0.034f * s, 0.044f * s, 0.022f * s, gloveCol, stacks = 6, slices = 10)
            // Compact curled finger block (looks crisp from gameplay & lobby distance)
            b.addEllipsoid(wx, wy - 0.068f * s, wz + 0.020f * s, 0.031f * s, 0.032f * s, 0.018f * s, skin, stacks = 5, slices = 10, rotX = 0.25f)
            // Knuckle guard trim
            b.addBox(wx, wy - 0.038f * s, wz + 0.022f * s, 0.058f * s, 0.014f * s, 0.014f * s, trimCol)
            // Thumb
            b.addEllipsoid(wx + 0.030f * s, wy - 0.028f * s, wz + 0.020f * s, 0.013f * s, 0.026f * s, 0.014f * s, skin, stacks = 5, slices = 8, rotZ = -0.32f, rotX = 0.35f)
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

        // Grounded GTA VI athletic mass x FRAG Pro Shooter bold hero ratio (~6.2-head, compact height & thick solid build!)
        val hipY = if (isHeavy) 0.80f else if (isFem) 0.80f else 0.81f
        val shoulderY = if (isHeavy) hipY + 0.50f else if (isFem) hipY + 0.44f else hipY + 0.47f
        val neckY = shoulderY + if (isHeavy) 0.068f else 0.056f
        val hipX = if (isHeavy) 0.156f else if (isFem) 0.128f else 0.132f
        val shoulderX = if (isHeavy) 0.352f else if (isSlim) 0.232f else if (isFem) 0.244f else 0.288f

        val hipRx = if (isHeavy) 0.232f else if (isFem) 0.200f else 0.194f
        val hipRz = if (isHeavy) 0.168f else if (isFem) 0.142f else 0.138f
        val waistRx = if (isHeavy) 0.214f else if (isSlim) 0.132f else if (isFem) 0.144f else 0.172f
        val waistRz = if (isHeavy) 0.154f else if (isFem) 0.108f else 0.124f
        val chestRx = if (isHeavy) 0.308f else if (isSlim) 0.190f else if (isFem) 0.202f else 0.252f
        val chestRz = if (isHeavy) 0.198f else if (isFem) 0.142f else 0.164f

        // ============================================================
        // 1. THICK, SOLID V-TAPER TORSO & LAYERED JACKET/ARMOR
        // ============================================================
        val bodyB = GLMeshBuilder()
        bodyB.addLoftedSurface(
            listOf(
                LoftRing(0f, hipY - 0.08f, -0.004f, hipRx * 0.78f, hipRz * 0.82f, pants, zBiasFront = 0.90f, zBiasBack = 1.08f),
                LoftRing(0f, hipY + 0.01f, -0.008f, hipRx * 1.00f, hipRz * 1.04f, pants, zBiasFront = 0.94f, zBiasBack = 1.20f),
                LoftRing(0f, hipY + 0.09f, 0.002f, hipRx * 0.98f, hipRz * 1.00f, darkMetal, zBiasFront = 0.98f, zBiasBack = 1.04f, squareness = 0.24f),
                LoftRing(0f, hipY + 0.16f, 0.008f, waistRx * 1.02f, waistRz * 1.00f, pri, zBiasFront = 1.02f, zBiasBack = 0.96f, squareness = 0.20f),
                LoftRing(0f, hipY + 0.27f, 0.012f, (waistRx + chestRx) * 0.52f, (waistRz + chestRz) * 0.52f, pri, zBiasFront = 1.10f, zBiasBack = 1.00f, squareness = 0.24f),
                LoftRing(0f, shoulderY - 0.09f, 0.014f, chestRx * 1.00f, chestRz * 1.02f, pri, zBiasFront = 1.16f, zBiasBack = 1.02f, squareness = 0.30f),
                LoftRing(0f, shoulderY - 0.01f, 0.006f, chestRx * 1.04f, chestRz * 0.96f, sec, zBiasFront = 1.10f, zBiasBack = 1.02f, squareness = 0.28f),
                LoftRing(0f, neckY - 0.012f, 0.004f, 0.090f, 0.084f, sec, zBiasFront = 0.96f, zBiasBack = 0.96f),
            ),
            segments = 20,
        )

        // Bold anatomical chest/armor volume
        val pecSpread = chestRx * 0.39f
        val pecY = shoulderY - 0.105f
        val pecZ = chestRz * 0.66f
        if (isFem) {
            bodyB.addEllipsoid(-pecSpread, pecY - 0.01f, pecZ + 0.028f, chestRx * 0.41f, 0.078f, 0.084f, pri, stacks = 7, slices = 10)
            bodyB.addEllipsoid(pecSpread, pecY - 0.01f, pecZ + 0.028f, chestRx * 0.41f, 0.078f, 0.084f, pri, stacks = 7, slices = 10)
        } else {
            bodyB.addBox(-pecSpread, pecY + 0.01f, pecZ + 0.032f, chestRx * 0.74f, 0.138f, 0.072f, sec, rotY = -0.10f, rotX = 0.08f)
            bodyB.addBox(pecSpread, pecY + 0.01f, pecZ + 0.032f, chestRx * 0.74f, 0.138f, 0.072f, sec, rotY = 0.10f, rotX = 0.08f)
        }

        // Layered front jacket zipper / chest plate / tactical buckle
        bodyB.addBox(0f, hipY + 0.28f, chestRz * 1.02f, 0.030f, 0.30f, 0.026f, darkMetal)
        bodyB.addBox(0f, hipY + 0.09f, hipRz * 1.02f, 0.102f, 0.068f, 0.042f, trim, emissive = 0.25f)
        // Side utility pouches
        bodyB.addBox(-hipRx * 0.96f, hipY + 0.08f, 0.01f, 0.058f, 0.092f, 0.105f, darkMetal)
        bodyB.addBox(hipRx * 0.96f, hipY + 0.08f, 0.01f, 0.058f, 0.092f, 0.105f, darkMetal)
        // Glowing chest insignia core
        bodyB.addSphere(0f, shoulderY - 0.10f, chestRz * 1.11f, 0.034f, 0.034f, 0.016f, glow, stacks = 5, slices = 8, emissive = 0.95f)
        // Tactical diagonal chest strap
        bodyB.addTaperedLimb(-chestRx * 0.56f, shoulderY + 0.01f, 0.07f, chestRx * 0.44f, hipY + 0.12f, chestRz * 0.90f, 0.022f, 0.022f, darkMetal, segments = 6)

        // Chunky layered shoulder pauldrons / deltoid mass
        val dR = if (isHeavy) 0.132f else if (isFem) 0.082f else 0.102f
        bodyB.addEllipsoid(-shoulderX * 0.94f, shoulderY, 0f, dR * 1.18f, dR * 1.06f, dR * 1.04f, sec, stacks = 7, slices = 10)
        bodyB.addEllipsoid(shoulderX * 0.94f, shoulderY, 0f, dR * 1.18f, dR * 1.06f, dR * 1.04f, sec, stacks = 7, slices = 10)
        // Trim stripes along shoulder caps
        bodyB.addBox(-shoulderX * 0.98f, shoulderY + dR * 0.56f, 0f, dR * 1.30f, 0.026f, dR * 1.12f, trim, emissive = 0.35f, rotZ = 0.25f)
        bodyB.addBox(shoulderX * 0.98f, shoulderY + dR * 0.56f, 0f, dR * 1.30f, 0.026f, dR * 1.12f, trim, emissive = 0.35f, rotZ = -0.25f)

        // Standing collar / scarf base
        bodyB.addCylinder(0f, neckY - 0.015f, -0.008f, 0.108f, 0.128f, 0.072f, pri, segments = 14)

        // Signature Outfit & Back Gear per Hero (matching visual identity!)
        when (hero.id) {
            "longshot" -> {
                // Gold-trimmed cobalt trench coat & long split tails
                bodyB.addBox(0f, shoulderY - 0.19f, chestRz * 1.04f, 0.074f, 0.36f, 0.022f, white)
                bodyB.addBox(-0.046f, shoulderY - 0.19f, chestRz * 1.05f, 0.016f, 0.37f, 0.020f, trim)
                bodyB.addBox(0.046f, shoulderY - 0.19f, chestRz * 1.05f, 0.016f, 0.37f, 0.020f, trim)
                // High upturned trench collar
                bodyB.addBox(0f, neckY + 0.03f, -0.04f, 0.195f, 0.10f, 0.10f, pri)
                bodyB.addBox(0f, neckY + 0.072f, -0.04f, 0.205f, 0.024f, 0.106f, trim)
                // Flowing coat tail split left/right
                bodyB.addBox(-chestRx * 0.44f, hipY - 0.16f, -chestRz - 0.03f, chestRx * 0.78f, 0.54f, 0.028f, pri, rotX = 0.12f, rotZ = -0.04f)
                bodyB.addBox(chestRx * 0.44f, hipY - 0.16f, -chestRz - 0.03f, chestRx * 0.78f, 0.54f, 0.028f, pri, rotX = 0.12f, rotZ = 0.04f)
                bodyB.addBox(0f, hipY - 0.41f, -chestRz - 0.06f, chestRx * 1.66f, 0.042f, 0.034f, trim, rotX = 0.12f)
            }
            "drcrow" -> {
                // Dark plague coat tails + twin glowing toxic alchemy vials
                bodyB.addBox(0f, hipY - 0.15f, -chestRz - 0.04f, chestRx * 1.72f, 0.72f, 0.030f, pri, rotX = 0.14f)
                bodyB.addBox(0f, hipY - 0.49f, -chestRz - 0.09f, chestRx * 1.76f, 0.04f, 0.036f, trim, rotX = 0.14f)
                bodyB.addBox(0f, shoulderY - 0.14f, -chestRz - 0.06f, 0.22f, 0.22f, 0.09f, darkMetal)
                bodyB.addCapsule(-0.075f, shoulderY - 0.12f, -chestRz - 0.10f, 0.038f, 0.18f, glow, segments = 8, emissive = 0.95f)
                bodyB.addCapsule(0.075f, shoulderY - 0.12f, -chestRz - 0.10f, 0.038f, 0.18f, glow, segments = 8, emissive = 0.95f)
            }
            "andrometa" -> {
                // Sleek pearl-white cyber wings & jet thruster pack
                bodyB.addBox(0f, shoulderY - 0.12f, -chestRz - 0.055f, 0.16f, 0.20f, 0.08f, sec)
                bodyB.addBox(-0.30f, shoulderY - 0.06f, -chestRz - 0.08f, 0.40f, 0.12f, 0.022f, acc, emissive = 0.82f, rotZ = 0.34f)
                bodyB.addBox(0.30f, shoulderY - 0.06f, -chestRz - 0.08f, 0.40f, 0.12f, 0.022f, acc, emissive = 0.82f, rotZ = -0.34f)
                bodyB.addBox(-0.24f, shoulderY - 0.16f, -chestRz - 0.09f, 0.28f, 0.07f, 0.020f, glow, emissive = 0.92f, rotZ = 0.22f)
                bodyB.addBox(0.24f, shoulderY - 0.16f, -chestRz - 0.09f, 0.28f, 0.07f, 0.020f, glow, emissive = 0.92f, rotZ = -0.22f)
            }
            "ronin" -> {
                // Layered crimson samurai armor plates + diagonal katana scabbard + gold sash
                bodyB.addBox(-0.18f, hipY + 0.01f, 0f, 0.08f, 0.16f, 0.18f, pri, rotZ = 0.18f)
                bodyB.addBox(0.18f, hipY + 0.01f, 0f, 0.08f, 0.16f, 0.18f, pri, rotZ = -0.18f)
                bodyB.addCylinder(0f, neckY - 0.02f, 0f, 0.125f, 0.135f, 0.085f, pri, segments = 14) // red scarf
                bodyB.addBox(-0.08f, hipY - 0.06f, -chestRz - 0.09f, 0.09f, 0.28f, 0.025f, pri, rotX = 0.22f, rotZ = -0.18f)
                // Back katana sheath
                bodyB.addCylinder(0f, shoulderY - 0.14f, -chestRz - 0.065f, 0.022f, 0.020f, 0.88f, darkMetal, segments = 8, rotZ = 0.56f)
                bodyB.addCylinder(-0.20f, shoulderY + 0.19f, -chestRz - 0.065f, 0.032f, 0.032f, 0.06f, trim, emissive = 0.5f, rotZ = 0.56f)
            }
            "ranger" -> {
                // Street-tactical yellow cropped jacket with lapels & black turtleneck
                bodyB.addBox(0f, shoulderY - 0.18f, chestRz * 1.01f, 0.095f, 0.36f, 0.024f, sec) // turtleneck visible
                bodyB.addSphere(0f, shoulderY - 0.07f, chestRz * 1.12f, 0.026f, 0.032f, 0.014f, glow, emissive = 0.95f) // cyan pendant
                bodyB.addBox(-0.09f, shoulderY - 0.05f, chestRz * 1.05f, 0.05f, 0.15f, 0.022f, pri, rotZ = -0.25f)
                bodyB.addBox(0.09f, shoulderY - 0.05f, chestRz * 1.05f, 0.05f, 0.15f, 0.022f, pri, rotZ = 0.25f)
                bodyB.addBox(0f, shoulderY - 0.14f, -chestRz - 0.06f, 0.20f, 0.24f, 0.09f, sec)
            }
            "titan" -> {
                // Massive ribbed crimson siege armor + heavy exo reactor pack
                bodyB.addBox(0f, shoulderY - 0.12f, chestRz * 1.08f, 0.36f, 0.22f, 0.08f, pri)
                bodyB.addBox(0f, shoulderY - 0.12f, chestRz * 1.15f, 0.14f, 0.10f, 0.03f, glow, emissive = 0.95f)
                bodyB.addBox(0f, shoulderY - 0.10f, -chestRz - 0.13f, 0.36f, 0.38f, 0.18f, sec)
                bodyB.addCylinder(-0.11f, shoulderY + 0.09f, -chestRz - 0.16f, 0.052f, 0.062f, 0.18f, steel, segments = 8)
                bodyB.addCylinder(0.11f, shoulderY + 0.09f, -chestRz - 0.16f, 0.052f, 0.062f, 0.18f, steel, segments = 8)
                bodyB.addSphere(-0.11f, shoulderY + 0.19f, -chestRz - 0.16f, 0.040f, 0.040f, 0.040f, glow, emissive = 0.95f)
                bodyB.addSphere(0.11f, shoulderY + 0.19f, -chestRz - 0.16f, 0.040f, 0.040f, 0.040f, glow, emissive = 0.95f)
            }
            "vex" -> {
                // Matte-black cyber stealth plates with glowing violet & orange circuit strips
                bodyB.addBox(0f, shoulderY - 0.10f, -chestRz - 0.06f, 0.16f, 0.24f, 0.07f, sec)
                bodyB.addBox(-0.08f, shoulderY - 0.15f, chestRz * 1.03f, 0.02f, 0.28f, 0.018f, glow, emissive = 0.9f, rotZ = 0.25f)
                bodyB.addBox(0.08f, shoulderY - 0.15f, chestRz * 1.03f, 0.02f, 0.28f, 0.018f, trim, emissive = 0.9f, rotZ = -0.25f)
            }
            "luna" -> {
                // Sleek white-and-teal medic suit + floating cryo-cross halo pack
                bodyB.addBox(0f, shoulderY - 0.12f, -chestRz - 0.07f, 0.19f, 0.22f, 0.08f, white)
                bodyB.addTorusRing(0f, shoulderY - 0.02f, -chestRz - 0.13f, 0.17f, 0.018f, glow, majorSegs = 20, minorSegs = 5, emissive = 0.95f)
                bodyB.addBox(0f, shoulderY - 0.12f, -chestRz - 0.12f, 0.04f, 0.12f, 0.02f, glow, emissive = 0.95f)
                bodyB.addBox(0f, shoulderY - 0.12f, -chestRz - 0.12f, 0.12f, 0.04f, 0.02f, glow, emissive = 0.95f)
            }
            "bolt" -> {
                // White-and-blue winged coat with gold lining & glowing shoulder energy fins
                bodyB.addBox(-0.14f, shoulderY - 0.04f, -chestRz - 0.07f, 0.036f, 0.36f, 0.12f, glow, emissive = 0.85f, rotX = -0.40f, rotZ = -0.18f)
                bodyB.addBox(0.14f, shoulderY - 0.04f, -chestRz - 0.07f, 0.036f, 0.36f, 0.12f, glow, emissive = 0.85f, rotX = -0.40f, rotZ = 0.18f)
                bodyB.addBox(-chestRx * 0.42f, hipY - 0.14f, -chestRz - 0.03f, chestRx * 0.72f, 0.44f, 0.024f, sec, rotX = 0.15f)
                bodyB.addBox(chestRx * 0.42f, hipY - 0.14f, -chestRz - 0.03f, chestRx * 0.72f, 0.44f, 0.024f, sec, rotX = 0.15f)
            }
            "drake" -> {
                // Shadow-tech engineer twin turret pylons & glowing violet triangle core
                bodyB.addCylinder(-0.13f, shoulderY + 0.02f, -chestRz - 0.08f, 0.038f, 0.052f, 0.24f, steel, segments = 8)
                bodyB.addCylinder(0.13f, shoulderY + 0.02f, -chestRz - 0.08f, 0.038f, 0.052f, 0.24f, steel, segments = 8)
                bodyB.addSphere(-0.13f, shoulderY + 0.16f, -chestRz - 0.08f, 0.036f, 0.036f, 0.036f, glow, emissive = 0.95f)
                bodyB.addSphere(0.13f, shoulderY + 0.16f, -chestRz - 0.08f, 0.036f, 0.036f, 0.036f, glow, emissive = 0.95f)
                bodyB.addBox(0f, shoulderY - 0.12f, chestRz * 1.07f, 0.09f, 0.08f, 0.024f, glow, emissive = 0.95f, rotZ = 0.785f)
            }
        }

        // ============================================================
        // 2. CLEAN SCULPTED HUMAN HEAD, FACE & SIGNATURE HEADGEAR
        // ============================================================
        val headB = GLMeshBuilder()
        val hrX = if (isHeavy) 0.120f else if (isFem) 0.106f else 0.114f
        val hrY = if (isHeavy) 0.132f else if (isFem) 0.124f else 0.128f
        val hrZ = if (isHeavy) 0.124f else if (isFem) 0.114f else 0.120f

        // Thick sturdy neck column
        headB.addCylinder(0f, 0.028f, -0.004f, 0.068f, 0.078f, 0.088f, if (v.hasMask) darkMetal else skinShade, segments = 12)
        // Natural cranium sphere/ellipsoid (clean heroic head proportions, never egg-stretched!)
        val faceY = 0.168f
        headB.addEllipsoid(0f, faceY + 0.015f, -0.008f, hrX, hrY, hrZ, if (v.hasMask) darkMetal else skin, stacks = 10, slices = 16)
        // Sculpted jawline & chin tapering cleanly forward
        headB.addEllipsoid(0f, faceY - 0.048f, 0.016f, hrX * 0.72f, 0.058f, hrZ * 0.76f, if (v.hasMask) darkMetal else skin, stacks = 7, slices = 12)
        // Subtle nose bridge & ears (when unmasked)
        if (!v.hasMask) {
            headB.addEllipsoid(0f, faceY - 0.006f, hrZ * 0.96f, 0.013f, 0.022f, 0.020f, skinShade, stacks = 5, slices = 8)
            headB.addEllipsoid(0f, faceY - 0.052f, hrZ * 0.78f, 0.026f, 0.008f, 0.012f, lip, stacks = 5, slices = 8)
            for (s in listOf(-1f, 1f)) {
                val earLen = if (v.headgear == HeroHeadgear.ELF_HIGH_BUN) 0.048f else 0.020f
                headB.addEllipsoid(s * (hrX * 0.96f), faceY, -0.010f, earLen, 0.024f, 0.016f, skin, stacks = 5, slices = 8, rotZ = s * 0.25f)
                // Clean expressive eyes + brows
                val ex = s * 0.033f
                val ey = faceY + 0.022f
                headB.addBox(ex, ey + 0.024f, hrZ * 0.88f, 0.034f, 0.009f, 0.012f, hair, rotZ = s * -0.08f)
                headB.addEllipsoid(ex, ey, hrZ * 0.84f, 0.016f, 0.010f, 0.010f, white, stacks = 5, slices = 8)
                headB.addSphere(ex, ey, hrZ * 0.91f, 0.0078f, 0.0078f, 0.005f, iris, stacks = 4, slices = 6, emissive = if (isHeavy) 0.85f else 0.2f)
                headB.addSphere(ex, ey, hrZ * 0.94f, 0.0038f, 0.0038f, 0.003f, 0x090D16L, stacks = 3, slices = 5)
            }
        }

        // Hair cap & distinctive headgear matching HeroVisualConfig.headgear
        when (v.headgear) {
            HeroHeadgear.LONGSHOT_GOGGLES -> {
                // Slicked silver hair locks + glowing cyan tactical goggles
                headB.addEllipsoid(0f, faceY + 0.064f, -0.018f, hrX * 1.08f, 0.072f, hrZ * 1.12f, hair, stacks = 8, slices = 14)
                for (k in -2..2) {
                    headB.addBox(k * 0.028f, faceY + 0.095f, -0.02f - abs(k) * 0.01f, 0.028f, 0.038f, 0.145f, if (k % 2 == 0) hairHi else hair, rotX = -0.18f)
                }
                headB.addBox(0f, faceY + 0.026f, hrZ * 0.72f, hrX * 2.10f, 0.052f, 0.050f, darkMetal)
                headB.addBox(-0.042f, faceY + 0.026f, hrZ * 0.95f, 0.066f, 0.034f, 0.016f, glow, emissive = 0.95f)
                headB.addBox(0.042f, faceY + 0.026f, hrZ * 0.95f, 0.066f, 0.034f, 0.016f, glow, emissive = 0.95f)
            }
            HeroHeadgear.PLAGUE_HAT -> {
                // Wide-brimmed plague hat + bone-white beak mask + glowing violet lenses
                headB.addCylinder(0f, faceY + 0.088f, -0.005f, 0.21f, 0.23f, 0.022f, darkMetal, segments = 16)
                headB.addCylinder(0f, faceY + 0.155f, -0.005f, 0.088f, 0.105f, 0.125f, darkMetal, segments = 14)
                headB.addTorusRing(0f, faceY + 0.105f, -0.005f, 0.108f, 0.012f, trim, majorSegs = 20, minorSegs = 5, emissive = 0.65f)
                headB.addCylinder(0f, faceY - 0.015f, hrZ + 0.038f, 0.008f, 0.046f, 0.135f, white, segments = 10, rotX = halfPi + 0.18f)
                headB.addSphere(-0.036f, faceY + 0.026f, hrZ * 0.90f, 0.018f, 0.018f, 0.014f, glow, emissive = 0.98f)
                headB.addSphere(0.036f, faceY + 0.026f, hrZ * 0.90f, 0.018f, 0.018f, 0.014f, glow, emissive = 0.98f)
            }
            HeroHeadgear.SHORT_BOB_PINK -> {
                // Sleek pearl-white short bob + hot-pink cyber streak + starlight visor clip
                headB.addEllipsoid(0f, faceY + 0.062f, -0.018f, hrX * 1.12f, 0.078f, hrZ * 1.14f, hair, stacks = 8, slices = 14)
                headB.addEllipsoid(-hrX * 0.88f, faceY - 0.01f, -0.01f, 0.036f, 0.105f, 0.072f, hair, stacks = 6, slices = 10, rotZ = -0.10f)
                headB.addEllipsoid(hrX * 0.88f, faceY - 0.01f, -0.01f, 0.036f, 0.105f, 0.072f, hairHi, stacks = 6, slices = 10, rotZ = 0.10f)
                headB.addBox(0f, faceY + 0.062f, -hrZ * 0.92f, hrX * 1.65f, 0.13f, 0.055f, hair)
                headB.addBox(0.046f, faceY + 0.058f, hrZ * 0.84f, 0.038f, 0.016f, 0.022f, glow, emissive = 0.95f)
            }
            HeroHeadgear.KASA_HAT_ONI -> {
                // Wide conical gold-rimmed samurai kasa hat + golden oni mask + glowing eyes
                headB.addCylinder(0f, faceY + 0.125f, 0f, 0.038f, 0.255f, 0.115f, pri, segments = 18)
                headB.addTorusRing(0f, faceY + 0.072f, 0f, 0.252f, 0.014f, trim, majorSegs = 22, minorSegs = 5, emissive = 0.65f)
                headB.addBox(0f, faceY - 0.025f, hrZ * 0.82f, hrX * 1.48f, 0.088f, 0.045f, trim, emissive = 0.35f) // oni mask
                headB.addBox(-0.036f, faceY + 0.022f, hrZ * 0.94f, 0.038f, 0.014f, 0.016f, glow, emissive = 0.98f)
                headB.addBox(0.036f, faceY + 0.022f, hrZ * 0.94f, 0.038f, 0.014f, 0.016f, glow, emissive = 0.98f)
                // Oni gold horns
                headB.addCylinder(-0.065f, faceY + 0.095f, hrZ * 0.72f, 0.006f, 0.020f, 0.12f, trim, emissive = 0.55f, rotZ = 0.45f)
                headB.addCylinder(0.065f, faceY + 0.095f, hrZ * 0.72f, 0.006f, 0.020f, 0.12f, trim, emissive = 0.55f, rotZ = -0.45f)
            }
            HeroHeadgear.DREADS_SHADES -> {
                // Swept dreadlocks + bold amber sunglasses
                headB.addEllipsoid(0f, faceY + 0.062f, -0.020f, hrX * 1.06f, 0.068f, hrZ * 1.08f, hair, stacks = 7, slices = 12)
                for (k in -2..2) {
                    headB.addTaperedLimb(k * 0.032f, faceY + 0.088f, 0.01f, k * 0.042f, faceY - 0.035f, -0.098f, 0.019f, 0.012f, if (k == 0) hairHi else hair, segments = 6)
                }
                headB.addBox(0f, faceY + 0.022f, hrZ * 0.92f, hrX * 1.72f, 0.036f, 0.028f, 0xF59E0BL, emissive = 0.45f)
                headB.addBox(-hrX * 0.88f, faceY + 0.022f, 0.02f, 0.016f, 0.016f, 0.13f, darkMetal)
                headB.addBox(hrX * 0.88f, faceY + 0.022f, 0.02f, 0.016f, 0.016f, 0.13f, darkMetal)
            }
            HeroHeadgear.CYBORG_MOHAWK -> {
                // Bold cybernetic mohawk ridge + armored jaw plating
                headB.addBox(0f, faceY + 0.115f, -0.015f, 0.048f, 0.088f, 0.21f, hair)
                headB.addBox(0f, faceY + 0.155f, -0.015f, 0.022f, 0.028f, 0.18f, glow, emissive = 0.92f)
                headB.addBox(0f, faceY - 0.055f, hrZ * 0.72f, hrX * 1.38f, 0.056f, 0.068f, steel)
            }
            HeroHeadgear.ELF_HIGH_BUN -> {
                // Ice-silver sleek hair + high bun + floating violet cyber halo
                headB.addEllipsoid(0f, faceY + 0.060f, -0.015f, hrX * 1.06f, 0.068f, hrZ * 1.08f, hair, stacks = 7, slices = 12)
                headB.addSphere(0f, faceY + 0.135f, -0.068f, 0.060f, 0.056f, 0.056f, hairHi, stacks = 7, slices = 10)
                headB.addTorusRing(0f, faceY + 0.195f, -0.01f, 0.135f, 0.010f, glow, majorSegs = 22, minorSegs = 5, emissive = 0.95f)
                // Glowing facial circuit lines
                headB.addBox(-0.048f, faceY - 0.004f, hrZ * 0.85f, 0.024f, 0.007f, 0.008f, trim, emissive = 0.92f)
                headB.addBox(0.048f, faceY - 0.004f, hrZ * 0.85f, 0.024f, 0.007f, 0.008f, trim, emissive = 0.92f)
            }
            HeroHeadgear.MEDIC_HEADSET -> {
                // White-silver hair + white-framed optics + cyan comms headset
                headB.addEllipsoid(0f, faceY + 0.060f, -0.018f, hrX * 1.08f, 0.072f, hrZ * 1.12f, hair, stacks = 7, slices = 12)
                headB.addTorusRing(0f, faceY + 0.075f, 0f, hrX * 1.14f, 0.014f, white, majorSegs = 18, minorSegs = 5, emissive = 0.1f)
                headB.addCylinder(-hrX * 1.08f, faceY + 0.01f, -0.01f, 0.036f, 0.036f, 0.028f, white, segments = 10, rotZ = halfPi)
                headB.addCylinder(hrX * 1.08f, faceY + 0.01f, -0.01f, 0.036f, 0.036f, 0.028f, white, segments = 10, rotZ = halfPi)
                headB.addSphere(-hrX * 1.14f, faceY + 0.01f, -0.01f, 0.022f, 0.022f, 0.016f, glow, emissive = 0.95f)
                headB.addSphere(hrX * 1.14f, faceY + 0.01f, -0.01f, 0.022f, 0.022f, 0.016f, glow, emissive = 0.95f)
                headB.addBox(0f, faceY + 0.024f, hrZ * 0.90f, hrX * 1.74f, 0.030f, 0.018f, glow, emissive = 0.72f)
            }
            HeroHeadgear.SPIKY_WING_ANIME -> {
                // Electric-blue dynamic spiky anime hair
                headB.addEllipsoid(0f, faceY + 0.058f, -0.016f, hrX * 1.08f, 0.070f, hrZ * 1.08f, hair, stacks = 7, slices = 12)
                for (k in -2..2) {
                    headB.addCylinder(k * 0.030f, faceY + 0.128f, 0.02f - abs(k) * 0.016f, 0.006f, 0.026f, 0.098f, if (k % 2 == 0) hair else hairHi, segments = 6, rotX = -0.35f, rotZ = -k * 0.18f)
                }
                headB.addCylinder(0f, faceY + 0.105f, -0.09f, 0.008f, 0.030f, 0.105f, hairHi, segments = 6, rotX = -1.05f)
            }
            HeroHeadgear.SHADOW_HOOD -> {
                // Deep sculpted assassin/engineer hood with glowing purple trim & slit eyes
                headB.addEllipsoid(0f, faceY + 0.045f, -0.028f, hrX * 1.28f, hrY * 1.26f, hrZ * 1.32f, pri, stacks = 9, slices = 14)
                headB.addTorusRing(0f, faceY + 0.03f, 0.068f, hrX * 1.02f, 0.014f, trim, majorSegs = 18, minorSegs = 5, emissive = 0.85f)
                headB.addBox(-0.036f, faceY + 0.020f, hrZ * 0.94f, 0.040f, 0.013f, 0.016f, glow, emissive = 1.0f)
                headB.addBox(0.036f, faceY + 0.020f, hrZ * 0.94f, 0.040f, 0.013f, 0.016f, glow, emissive = 1.0f)
            }
        }

        // ============================================================
        // 3. THICK ATHLETIC LEGS + KNEE PADS + CHUNKY SNEAKERS/BOOTS
        // ============================================================
        fun buildLeg(): GLMesh {
            val lb = GLMeshBuilder()
            val sc = if (isHeavy) 1.48f else if (isSlim) 1.12f else if (isFem) 1.18f else 1.28f
            lb.addLoftedSurface(
                listOf(
                    LoftRing(0f, -hipY + 0.09f, -0.006f, 0.054f * sc, 0.058f * sc, boot),
                    LoftRing(0f, -hipY + 0.21f, -0.012f, 0.064f * sc, 0.070f * sc, pants),
                    LoftRing(0f, -hipY + 0.34f, -0.016f, 0.078f * sc, 0.088f * sc, pants, zBiasFront = 0.90f, zBiasBack = 1.18f),
                    LoftRing(0f, -hipY + 0.45f, 0.008f, 0.072f * sc, 0.074f * sc, pants, zBiasFront = 1.12f, zBiasBack = 0.94f),
                    LoftRing(0f, -hipY + 0.59f, 0.006f, 0.090f * sc, 0.094f * sc, pants, zBiasFront = 1.10f, zBiasBack = 1.06f),
                    LoftRing(0f, -0.12f, 0.004f, 0.104f * sc, 0.108f * sc, pants, zBiasFront = 1.08f, zBiasBack = 1.10f),
                    LoftRing(0f, 0.02f, 0f, 0.098f * sc, 0.100f * sc, pants),
                ),
                segments = 16,
            )
            // Chunky tactical knee guard + glowing trim strip
            lb.addEllipsoid(0f, -hipY + 0.44f, 0.074f * sc, 0.060f * sc, 0.058f, 0.036f, sec, stacks = 5, slices = 8)
            lb.addBox(0f, -hipY + 0.44f, 0.104f * sc, 0.072f * sc, 0.018f, 0.014f, trim, emissive = 0.55f)
            // Bold grounded sneaker / combat boot with chunky sole
            lb.addEllipsoid(0f, -hipY + 0.065f, 0.048f, 0.070f * sc, 0.058f, 0.148f, boot, stacks = 6, slices = 10)
            lb.addBox(0f, -hipY + 0.022f, 0.054f, 0.136f * sc, 0.044f, 0.278f, darkMetal)
            lb.addBox(0f, -hipY + 0.044f, 0.058f, 0.140f * sc, 0.014f, 0.268f, trim, emissive = 0.35f)
            return lb.build()
        }

        // ============================================================
        // 4. MUSCULAR ARMS + GLOVED HANDS + DETAILED MULTI-PART WEAPONS
        // ============================================================
        val armSc = if (isHeavy) 1.54f else if (isSlim) 1.08f else if (isFem) 1.14f else 1.28f
        val armSleeveCol = if (isHeavy) skin else pri
        val foreArmCol = if (v.hasMask) sec else skin

        val lArmB = GLMeshBuilder()
        lArmB.addLoftedSurface(
            listOf(
                LoftRing(0f, 0.02f, 0f, 0.066f * armSc, 0.066f * armSc, armSleeveCol),
                LoftRing(-0.016f, -0.14f, 0.008f, 0.062f * armSc, 0.066f * armSc, armSleeveCol),
                LoftRing(-0.026f, -0.24f, 0.022f, 0.052f * armSc, 0.054f * armSc, foreArmCol),
                LoftRing(-0.012f, -0.32f, 0.064f, 0.056f * armSc, 0.056f * armSc, foreArmCol),
                LoftRing(0.006f, -0.43f, 0.122f, 0.040f * armSc, 0.038f * armSc, foreArmCol),
            ),
            segments = 14,
        )
        // Forearm cuff / tactical bracer
        lArmB.addCylinder(0.002f, -0.39f, 0.10f, 0.048f * armSc, 0.048f * armSc, 0.072f, sec, segments = 10, rotX = -0.46f)
        addGlovedHand(lArmB, 0.008f, -0.435f, 0.128f, skin, gloveCol, trim, armSc, gripForward = hero.id == "bolt")

        val rArmB = GLMeshBuilder()
        rArmB.addLoftedSurface(
            listOf(
                LoftRing(0f, 0.02f, 0f, 0.066f * armSc, 0.066f * armSc, armSleeveCol),
                LoftRing(0.018f, -0.14f, 0.016f, 0.062f * armSc, 0.066f * armSc, armSleeveCol),
                LoftRing(0.020f, -0.21f, 0.054f, 0.052f * armSc, 0.054f * armSc, foreArmCol),
                LoftRing(0.008f, -0.22f, 0.165f, 0.056f * armSc, 0.054f * armSc, foreArmCol),
                LoftRing(-0.006f, -0.225f, 0.28f, 0.040f * armSc, 0.038f * armSc, foreArmCol),
            ),
            segments = 14,
        )
        rArmB.addCylinder(-0.002f, -0.222f, 0.235f, 0.048f * armSc, 0.048f * armSc, 0.072f, sec, segments = 10, rotX = halfPi)
        addGlovedHand(rArmB, -0.008f, -0.218f, 0.295f, skin, gloveCol, trim, armSc, gripForward = true)

        // Detailed multi-part signature weapon
        when (v.weaponStyle) {
            HeroWeaponStyle.RAIL_SNIPER, HeroWeaponStyle.STEALTH_SNIPER -> {
                val isLs = v.weaponStyle == HeroWeaponStyle.RAIL_SNIPER
                val gunBody = if (isLs) 0x202736L else 0x181B24L
                rArmB.addBox(-0.008f, -0.20f, 0.44f, 0.056f, 0.096f, 0.48f, gunBody)
                rArmB.addBox(-0.008f, -0.22f, 0.23f, 0.046f, 0.072f, 0.16f, if (isLs) white else steel)
                rArmB.addBox(-0.008f, -0.19f, 0.48f, 0.064f, 0.020f, 0.36f, trim, emissive = 0.72f)
                rArmB.addCylinder(-0.008f, -0.18f, 0.90f, 0.016f, 0.022f, 0.56f, steel, segments = 10, rotX = halfPi)
                rArmB.addCylinder(-0.008f, -0.11f, 0.46f, 0.028f, 0.032f, 0.28f, darkMetal, segments = 10, rotX = halfPi)
                rArmB.addSphere(-0.008f, -0.11f, 0.605f, 0.024f, 0.024f, 0.014f, glow, emissive = 1.0f)
                rArmB.addBox(-0.008f, -0.285f, 0.41f, 0.038f, 0.105f, 0.068f, darkMetal, rotX = 0.18f)
            }
            HeroWeaponStyle.ROTARY_CANNON -> {
                rArmB.addCylinder(-0.008f, -0.24f, 0.46f, 0.108f, 0.108f, 0.34f, steel, segments = 12, rotX = halfPi)
                for (k in 0 until 6) {
                    val ang = k * (PI.toFloat() / 3f)
                    rArmB.addCylinder(-0.008f + cos(ang) * 0.052f, -0.24f + sin(ang) * 0.052f, 0.78f, 0.015f, 0.015f, 0.46f, darkMetal, segments = 6, rotX = halfPi)
                }
                rArmB.addTorusRing(-0.008f, -0.24f, 0.95f, 0.074f, 0.014f, glow, majorSegs = 18, minorSegs = 5, emissive = 0.95f)
                rArmB.addCylinder(-0.095f, -0.36f, 0.42f, 0.074f, 0.074f, 0.17f, pri, segments = 10, rotX = halfPi)
            }
            HeroWeaponStyle.KATANA -> {
                rArmB.addCylinder(-0.008f, -0.23f, 0.35f, 0.022f, 0.022f, 0.22f, darkMetal, segments = 8, rotX = halfPi)
                rArmB.addCylinder(-0.008f, -0.23f, 0.46f, 0.060f, 0.060f, 0.018f, trim, segments = 12, emissive = 0.65f, rotX = halfPi)
                rArmB.addBox(-0.008f, -0.09f, 0.78f, 0.016f, 0.044f, 0.74f, glow, emissive = 0.96f, rotX = -0.28f)
            }
            HeroWeaponStyle.PLAGUE_LAUNCHER -> {
                rArmB.addBox(-0.008f, -0.21f, 0.44f, 0.066f, 0.094f, 0.34f, steel)
                rArmB.addCylinder(-0.008f, -0.21f, 0.66f, 0.050f, 0.042f, 0.14f, darkMetal, segments = 10, rotX = halfPi)
                rArmB.addSphere(-0.008f, -0.21f, 0.71f, 0.056f, 0.056f, 0.056f, glow, emissive = 0.96f)
            }
            HeroWeaponStyle.MED_BLASTER -> {
                rArmB.addBox(-0.008f, -0.21f, 0.43f, 0.058f, 0.088f, 0.34f, white)
                rArmB.addBox(-0.008f, -0.155f, 0.46f, 0.062f, 0.018f, 0.18f, sec)
                rArmB.addTorusRing(-0.008f, -0.20f, 0.65f, 0.048f, 0.013f, glow, majorSegs = 16, minorSegs = 5, emissive = 0.95f)
            }
            HeroWeaponStyle.VOLT_CANNON -> {
                rArmB.addBox(-0.008f, -0.21f, 0.46f, 0.092f, 0.118f, 0.44f, white)
                rArmB.addBox(-0.008f, -0.19f, 0.56f, 0.098f, 0.036f, 0.28f, glow, emissive = 0.95f)
                rArmB.addCylinder(-0.008f, -0.20f, 0.76f, 0.034f, 0.042f, 0.20f, steel, segments = 10, rotX = halfPi)
            }
            HeroWeaponStyle.PLASMA_PISTOL -> {
                rArmB.addBox(-0.008f, -0.20f, 0.41f, 0.052f, 0.086f, 0.28f, white)
                rArmB.addBox(-0.008f, -0.15f, 0.42f, 0.056f, 0.020f, 0.22f, acc, emissive = 0.9f)
                rArmB.addCylinder(-0.008f, -0.19f, 0.58f, 0.018f, 0.022f, 0.16f, glow, emissive = 0.9f, rotX = halfPi)
            }
            else -> {
                // Assault rifle / Tech carbine
                rArmB.addBox(-0.008f, -0.20f, 0.44f, 0.062f, 0.094f, 0.42f, steel)
                rArmB.addCylinder(-0.008f, -0.18f, 0.74f, 0.018f, 0.022f, 0.28f, darkMetal, segments = 8, rotX = halfPi)
                rArmB.addBox(-0.008f, -0.135f, 0.44f, 0.040f, 0.036f, 0.14f, darkMetal)
                rArmB.addBox(-0.008f, -0.155f, 0.53f, 0.068f, 0.018f, 0.16f, glow, emissive = 0.9f)
                rArmB.addBox(-0.008f, -0.295f, 0.43f, 0.038f, 0.110f, 0.062f, darkMetal, rotX = 0.22f)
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
