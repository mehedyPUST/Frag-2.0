package com.fraggo.nativegame.screens

import com.badlogic.gdx.Gdx
import com.badlogic.gdx.graphics.Color
import com.badlogic.gdx.graphics.GL20
import com.badlogic.gdx.graphics.Texture
import com.badlogic.gdx.graphics.g2d.BitmapFont
import com.badlogic.gdx.graphics.g2d.GlyphLayout
import com.badlogic.gdx.graphics.g2d.SpriteBatch
import com.badlogic.gdx.graphics.glutils.ShapeRenderer
import com.fraggo.nativegame.FraggoGame
import ktx.app.KtxScreen
import ktx.graphics.use
import kotlin.math.ceil
import kotlin.math.sin

/**
 * Free Fire-style fullscreen landscape 5-second boot loading screen.
 *
 * Displays `assets/loading_boot.jpg` full-bleed with aspect-fill cropping,
 * bottom vignette scrim, sleek glowing progress bar (0% -> 100%),
 * rotating gameplay tips, and status text before transitioning to [LobbyScreen].
 */
class BootLoadingScreen(
    private val game: FraggoGame,
    private val durationSec: Float = 5.0f,
) : KtxScreen {

    private lateinit var batch: SpriteBatch
    private lateinit var shapes: ShapeRenderer
    private lateinit var fontTitle: BitmapFont
    private lateinit var fontBody: BitmapFont
    private lateinit var fontSmall: BitmapFont
    private var bannerTex: Texture? = null
    private val layout = GlyphLayout()

    private var elapsed = 0f
    private var transitioned = false

    private val tips = listOf(
        "TIP: Aim for the head for bonus critical damage.",
        "TIP: Use Jump Pads on each lane to seize high ground.",
        "TIP: Time your hero ability cooldown to turn 3v3 team fights.",
        "TIP: Toggle ADS while sniping for tighter FOV and precision.",
    )

    override fun show() {
        batch = SpriteBatch()
        shapes = ShapeRenderer()

        val d = Gdx.graphics.density.coerceIn(1f, 3.5f)
        fontTitle = BitmapFont().apply { data.setScale((d * 1.45f).coerceIn(1.5f, 3.2f)) }
        fontBody = BitmapFont().apply { data.setScale((d * 1.05f).coerceIn(1.1f, 2.3f)) }
        fontSmall = BitmapFont().apply { data.setScale((d * 0.88f).coerceIn(0.95f, 1.9f)) }

        val file = Gdx.files.internal("loading_boot.jpg")
        if (file.exists()) {
            bannerTex = Texture(file).apply {
                setFilter(Texture.TextureFilter.Linear, Texture.TextureFilter.Linear)
            }
        }
    }

    override fun render(delta: Float) {
        val dt = delta.coerceIn(0.001f, 0.05f)
        elapsed += dt
        val progress = (elapsed / durationSec).coerceIn(0f, 1f)

        val w = Gdx.graphics.width.toFloat().coerceAtLeast(1f)
        val h = Gdx.graphics.height.toFloat().coerceAtLeast(1f)
        val d = Gdx.graphics.density.coerceIn(1f, 3.5f)

        Gdx.gl.glViewport(0, 0, Gdx.graphics.width, Gdx.graphics.height)
        Gdx.gl.glClearColor(0.03f, 0.07f, 0.16f, 1f)
        Gdx.gl.glClear(GL20.GL_COLOR_BUFFER_BIT)

        // Full-bleed aspect-fill banner image
        val tex = bannerTex
        if (tex != null) {
            batch.projectionMatrix.setToOrtho2D(0f, 0f, w, h)
            batch.use { b ->
                drawCover(b, tex, w, h)
            }
        }

        // Bottom dark scrim + Free Fire-style progress bar
        Gdx.gl.glEnable(GL20.GL_BLEND)
        Gdx.gl.glBlendFunc(GL20.GL_SRC_ALPHA, GL20.GL_ONE_MINUS_SRC_ALPHA)

        val barH = (11f * d).coerceAtLeast(8f)
        val barMarginX = w * 0.08f
        val barW = w - barMarginX * 2f
        val barY = h * 0.11f
        val scrimH = h * 0.28f

        shapes.projectionMatrix.setToOrtho2D(0f, 0f, w, h)
        shapes.begin(ShapeRenderer.ShapeType.Filled)
        // Smooth vertical gradient scrim along bottom edge for readable text
        shapes.rect(
            0f, 0f, w, scrimH,
            Color(0.01f, 0.03f, 0.09f, 0.90f),
            Color(0.01f, 0.03f, 0.09f, 0.90f),
            Color(0.01f, 0.03f, 0.09f, 0.0f),
            Color(0.01f, 0.03f, 0.09f, 0.0f),
        )
        // Slight top-right pill backdrop for countdown
        val pillW = 112f * d
        val pillH = 34f * d
        shapes.color = Color(0.02f, 0.06f, 0.16f, 0.72f)
        shapes.rect(w - pillW - 18f * d, h - pillH - 16f * d, pillW, pillH)

        // Progress bar track
        shapes.color = Color(0.08f, 0.14f, 0.26f, 0.88f)
        shapes.rect(barMarginX, barY, barW, barH)

        // Progress bar glowing amber->yellow fill
        val fillW = barW * progress
        if (fillW > 1f) {
            shapes.rect(
                barMarginX, barY, fillW, barH,
                Color(1.0f, 0.54f, 0.08f, 1f),
                Color(1.0f, 0.86f, 0.22f, 1f),
                Color(1.0f, 0.86f, 0.22f, 1f),
                Color(1.0f, 0.54f, 0.08f, 1f),
            )
            // Leading pulse tip
            val pulse = 0.65f + 0.35f * sin(elapsed * 12f)
            shapes.color = Color(1f, 1f, 0.82f, pulse)
            shapes.rect((barMarginX + fillW - 10f * d).coerceAtLeast(barMarginX), barY, 10f * d, barH)
        }
        shapes.end()

        shapes.begin(ShapeRenderer.ShapeType.Line)
        shapes.color = Color(1.0f, 0.83f, 0.16f, 0.55f)
        shapes.rect(barMarginX, barY, barW, barH)
        shapes.color = Color(0.32f, 0.84f, 1.0f, 0.55f)
        shapes.rect(w - pillW - 18f * d, h - pillH - 16f * d, pillW, pillH)
        shapes.end()

        val status = when {
            progress < 0.25f -> "INITIALIZING 3D ENGINE..."
            progress < 0.55f -> "LOADING HERO MODELS & SHADERS..."
            progress < 0.82f -> "PREPARING ARENA MAPS..."
            progress < 0.98f -> "CONNECTING LOCAL MATCH SERVICE..."
            else -> "ENTERING LOBBY..."
        }
        val pct = (progress * 100f).toInt().coerceIn(0, 100)
        val tipIndex = ((elapsed / 2.5f).toInt()) % tips.size
        val secsLeft = ceil((durationSec - elapsed).coerceAtLeast(0f)).toInt()

        batch.projectionMatrix.setToOrtho2D(0f, 0f, w, h)
        batch.use { b ->
            // Top-right timer badge
            val badge = "READY IN ${secsLeft}s"
            layout.setText(fontSmall, badge)
            fontSmall.color = Color(1.0f, 0.86f, 0.24f, 1f)
            fontSmall.draw(
                b,
                badge,
                w - pillW - 18f * d + (pillW - layout.width) * 0.5f,
                h - 16f * d - (pillH - layout.height) * 0.5f,
            )

            // Status text left above progress bar
            fontBody.color = Color.WHITE
            fontBody.draw(b, status, barMarginX, barY + barH + fontBody.lineHeight + 6f * d)

            // Percentage right above progress bar
            val pctText = "$pct%"
            layout.setText(fontTitle, pctText)
            fontTitle.color = Color(1.0f, 0.84f, 0.20f, 1f)
            fontTitle.draw(b, pctText, barMarginX + barW - layout.width, barY + barH + layout.height + 8f * d)

            // Rotating tactical tip below progress bar
            val tip = tips[tipIndex]
            layout.setText(fontSmall, tip)
            fontSmall.color = Color(0.82f, 0.91f, 1.0f, 0.92f)
            fontSmall.draw(b, tip, (w - layout.width) * 0.5f, barY - 12f * d)

            // Version bottom-right
            val ver = "FRAGGO NATIVE v1.0"
            layout.setText(fontSmall, ver)
            fontSmall.color = Color(0.70f, 0.80f, 0.95f, 0.72f)
            fontSmall.draw(b, ver, w - layout.width - 18f * d, fontSmall.lineHeight + 10f * d)
        }

        if (!transitioned && elapsed >= durationSec) {
            transitioned = true
            game.openLobby()
        }
    }

    private fun drawCover(batch: SpriteBatch, tex: Texture, screenW: Float, screenH: Float) {
        val texW = tex.width.toFloat()
        val texH = tex.height.toFloat()
        val screenRatio = screenW / screenH
        val texRatio = texW / texH

        val srcW: Float
        val srcH: Float
        val srcX: Float
        val srcY: Float
        if (texRatio > screenRatio) {
            srcH = texH
            srcW = texH * screenRatio
            srcX = (texW - srcW) * 0.5f
            srcY = 0f
        } else {
            srcW = texW
            srcH = texW / screenRatio
            srcX = 0f
            srcY = (texH - srcH) * 0.5f
        }
        batch.draw(
            tex,
            0f, 0f, screenW, screenH,
            srcX.toInt(), srcY.toInt(), srcW.toInt(), srcH.toInt(),
            false, false,
        )
    }

    override fun dispose() {
        bannerTex?.dispose()
        batch.dispose()
        shapes.dispose()
        fontTitle.dispose()
        fontBody.dispose()
        fontSmall.dispose()
    }
}
