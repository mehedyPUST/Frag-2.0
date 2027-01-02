package com.fraggo.nativegame.screens

import com.badlogic.gdx.Gdx
import com.badlogic.gdx.InputAdapter
import com.badlogic.gdx.graphics.Color
import com.badlogic.gdx.graphics.GL20
import com.badlogic.gdx.graphics.g2d.BitmapFont
import com.badlogic.gdx.graphics.g2d.GlyphLayout
import com.badlogic.gdx.graphics.g2d.SpriteBatch
import com.badlogic.gdx.graphics.glutils.ShapeRenderer
import com.badlogic.gdx.math.Rectangle
import com.fraggo.nativegame.FraggoGame
import com.fraggo.nativegame.match.MatchResultSummary
import com.fraggo.nativegame.ui.UiButton
import ktx.app.KtxScreen
import ktx.graphics.use

/**
 * Post-match statistics and rematch/lobby summary screen.
 */
class MatchResultScreen(
    private val game: FraggoGame,
    private val summary: MatchResultSummary,
    private val heroId: String,
    private val mapId: String,
) : KtxScreen {

    private lateinit var batch: SpriteBatch
    private lateinit var shapes: ShapeRenderer
    private lateinit var fontBig: BitmapFont
    private lateinit var fontBody: BitmapFont
    private val layout = GlyphLayout()
    private val buttons = mutableListOf<UiButton>()

    override fun show() {
        batch = SpriteBatch()
        shapes = ShapeRenderer()
        val d = Gdx.graphics.density.coerceIn(1f, 3.5f)
        fontBig = BitmapFont().apply { data.setScale((d * 2.1f).coerceIn(2.0f, 4.4f)) }
        fontBody = BitmapFont().apply { data.setScale((d * 1.15f).coerceIn(1.2f, 2.5f)) }
        layoutButtons(Gdx.graphics.width.toFloat(), Gdx.graphics.height.toFloat())

        Gdx.input.inputProcessor = object : InputAdapter() {
            override fun touchDown(screenX: Int, screenY: Int, pointer: Int, button: Int): Boolean {
                val x = screenX.toFloat()
                val y = Gdx.graphics.height - screenY.toFloat()
                val hit = buttons.firstOrNull { it.bounds.contains(x, y) }
                if (hit != null) {
                    hit.onClick()
                    return true
                }
                return false
            }
        }
    }

    private fun layoutButtons(w: Float, h: Float) {
        buttons.clear()
        val d = Gdx.graphics.density.coerceIn(1f, 3.5f)
        val bw = 180f * d
        val bh = 48f * d
        val gap = 20f * d
        val y = h * 0.16f
        buttons += UiButton(
            id = "rematch",
            label = { "REMATCH" },
            bounds = Rectangle(w * 0.5f - bw - gap * 0.5f, y, bw, bh),
            accent = Color(1.0f, 0.83f, 0.15f, 1f),
            isActive = { true },
            onClick = { game.startMatch(heroId, mapId) },
        )
        buttons += UiButton(
            id = "lobby",
            label = { "BACK TO LOBBY" },
            bounds = Rectangle(w * 0.5f + gap * 0.5f, y, bw, bh),
            accent = Color(0.22f, 0.74f, 0.97f, 1f),
            onClick = { game.openLobby() },
        )
    }

    override fun render(delta: Float) {
        val w = Gdx.graphics.width.toFloat()
        val h = Gdx.graphics.height.toFloat()
        val accent = if (summary.victory) Color(1.0f, 0.83f, 0.15f, 1f) else Color(1.0f, 0.30f, 0.42f, 1f)

        Gdx.gl.glViewport(0, 0, Gdx.graphics.width, Gdx.graphics.height)
        if (summary.victory) Gdx.gl.glClearColor(0.03f, 0.08f, 0.22f, 1f)
        else Gdx.gl.glClearColor(0.16f, 0.03f, 0.08f, 1f)
        Gdx.gl.glClear(GL20.GL_COLOR_BUFFER_BIT)

        val d = Gdx.graphics.density.coerceIn(1f, 3.5f)
        val cardW = (520f * d).coerceAtMost(w * 0.86f)
        val cardH = (210f * d).coerceAtMost(h * 0.54f)
        val cx = (w - cardW) * 0.5f
        val cy = h * 0.32f

        shapes.projectionMatrix.setToOrtho2D(0f, 0f, w, h)
        shapes.begin(ShapeRenderer.ShapeType.Filled)
        shapes.color = Color(0.04f, 0.09f, 0.20f, 0.92f)
        shapes.rect(cx, cy, cardW, cardH)
        for (btn in buttons) {
            shapes.color = if (btn.isActive()) btn.accent else Color(0.07f, 0.16f, 0.34f, 0.95f)
            shapes.rect(btn.bounds.x, btn.bounds.y, btn.bounds.width, btn.bounds.height)
        }
        shapes.end()

        shapes.begin(ShapeRenderer.ShapeType.Line)
        shapes.color = accent
        shapes.rect(cx, cy, cardW, cardH)
        for (btn in buttons) {
            shapes.color = btn.accent
            shapes.rect(btn.bounds.x, btn.bounds.y, btn.bounds.width, btn.bounds.height)
        }
        shapes.end()

        batch.projectionMatrix.setToOrtho2D(0f, 0f, w, h)
        batch.use { b ->
            val title = if (summary.victory) "VICTORY" else "DEFEAT"
            layout.setText(fontBig, title)
            fontBig.color = accent
            fontBig.draw(b, title, (w - layout.width) * 0.5f, h * 0.88f)

            val scoreLine = "${summary.mapName}   •   BLUE ${summary.blueKills}  –  ${summary.redKills} RED"
            layout.setText(fontBody, scoreLine)
            fontBody.color = Color.WHITE
            fontBody.draw(b, scoreLine, (w - layout.width) * 0.5f, cy + cardH - 22f * d)

            val row1 = "HERO: ${summary.heroName}     K / D: ${summary.playerKills} / ${summary.playerDeaths}"
            layout.setText(fontBody, row1)
            fontBody.color = Color(0.75f, 0.90f, 1.0f, 1f)
            fontBody.draw(b, row1, (w - layout.width) * 0.5f, cy + cardH * 0.58f)

            val row2 = "DAMAGE: ${summary.playerDamage}     ACCURACY: ${summary.accuracyPct}%"
            layout.setText(fontBody, row2)
            fontBody.color = Color(0.32f, 0.94f, 0.72f, 1f)
            fontBody.draw(b, row2, (w - layout.width) * 0.5f, cy + cardH * 0.36f)

            val career = "CAREER SAVED  •  WINS: ${summary.careerWins}/${summary.careerMatches}   ELIMS: ${summary.careerElims}"
            layout.setText(fontBody, career)
            fontBody.color = Color(1.0f, 0.83f, 0.16f, 1f)
            fontBody.draw(b, career, (w - layout.width) * 0.5f, cy + 28f * d)

            for (btn in buttons) {
                val txt = btn.label()
                layout.setText(fontBody, txt)
                fontBody.color = if (btn.isActive()) Color(0.05f, 0.08f, 0.18f, 1f) else Color.WHITE
                fontBody.draw(
                    b,
                    txt,
                    btn.bounds.x + (btn.bounds.width - layout.width) * 0.5f,
                    btn.bounds.y + (btn.bounds.height + layout.height) * 0.5f,
                )
            }
        }
    }

    override fun resize(width: Int, height: Int) {
        if (width <= 0 || height <= 0) return
        layoutButtons(width.toFloat(), height.toFloat())
    }

    override fun dispose() {
        batch.dispose()
        shapes.dispose()
        fontBig.dispose()
        fontBody.dispose()
    }
}
