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
import com.fraggo.nativegame.character.HeroCatalog
import com.fraggo.nativegame.world.MapCatalog
import ktx.app.KtxScreen
import ktx.graphics.use
import kotlin.math.ceil
import kotlin.math.sin

/**
 * 5-second match preparation loading screen shown whenever starting or rematching
 * any match, featuring `assets/loading_match.jpg`, selected map/hero summary,
 * 5-second countdown, and animated progress bar before entering [MatchScreen].
 */
class MatchLoadingScreen(
    private val game: FraggoGame,
    private val heroId: String,
    private val mapId: String,
    private val durationSec: Float = 5.0f,
) : KtxScreen {

    private lateinit var batch: SpriteBatch
    private lateinit var shapes: ShapeRenderer
    private lateinit var fontBig: BitmapFont
    private lateinit var fontBody: BitmapFont
    private lateinit var fontSmall: BitmapFont
    private var bannerTex: Texture? = null
    private val layout = GlyphLayout()

    private val hero = HeroCatalog.byId(heroId)
    private val mapDef = MapCatalog.byId(mapId)
    private var elapsed = 0f
    private var transitioned = false

    override fun show() {
        batch = SpriteBatch()
        shapes = ShapeRenderer()

        val d = Gdx.graphics.density.coerceIn(1f, 3.5f)
        fontBig = BitmapFont().apply { data.setScale((d * 1.65f).coerceIn(1.7f, 3.6f)) }
        fontBody = BitmapFont().apply { data.setScale((d * 1.08f).coerceIn(1.1f, 2.3f)) }
        fontSmall = BitmapFont().apply { data.setScale((d * 0.90f).coerceIn(0.95f, 1.95f)) }

        val file = Gdx.files.internal("loading_match.jpg")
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
        Gdx.gl.glClearColor(0.14f, 0.06f, 0.02f, 1f)
        Gdx.gl.glClear(GL20.GL_COLOR_BUFFER_BIT)

        val tex = bannerTex
        if (tex != null) {
            batch.projectionMatrix.setToOrtho2D(0f, 0f, w, h)
            batch.use { b ->
                drawCover(b, tex, w, h)
            }
        }

        Gdx.gl.glEnable(GL20.GL_BLEND)
        Gdx.gl.glBlendFunc(GL20.GL_SRC_ALPHA, GL20.GL_ONE_MINUS_SRC_ALPHA)

        val barH = (12f * d).coerceAtLeast(9f)
        val barMarginX = w * 0.08f
        val barW = w - barMarginX * 2f
        val barY = h * 0.11f

        val topPanelW = (350f * d).coerceAtMost(w * 0.52f)
        val topPanelH = 66f * d
        val badgeSize = 68f * d
        val secsLeft = ceil((durationSec - elapsed).coerceAtLeast(0f)).toInt().coerceAtLeast(1)

        shapes.projectionMatrix.setToOrtho2D(0f, 0f, w, h)
        shapes.begin(ShapeRenderer.ShapeType.Filled)
        // Bottom scrim
        shapes.rect(
            0f, 0f, w, h * 0.29f,
            Color(0.05f, 0.02f, 0.01f, 0.90f),
            Color(0.05f, 0.02f, 0.01f, 0.90f),
            Color(0.05f, 0.02f, 0.01f, 0.0f),
            Color(0.05f, 0.02f, 0.01f, 0.0f),
        )
        // Top-left match info card
        shapes.color = Color(0.04f, 0.06f, 0.14f, 0.80f)
        shapes.rect(18f * d, h - topPanelH - 16f * d, topPanelW, topPanelH)

        // Top-right 5s countdown card
        shapes.color = Color(0.08f, 0.04f, 0.02f, 0.82f)
        shapes.rect(w - badgeSize - 18f * d, h - badgeSize - 16f * d, badgeSize, badgeSize)

        // Progress track & fiery gradient fill
        shapes.color = Color(0.14f, 0.08f, 0.04f, 0.88f)
        shapes.rect(barMarginX, barY, barW, barH)

        val fillW = barW * progress
        if (fillW > 1f) {
            shapes.rect(
                barMarginX, barY, fillW, barH,
                Color(1.0f, 0.26f, 0.12f, 1f),
                Color(1.0f, 0.88f, 0.20f, 1f),
                Color(1.0f, 0.88f, 0.20f, 1f),
                Color(1.0f, 0.26f, 0.12f, 1f),
            )
            val pulse = 0.6f + 0.4f * sin(elapsed * 14f)
            shapes.color = Color(1f, 1f, 0.9f, pulse)
            shapes.rect((barMarginX + fillW - 10f * d).coerceAtLeast(barMarginX), barY, 10f * d, barH)
        }
        shapes.end()

        shapes.begin(ShapeRenderer.ShapeType.Line)
        shapes.color = mapDef.accentColor
        shapes.rect(18f * d, h - topPanelH - 16f * d, topPanelW, topPanelH)
        shapes.color = Color(1.0f, 0.83f, 0.16f, 0.9f)
        shapes.rect(w - badgeSize - 18f * d, h - badgeSize - 16f * d, badgeSize, badgeSize)
        shapes.rect(barMarginX, barY, barW, barH)
        shapes.end()

        val status = when {
            progress < 0.35f -> "PREPARING 3v3 SQUADS..."
            progress < 0.70f -> "LOADING ${mapDef.name}..."
            progress < 0.95f -> "SPAWNING ${hero.name}..."
            else -> "DEPLOYING!"
        }
        val pct = (progress * 100f).toInt().coerceIn(0, 100)

        batch.projectionMatrix.setToOrtho2D(0f, 0f, w, h)
        batch.use { b ->
            // Top-left card text
            fontBody.color = mapDef.accentColor
            fontBody.draw(b, mapDef.name, 30f * d, h - 26f * d)
            fontSmall.color = Color.WHITE
            fontSmall.draw(
                b,
                "HERO: ${hero.name} (${hero.role.label})  •  FIRST TO 15 KOs",
                30f * d,
                h - 52f * d,
            )

            // Top-right countdown number
            val cdStr = "$secsLeft"
            layout.setText(fontBig, cdStr)
            fontBig.color = Color(1.0f, 0.86f, 0.20f, 1f)
            fontBig.draw(
                b,
                cdStr,
                w - badgeSize - 18f * d + (badgeSize - layout.width) * 0.5f,
                h - 16f * d - (badgeSize - layout.height) * 0.5f,
            )

            // Status & pct
            fontBody.color = Color.WHITE
            fontBody.draw(b, status, barMarginX, barY + barH + fontBody.lineHeight + 6f * d)

            val pctText = "$pct%"
            layout.setText(fontBig, pctText)
            fontBig.color = Color(1.0f, 0.86f, 0.22f, 1f)
            fontBig.draw(b, pctText, barMarginX + barW - layout.width, barY + barH + layout.height + 6f * d)

            val sub = "MATCH START IN ${secsLeft}s  •  ${mapDef.subtitle}"
            layout.setText(fontSmall, sub)
            fontSmall.color = Color(1.0f, 0.94f, 0.82f, 0.92f)
            fontSmall.draw(b, sub, (w - layout.width) * 0.5f, barY - 12f * d)
        }

        if (!transitioned && elapsed >= durationSec) {
            transitioned = true
            game.enterMatch(heroId, mapId)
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
        fontBig.dispose()
        fontBody.dispose()
        fontSmall.dispose()
    }
}
