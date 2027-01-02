package com.fraggo.nativegame.world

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
import com.badlogic.gdx.math.Matrix3
import com.badlogic.gdx.utils.Disposable
import com.fraggo.nativegame.render.BoxCollider
import com.fraggo.nativegame.render.LightingRig
import com.fraggo.nativegame.render.ProceduralTextureFactory
import kotlin.math.sin

/**
 * Runtime LibGDX 3D geometry & collider builder for any [MapDefinition].
 */
class BattleMap(
    val def: MapDefinition,
    textures: ProceduralTextureFactory,
) : Disposable {

    private val ownedModels = mutableListOf<Model>()
    val staticInstances = mutableListOf<ModelInstance>()
    val shadowCasters = mutableListOf<ModelInstance>()
    val colliders = mutableListOf<BoxCollider>()
    private val jumpRings = mutableListOf<Pair<ModelInstance, Int>>()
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
        val deckMat = Material(
            TextureAttribute.createDiffuse(textures.bridgeDeckTexture),
            ColorAttribute.createSpecular(Color(0.45f, 0.58f, 0.78f, 1f)),
            FloatAttribute.createShininess(30f),
        )
        val coverMat = Material(
            TextureAttribute.createDiffuse(textures.coverPanelTexture),
            ColorAttribute.createSpecular(Color(0.35f, 0.48f, 0.68f, 1f)),
            FloatAttribute.createShininess(26f),
        )
        val railMat = Material(
            ColorAttribute.createDiffuse(Color(0.15f, 0.25f, 0.46f, 1f)),
            ColorAttribute.createSpecular(Color(0.45f, 0.78f, 1.0f, 1f)),
            FloatAttribute.createShininess(36f),
        )
        val blueTrimMat = Material(TextureAttribute.createDiffuse(textures.teamTrimBlueTexture))
        val redTrimMat = Material(TextureAttribute.createDiffuse(textures.teamTrimRedTexture))
        val accentMat = Material(ColorAttribute.createDiffuse(def.accentColor))
        val glowCyanMat = Material(ColorAttribute.createDiffuse(Color(0.16f, 0.90f, 0.96f, 1f)))

        // Ground deck
        val floorW = def.halfW * 2f
        val floorL = def.halfL * 2f
        val floorModel = builder.createBox(floorW, 0.4f, floorL, floorMat, litTexAttrs)
        floorModel.meshes.firstOrNull()?.transformUV(Matrix3().scale(floorW / 6f, floorL / 6f))
        ownedModels += floorModel
        staticInstances += ModelInstance(floorModel).apply { transform.setToTranslation(0f, -0.2f, 0f) }

        // Centerline stripe
        val lineModel = builder.createBox(floorW, 0.03f, 0.35f, accentMat, litAttrs)
        ownedModels += lineModel
        staticInstances += ModelInstance(lineModel).apply { transform.setToTranslation(0f, 0.02f, 0f) }

        // Perimeter walls
        val wallNS = builder.createBox(floorW + 1.2f, 2.4f, 0.8f, railMat, litAttrs)
        val wallEW = builder.createBox(0.8f, 2.4f, floorL + 0.4f, railMat, litAttrs)
        ownedModels += listOf(wallNS, wallEW)
        addColliderProp(wallNS, "wall-n", 0f, 1.2f, -def.halfL, floorW + 1.2f, 2.4f, 0.8f, true)
        addColliderProp(wallNS, "wall-s", 0f, 1.2f, def.halfL, floorW + 1.2f, 2.4f, 0.8f, true)
        addColliderProp(wallEW, "wall-w", -def.halfW, 1.2f, 0f, 0.8f, 2.4f, floorL + 0.4f, true)
        addColliderProp(wallEW, "wall-e", def.halfW, 1.2f, 0f, 0.8f, 2.4f, floorL + 0.4f, true)

        // Map props
        for (p in def.props) {
            val mat = when (p.kind) {
                "deck" -> deckMat
                else -> coverMat
            }
            val model = builder.createBox(p.w, p.h, p.d, mat, litTexAttrs)
            ownedModels += model
            addColliderProp(model, p.id, p.cx, p.cy, p.cz, p.w, p.h, p.d, castShadow = true)

            if (p.kind == "arch_blue" || p.kind == "arch_red") {
                val capMat = if (p.kind == "arch_blue") blueTrimMat else redTrimMat
                val cap = builder.createBox(p.w + 0.16f, 0.16f, p.d + 0.16f, capMat, litTexAttrs)
                ownedModels += cap
                staticInstances += ModelInstance(cap).apply {
                    transform.setToTranslation(p.cx, p.cy + p.h * 0.5f + 0.08f, p.cz)
                }
            }
        }

        // Jump pads
        val padBase = builder.createCylinder(3.2f, 0.12f, 3.2f, 20, railMat, litAttrs)
        val padRing = builder.createCylinder(2.4f, 0.06f, 2.4f, 20, glowCyanMat, litAttrs)
        ownedModels += listOf(padBase, padRing)
        def.jumpPads.forEachIndexed { idx, pad ->
            staticInstances += ModelInstance(padBase).apply { transform.setToTranslation(pad.x, 0.06f, pad.z) }
            val ringInst = ModelInstance(padRing).apply { transform.setToTranslation(pad.x, 0.14f, pad.z) }
            staticInstances += ringInst
            jumpRings += ringInst to idx
        }
    }

    private fun addColliderProp(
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

    fun update(dt: Float) {
        animTime += dt
        for ((ring, idx) in jumpRings) {
            val pad = def.jumpPads[idx]
            val pulse = 0.94f + sin(animTime * 3.4f + idx) * 0.06f
            ring.transform.setToTranslation(pad.x, 0.14f + sin(animTime * 2.5f + idx) * 0.03f, pad.z)
                .scale(pulse, 1f, pulse)
        }
    }

    fun render(batch: ModelBatch, lighting: LightingRig) {
        for (i in staticInstances.indices) {
            batch.render(staticInstances[i], lighting.environment)
        }
    }

    override fun dispose() {
        ownedModels.forEach { it.dispose() }
        ownedModels.clear()
        staticInstances.clear()
        shadowCasters.clear()
        colliders.clear()
        jumpRings.clear()
    }
}
