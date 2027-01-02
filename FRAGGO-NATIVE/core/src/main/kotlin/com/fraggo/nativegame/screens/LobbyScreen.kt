package com.fraggo.nativegame.screens

import com.badlogic.gdx.Gdx
import com.badlogic.gdx.InputAdapter
import com.badlogic.gdx.graphics.Color
import com.badlogic.gdx.graphics.GL20
import com.badlogic.gdx.graphics.PerspectiveCamera
import com.badlogic.gdx.graphics.VertexAttributes.Usage
import com.badlogic.gdx.graphics.g2d.BitmapFont
import com.badlogic.gdx.graphics.g2d.GlyphLayout
import com.badlogic.gdx.graphics.g2d.SpriteBatch
import com.badlogic.gdx.graphics.g3d.Material
import com.badlogic.gdx.graphics.g3d.Model
import com.badlogic.gdx.graphics.g3d.ModelBatch
import com.badlogic.gdx.graphics.g3d.ModelInstance
import com.badlogic.gdx.graphics.g3d.attributes.ColorAttribute
import com.badlogic.gdx.graphics.g3d.attributes.FloatAttribute
import com.badlogic.gdx.graphics.g3d.attributes.TextureAttribute
import com.badlogic.gdx.graphics.g3d.utils.ModelBuilder
import com.badlogic.gdx.graphics.glutils.ShapeRenderer
import com.badlogic.gdx.math.Matrix3
import com.badlogic.gdx.math.Rectangle
import com.badlogic.gdx.math.Vector3
import com.fraggo.nativegame.FraggoGame
import com.fraggo.nativegame.character.HeroCatalog
import com.fraggo.nativegame.character.HeroRig
import com.fraggo.nativegame.combat.WeaponCatalog
import com.fraggo.nativegame.match.TeamSide
import com.fraggo.nativegame.net.LocalOfflineTransport
import com.fraggo.nativegame.render.LightingRig
import com.fraggo.nativegame.render.ProceduralTextureFactory
import com.fraggo.nativegame.render.SolarisSkybox
import com.fraggo.nativegame.ui.UiButton
import com.fraggo.nativegame.world.MapCatalog
import ktx.app.KtxScreen
import ktx.graphics.use
import java.util.Locale

/**
 * Phase 5: 3D Character Selection Lobby.
 *
 * Displays the currently selected hero on an illuminated Solaris pedestal with
 * real-time shadows and skybox, hero carousel, weapon/ability stats, map selector,
 * quality preset toggle, persistent career stats, and PLAY MATCH action.
 */
class LobbyScreen(
    private val game: FraggoGame,
) : KtxScreen {

    private lateinit var textures: ProceduralTextureFactory
    private lateinit var skybox: SolarisSkybox
    private lateinit var lighting: LightingRig
    private lateinit var modelBatch: ModelBatch
    private lateinit var hudBatch: SpriteBatch
    private lateinit var shapes: ShapeRenderer
    private lateinit var fontTitle: BitmapFont
    private lateinit var fontBody: BitmapFont
    private lateinit var camera: PerspectiveCamera
    private val layout = GlyphLayout()

    private val stageModels = mutableListOf<Model>()
    private val stageInstances = mutableListOf<ModelInstance>()
    private var heroRig: HeroRig? = null
    private var heroIndex: Int = 0
    private var mapIndex: Int = 0
    private var heroYawDeg: Float = 24f
    private var autoRotate: Boolean = true
    private var dragPointer: Int = -1
    private var lastDragX: Float = 0f

    private val buttons = mutableListOf<UiButton>()
    private val transport = LocalOfflineTransport()
    private val pedestalCenter = Vector3(0f, 0f, 0f)
    private val heroPos = Vector3(0f, 0.22f, 0f)

    private var careerWins = 0
    private var careerMatches = 0
    private var careerElims = 0

    override fun show() {
        val w = Gdx.graphics.width.toFloat().coerceAtLeast(1f)
        val h = Gdx.graphics.height.toFloat().coerceAtLeast(1f)

        val prefs = Gdx.app.getPreferences("fraggo_native_stats")
        careerWins = prefs.getInteger("wins", 0)
        careerMatches = prefs.getInteger("matches", 0)
        careerElims = prefs.getInteger("elims", 0)

        textures = ProceduralTextureFactory()
        skybox = SolarisSkybox()
        lighting = LightingRig(game.qualityProfile)
        modelBatch = ModelBatch()
        hudBatch = SpriteBatch()
        shapes = ShapeRenderer()

        val density = Gdx.graphics.density.coerceIn(1f, 3.5f)
        fontTitle = BitmapFont().apply { data.setScale((density * 1.45f).coerceIn(1.4f, 3.2f)) }
        fontBody = BitmapFont().apply { data.setScale((density * 0.98f).coerceIn(1.05f, 2.3f)) }

        camera = PerspectiveCamera(46f, w, h).apply {
            position.set(0.3f, 1.55f, 4.9f)
            lookAt(0f, 1.10f, 0f)
            near = 0.2f
            far = 120f
            update()
        }

        buildPedestal()
        spawnSelectedHero()
        layoutButtons(w, h)

        Gdx.input.inputProcessor = object : InputAdapter() {
            override fun touchDown(screenX: Int, screenY: Int, pointer: Int, button: Int): Boolean {
                val x = screenX.toFloat()
                val y = Gdx.graphics.height - screenY.toFloat()
                val hit = buttons.firstOrNull { it.bounds.contains(x, y) }
                if (hit != null) {
                    hit.onClick()
                    return true
                }
                if (dragPointer == -1) {
                    dragPointer = pointer
                    lastDragX = x
                    autoRotate = false
                }
                return true
            }

            override fun touchDragged(screenX: Int, screenY: Int, pointer: Int): Boolean {
                if (pointer != dragPointer) return false
                val x = screenX.toFloat()
                heroYawDeg += (x - lastDragX) * 0.55f
                lastDragX = x
                return true
            }

            override fun touchUp(screenX: Int, screenY: Int, pointer: Int, button: Int): Boolean {
                if (pointer == dragPointer) dragPointer = -1
                return true
            }
        }
    }

    private fun buildPedestal() {
        val builder = ModelBuilder()
        val litTex = (Usage.Position or Usage.Normal or Usage.TextureCoordinates).toLong()
        val lit = (Usage.Position or Usage.Normal).toLong()

        val floor = builder.createBox(
            26f, 0.3f, 26f,
            Material(
                TextureAttribute.createDiffuse(textures.arenaFloorTexture),
                ColorAttribute.createSpecular(Color(0.28f, 0.42f, 0.65f, 1f)),
                FloatAttribute.createShininess(22f),
            ),
            litTex,
        )
        floor.meshes.firstOrNull()?.transformUV(Matrix3().scale(5f, 5f))
        val disc = builder.createCylinder(
            2.6f, 0.22f, 2.6f, 32,
            Material(
                ColorAttribute.createDiffuse(Color(0.10f, 0.20f, 0.42f, 1f)),
                ColorAttribute.createSpecular(Color(0.45f, 0.85f, 1f, 1f)),
                FloatAttribute.createShininess(38f),
            ),
            lit,
        )
        val ring = builder.createCylinder(
            2.82f, 0.06f, 2.82f, 32,
            Material(ColorAttribute.createDiffuse(Color(1.0f, 0.83f, 0.16f, 1f))),
            lit,
        )
        stageModels += listOf(floor, disc, ring)
        stageInstances += ModelInstance(floor).apply { transform.setToTranslation(0f, -0.15f, 0f) }
        stageInstances += ModelInstance(disc).apply { transform.setToTranslation(0f, 0.11f, 0f) }
        stageInstances += ModelInstance(ring).apply { transform.setToTranslation(0f, 0.03f, 0f) }
    }

    private fun spawnSelectedHero() {
        heroRig?.dispose()
        val spec = HeroCatalog.HEROES[heroIndex]
        heroRig = HeroRig(spec, TeamSide.BLUE.color)
        autoRotate = true
    }

    private fun layoutButtons(w: Float, h: Float) {
        buttons.clear()
        val d = Gdx.graphics.density.coerceIn(1f, 3.5f)
        val m = 16f * d
        val btnH = 44f * d

        // Top-right: Quality preset toggle
        buttons += UiButton(
            id = "qual",
            label = { "QUAL: ${game.qualityProfile.label}" },
            bounds = Rectangle(w - m - 118f * d, h - m - btnH, 118f * d, btnH),
            accent = Color(0.75f, 0.52f, 0.98f, 1f),
            onClick = {
                game.qualityProfile = game.qualityProfile.next()
                lighting.setQuality(game.qualityProfile)
            },
        )

        // Hero cycle buttons (bottom-center flanking pedestal)
        buttons += UiButton(
            id = "prev_hero",
            label = { "< HERO" },
            bounds = Rectangle(w * 0.5f - 190f * d, m + 16f * d, 96f * d, btnH),
            accent = Color(0.22f, 0.74f, 0.97f, 1f),
            onClick = {
                heroIndex = (heroIndex - 1 + HeroCatalog.HEROES.size) % HeroCatalog.HEROES.size
                spawnSelectedHero()
            },
        )
        buttons += UiButton(
            id = "next_hero",
            label = { "HERO >" },
            bounds = Rectangle(w * 0.5f + 94f * d, m + 16f * d, 96f * d, btnH),
            accent = Color(0.22f, 0.74f, 0.97f, 1f),
            onClick = {
                heroIndex = (heroIndex + 1) % HeroCatalog.HEROES.size
                spawnSelectedHero()
            },
        )

        // Right column: Map picker + PLAY MATCH CTA
        val rightW = 210f * d
        val rightX = w - m - rightW
        buttons += UiButton(
            id = "map",
            label = { "MAP: ${MapCatalog.MAPS[mapIndex].name}" },
            bounds = Rectangle(rightX, m + btnH + 28f * d, rightW, btnH),
            accent = Color(0.22f, 0.88f, 0.96f, 1f),
            onClick = {
                mapIndex = (mapIndex + 1) % MapCatalog.MAPS.size
            },
        )
        buttons += UiButton(
            id = "play",
            label = { "PLAY MATCH" },
            bounds = Rectangle(rightX, m + 12f * d, rightW, btnH + 10f * d),
            accent = Color(1.0f, 0.83f, 0.15f, 1f),
            fillWhenActive = true,
            isActive = { true },
            onClick = {
                val hero = HeroCatalog.HEROES[heroIndex]
                val map = MapCatalog.MAPS[mapIndex]
                game.startMatch(hero.id, map.id)
            },
        )
    }

    override fun render(delta: Float) {
        val dt = delta.coerceIn(0.001f, 0.05f)
        if (autoRotate) heroYawDeg = (heroYawDeg + dt * 22f) % 360f
        heroRig?.updatePose(heroPos, heroYawDeg, 0f, true, 0f, 0f, false, 0f, true, dt)

        if (lighting.shadowsEnabled) {
            val casters = heroRig?.getShadowCasters() ?: emptyList()
            lighting.renderShadowPass(pedestalCenter, casters)
        }

        Gdx.gl.glViewport(0, 0, Gdx.graphics.width, Gdx.graphics.height)
        Gdx.gl.glClearColor(0.03f, 0.07f, 0.18f, 1f)
        Gdx.gl.glClear(GL20.GL_COLOR_BUFFER_BIT or GL20.GL_DEPTH_BUFFER_BIT)

        skybox.render(camera)
        modelBatch.begin(camera)
        stageInstances.forEach { modelBatch.render(it, lighting.environment) }
        heroRig?.render(modelBatch, lighting.environment)
        modelBatch.end()

        renderHud()
    }

    private fun renderHud() {
        val w = Gdx.graphics.width.toFloat()
        val h = Gdx.graphics.height.toFloat()
        val d = Gdx.graphics.density.coerceIn(1f, 3.5f)
        val m = 16f * d
        val hero = HeroCatalog.HEROES[heroIndex]
        val primary = WeaponCatalog.byId(hero.primaryWeaponId)
        val secondary = WeaponCatalog.byId(hero.secondaryWeaponId)
        val map = MapCatalog.MAPS[mapIndex]

        Gdx.gl.glEnable(GL20.GL_BLEND)
        Gdx.gl.glBlendFunc(GL20.GL_SRC_ALPHA, GL20.GL_ONE_MINUS_SRC_ALPHA)

        shapes.projectionMatrix.setToOrtho2D(0f, 0f, w, h)
        shapes.begin(ShapeRenderer.ShapeType.Filled)
        // Left hero info card
        shapes.color = Color(0.024f, 0.062f, 0.16f, 0.80f)
        shapes.rect(m, h * 0.24f, 250f * d, h * 0.56f)

        // Buttons
        for (btn in buttons) {
            shapes.color = if (btn.isActive()) btn.accent else Color(0.05f, 0.12f, 0.26f, 0.88f)
            shapes.rect(btn.bounds.x, btn.bounds.y, btn.bounds.width, btn.bounds.height)
        }
        shapes.end()

        shapes.begin(ShapeRenderer.ShapeType.Line)
        shapes.color = hero.accentColor
        shapes.rect(m, h * 0.24f, 250f * d, h * 0.56f)
        for (btn in buttons) {
            shapes.color = btn.accent
            shapes.rect(btn.bounds.x, btn.bounds.y, btn.bounds.width, btn.bounds.height)
        }
        shapes.end()

        hudBatch.projectionMatrix.setToOrtho2D(0f, 0f, w, h)
        hudBatch.use { batch ->
            val topY = h - m
            fontTitle.color = Color(1.0f, 0.83f, 0.15f, 1f)
            fontTitle.draw(batch, "FRAGGO NATIVE", m, topY)

            fontBody.color = Color(0.55f, 0.85f, 1.0f, 1f)
            fontBody.draw(
                batch,
                "${transport.modeLabel}  •  Wins: $careerWins/$careerMatches  •  Elims: $careerElims",
                m,
                topY - fontTitle.lineHeight * 0.92f,
            )

            // Hero card contents
            var cy = h * 0.77f
            val lx = m + 12f * d
            val step = fontBody.lineHeight * 1.32f
            fontTitle.color = hero.accentColor
            fontTitle.draw(batch, hero.name, lx, cy)
            cy -= fontTitle.lineHeight * 0.95f

            fontBody.color = Color.WHITE
            fontBody.draw(batch, "${hero.role.label}  •  ${String.format(Locale.US, "%.2fm", hero.heightMeters)}", lx, cy)
            cy -= step
            fontBody.color = Color(0.28f, 0.92f, 0.68f, 1f)
            fontBody.draw(batch, "HP: ${hero.maxHp}   SPD: ${hero.moveSpeed}", lx, cy)
            cy -= step
            fontBody.color = Color(0.84f, 0.89f, 0.98f, 1f)
            fontBody.draw(batch, "1: ${primary.name}", lx, cy)
            cy -= step
            fontBody.draw(batch, "2: ${secondary.name}", lx, cy)
            cy -= step * 1.15f
            fontBody.color = Color(1.0f, 0.83f, 0.16f, 1f)
            fontBody.draw(batch, "ABILITY: ${hero.ability.displayName}", lx, cy)
            cy -= step
            fontBody.color = Color(0.74f, 0.82f, 0.94f, 1f)
            fontBody.draw(batch, hero.ability.summary, lx, cy, 224f * d, -1, true)

            // Map subtitle above right button
            fontBody.color = map.accentColor
            fontBody.draw(batch, map.subtitle, w - m - 210f * d, m + 124f * d)

            // Disclaimer footer
            fontBody.color = Color(0.80f, 0.72f, 0.85f, 0.85f)
            fontBody.draw(
                batch,
                "Drag hero to rotate • Procedural articulated rig (ready for glTF/GLB swap)",
                m,
                m + fontBody.lineHeight,
            )

            // Button labels
            for (btn in buttons) {
                val txt = btn.label()
                layout.setText(fontBody, txt)
                fontBody.color = if (btn.isActive()) Color(0.05f, 0.08f, 0.18f, 1f) else Color.WHITE
                fontBody.draw(
                    batch,
                    txt,
                    btn.bounds.x + (btn.bounds.width - layout.width) * 0.5f,
                    btn.bounds.y + (btn.bounds.height + layout.height) * 0.5f,
                )
            }
        }
    }

    override fun resize(width: Int, height: Int) {
        if (width <= 0 || height <= 0) return
        camera.viewportWidth = width.toFloat()
        camera.viewportHeight = height.toFloat()
        camera.update()
        layoutButtons(width.toFloat(), height.toFloat())
    }

    override fun dispose() {
        heroRig?.dispose()
        stageModels.forEach { it.dispose() }
        textures.dispose()
        skybox.dispose()
        lighting.dispose()
        modelBatch.dispose()
        hudBatch.dispose()
        shapes.dispose()
        fontTitle.dispose()
        fontBody.dispose()
    }
}
