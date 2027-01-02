package com.fraggo.nativegame.render

import com.badlogic.gdx.graphics.Color
import com.badlogic.gdx.graphics.GL20
import com.badlogic.gdx.graphics.VertexAttributes.Usage
import com.badlogic.gdx.graphics.g3d.Environment
import com.badlogic.gdx.graphics.g3d.Material
import com.badlogic.gdx.graphics.g3d.Model
import com.badlogic.gdx.graphics.g3d.ModelBatch
import com.badlogic.gdx.graphics.g3d.ModelInstance
import com.badlogic.gdx.graphics.g3d.attributes.ColorAttribute
import com.badlogic.gdx.graphics.g3d.environment.DirectionalLight
import com.badlogic.gdx.graphics.g3d.utils.ModelBuilder
import com.badlogic.gdx.graphics.PerspectiveCamera
import com.badlogic.gdx.utils.Disposable

/**
 * Phase 1 OpenGL ES 3D test scene.
 *
 * Renders:
 * - Lit arena ground pad & metric reference grid (1 unit = 1 meter)
 * - World-space XYZ coordinate axes gizmo at origin
 * - Surrounding cover marker pillars for depth/camera testing
 * - A 1.82m tall *placeholder* human-scale reference proxy on a pedestal
 *
 * NOTE: The proxy geometry in this class is strictly a Phase 1 scale, lighting,
 * and depth-buffer verification object — NOT a final character or weapon asset.
 * Real rigged glTF/GLB characters with PBR materials and skeletal animations
 * will replace this proxy in Phase 3.
 */
class ArenaPreviewScene : Disposable {

    val environment: Environment = Environment().apply {
        set(ColorAttribute(ColorAttribute.AmbientLight, 0.34f, 0.40f, 0.52f, 1f))
        // Warm key light (Solaris sun angle)
        add(
            DirectionalLight().set(
                Color(1.0f, 0.94f, 0.84f, 1f),
                -0.65f,
                -0.85f,
                -0.45f,
            )
        )
        // Cool sky rim light to separate silhouettes cleanly
        add(
            DirectionalLight().set(
                Color(0.28f, 0.62f, 1.0f, 1f),
                0.70f,
                -0.30f,
                0.60f,
            )
        )
    }

    private val ownedModels = mutableListOf<Model>()
    private val staticInstances = mutableListOf<ModelInstance>()
    private val rotatingProxyInstances = mutableListOf<ModelInstance>()
    private var spinAngleDeg = 0f

    init {
        val builder = ModelBuilder()
        val litAttrs = (Usage.Position or Usage.Normal).toLong()

        // Arena floor deck (24m x 24m)
        val floorModel = builder.createBox(
            24f, 0.2f, 24f,
            Material(ColorAttribute.createDiffuse(Color(0.08f, 0.14f, 0.28f, 1f))),
            litAttrs,
        )
        ownedModels += floorModel
        staticInstances += ModelInstance(floorModel).apply {
            transform.setToTranslation(0f, -0.1f, 0f)
        }

        // Metric grid (1m squares across 24m arena pad)
        val gridModel = builder.createLineGrid(
            24, 24, 1f, 1f,
            Material(ColorAttribute.createDiffuse(Color(0.22f, 0.55f, 0.86f, 0.65f))),
            Usage.Position.toLong(),
        )
        ownedModels += gridModel
        staticInstances += ModelInstance(gridModel).apply {
            transform.setToTranslation(0f, 0.01f, 0f)
        }

        // World XYZ reference gizmo at corner offset (-10, 0.04, -10)
        val axisModel = builder.createXYZCoordinates(
            2.0f,
            Material(ColorAttribute.createDiffuse(Color.WHITE)),
            (Usage.Position or Usage.ColorUnpacked).toLong(),
        )
        ownedModels += axisModel
        staticInstances += ModelInstance(axisModel).apply {
            transform.setToTranslation(-8f, 0.05f, -8f)
        }

        // Pedestal disc beneath placeholder scale proxy
        val pedestalModel = builder.createCylinder(
            2.8f, 0.24f, 2.8f, 32,
            Material(
                ColorAttribute.createDiffuse(Color(0.11f, 0.20f, 0.42f, 1f)),
                ColorAttribute.createSpecular(Color(0.22f, 0.88f, 1.0f, 1f)),
            ),
            litAttrs,
        )
        ownedModels += pedestalModel
        staticInstances += ModelInstance(pedestalModel).apply {
            transform.setToTranslation(0f, 0.12f, 0f)
        }

        // Pedestal glow ring
        val ringModel = builder.createCylinder(
            3.02f, 0.05f, 3.02f, 32,
            Material(ColorAttribute.createDiffuse(Color(1.0f, 0.83f, 0.15f, 1f))),
            litAttrs,
        )
        ownedModels += ringModel
        staticInstances += ModelInstance(ringModel).apply {
            transform.setToTranslation(0f, 0.03f, 0f)
        }

        // Phase 1 PLACEHOLDER 1.82m human-scale proxy (replaced by rigged glTF model in Phase 3)
        val bodyMat = Material(
            ColorAttribute.createDiffuse(Color(0.18f, 0.68f, 0.96f, 1f)),
            ColorAttribute.createSpecular(Color(0.85f, 0.95f, 1.0f, 1f)),
        )
        val accentMat = Material(
            ColorAttribute.createDiffuse(Color(1.0f, 0.83f, 0.15f, 1f)),
        )
        val torsoModel = builder.createCapsule(0.24f, 1.48f, 16, bodyMat, litAttrs)
        val visorModel = builder.createBox(0.30f, 0.10f, 0.22f, accentMat, litAttrs)
        val markerBaseModel = builder.createBox(0.34f, 0.12f, 0.34f, accentMat, litAttrs)
        ownedModels += listOf(torsoModel, visorModel, markerBaseModel)

        rotatingProxyInstances += ModelInstance(torsoModel).apply {
            transform.setToTranslation(0f, 0.24f + 0.74f, 0f)
        }
        rotatingProxyInstances += ModelInstance(visorModel).apply {
            transform.setToTranslation(0f, 0.24f + 1.38f, 0.16f)
        }
        rotatingProxyInstances += ModelInstance(markerBaseModel).apply {
            transform.setToTranslation(0f, 0.30f, 0f)
        }

        // Tactical perimeter cover blocks for parallax & depth verification
        val pillarMat = Material(ColorAttribute.createDiffuse(Color(0.14f, 0.23f, 0.42f, 1f)))
        val pillarCapMat = Material(ColorAttribute.createDiffuse(Color(0.95f, 0.38f, 0.56f, 1f)))
        val pillarModel = builder.createBox(1.4f, 2.2f, 1.4f, pillarMat, litAttrs)
        val capModel = builder.createBox(1.52f, 0.14f, 1.52f, pillarCapMat, litAttrs)
        ownedModels += listOf(pillarModel, capModel)

        val pillarPositions = listOf(
            Pair(-6f, -6f),
            Pair(6f, -6f),
            Pair(-6f, 6f),
            Pair(6f, 6f),
        )
        for ((px, pz) in pillarPositions) {
            staticInstances += ModelInstance(pillarModel).apply {
                transform.setToTranslation(px, 1.1f, pz)
            }
            staticInstances += ModelInstance(capModel).apply {
                transform.setToTranslation(px, 2.27f, pz)
            }
        }
    }

    fun update(delta: Float) {
        spinAngleDeg = (spinAngleDeg + delta * 18f) % 360f
        if (rotatingProxyInstances.size >= 3) {
            rotatingProxyInstances[0].transform.setToTranslation(0f, 0.98f, 0f).rotate(0f, 1f, 0f, spinAngleDeg)
            rotatingProxyInstances[1].transform.setToTranslation(0f, 1.62f, 0f)
                .rotate(0f, 1f, 0f, spinAngleDeg)
                .translate(0f, 0f, 0.18f)
            rotatingProxyInstances[2].transform.setToTranslation(0f, 0.30f, 0f).rotate(0f, 1f, 0f, spinAngleDeg)
        }
    }

    fun render(modelBatch: ModelBatch, camera: PerspectiveCamera) {
        modelBatch.begin(camera)
        staticInstances.forEach { modelBatch.render(it, environment) }
        rotatingProxyInstances.forEach { modelBatch.render(it, environment) }
        modelBatch.end()
    }

    override fun dispose() {
        ownedModels.forEach { it.dispose() }
        ownedModels.clear()
        staticInstances.clear()
        rotatingProxyInstances.clear()
    }
}
