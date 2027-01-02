package com.fraggo.nativegame.character

import com.badlogic.gdx.graphics.Color
import com.badlogic.gdx.graphics.VertexAttributes.Usage
import com.badlogic.gdx.graphics.g3d.Material
import com.badlogic.gdx.graphics.g3d.Model
import com.badlogic.gdx.graphics.g3d.ModelBatch
import com.badlogic.gdx.graphics.g3d.ModelInstance
import com.badlogic.gdx.graphics.g3d.attributes.ColorAttribute
import com.badlogic.gdx.graphics.g3d.attributes.FloatAttribute
import com.badlogic.gdx.graphics.g3d.utils.ModelBuilder
import com.badlogic.gdx.math.Matrix4
import com.badlogic.gdx.math.Vector3
import com.badlogic.gdx.utils.Disposable
import kotlin.math.abs
import kotlin.math.sin

enum class AnimState {
    IDLE, WALK, RUN, JUMP, FALL, SHOOT, RELOAD, ABILITY, DEATH
}

/**
 * Contract allowing a future artist-authored rigged glTF/GLB PBR model loader
 * (`gdx-gltf`) to drop straight into all callers without touching controller, AI,
 * or combat simulation code.
 */
interface CharacterVisual : Disposable {
    fun updatePose(
        position: Vector3,
        yawDeg: Float,
        speedRatio: Float,
        grounded: Boolean,
        velY: Float,
        shootFlash: Float,
        reloading: Boolean,
        abilityFlash: Float,
        alive: Boolean,
        delta: Float,
    )
    fun getMuzzleWorldPosition(out: Vector3): Vector3
    fun getShadowCasters(): List<ModelInstance>
    fun render(batch: ModelBatch, environment: com.badlogic.gdx.graphics.g3d.Environment)
}

/**
 * Sculpted multi-joint articulated 3D humanoid rig (~7.5-head natural proportions)
 * using rounded capsules, tapered cylinders, and ellipsoids with articulated
 * shoulders, upper/lower arms, hands, thighs, shins, boots, helmet, and visor —
 * plus live 3D weapon muzzle flash spikes during shooting.
 *
 * NOTE: Procedural articulated placeholder rig — NOT finished artist-authored AAA
 * glTF/GLB character meshes. Ready to swap with rigged PBR `.glb` assets via [CharacterVisual].
 */
class HeroRig(
    val spec: HeroSpec,
    teamColor: Color,
) : CharacterVisual {

    private val ownedModels = mutableListOf<Model>()
    private val instances = mutableListOf<ModelInstance>()

    private val pelvis: ModelInstance
    private val abdomen: ModelInstance
    private val chest: ModelInstance
    private val chestCore: ModelInstance
    private val collar: ModelInstance
    private val neck: ModelInstance
    private val head: ModelInstance
    private val jaw: ModelInstance
    private val visor: ModelInstance
    private val crest: ModelInstance
    private val backpack: ModelInstance
    private val leftShoulder: ModelInstance
    private val rightShoulder: ModelInstance
    private val leftUpperArm: ModelInstance
    private val leftForeArm: ModelInstance
    private val rightUpperArm: ModelInstance
    private val rightForeArm: ModelInstance
    private val leftHand: ModelInstance
    private val rightHand: ModelInstance
    private val weaponBody: ModelInstance
    private val weaponOptic: ModelInstance
    private val weaponBarrel: ModelInstance
    private val muzzleFlash: ModelInstance
    private val leftThigh: ModelInstance
    private val leftKnee: ModelInstance
    private val leftShin: ModelInstance
    private val leftBoot: ModelInstance
    private val rightThigh: ModelInstance
    private val rightKnee: ModelInstance
    private val rightShin: ModelInstance
    private val rightBoot: ModelInstance

    private val scale = spec.heightMeters / 1.80f
    private val rootMat = Matrix4()
    private val torsoMat = Matrix4()
    private val hipLMat = Matrix4()
    private val hipRMat = Matrix4()
    private val kneeLMat = Matrix4()
    private val kneeRMat = Matrix4()
    private val shLMat = Matrix4()
    private val shRMat = Matrix4()
    private val muzzleWorld = Vector3()

    private var animTime = 0f
    private var deathLerp = 0f
    private var showMuzzle = false
    var currentAnimState: AnimState = AnimState.IDLE
        private set

    init {
        val builder = ModelBuilder()
        val attrs = (Usage.Position or Usage.Normal).toLong()

        val armorMat = Material(
            ColorAttribute.createDiffuse(spec.armorColor),
            ColorAttribute.createSpecular(Color(0.85f, 0.92f, 1f, 1f)),
            FloatAttribute.createShininess(40f),
        )
        val darkMat = Material(
            ColorAttribute.createDiffuse(spec.secondaryColor),
            ColorAttribute.createSpecular(Color(0.42f, 0.52f, 0.68f, 1f)),
            FloatAttribute.createShininess(22f),
        )
        val accentMat = Material(
            ColorAttribute.createDiffuse(spec.accentColor),
            ColorAttribute.createSpecular(Color(1f, 0.95f, 0.85f, 1f)),
            FloatAttribute.createShininess(56f),
        )
        val teamMat = Material(
            ColorAttribute.createDiffuse(teamColor),
            ColorAttribute.createSpecular(Color(0.75f, 0.88f, 1f, 1f)),
            FloatAttribute.createShininess(36f),
        )
        val skinMat = Material(
            ColorAttribute.createDiffuse(spec.skinColor),
            ColorAttribute.createSpecular(Color(0.28f, 0.24f, 0.22f, 1f)),
            FloatAttribute.createShininess(12f),
        )
        val weaponMat = Material(
            ColorAttribute.createDiffuse(Color(0.14f, 0.17f, 0.24f, 1f)),
            ColorAttribute.createSpecular(Color(0.95f, 0.98f, 1f, 1f)),
            FloatAttribute.createShininess(64f),
        )
        val flashMat = Material(ColorAttribute.createDiffuse(Color(1.0f, 0.86f, 0.28f, 1f)))

        val sw = spec.shoulderWidth

        pelvis = own(builder.createSphere(sw * 0.72f, 0.20f * scale, 0.24f * scale, 12, 10, darkMat, attrs))
        abdomen = own(builder.createCylinder(sw * 0.56f, 0.24f * scale, 0.22f * scale, 14, darkMat, attrs))
        chest = own(builder.createSphere(sw * 0.96f, 0.42f * scale, 0.30f * scale, 14, 12, armorMat, attrs))
        chestCore = own(builder.createSphere(0.12f * scale, 0.12f * scale, 0.06f * scale, 10, 8, accentMat, attrs))
        collar = own(builder.createCylinder(0.21f * scale, 0.07f * scale, 0.21f * scale, 14, teamMat, attrs))
        neck = own(builder.createCylinder(0.105f * scale, 0.12f * scale, 0.105f * scale, 12, skinMat, attrs))
        head = own(builder.createSphere(0.23f * scale, 0.25f * scale, 0.24f * scale, 16, 14, skinMat, attrs))
        jaw = own(builder.createSphere(0.17f * scale, 0.13f * scale, 0.17f * scale, 12, 10, armorMat, attrs))
        visor = own(builder.createSphere(0.215f * scale, 0.095f * scale, 0.16f * scale, 14, 8, accentMat, attrs))
        crest = own(builder.createCapsule(0.032f * scale, 0.16f * scale, 8, teamMat, attrs))
        backpack = own(builder.createCapsule(0.11f * scale, 0.30f * scale, 10, darkMat, attrs))

        leftShoulder = own(builder.createSphere(0.155f * scale, 0.15f * scale, 0.16f * scale, 12, 10, teamMat, attrs))
        rightShoulder = own(builder.createSphere(0.155f * scale, 0.15f * scale, 0.16f * scale, 12, 10, teamMat, attrs))
        leftUpperArm = own(builder.createCapsule(0.058f * scale, 0.26f * scale, 10, armorMat, attrs))
        leftForeArm = own(builder.createCapsule(0.048f * scale, 0.25f * scale, 10, darkMat, attrs))
        rightUpperArm = own(builder.createCapsule(0.058f * scale, 0.26f * scale, 10, armorMat, attrs))
        rightForeArm = own(builder.createCapsule(0.048f * scale, 0.25f * scale, 10, darkMat, attrs))
        leftHand = own(builder.createSphere(0.075f * scale, 0.085f * scale, 0.075f * scale, 8, 8, skinMat, attrs))
        rightHand = own(builder.createSphere(0.075f * scale, 0.085f * scale, 0.075f * scale, 8, 8, skinMat, attrs))

        weaponBody = own(builder.createCapsule(0.048f * scale, 0.44f * scale, 10, weaponMat, attrs))
        weaponOptic = own(builder.createCylinder(0.05f * scale, 0.16f * scale, 0.05f * scale, 10, darkMat, attrs))
        weaponBarrel = own(builder.createCylinder(0.036f * scale, 0.38f * scale, 0.036f * scale, 10, accentMat, attrs))
        muzzleFlash = own(builder.createCone(0.18f * scale, 0.36f * scale, 0.18f * scale, 8, flashMat, attrs))

        leftThigh = own(builder.createCapsule(0.082f * scale, 0.36f * scale, 10, darkMat, attrs))
        leftKnee = own(builder.createSphere(0.11f * scale, 0.11f * scale, 0.12f * scale, 10, 8, teamMat, attrs))
        leftShin = own(builder.createCapsule(0.066f * scale, 0.36f * scale, 10, armorMat, attrs))
        leftBoot = own(builder.createSphere(0.13f * scale, 0.115f * scale, 0.24f * scale, 12, 8, weaponMat, attrs))

        rightThigh = own(builder.createCapsule(0.082f * scale, 0.36f * scale, 10, darkMat, attrs))
        rightKnee = own(builder.createSphere(0.11f * scale, 0.11f * scale, 0.12f * scale, 10, 8, teamMat, attrs))
        rightShin = own(builder.createCapsule(0.066f * scale, 0.36f * scale, 10, armorMat, attrs))
        rightBoot = own(builder.createSphere(0.13f * scale, 0.115f * scale, 0.24f * scale, 12, 8, weaponMat, attrs))
    }

    private fun own(model: Model): ModelInstance {
        ownedModels += model
        return ModelInstance(model).also { instances += it }
    }

    override fun updatePose(
        position: Vector3,
        yawDeg: Float,
        speedRatio: Float,
        grounded: Boolean,
        velY: Float,
        shootFlash: Float,
        reloading: Boolean,
        abilityFlash: Float,
        alive: Boolean,
        delta: Float,
    ) {
        animTime += delta
        showMuzzle = alive && shootFlash > 0.16f

        currentAnimState = when {
            !alive -> AnimState.DEATH
            !grounded && velY > 0.5f -> AnimState.JUMP
            !grounded -> AnimState.FALL
            abilityFlash > 0.05f -> AnimState.ABILITY
            reloading -> AnimState.RELOAD
            shootFlash > 0.05f -> AnimState.SHOOT
            speedRatio > 0.68f -> AnimState.RUN
            speedRatio > 0.08f -> AnimState.WALK
            else -> AnimState.IDLE
        }

        val targetDeath = if (alive) 0f else 1f
        deathLerp += (targetDeath - deathLerp) * (delta * 8f).coerceIn(0f, 1f)

        val isRunning = speedRatio > 0.68f
        val walkCycle = animTime * (if (isRunning) 11.8f else 7.6f)
        val stride = sin(walkCycle) * speedRatio.coerceIn(0f, 1f)
        val bounce = abs(sin(walkCycle)) * (if (isRunning) 0.072f else 0.045f) * speedRatio * scale
        val breath = sin(animTime * 2.3f) * 0.014f * scale
        val leanDeg = (if (isRunning) 13f else speedRatio * 7f) +
            (if (currentAnimState == AnimState.ABILITY) 10f else 0f) -
            shootFlash * 5f
        val twistDeg = sin(walkCycle) * speedRatio * (if (isRunning) 9f else 5f)
        val recoilKick = shootFlash.coerceIn(0f, 1f) * 0.095f * scale
        val reloadDip = if (reloading) sin(animTime * 8f) * 14f - 28f else 0f

        rootMat.idt()
            .translate(position.x, position.y, position.z)
            .rotate(0f, 1f, 0f, yawDeg)

        if (deathLerp > 0.001f) {
            rootMat.translate(0f, 0.16f * deathLerp, 0f)
            rootMat.rotate(1f, 0f, 0f, -88f * deathLerp)
        }

        val hipY = (0.88f * scale) + bounce
        val sw = spec.shoulderWidth * 0.5f

        pelvis.transform.set(rootMat).translate(0f, hipY, 0f)
        abdomen.transform.set(rootMat).translate(0f, hipY + 0.16f * scale, 0f)

        torsoMat.set(rootMat)
            .translate(0f, hipY + 0.36f * scale + breath, 0f)
            .rotate(0f, 1f, 0f, twistDeg)
            .rotate(1f, 0f, 0f, leanDeg)

        chest.transform.set(torsoMat)
        chestCore.transform.set(torsoMat).translate(0f, 0.03f * scale, 0.145f * scale)
        collar.transform.set(torsoMat).translate(0f, 0.19f * scale, 0f)
        neck.transform.set(torsoMat).translate(0f, 0.25f * scale, 0f)
        backpack.transform.set(torsoMat).translate(0f, 0.02f * scale, -0.17f * scale)

        // Head + helmet visor + crest
        head.transform.set(torsoMat).translate(0f, 0.40f * scale, 0.02f * scale)
        jaw.transform.set(torsoMat).translate(0f, 0.33f * scale, 0.045f * scale)
        visor.transform.set(torsoMat).translate(0f, 0.40f * scale, 0.075f * scale)
        crest.transform.set(torsoMat).translate(0f, 0.52f * scale, -0.02f * scale).rotate(1f, 0f, 0f, 75f)

        // Shoulders
        leftShoulder.transform.set(torsoMat).translate(-sw - 0.03f * scale, 0.13f * scale, 0f)
        rightShoulder.transform.set(torsoMat).translate(sw + 0.03f * scale, 0.13f * scale, 0f)

        // Articulated left arm (upper arm -> forearm -> hand)
        val leftSwing = if (reloading) -48f + reloadDip * 0.4f else if (!grounded) -26f else -stride * 34f
        shLMat.set(torsoMat)
            .translate(-sw - 0.05f * scale, 0.10f * scale, 0f)
            .rotate(1f, 0f, 0f, leftSwing)
        leftUpperArm.transform.set(shLMat).translate(0f, -0.12f * scale, 0f)
        leftForeArm.transform.set(shLMat)
            .translate(0f, -0.24f * scale, 0f)
            .rotate(1f, 0f, 0f, if (reloading) -40f else -28f)
            .translate(0f, -0.12f * scale, 0f)
        leftHand.transform.set(leftForeArm.transform).translate(0f, -0.14f * scale, 0f)

        // Articulated right arm holding weapon
        val rightPitch = if (reloading) -36f + reloadDip else -72f - shootFlash * 8f
        shRMat.set(torsoMat)
            .translate(sw + 0.05f * scale, 0.10f * scale, -recoilKick * 0.5f)
            .rotate(1f, 0f, 0f, rightPitch)
        rightUpperArm.transform.set(shRMat).translate(0f, -0.12f * scale, 0f)
        rightForeArm.transform.set(shRMat)
            .translate(0f, -0.24f * scale, 0f)
            .rotate(1f, 0f, 0f, -18f)
            .translate(0f, -0.12f * scale, 0f)
        rightHand.transform.set(rightForeArm.transform).translate(0f, -0.14f * scale, 0f)

        // Multi-part weapon anchored cleanly in right hand aiming forward (+Z)
        weaponBody.transform.set(torsoMat)
            .translate(sw + 0.04f * scale, 0.07f * scale, 0.36f * scale - recoilKick)
            .rotate(1f, 0f, 0f, 90f + if (reloading) 24f else -shootFlash * 7f)
        weaponOptic.transform.set(weaponBody.transform).translate(0f, 0f, -0.09f * scale)
        weaponBarrel.transform.set(weaponBody.transform).translate(0f, 0.34f * scale, 0f)
        muzzleFlash.transform.set(weaponBarrel.transform)
            .translate(0f, 0.28f * scale, 0f)
            .scale(0.8f + shootFlash * 0.8f, 0.8f + shootFlash * 1.1f, 0.8f + shootFlash * 0.8f)

        // Articulated legs (thigh -> knee pad -> shin -> boot)
        val lThighAng = if (!grounded) -26f else stride * 34f
        val rThighAng = if (!grounded) 20f else -stride * 34f
        val lKneeBend = if (!grounded) 32f else (abs(stride) * 28f).coerceAtLeast(4f)
        val rKneeBend = if (!grounded) 18f else (abs(stride) * 28f).coerceAtLeast(4f)

        hipLMat.set(rootMat).translate(-0.125f * scale, hipY - 0.04f * scale, 0f).rotate(1f, 0f, 0f, lThighAng)
        leftThigh.transform.set(hipLMat).translate(0f, -0.18f * scale, 0f)
        kneeLMat.set(hipLMat).translate(0f, -0.37f * scale, 0f).rotate(1f, 0f, 0f, lKneeBend)
        leftKnee.transform.set(kneeLMat)
        leftShin.transform.set(kneeLMat).translate(0f, -0.19f * scale, 0f)
        leftBoot.transform.set(kneeLMat).translate(0f, -0.40f * scale, 0.06f * scale)

        hipRMat.set(rootMat).translate(0.125f * scale, hipY - 0.04f * scale, 0f).rotate(1f, 0f, 0f, rThighAng)
        rightThigh.transform.set(hipRMat).translate(0f, -0.18f * scale, 0f)
        kneeRMat.set(hipRMat).translate(0f, -0.37f * scale, 0f).rotate(1f, 0f, 0f, rKneeBend)
        rightKnee.transform.set(kneeRMat)
        rightShin.transform.set(kneeRMat).translate(0f, -0.19f * scale, 0f)
        rightBoot.transform.set(kneeRMat).translate(0f, -0.40f * scale, 0.06f * scale)

        muzzleWorld.set(0f, 0.22f * scale, 0f).mul(weaponBarrel.transform)
    }

    override fun getMuzzleWorldPosition(out: Vector3): Vector3 = out.set(muzzleWorld)

    override fun getShadowCasters(): List<ModelInstance> =
        instances.filter { it !== muzzleFlash }

    override fun render(batch: ModelBatch, environment: com.badlogic.gdx.graphics.g3d.Environment) {
        for (i in instances.indices) {
            val inst = instances[i]
            if (inst === muzzleFlash && !showMuzzle) continue
            batch.render(inst, environment)
        }
    }

    override fun dispose() {
        ownedModels.forEach { it.dispose() }
        ownedModels.clear()
        instances.clear()
    }
}
