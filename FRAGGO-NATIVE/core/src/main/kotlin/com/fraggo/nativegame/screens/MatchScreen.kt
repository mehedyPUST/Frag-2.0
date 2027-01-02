package com.fraggo.nativegame.screens

import com.badlogic.gdx.Gdx
import com.badlogic.gdx.InputAdapter
import com.badlogic.gdx.graphics.Color
import com.badlogic.gdx.graphics.GL20
import com.badlogic.gdx.graphics.PerspectiveCamera
import com.badlogic.gdx.graphics.g2d.BitmapFont
import com.badlogic.gdx.graphics.g2d.GlyphLayout
import com.badlogic.gdx.graphics.g2d.SpriteBatch
import com.badlogic.gdx.graphics.g3d.ModelBatch
import com.badlogic.gdx.graphics.g3d.ModelInstance
import com.badlogic.gdx.graphics.glutils.ShapeRenderer
import com.badlogic.gdx.math.Circle
import com.badlogic.gdx.math.Rectangle
import com.badlogic.gdx.math.Vector2
import com.fraggo.nativegame.FraggoGame
import com.fraggo.nativegame.combat.CombatAudio
import com.fraggo.nativegame.combat.ParticleFxSystem
import com.fraggo.nativegame.match.MatchPhase
import com.fraggo.nativegame.match.MatchSession
import com.fraggo.nativegame.match.TeamSide
import com.fraggo.nativegame.render.LightingRig
import com.fraggo.nativegame.render.ProceduralTextureFactory
import com.fraggo.nativegame.render.SolarisSkybox
import com.fraggo.nativegame.render.ThirdPersonCameraRig
import com.fraggo.nativegame.ui.UiButton
import com.fraggo.nativegame.world.BattleMap
import com.fraggo.nativegame.world.MapCatalog
import ktx.app.KtxScreen
import ktx.graphics.use
import kotlin.math.ceil
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.sin

/**
 * Full real-time 3v3 third-person shooter match screen (Phase 7).
 *
 * Features multi-touch-isolated controls (virtual analog joystick, look/aim drag pad,
 * hold-to-fire, ADS toggle, jump, reload, weapon swap, hero ability, pause menu),
 * live radar mini-map, dynamic crosshair + hit markers, killfeed, shadow-mapped
 * 3D lighting, particle tracers/sparks, and automatic transition to [MatchResultScreen].
 */
class MatchScreen(
    private val game: FraggoGame,
    private val heroId: String,
    private val mapId: String,
) : KtxScreen {

    private lateinit var textures: ProceduralTextureFactory
    private lateinit var skybox: SolarisSkybox
    private lateinit var lighting: LightingRig
    private lateinit var battleMap: BattleMap
    private lateinit var fx: ParticleFxSystem
    private lateinit var audio: CombatAudio
    private lateinit var session: MatchSession
    private lateinit var modelBatch: ModelBatch
    private lateinit var hudBatch: SpriteBatch
    private lateinit var shapes: ShapeRenderer
    private lateinit var fontBig: BitmapFont
    private lateinit var fontBody: BitmapFont
    private lateinit var fontSmall: BitmapFont
    private lateinit var cameraRig: ThirdPersonCameraRig

    private val layout = GlyphLayout()
    private val cachedCasters = ArrayList<ModelInstance>(128)
    private var paused = false
    private var finishedDispatched = false

    // Multi-touch isolated control states
    private var joystickPointer = -1
    private val joyCenter = Vector2()
    private val joyKnob = Vector2()
    private var joyRadius = 74f
    private var moveRight = 0f
    private var moveForward = 0f

    private var lookPointer = -1
    private var lastLookX = 0f
    private var lastLookY = 0f

    private var firePointer = -1
    private var pendingJump = false
    private var pendingAbility = false

    // Action touch zones
    private val fireCircle = Circle()
    private val adsCircle = Circle()
    private val jumpCircle = Circle()
    private val abilityCircle = Circle()
    private val reloadRect = Rectangle()
    private val swapRect = Rectangle()
    private val pauseRect = Rectangle()
    private val pauseButtons = mutableListOf<UiButton>()

    override fun show() {
        val w = Gdx.graphics.width.toFloat().coerceAtLeast(1f)
        val h = Gdx.graphics.height.toFloat().coerceAtLeast(1f)
        val d = Gdx.graphics.density.coerceIn(1f, 3.5f)

        textures = ProceduralTextureFactory()
        skybox = SolarisSkybox()
        lighting = LightingRig(game.qualityProfile)
        battleMap = BattleMap(MapCatalog.byId(mapId), textures)
        fx = ParticleFxSystem()
        audio = CombatAudio()
        session = MatchSession(heroId, battleMap, fx, audio)
        modelBatch = ModelBatch()
        hudBatch = SpriteBatch()
        shapes = ShapeRenderer()

        fontBig = BitmapFont().apply { data.setScale((d * 1.85f).coerceIn(1.8f, 4.0f)) }
        fontBody = BitmapFont().apply { data.setScale((d * 1.02f).coerceIn(1.05f, 2.25f)) }
        fontSmall = BitmapFont().apply { data.setScale((d * 0.85f).coerceIn(0.9f, 1.85f)) }

        val cam = PerspectiveCamera(60f, w, h).apply {
            near = 0.2f
            far = 160f
        }
        cameraRig = ThirdPersonCameraRig(cam).apply {
            yawDeg = 0f
            pitchDeg = 10f
        }
        cameraRig.update(0.016f, session.player.controller.position, battleMap.colliders)

        layoutControls(w, h)
        attachInput()
    }

    private fun layoutControls(w: Float, h: Float) {
        val d = Gdx.graphics.density.coerceIn(1f, 3.5f)
        val m = 16f * d

        joyRadius = (60f * d).coerceIn(58f, 165f)
        joyCenter.set(m + joyRadius + 16f * d, m + joyRadius + 14f * d)
        joyKnob.set(joyCenter)

        val fireR = (44f * d).coerceIn(46f, 128f)
        fireCircle.set(w - m - fireR - 18f * d, m + fireR + 24f * d, fireR)

        val subR = (28f * d).coerceIn(30f, 84f)
        adsCircle.set(fireCircle.x - fireR - subR - 18f * d, fireCircle.y + 8f * d, subR)
        jumpCircle.set(fireCircle.x + 8f * d, fireCircle.y + fireR + subR + 18f * d, subR)
        abilityCircle.set(fireCircle.x - fireR - subR - 8f * d, fireCircle.y + fireR + 24f * d, subR)

        val smallW = 74f * d
        val smallH = 38f * d
        swapRect.set(w * 0.5f - smallW - 6f * d, m, smallW, smallH)
        reloadRect.set(w * 0.5f + 6f * d, m, smallW, smallH)

        pauseRect.set(w - m - 44f * d, h - m - 40f * d, 44f * d, 40f * d)

        pauseButtons.clear()
        val bw = (220f * d).coerceAtMost(w * 0.5f)
        val bh = 46f * d
        val bx = (w - bw) * 0.5f
        val gap = 14f * d
        pauseButtons += UiButton(
            id = "resume",
            label = { "RESUME" },
            bounds = Rectangle(bx, h * 0.52f, bw, bh),
            accent = Color(0.22f, 0.88f, 0.96f, 1f),
            isActive = { true },
            onClick = { paused = false },
        )
        pauseButtons += UiButton(
            id = "restart",
            label = { "RESTART MATCH" },
            bounds = Rectangle(bx, h * 0.52f - bh - gap, bw, bh),
            accent = Color(1.0f, 0.83f, 0.16f, 1f),
            onClick = { game.startMatch(heroId, mapId) },
        )
        pauseButtons += UiButton(
            id = "lobby",
            label = { "EXIT TO LOBBY" },
            bounds = Rectangle(bx, h * 0.52f - (bh + gap) * 2f, bw, bh),
            accent = Color(1.0f, 0.34f, 0.44f, 1f),
            onClick = { game.openLobby() },
        )
    }

    private fun attachInput() {
        Gdx.input.inputProcessor = object : InputAdapter() {
            override fun touchDown(screenX: Int, screenY: Int, pointer: Int, button: Int): Boolean {
                val x = screenX.toFloat()
                val y = Gdx.graphics.height - screenY.toFloat()

                if (paused) {
                    val hit = pauseButtons.firstOrNull { it.bounds.contains(x, y) }
                    hit?.onClick()
                    return true
                }

                if (pauseRect.contains(x, y)) {
                    paused = true
                    releaseMovement()
                    return true
                }
                if (fireCircle.contains(x, y)) {
                    firePointer = pointer
                    return true
                }
                if (adsCircle.contains(x, y)) {
                    cameraRig.isAiming = !cameraRig.isAiming
                    return true
                }
                if (jumpCircle.contains(x, y)) {
                    pendingJump = true
                    return true
                }
                if (abilityCircle.contains(x, y)) {
                    pendingAbility = true
                    return true
                }
                if (reloadRect.contains(x, y)) {
                    if (session.player.reloadTimer <= 0f && session.player.activeAmmo < session.player.activeWeapon.magSize) {
                        session.player.startReload()
                        audio.onReload()
                    }
                    return true
                }
                if (swapRect.contains(x, y)) {
                    session.player.swapWeapon()
                    return true
                }

                val w = Gdx.graphics.width.toFloat()
                if (x < w * 0.44f && joystickPointer == -1) {
                    joystickPointer = pointer
                    updateJoystick(x, y)
                    return true
                }
                if (lookPointer == -1) {
                    lookPointer = pointer
                    lastLookX = x
                    lastLookY = y
                    return true
                }
                return false
            }

            override fun touchDragged(screenX: Int, screenY: Int, pointer: Int): Boolean {
                if (paused) return true
                val x = screenX.toFloat()
                val y = Gdx.graphics.height - screenY.toFloat()
                when (pointer) {
                    joystickPointer -> updateJoystick(x, y)
                    lookPointer -> {
                        val dx = x - lastLookX
                        val dy = lastLookY - y
                        cameraRig.addLookDelta(dx, dy, sensitivity = if (cameraRig.isAiming) 0.14f else 0.24f)
                        lastLookX = x
                        lastLookY = y
                    }
                }
                return true
            }

            override fun touchUp(screenX: Int, screenY: Int, pointer: Int, button: Int): Boolean {
                when (pointer) {
                    joystickPointer -> releaseMovement()
                    lookPointer -> lookPointer = -1
                    firePointer -> firePointer = -1
                }
                return true
            }
        }
    }

    private fun updateJoystick(x: Float, y: Float) {
        val dx = x - joyCenter.x
        val dy = y - joyCenter.y
        val dist = hypot(dx, dy)
        val clamped = dist.coerceAtMost(joyRadius)
        val nx = if (dist > 0.001f) dx / dist else 0f
        val ny = if (dist > 0.001f) dy / dist else 0f
        joyKnob.set(joyCenter.x + nx * clamped, joyCenter.y + ny * clamped)
        val mag = (clamped / joyRadius).coerceIn(0f, 1f)
        if (mag < 0.08f) {
            moveRight = 0f
            moveForward = 0f
        } else {
            moveRight = nx * mag
            moveForward = ny * mag
        }
    }

    private fun releaseMovement() {
        joystickPointer = -1
        moveRight = 0f
        moveForward = 0f
        joyKnob.set(joyCenter)
    }

    override fun render(delta: Float) {
        val dt = delta.coerceIn(0.001f, 0.05f)

        if (!paused) {
            session.update(
                dt = dt,
                moveRight = moveRight,
                moveForward = moveForward,
                cameraYawDeg = cameraRig.yawDeg,
                cameraPitchDeg = cameraRig.pitchDeg,
                wantJump = pendingJump,
                wantFire = firePointer != -1,
                wantAbility = pendingAbility,
            )
            pendingJump = false
            pendingAbility = false

            val shake = session.consumeShake()
            if (shake > 0f) cameraRig.addShake(shake)

            cameraRig.update(dt, session.player.controller.position, battleMap.colliders)

            if (session.phase == MatchPhase.FINISHED && !finishedDispatched) {
                finishedDispatched = true
                val summary = session.resultSummary
                if (summary != null) {
                    game.openResults(summary, heroId, mapId)
                    return
                }
            }
        }

        // Shadow pass
        if (lighting.shadowsEnabled) {
            cachedCasters.clear()
            cachedCasters.addAll(battleMap.shadowCasters)
            for (u in session.units) {
                cachedCasters.addAll(u.rig.getShadowCasters())
            }
            lighting.renderShadowPass(session.player.controller.position, cachedCasters)
        }

        // Main 3D pass
        Gdx.gl.glViewport(0, 0, Gdx.graphics.width, Gdx.graphics.height)
        Gdx.gl.glClearColor(0.04f, 0.09f, 0.20f, 1f)
        Gdx.gl.glClear(GL20.GL_COLOR_BUFFER_BIT or GL20.GL_DEPTH_BUFFER_BIT)

        skybox.render(cameraRig.camera)

        modelBatch.begin(cameraRig.camera)
        battleMap.render(modelBatch, lighting)
        for (u in session.units) {
            u.rig.render(modelBatch, lighting.environment)
        }
        fx.render(modelBatch)
        modelBatch.end()

        renderHud()
    }

    private fun renderHud() {
        val w = Gdx.graphics.width.toFloat()
        val h = Gdx.graphics.height.toFloat()
        val d = Gdx.graphics.density.coerceIn(1f, 3.5f)
        val m = 16f * d
        val p = session.player
        val hpPct = (p.hp.toFloat() / p.hero.maxHp.toFloat()).coerceIn(0f, 1f)

        Gdx.gl.glEnable(GL20.GL_BLEND)
        Gdx.gl.glBlendFunc(GL20.GL_SRC_ALPHA, GL20.GL_ONE_MINUS_SRC_ALPHA)

        shapes.projectionMatrix.setToOrtho2D(0f, 0f, w, h)
        shapes.begin(ShapeRenderer.ShapeType.Filled)

        // Hurt flash red vignette
        if (session.hurtFlashTimer > 0f) {
            val a = (session.hurtFlashTimer / 0.25f) * 0.34f
            shapes.color = Color(1.0f, 0.14f, 0.20f, a)
            shapes.rect(0f, 0f, w, h)
        }

        // Top score bar
        val scoreW = 248f * d
        val scoreH = 44f * d
        val scoreX = (w - scoreW) * 0.5f
        val scoreY = h - m - scoreH
        shapes.color = Color(0.02f, 0.06f, 0.16f, 0.80f)
        shapes.rect(scoreX, scoreY, scoreW, scoreH)
        shapes.color = TeamSide.BLUE.color
        shapes.rect(scoreX, scoreY, 64f * d, scoreH)
        shapes.color = TeamSide.RED.color
        shapes.rect(scoreX + scoreW - 64f * d, scoreY, 64f * d, scoreH)

        // Mini-map radar (top-left)
        val radarSize = (94f * d).coerceIn(92f, 220f)
        val radarX = m
        val radarY = h - m - radarSize
        drawRadarFilled(radarX, radarY, radarSize)

        // HP bar (bottom-left above joystick edge? No, bottom-center above weapon buttons)
        val hpW = 210f * d
        val hpH = 14f * d
        val hpX = (w - hpW) * 0.5f
        val hpY = m + 46f * d
        shapes.color = Color(0.05f, 0.10f, 0.22f, 0.85f)
        shapes.rect(hpX, hpY, hpW, hpH)
        shapes.color = when {
            hpPct > 0.55f -> Color(0.18f, 0.94f, 0.62f, 1f)
            hpPct > 0.28f -> Color(1.0f, 0.80f, 0.18f, 1f)
            else -> Color(1.0f, 0.26f, 0.34f, 1f)
        }
        shapes.rect(hpX, hpY, hpW * hpPct, hpH)

        // Joystick
        shapes.color = Color(0.04f, 0.10f, 0.22f, 0.42f)
        shapes.circle(joyCenter.x, joyCenter.y, joyRadius, 28)
        shapes.color = Color(0.28f, 0.82f, 1.0f, 0.68f)
        shapes.circle(joyKnob.x, joyKnob.y, joyRadius * 0.38f, 24)

        // Action buttons
        shapes.color = if (firePointer != -1) Color(1.0f, 0.42f, 0.18f, 0.92f) else Color(1.0f, 0.24f, 0.28f, 0.72f)
        shapes.circle(fireCircle.x, fireCircle.y, fireCircle.radius, 28)

        shapes.color = if (cameraRig.isAiming) Color(0.22f, 0.88f, 1.0f, 0.88f) else Color(0.05f, 0.14f, 0.28f, 0.72f)
        shapes.circle(adsCircle.x, adsCircle.y, adsCircle.radius, 24)

        shapes.color = Color(0.08f, 0.22f, 0.38f, 0.76f)
        shapes.circle(jumpCircle.x, jumpCircle.y, jumpCircle.radius, 24)

        val abReady = p.abilityCooldown <= 0f
        shapes.color = if (abReady) Color(1.0f, 0.78f, 0.14f, 0.86f) else Color(0.10f, 0.14f, 0.24f, 0.72f)
        shapes.circle(abilityCircle.x, abilityCircle.y, abilityCircle.radius, 24)

        shapes.color = Color(0.04f, 0.12f, 0.26f, 0.82f)
        shapes.rect(swapRect.x, swapRect.y, swapRect.width, swapRect.height)
        shapes.rect(reloadRect.x, reloadRect.y, reloadRect.width, reloadRect.height)
        shapes.rect(pauseRect.x, pauseRect.y, pauseRect.width, pauseRect.height)

        // Pause modal backdrop
        if (paused) {
            shapes.color = Color(0.01f, 0.03f, 0.08f, 0.76f)
            shapes.rect(0f, 0f, w, h)
            for (btn in pauseButtons) {
                shapes.color = if (btn.isActive()) btn.accent else Color(0.06f, 0.14f, 0.28f, 0.94f)
                shapes.rect(btn.bounds.x, btn.bounds.y, btn.bounds.width, btn.bounds.height)
            }
        }
        shapes.end()

        // Outlines + Crosshair
        shapes.begin(ShapeRenderer.ShapeType.Line)
        shapes.color = Color(0.45f, 0.82f, 1.0f, 0.72f)
        shapes.rect(radarX, radarY, radarSize, radarSize)
        shapes.rect(scoreX, scoreY, scoreW, scoreH)
        shapes.rect(hpX, hpY, hpW, hpH)
        shapes.circle(joyCenter.x, joyCenter.y, joyRadius, 28)
        shapes.circle(fireCircle.x, fireCircle.y, fireCircle.radius, 28)
        shapes.circle(adsCircle.x, adsCircle.y, adsCircle.radius, 24)
        shapes.circle(jumpCircle.x, jumpCircle.y, jumpCircle.radius, 24)
        shapes.circle(abilityCircle.x, abilityCircle.y, abilityCircle.radius, 24)
        shapes.rect(swapRect.x, swapRect.y, swapRect.width, swapRect.height)
        shapes.rect(reloadRect.x, reloadRect.y, reloadRect.width, reloadRect.height)
        shapes.rect(pauseRect.x, pauseRect.y, pauseRect.width, pauseRect.height)

        // Dynamic center crosshair
        if (!paused) {
            val cx = w * 0.5f
            val cy = h * 0.5f
            val spread = (if (cameraRig.isAiming) 5f else 9f) * d +
                (p.shootFlash * 8f * d) +
                (hypot(moveRight, moveForward) * 5f * d)
            val tick = 7f * d
            shapes.color = when {
                session.hitMarkerTimer > 0f && session.hitMarkerElim -> Color(1.0f, 0.22f, 0.28f, 1f)
                session.hitMarkerTimer > 0f && session.hitMarkerCrit -> Color(1.0f, 0.84f, 0.14f, 1f)
                session.hitMarkerTimer > 0f -> Color(1f, 1f, 1f, 1f)
                cameraRig.isAiming -> Color(0.22f, 0.94f, 1.0f, 0.95f)
                else -> Color(1f, 1f, 1f, 0.88f)
            }
            shapes.line(cx - spread - tick, cy, cx - spread, cy)
            shapes.line(cx + spread, cy, cx + spread + tick, cy)
            shapes.line(cx, cy - spread - tick, cx, cy - spread)
            shapes.line(cx, cy + spread, cx, cy + spread + tick)

            if (session.hitMarkerTimer > 0f) {
                val r = 6f * d
                shapes.line(cx - r, cy - r, cx + r, cy + r)
                shapes.line(cx - r, cy + r, cx + r, cy - r)
            }
        }

        if (paused) {
            for (btn in pauseButtons) {
                shapes.color = btn.accent
                shapes.rect(btn.bounds.x, btn.bounds.y, btn.bounds.width, btn.bounds.height)
            }
        }
        shapes.end()

        // Text HUD
        hudBatch.projectionMatrix.setToOrtho2D(0f, 0f, w, h)
        hudBatch.use { b ->
            // Scoreboard numbers + timer
            drawCentered(b, fontBody, "${session.blueKills}", scoreX + 32f * d, scoreY + scoreH * 0.5f, Color(0.03f, 0.08f, 0.16f, 1f))
            drawCentered(b, fontBody, "${session.redKills}", scoreX + scoreW - 32f * d, scoreY + scoreH * 0.5f, Color.WHITE)
            val secs = ceil(session.timeRemaining).toInt()
            val clk = "%d:%02d".format(secs / 60, secs % 60)
            drawCentered(b, fontBody, clk, scoreX + scoreW * 0.5f, scoreY + scoreH * 0.5f, Color(1.0f, 0.88f, 0.25f, 1f))

            // Killfeed top-right below pause button
            var ky = pauseRect.y - 10f * d
            for (entry in session.killfeed) {
                layout.setText(fontSmall, entry.text)
                fontSmall.color = entry.color
                fontSmall.draw(b, entry.text, w - m - layout.width, ky)
                ky -= fontSmall.lineHeight * 1.15f
            }

            // FPS readout under radar
            fontSmall.color = Color(0.68f, 0.88f, 1.0f, 0.85f)
            fontSmall.draw(b, "${Gdx.graphics.framesPerSecond} FPS  •  ${game.qualityProfile.label}", radarX, radarY - 6f * d)

            // Weapon & ammo readout above HP bar
            val ammoLabel = if (p.reloadTimer > 0f) {
                "RELOADING..."
            } else {
                "${p.activeWeapon.name}   ${p.activeAmmo}/${p.activeWeapon.magSize}"
            }
            drawCentered(b, fontSmall, ammoLabel, w * 0.5f, hpY + hpH + 14f * d, Color.WHITE)
            drawCentered(b, fontSmall, "HP ${p.hp}/${p.hero.maxHp}", w * 0.5f, hpY + hpH * 0.5f, Color(0.04f, 0.08f, 0.14f, 1f))

            // Control labels
            drawCentered(b, fontBody, "FIRE", fireCircle.x, fireCircle.y, Color.WHITE)
            drawCentered(b, fontSmall, if (cameraRig.isAiming) "ADS ON" else "ADS", adsCircle.x, adsCircle.y, Color.WHITE)
            drawCentered(b, fontSmall, "JMP", jumpCircle.x, jumpCircle.y, Color.WHITE)
            val abTxt = if (p.abilityCooldown <= 0f) "ABTY" else "${ceil(p.abilityCooldown).toInt()}s"
            drawCentered(b, fontSmall, abTxt, abilityCircle.x, abilityCircle.y, if (abReady) Color(0.06f, 0.08f, 0.14f, 1f) else Color.WHITE)
            drawCentered(b, fontSmall, "SWP", swapRect.x + swapRect.width * 0.5f, swapRect.y + swapRect.height * 0.5f, Color.WHITE)
            drawCentered(b, fontSmall, "RLD", reloadRect.x + reloadRect.width * 0.5f, reloadRect.y + reloadRect.height * 0.5f, Color.WHITE)
            drawCentered(b, fontBody, "II", pauseRect.x + pauseRect.width * 0.5f, pauseRect.y + pauseRect.height * 0.5f, Color.WHITE)

            // Center banners (Countdown / Respawn)
            if (!paused && session.phase == MatchPhase.COUNTDOWN) {
                val cd = if (session.countdownTimer > 0.35f) "READY" else "FIGHT!"
                drawCentered(b, fontBig, cd, w * 0.5f, h * 0.64f, Color(1.0f, 0.86f, 0.22f, 1f))
            } else if (!paused && !p.alive) {
                val rt = "RESPAWNING IN ${ceil(p.respawnTimer).toInt().coerceAtLeast(1)}s"
                drawCentered(b, fontBig, rt, w * 0.5f, h * 0.62f, Color(1.0f, 0.34f, 0.42f, 1f))
            }

            if (paused) {
                drawCentered(b, fontBig, "PAUSED", w * 0.5f, h * 0.72f, Color(1.0f, 0.86f, 0.22f, 1f))
                for (btn in pauseButtons) {
                    val txt = btn.label()
                    drawCentered(
                        b,
                        fontBody,
                        txt,
                        btn.bounds.x + btn.bounds.width * 0.5f,
                        btn.bounds.y + btn.bounds.height * 0.5f,
                        if (btn.isActive()) Color(0.04f, 0.08f, 0.16f, 1f) else Color.WHITE,
                    )
                }
            }
        }
    }

    private fun drawRadarFilled(rx: Float, ry: Float, size: Float) {
        val def = battleMap.def
        val scaleX = size / (def.halfW * 2f)
        val scaleZ = size / (def.halfL * 2f)
        shapes.color = Color(0.02f, 0.06f, 0.14f, 0.76f)
        shapes.rect(rx, ry, size, size)

        // Cover & deck props
        shapes.color = Color(0.28f, 0.44f, 0.66f, 0.65f)
        for (prop in def.props) {
            val px = rx + (prop.cx + def.halfW - prop.w * 0.5f) * scaleX
            val pz = ry + size - (prop.cz + def.halfL + prop.d * 0.5f) * scaleZ
            shapes.rect(px, pz, prop.w * scaleX, prop.d * scaleZ)
        }

        // Units
        for (u in session.units) {
            if (!u.alive) continue
            val ux = rx + (u.controller.position.x + def.halfW) * scaleX
            val uz = ry + size - (u.controller.position.z + def.halfL) * scaleZ
            shapes.color = when {
                u.isPlayer -> Color(1.0f, 0.88f, 0.18f, 1f)
                u.team == TeamSide.BLUE -> TeamSide.BLUE.color
                else -> TeamSide.RED.color
            }
            shapes.circle(ux, uz, if (u.isPlayer) 4.5f else 3.2f, 12)
            if (u.isPlayer) {
                val rad = u.controller.yawDeg * (Math.PI / 180.0).toFloat()
                val fx = -sin(rad) * 7.5f
                val fz = cos(rad) * 7.5f
                shapes.rectLine(ux, uz, ux + fx, uz + fz, 2f)
            }
        }
    }

    private fun drawCentered(
        batch: SpriteBatch,
        font: BitmapFont,
        text: String,
        cx: Float,
        cy: Float,
        color: Color,
    ) {
        layout.setText(font, text)
        font.color = color
        font.draw(batch, text, cx - layout.width * 0.5f, cy + layout.height * 0.5f)
    }

    override fun resize(width: Int, height: Int) {
        if (width <= 0 || height <= 0) return
        cameraRig.resize(width, height)
        layoutControls(width.toFloat(), height.toFloat())
    }

    override fun dispose() {
        session.dispose()
        battleMap.dispose()
        fx.dispose()
        audio.dispose()
        textures.dispose()
        skybox.dispose()
        lighting.dispose()
        modelBatch.dispose()
        hudBatch.dispose()
        shapes.dispose()
        fontBig.dispose()
        fontBody.dispose()
        fontSmall.dispose()
    }
}
