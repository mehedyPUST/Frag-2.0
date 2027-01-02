package com.fraggo.nativegame.screens

import com.badlogic.gdx.Gdx
import com.badlogic.gdx.InputAdapter
import com.badlogic.gdx.InputMultiplexer
import com.badlogic.gdx.graphics.Color
import com.badlogic.gdx.graphics.GL20
import com.badlogic.gdx.graphics.PerspectiveCamera
import com.badlogic.gdx.graphics.g2d.BitmapFont
import com.badlogic.gdx.graphics.g2d.GlyphLayout
import com.badlogic.gdx.graphics.g2d.SpriteBatch
import com.badlogic.gdx.graphics.g3d.ModelBatch
import com.badlogic.gdx.graphics.glutils.ShapeRenderer
import com.badlogic.gdx.input.GestureDetector
import com.badlogic.gdx.math.Rectangle
import com.badlogic.gdx.math.Vector3
import com.fraggo.nativegame.render.ArenaEnvironment
import com.fraggo.nativegame.render.CameraRigMode
import com.fraggo.nativegame.render.LightingRig
import com.fraggo.nativegame.render.ProceduralTextureFactory
import com.fraggo.nativegame.render.RenderQualityProfile
import com.fraggo.nativegame.render.SolarisSkybox
import com.fraggo.nativegame.render.ThirdPersonCameraRig
import ktx.app.KtxScreen
import ktx.graphics.use
import java.util.Locale

private data class HudButton(
    val id: String,
    val label: () -> String,
    val bounds: Rectangle,
    val accent: Color,
    val isActive: () -> Boolean = { false },
    val onClick: () -> Unit,
)

/**
 * Phase 2 interactive 3D rendering engine & camera rig screen.
 *
 * Verifies:
 * - GLSL ES 2.0 procedural atmospheric sky dome ([SolarisSkybox])
 * - Procedural tileable arena textures ([ProceduralTextureFactory])
 * - Real-time shadow mapping + 3-point lighting + distance fog ([LightingRig])
 * - Structured 36m x 48m Solaris arena with AABB colliders ([ArenaEnvironment])
 * - Spring-damped over-the-shoulder 3P camera + ADS + wall collision + shake ([ThirdPersonCameraRig])
 * - Interactive quality preset, shadow, camera, ADS, and shake controls
 */
class PhaseTwoEngineScreen : KtxScreen {

    private lateinit var textures: ProceduralTextureFactory
    private lateinit var skybox: SolarisSkybox
    private lateinit var lighting: LightingRig
    private lateinit var arena: ArenaEnvironment
    private lateinit var cameraRig: ThirdPersonCameraRig
    private lateinit var modelBatch: ModelBatch
    private lateinit var hudBatch: SpriteBatch
    private lateinit var shapeRenderer: ShapeRenderer
    private lateinit var hudFont: BitmapFont
    private val glyphLayout = GlyphLayout()

    private val proxyFocus = Vector3()
    private val buttons = mutableListOf<HudButton>()
    private var glVersionLabel: String = "OpenGL ES"
    private var smoothedFrameMs: Float = 16.6f
    private var activeDragPointer: Int = -1
    private var lastTouchX: Float = 0f
    private var lastTouchY: Float = 0f
    private var lastPinchDist: Float = 0f

    override fun show() {
        val w = Gdx.graphics.width.toFloat().coerceAtLeast(1f)
        val h = Gdx.graphics.height.toFloat().coerceAtLeast(1f)

        textures = ProceduralTextureFactory()
        skybox = SolarisSkybox()
        lighting = LightingRig(RenderQualityProfile.MEDIUM)
        arena = ArenaEnvironment(textures)

        val camera = PerspectiveCamera(60f, w, h).apply {
            near = 0.2f
            far = 160f
        }
        cameraRig = ThirdPersonCameraRig(camera)

        modelBatch = ModelBatch()
        hudBatch = SpriteBatch()
        shapeRenderer = ShapeRenderer()
        hudFont = BitmapFont().apply {
            color = Color.WHITE
            data.setScale((Gdx.graphics.density * 1.05f).coerceIn(1.1f, 2.5f))
        }
        glVersionLabel = Gdx.gl.glGetString(GL20.GL_VERSION) ?: "OpenGL ES"

        layoutButtons(w, h)
        Gdx.input.inputProcessor = InputMultiplexer(
            buildTouchInputAdapter(),
            GestureDetector(buildGestureListener()),
        )
    }

    private fun layoutButtons(width: Float, height: Float) {
        buttons.clear()
        val density = Gdx.graphics.density.coerceIn(1f, 3.5f)
        val btnW = (118f * density).coerceAtMost(width * 0.18f)
        val btnH = 44f * density
        val gap = 10f * density
        val margin = 16f * density
        val y = height - margin - btnH

        // Top-right horizontal control bar (all wired to real engine systems)
        val specs = listOf(
            Triple("cam", Color(0.22f, 0.74f, 0.97f, 1f)) {
                cameraRig.mode = if (cameraRig.mode == CameraRigMode.THIRD_PERSON) {
                    CameraRigMode.SHOWCASE_ORBIT
                } else {
                    CameraRigMode.THIRD_PERSON
                }
            },
            Triple("ads", Color(1.0f, 0.83f, 0.15f, 1f)) {
                cameraRig.isAiming = !cameraRig.isAiming
            },
            Triple("shadow", Color(0.34f, 0.90f, 0.65f, 1f)) {
                lighting.setShadowsEnabled(!lighting.shadowsEnabled)
            },
            Triple("qual", Color(0.75f, 0.52f, 0.98f, 1f)) {
                lighting.setQuality(lighting.profile.next())
            },
            Triple("shake", Color(0.98f, 0.36f, 0.54f, 1f)) {
                cameraRig.addShake(0.24f)
            },
        )

        var x = width - margin - (specs.size * btnW + (specs.size - 1) * gap)
        for ((id, color, action) in specs) {
            val labelProvider: () -> String = when (id) {
                "cam" -> { { cameraRig.mode.label } }
                "ads" -> { { if (cameraRig.isAiming) "ADS: ON" else "ADS: OFF" } }
                "shadow" -> { { if (lighting.shadowsEnabled) "SHDW: ON" else "SHDW: OFF" } }
                "qual" -> { { "QUAL: ${lighting.profile.label}" } }
                else -> { { "SHAKE" } }
            }
            val activeProvider: () -> Boolean = when (id) {
                "ads" -> { { cameraRig.isAiming } }
                "shadow" -> { { lighting.shadowsEnabled } }
                else -> { { false } }
            }
            buttons += HudButton(
                id = id,
                label = labelProvider,
                bounds = Rectangle(x, y, btnW, btnH),
                accent = color,
                isActive = activeProvider,
                onClick = action,
            )
            x += btnW + gap
        }
    }

    private fun buildTouchInputAdapter(): InputAdapter = object : InputAdapter() {
        override fun touchDown(screenX: Int, screenY: Int, pointer: Int, button: Int): Boolean {
            val uiX = screenX.toFloat()
            val uiY = Gdx.graphics.height - screenY.toFloat()

            val hit = buttons.firstOrNull { it.bounds.contains(uiX, uiY) }
            if (hit != null) {
                hit.onClick()
                return true
            }

            if (activeDragPointer == -1) {
                activeDragPointer = pointer
                lastTouchX = uiX
                lastTouchY = uiY
            }
            return true
        }

        override fun touchDragged(screenX: Int, screenY: Int, pointer: Int): Boolean {
            if (pointer != activeDragPointer) return false
            val uiX = screenX.toFloat()
            val uiY = Gdx.graphics.height - screenY.toFloat()
            val dx = uiX - lastTouchX
            val dy = lastTouchY - uiY // dragging up tilts pitch up naturally
            lastTouchX = uiX
            lastTouchY = uiY
            cameraRig.addLookDelta(dx, dy)
            return true
        }

        override fun touchUp(screenX: Int, screenY: Int, pointer: Int, button: Int): Boolean {
            if (pointer == activeDragPointer) {
                activeDragPointer = -1
            }
            lastPinchDist = 0f
            return true
        }

        override fun scrolled(amountX: Float, amountY: Float): Boolean {
            cameraRig.zoom(amountY * 0.65f)
            return true
        }
    }

    private fun buildGestureListener(): GestureDetector.GestureAdapter = object : GestureDetector.GestureAdapter() {
        override fun zoom(initialDistance: Float, distance: Float): Boolean {
            if (lastPinchDist > 0f) {
                val delta = (lastPinchDist - distance) * 0.015f
                cameraRig.zoom(delta)
            }
            lastPinchDist = distance
            return true
        }
    }

    override fun render(delta: Float) {
        val dt = delta.coerceIn(0.001f, 0.05f)
        smoothedFrameMs = smoothedFrameMs * 0.90f + (delta * 1000f) * 0.10f

        arena.update(dt)
        arena.getProxyPosition(proxyFocus)
        cameraRig.update(dt, proxyFocus, arena.colliders)

        // Pass 1: Real-time directional shadow map
        if (lighting.shadowsEnabled) {
            lighting.renderShadowPass(proxyFocus, arena.shadowCasters)
        }

        // Pass 2: Main framebuffer clear + atmospheric skybox + shadowed 3D scene
        Gdx.gl.glViewport(0, 0, Gdx.graphics.width, Gdx.graphics.height)
        Gdx.gl.glClearColor(0.05f, 0.12f, 0.28f, 1f)
        Gdx.gl.glClear(GL20.GL_COLOR_BUFFER_BIT or GL20.GL_DEPTH_BUFFER_BIT)

        skybox.render(cameraRig.camera)
        arena.render(modelBatch, cameraRig.camera, lighting)

        // Pass 3: Native LibGDX HUD, crosshair preview & interactive control buttons
        renderHud()
    }

    private fun renderHud() {
        val w = Gdx.graphics.width.toFloat()
        val h = Gdx.graphics.height.toFloat()
        val density = Gdx.graphics.density.coerceIn(1f, 3.5f)
        val margin = 16f * density
        val lineStep = hudFont.lineHeight * 1.24f

        Gdx.gl.glEnable(GL20.GL_BLEND)
        Gdx.gl.glBlendFunc(GL20.GL_SRC_ALPHA, GL20.GL_ONE_MINUS_SRC_ALPHA)

        shapeRenderer.projectionMatrix.setToOrtho2D(0f, 0f, w, h)
        shapeRenderer.begin(ShapeRenderer.ShapeType.Filled)

        // Diagnostic panel backdrop (top-left)
        shapeRenderer.color = Color(0.024f, 0.062f, 0.16f, 0.72f)
        shapeRenderer.rect(margin * 0.6f, h - margin - lineStep * 3.8f, 340f * density, lineStep * 3.9f)

        // Interactive button fills
        for (btn in buttons) {
            val fill = if (btn.isActive()) btn.accent else Color(0.06f, 0.13f, 0.28f, 0.86f)
            shapeRenderer.color = fill
            shapeRenderer.rect(btn.bounds.x, btn.bounds.y, btn.bounds.width, btn.bounds.height)
        }

        // Subtle crosshair preview in Third-Person shooter mode
        if (cameraRig.mode == CameraRigMode.THIRD_PERSON) {
            val cx = w * 0.5f
            val cy = h * 0.5f
            val gap = if (cameraRig.isAiming) 5f * density else 10f * density
            val arm = if (cameraRig.isAiming) 11f * density else 8f * density
            val thick = 2f * density
            shapeRenderer.color = if (cameraRig.isAiming) Color(1f, 0.83f, 0.15f, 0.95f) else Color(1f, 1f, 1f, 0.82f)
            shapeRenderer.rect(cx - gap - arm, cy - thick * 0.5f, arm, thick)
            shapeRenderer.rect(cx + gap, cy - thick * 0.5f, arm, thick)
            shapeRenderer.rect(cx - thick * 0.5f, cy - gap - arm, thick, arm)
            shapeRenderer.rect(cx - thick * 0.5f, cy + gap, thick, arm)
        }
        shapeRenderer.end()

        // Crisp borders around buttons
        shapeRenderer.begin(ShapeRenderer.ShapeType.Line)
        for (btn in buttons) {
            shapeRenderer.color = btn.accent
            shapeRenderer.rect(btn.bounds.x, btn.bounds.y, btn.bounds.width, btn.bounds.height)
        }
        shapeRenderer.end()

        hudBatch.projectionMatrix.setToOrtho2D(0f, 0f, w, h)
        hudBatch.use { batch ->
            val topY = h - margin - 4f
            hudFont.color = Color(1.0f, 0.83f, 0.15f, 1f)
            hudFont.draw(batch, "FRAGGO-NATIVE  |  PHASE 2 RENDER ENGINE", margin, topY)

            hudFont.color = Color(0.76f, 0.89f, 1.0f, 1f)
            hudFont.draw(
                batch,
                String.format(
                    Locale.US,
                    "FPS: %d (%.1f ms)  |  SHDW: %s (%dpx)",
                    Gdx.graphics.framesPerSecond,
                    smoothedFrameMs,
                    if (lighting.shadowsEnabled) "ON" else "OFF",
                    lighting.profile.shadowMapSize,
                ),
                margin,
                topY - lineStep,
            )

            hudFont.color = Color(0.84f, 0.89f, 0.96f, 1f)
            hudFont.draw(
                batch,
                String.format(
                    Locale.US,
                    "Cam: %s  FOV %.0f°  Yaw %.0f°  Pitch %.0f°",
                    cameraRig.mode.label,
                    cameraRig.camera.fieldOfView,
                    cameraRig.yawDeg,
                    cameraRig.pitchDeg,
                ),
                margin,
                topY - lineStep * 2f,
            )

            hudFont.color = Color(0.64f, 0.78f, 0.92f, 1f)
            hudFont.draw(batch, "GL: $glVersionLabel", margin, topY - lineStep * 3f)

            // Button labels centered
            for (btn in buttons) {
                val label = btn.label()
                glyphLayout.setText(hudFont, label)
                hudFont.color = if (btn.isActive()) Color(0.04f, 0.08f, 0.18f, 1f) else Color.WHITE
                hudFont.draw(
                    batch,
                    label,
                    btn.bounds.x + (btn.bounds.width - glyphLayout.width) * 0.5f,
                    btn.bounds.y + (btn.bounds.height + glyphLayout.height) * 0.5f,
                )
            }

            // Bottom explicit placeholder notice
            hudFont.color = Color(1.0f, 0.58f, 0.70f, 0.95f)
            hudFont.draw(
                batch,
                "Drag: Look/Orbit • Pinch: Zoom • 1.82m capsule is a PLACEHOLDER scale proxy (real glTF rigs in Phase 3)",
                margin,
                margin + hudFont.lineHeight,
            )
        }
    }

    override fun resize(width: Int, height: Int) {
        if (width <= 0 || height <= 0) return
        cameraRig.resize(width, height)
        layoutButtons(width.toFloat(), height.toFloat())
    }

    override fun dispose() {
        textures.dispose()
        skybox.dispose()
        lighting.dispose()
        arena.dispose()
        modelBatch.dispose()
        hudBatch.dispose()
        shapeRenderer.dispose()
        hudFont.dispose()
    }
}
