package com.fraggo.nativegame.screens

import com.badlogic.gdx.Gdx
import com.badlogic.gdx.graphics.Color
import com.badlogic.gdx.graphics.GL20
import com.badlogic.gdx.graphics.PerspectiveCamera
import com.badlogic.gdx.graphics.g2d.BitmapFont
import com.badlogic.gdx.graphics.g2d.SpriteBatch
import com.badlogic.gdx.graphics.g3d.ModelBatch
import com.badlogic.gdx.graphics.g3d.utils.CameraInputController
import com.badlogic.gdx.math.Vector3
import com.fraggo.nativegame.render.ArenaPreviewScene
import ktx.app.KtxScreen
import ktx.graphics.use
import java.util.Locale

/**
 * Phase 1 3D rendering verification screen.
 *
 * Verifies:
 * - Fullscreen landscape OpenGL ES context
 * - Perspective camera + touch orbit/zoom input
 * - ModelBatch + directional/ambient lighting
 * - Clean native resource disposal lifecycle
 * - On-screen diagnostic HUD (FPS, GL version, camera position, placeholder notice)
 */
class PhaseOnePreviewScreen : KtxScreen {

    private lateinit var camera: PerspectiveCamera
    private lateinit var cameraController: CameraInputController
    private lateinit var modelBatch: ModelBatch
    private lateinit var scene: ArenaPreviewScene
    private lateinit var hudBatch: SpriteBatch
    private lateinit var hudFont: BitmapFont
    private var glVersionLabel: String = "OpenGL ES"

    override fun show() {
        val w = Gdx.graphics.width.toFloat().coerceAtLeast(1f)
        val h = Gdx.graphics.height.toFloat().coerceAtLeast(1f)

        camera = PerspectiveCamera(60f, w, h).apply {
            position.set(5.4f, 3.2f, 6.2f)
            lookAt(0f, 1.05f, 0f)
            near = 0.2f
            far = 160f
            update()
        }

        cameraController = CameraInputController(camera).apply {
            target = Vector3(0f, 1.05f, 0f)
            rotateAngle = 180f
            scrollFactor = -0.15f
            pinchZoomFactor = 6f
        }
        Gdx.input.inputProcessor = cameraController

        modelBatch = ModelBatch()
        scene = ArenaPreviewScene()
        hudBatch = SpriteBatch()
        hudFont = BitmapFont().apply {
            color = Color.WHITE
            data.setScale((Gdx.graphics.density * 1.15f).coerceIn(1.2f, 2.8f))
        }
        glVersionLabel = Gdx.gl.glGetString(GL20.GL_VERSION) ?: "OpenGL ES"
    }

    override fun render(delta: Float) {
        val clampedDt = delta.coerceIn(0f, 0.05f)
        cameraController.update()
        scene.update(clampedDt)

        Gdx.gl.glViewport(0, 0, Gdx.graphics.width, Gdx.graphics.height)
        Gdx.gl.glClearColor(0.025f, 0.065f, 0.16f, 1f)
        Gdx.gl.glClear(GL20.GL_COLOR_BUFFER_BIT or GL20.GL_DEPTH_BUFFER_BIT)

        scene.render(modelBatch, camera)
        renderHud()
    }

    private fun renderHud() {
        val topY = Gdx.graphics.height - 26f
        val lineStep = hudFont.lineHeight * 1.25f
        val leftX = 28f

        hudBatch.use { batch ->
            hudFont.color = Color(1.0f, 0.83f, 0.15f, 1f)
            hudFont.draw(batch, "FRAGGO-NATIVE  |  PHASE 1 FOUNDATION", leftX, topY)

            hudFont.color = Color(0.75f, 0.88f, 1.0f, 1f)
            hudFont.draw(
                batch,
                "FPS: ${Gdx.graphics.framesPerSecond}   |   GL: $glVersionLabel",
                leftX,
                topY - lineStep,
            )

            hudFont.color = Color(0.82f, 0.86f, 0.94f, 1f)
            hudFont.draw(
                batch,
                String.format(
                    Locale.US,
                    "Camera: (%.1f, %.1f, %.1f)  •  Drag to orbit  •  Pinch to zoom",
                    camera.position.x,
                    camera.position.y,
                    camera.position.z,
                ),
                leftX,
                topY - lineStep * 2f,
            )

            hudFont.color = Color(1.0f, 0.56f, 0.68f, 1f)
            hudFont.draw(
                batch,
                "Note: 1.82m capsule is a Phase 1 PLACEHOLDER scale proxy (not final character art)",
                leftX,
                28f + hudFont.lineHeight,
            )
        }
    }

    override fun resize(width: Int, height: Int) {
        if (width <= 0 || height <= 0) return
        camera.viewportWidth = width.toFloat()
        camera.viewportHeight = height.toFloat()
        camera.update()
        hudBatch.projectionMatrix.setToOrtho2D(0f, 0f, width.toFloat(), height.toFloat())
    }

    override fun dispose() {
        modelBatch.dispose()
        scene.dispose()
        hudBatch.dispose()
        hudFont.dispose()
    }
}
