package com.fraggo.nativegame.render

import com.badlogic.gdx.graphics.Color
import com.badlogic.gdx.graphics.VertexAttributes.Usage
import com.badlogic.gdx.graphics.g3d.Material
import com.badlogic.gdx.graphics.g3d.Model
import com.badlogic.gdx.graphics.g3d.ModelBatch
import com.badlogic.gdx.graphics.g3d.ModelInstance
import com.badlogic.gdx.graphics.g3d.attributes.ColorAttribute
import com.badlogic.gdx.graphics.g3d.attributes.FloatAttribute
import com.badlogic.gdx.graphics.g3d.attributes.TextureAttribute
import com.badlogic.gdx.graphics.g3d.utils.ModelBuilder
import com.badlogic.gdx.math.Vector3
import com.badlogic.gdx.utils.Disposable
import kotlin.math.abs

/**
 * Simple axis-aligned bounding box used for Phase 2 camera collision pullback
 * and ready for Phase 3 character physics/wall sliding.
 */
data class BoxCollider(
    val id: String,
    val minX: Float,
    val maxX: Float,
    val minY: Float,
    val maxY: Float,
    val minZ: Float,
    val maxZ: Float,
) {
    fun contains(p: Vector3, pad: Float = 0f): Boolean =
        p.x in (minX - pad)..(maxX + pad) &&
            p.y in (minY - pad)..(maxY + pad) &&
            p.z in (minZ - pad)..(maxZ + pad)
}

/**
 * Phase 2 structured Solaris Arena test environment.
 *
 * Features:
 * - Textured 36m x 48m tactical arena floor deck with team lanes
 * - Elevated central bridge platform & symmetrical tactical cover pillars
 * - Blue/Red spawn arch markers & glowing jump-pad energy rings
 * - Solid [BoxCollider] list exported for camera collision pullback
 * - Clearly labeled 1.82m PLACEHOLDER human-scale proxy for camera/lighting calibration
 *   (to be replaced by rigged glTF/GLB skeletal characters in Phase 3)
 */
class ArenaEnvironment(private val textures: ProceduralTextureFactory) : Disposable {

    private val ownedModels = mutableListOf<Model>()
    val staticInstances = mutableListOf<ModelInstance>()
    val shadowCasters = mutableListOf<ModelInstance>()
    val colliders = mutableListOf<BoxCollider>()

    private val proxyParts = mutableListOf<ModelInstance>()
    private val proxyAnchor = Vector3(0f, 0f, 0f)
    private val jumpRings = mutableListOf<ModelInstance>()
    private var animTime = 0f

    init {
        val builder = ModelBuilder()
        val litTexAttrs = (Usage.Position or Usage.Normal or Usage.TextureCoordinates).toLong()
        val litAttrs = (Usage.Position or Usage.Normal).toLong()

        val floorMat = Material(
            TextureAttribute.createDiffuse(textures.arenaFloorTexture),
            ColorAttribute.createSpecular(Color(0.28f, 0.42f, 0.65f, 1f)),
            FloatAttribute.createShininess(20f),
        )
        val bridgeMat = Material(
            TextureAttribute.createDiffuse(textures.bridgeDeckTexture),
            ColorAttribute.createSpecular(Color(0.45f, 0.58f, 0.78f, 1f)),
            FloatAttribute.createShininess(32f),
        )
        val coverMat = Material(
            TextureAttribute.createDiffuse(textures.coverPanelTexture),
            ColorAttribute.createSpecular(Color(0.38f, 0.52f, 0.72f, 1f)),
            FloatAttribute.createShininess(28f),
        )
        val blueTrimMat = Material(TextureAttribute.createDiffuse(textures.teamTrimBlueTexture))
        val redTrimMat = Material(TextureAttribute.createDiffuse(textures.teamTrimRedTexture))
        val railMat = Material(
            ColorAttribute.createDiffuse(Color(0.16f, 0.28f, 0.52f, 1f)),
            ColorAttribute.createSpecular(Color(0.45f, 0.78f, 1.0f, 1f)),
            FloatAttribute.createShininess(40f),
        )
        val glowAmberMat = Material(ColorAttribute.createDiffuse(Color(1.0f, 0.83f, 0.16f, 1f)))
        val glowCyanMat = Material(ColorAttribute.createDiffuse(Color(0.14f, 0.88f, 0.96f, 1f)))

        // 1. Arena base floor (36m x 48m)
        val floorModel = builder.createBox(36f, 0.4f, 48f, floorMat, litTexAttrs)
        ownedModels += floorModel
        // Tile UVs via texture matrix attribute by using repeated tex coords manually on boxes
        floorModel.meshes.firstOrNull()?.let { mesh ->
            mesh.transformUV(com.badlogic.gdx.math.Matrix3().scale(6f, 8f))
        }
        staticInstances += ModelInstance(floorModel).apply {
            transform.setToTranslation(0f, -0.2f, 0f)
        }

        // Centerline tactical divider stripe
        val centerLine = builder.createBox(36f, 0.03f, 0.35f, glowAmberMat, litAttrs)
        ownedModels += centerLine
        staticInstances += ModelInstance(centerLine).apply {
            transform.setToTranslation(0f, 0.02f, 0f)
        }

        // 2. Perimeter walls (low-to-mid tactical sightline rails)
        val wallNS = builder.createBox(36.8f, 2.2f, 0.8f, railMat, litAttrs)
        val wallEW = builder.createBox(0.8f, 2.2f, 48.0f, railMat, litAttrs)
        ownedModels += listOf(wallNS, wallEW)
        addBoxProp(wallNS, "wall-n", 0f, 1.1f, -24f, 36.8f, 2.2f, 0.8f, castShadow = true)
        addBoxProp(wallNS, "wall-s", 0f, 1.1f, 24f, 36.8f, 2.2f, 0.8f, castShadow = true)
        addBoxProp(wallEW, "wall-w", -18f, 1.1f, 0f, 0.8f, 2.2f, 48f, castShadow = true)
        addBoxProp(wallEW, "wall-e", 18f, 1.1f, 0f, 0.8f, 2.2f, 48f, castShadow = true)

        // 3. Elevated tactical mid platforms (flank decks)
        val deckModel = builder.createBox(5.6f, 1.8f, 12.0f, bridgeMat, litTexAttrs)
        deckModel.meshes.firstOrNull()?.transformUV(com.badlogic.gdx.math.Matrix3().scale(2f, 4f))
        ownedModels += deckModel
        addBoxProp(deckModel, "west-deck", -14.5f, 0.9f, 0f, 5.6f, 1.8f, 12f, castShadow = true)
        addBoxProp(deckModel, "east-deck", 14.5f, 0.9f, 0f, 5.6f, 1.8f, 12f, castShadow = true)

        // 4. Symmetrical cover walls & tall pillars (for third-person camera collision testing!)
        val pillarModel = builder.createBox(1.8f, 4.4f, 1.8f, coverMat, litTexAttrs)
        val coverWallModel = builder.createBox(5.4f, 1.9f, 1.4f, coverMat, litTexAttrs)
        val blueCapModel = builder.createBox(5.6f, 0.16f, 1.56f, blueTrimMat, litTexAttrs)
        val redCapModel = builder.createBox(5.6f, 0.16f, 1.56f, redTrimMat, litTexAttrs)
        ownedModels += listOf(pillarModel, coverWallModel, blueCapModel, redCapModel)

        val pillarCoords = listOf(
            Pair(-7.2f, -7.2f), Pair(7.2f, -7.2f),
            Pair(-7.2f, 7.2f), Pair(7.2f, 7.2f),
        )
        pillarCoords.forEachIndexed { idx, (px, pz) ->
            addBoxProp(pillarModel, "pillar-$idx", px, 2.2f, pz, 1.8f, 4.4f, 1.8f, castShadow = true)
        }

        val blueWalls = listOf(Pair(-7.5f, 13.5f), Pair(7.5f, 13.5f))
        blueWalls.forEachIndexed { idx, (wx, wz) ->
            addBoxProp(coverWallModel, "b-cover-$idx", wx, 0.95f, wz, 5.4f, 1.9f, 1.4f, castShadow = true)
            staticInstances += ModelInstance(blueCapModel).apply {
                transform.setToTranslation(wx, 1.96f, wz)
            }
        }

        val redWalls = listOf(Pair(-7.5f, -13.5f), Pair(7.5f, -13.5f))
        redWalls.forEachIndexed { idx, (wx, wz) ->
            addBoxProp(coverWallModel, "r-cover-$idx", wx, 0.95f, wz, 5.4f, 1.9f, 1.4f, castShadow = true)
            staticInstances += ModelInstance(redCapModel).apply {
                transform.setToTranslation(wx, 1.96f, wz)
            }
        }

        // 5. Team spawn gate arches (visual landmarks for Blue & Red sides)
        val archBeamBlue = builder.createBox(9.2f, 0.6f, 0.9f, blueTrimMat, litTexAttrs)
        val archBeamRed = builder.createBox(9.2f, 0.6f, 0.9f, redTrimMat, litTexAttrs)
        val archLeg = builder.createBox(0.9f, 4.6f, 0.9f, railMat, litAttrs)
        ownedModels += listOf(archBeamBlue, archBeamRed, archLeg)

        staticInstances += ModelInstance(archBeamBlue).apply { transform.setToTranslation(0f, 4.5f, 19.5f) }
        staticInstances += ModelInstance(archBeamRed).apply { transform.setToTranslation(0f, 4.5f, -19.5f) }
        for (ax in listOf(-4.2f, 4.2f)) {
            addBoxProp(archLeg, "arch-b-$ax", ax, 2.3f, 19.5f, 0.9f, 4.6f, 0.9f, castShadow = true)
            addBoxProp(archLeg, "arch-r-$ax", ax, 2.3f, -19.5f, 0.9f, 4.6f, 0.9f, castShadow = true)
        }

        // 6. Animated glowing jump-pad marker discs
        val padBaseModel = builder.createCylinder(3.2f, 0.14f, 3.2f, 24, railMat, litAttrs)
        val padRingModel = builder.createCylinder(2.5f, 0.06f, 2.5f, 24, glowCyanMat, litAttrs)
        ownedModels += listOf(padBaseModel, padRingModel)
        for ((jx, jz) in listOf(Pair(-10.5f, 0f), Pair(10.5f, 0f))) {
            staticInstances += ModelInstance(padBaseModel).apply { transform.setToTranslation(jx, 0.07f, jz) }
            val ringInst = ModelInstance(padRingModel).apply { transform.setToTranslation(jx, 0.16f, jz) }
            staticInstances += ringInst
            jumpRings += ringInst
        }

        // 7. World XYZ axes reference gizmo at center-side offset
        val axisModel = builder.createXYZCoordinates(
            2.2f,
            Material(ColorAttribute.createDiffuse(Color.WHITE)),
            (Usage.Position or Usage.ColorUnpacked).toLong(),
        )
        ownedModels += axisModel
        staticInstances += ModelInstance(axisModel).apply { transform.setToTranslation(-4.5f, 0.05f, -4.5f) }

        // 8. Center showcase pedestal
        val pedestal = builder.createCylinder(
            2.9f, 0.18f, 2.9f, 32,
            Material(
                ColorAttribute.createDiffuse(Color(0.11f, 0.21f, 0.42f, 1f)),
                ColorAttribute.createSpecular(Color(0.35f, 0.85f, 1.0f, 1f)),
                FloatAttribute.createShininess(36f),
            ),
            litAttrs,
        )
        val pedestalRing = builder.createCylinder(3.12f, 0.06f, 3.12f, 32, glowAmberMat, litAttrs)
        ownedModels += listOf(pedestal, pedestalRing)
        staticInstances += ModelInstance(pedestal).apply { transform.setToTranslation(0f, 0.09f, 0f) }
        staticInstances += ModelInstance(pedestalRing).apply { transform.setToTranslation(0f, 0.03f, 0f) }

        // 9. Phase 2 PLACEHOLDER 1.82m human-scale reference proxy (replaced in Phase 3 by rigged glTF hero)
        val bodyMat = Material(
            ColorAttribute.createDiffuse(Color(0.16f, 0.64f, 0.96f, 1f)),
            ColorAttribute.createSpecular(Color(0.88f, 0.96f, 1.0f, 1f)),
            FloatAttribute.createShininess(32f),
        )
        val visorMat = Material(ColorAttribute.createDiffuse(Color(1.0f, 0.83f, 0.15f, 1f)))
        val torso = builder.createCapsule(0.24f, 1.48f, 16, bodyMat, litAttrs)
        val visor = builder.createBox(0.30f, 0.10f, 0.20f, visorMat, litAttrs)
        val shoulder = builder.createBox(0.62f, 0.16f, 0.28f, visorMat, litAttrs)
        ownedModels += listOf(torso, visor, shoulder)

        val torsoInst = ModelInstance(torso)
        val visorInst = ModelInstance(visor)
        val shoulderInst = ModelInstance(shoulder)
        proxyParts += listOf(torsoInst, visorInst, shoulderInst)
        shadowCasters += listOf(torsoInst, visorInst, shoulderInst)
        updateProxyTransforms(0f)
    }

    private fun addBoxProp(
        model: Model,
        id: String,
        cx: Float,
        cy: Float,
        cz: Float,
        w: Float,
        h: Float,
        d: Float,
        castShadow: Boolean,
    ) {
        val inst = ModelInstance(model).apply { transform.setToTranslation(cx, cy, cz) }
        staticInstances += inst
        if (castShadow) shadowCasters += inst
        colliders += BoxCollider(
            id = id,
            minX = cx - w * 0.5f,
            maxX = cx + w * 0.5f,
            minY = cy - h * 0.5f,
            maxY = cy + h * 0.5f,
            minZ = cz - d * 0.5f,
            maxZ = cz + d * 0.5f,
        )
    }

    fun getProxyPosition(out: Vector3 = Vector3()): Vector3 = out.set(proxyAnchor)

    fun update(delta: Float) {
        animTime += delta
        updateProxyTransforms(animTime)

        // Subtle pulse height on jump-pad energy rings
        jumpRings.forEachIndexed { idx, ring ->
            val jx = if (idx == 0) -10.5f else 10.5f
            val lift = 0.16f + (kotlin.math.sin(animTime * 2.8f + idx * 1.4f) * 0.04f)
            val pulse = 0.96f + kotlin.math.sin(animTime * 3.2f) * 0.04f
            ring.transform.setToTranslation(jx, lift, 0f).scale(pulse, 1f, pulse)
        }
    }

    private fun updateProxyTransforms(t: Float) {
        val bob = abs(kotlin.math.sin(t * 1.8f)) * 0.03f
        val yawDeg = (t * 16f) % 360f
        if (proxyParts.size < 3) return
        proxyParts[0].transform
            .setToTranslation(proxyAnchor.x, 0.18f + 0.74f + bob, proxyAnchor.z)
            .rotate(0f, 1f, 0f, yawDeg)
        proxyParts[1].transform
            .setToTranslation(proxyAnchor.x, 0.18f + 1.38f + bob, proxyAnchor.z)
            .rotate(0f, 1f, 0f, yawDeg)
            .translate(0f, 0f, 0.18f)
        proxyParts[2].transform
            .setToTranslation(proxyAnchor.x, 0.18f + 1.08f + bob, proxyAnchor.z)
            .rotate(0f, 1f, 0f, yawDeg)
    }

    fun render(modelBatch: ModelBatch, camera: com.badlogic.gdx.graphics.PerspectiveCamera, lighting: LightingRig) {
        modelBatch.begin(camera)
        for (i in staticInstances.indices) {
            modelBatch.render(staticInstances[i], lighting.environment)
        }
        for (i in proxyParts.indices) {
            modelBatch.render(proxyParts[i], lighting.environment)
        }
        modelBatch.end()
    }

    override fun dispose() {
        ownedModels.forEach { it.dispose() }
        ownedModels.clear()
        staticInstances.clear()
        shadowCasters.clear()
        colliders.clear()
        proxyParts.clear()
        jumpRings.clear()
    }
}
