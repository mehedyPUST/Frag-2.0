package com.example.gl

import android.content.Context
import android.opengl.GLES20
import android.opengl.GLSurfaceView
import android.opengl.Matrix
import android.view.MotionEvent
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.viewinterop.AndroidView
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import com.example.data.FraggoData
import com.example.data.PlayerProfile
import javax.microedition.khronos.egl.EGLConfig
import javax.microedition.khronos.opengles.GL10
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.sin

class LobbyGLRenderer : GLSurfaceView.Renderer {
    @Volatile var selectedHeroId: String = "longshot"
    @Volatile var battleDeck: List<String> = listOf("longshot", "drcrow", "andrometa", "ronin")
    @Volatile var profile: PlayerProfile = PlayerProfile()
    @Volatile var showSquad: Boolean = true
    @Volatile var inspectorMode: Boolean = false
    @Volatile var userYawOffsetDeg: Float = 0f
    @Volatile var spinVelocityDeg: Float = 0f
    @Volatile var isDragging: Boolean = false

    private lateinit var shader: FragGLShader
    private val heroRigs = mutableMapOf<String, HeroGLRig>()
    private lateinit var skyDome: GLMesh
    private lateinit var stageFloor: GLMesh
    private lateinit var pedestalMain: GLMesh
    private lateinit var pedestalSide: GLMesh
    private lateinit var haloRing: GLMesh
    private lateinit var backdropCity: GLMesh
    private lateinit var backdropPalms: GLMesh
    private lateinit var moteSphere: GLMesh
    private lateinit var contactShadow: GLMesh

    private val proj = FloatArray(16)
    private val view = FloatArray(16)
    private val vp = FloatArray(16)
    private val model = FloatArray(16)
    private val mvp = FloatArray(16)
    private var startTimeNs = System.nanoTime()
    private var lastFrameNs = System.nanoTime()

    override fun onSurfaceCreated(gl: GL10?, config: EGLConfig?) {
        GLES20.glEnable(GLES20.GL_DEPTH_TEST)
        GLES20.glDepthFunc(GLES20.GL_LEQUAL)
        GLES20.glEnable(GLES20.GL_CULL_FACE)
        GLES20.glCullFace(GLES20.GL_BACK)
        GLES20.glEnable(GLES20.GL_BLEND)
        GLES20.glBlendFunc(GLES20.GL_SRC_ALPHA, GLES20.GL_ONE_MINUS_SRC_ALPHA)

        shader = FragGLShader()
        heroRigs.clear()

        // Atmospheric Sunset Sky Dome
        val skyB = GLMeshBuilder()
        skyB.addSkyDome(radius = 52f, stacks = 12, slices = 24)
        skyDome = skyB.build()

        // Sun-washed rooftop helipad deck reflecting coastal golden hour
        val floorB = GLMeshBuilder()
        floorB.addCylinder(0f, -0.10f, 0f, 14f, 14f, 0.20f, 0x1E3258L, segments = 44)
        for (i in 0 until 8) {
            val a = i * (PI.toFloat() / 4f)
            floorB.addBox(0f, 0.008f, 0f, 22f, 0.012f, 0.06f, 0xFF6B8BL, emissive = 0.78f, rotY = a)
        }
        floorB.addTorusRing(0f, 0.025f, 0f, 5.2f, 0.045f, 0xFFD426L, majorSegs = 48, minorSegs = 6, emissive = 0.96f)
        floorB.addTorusRing(0f, 0.025f, 0f, 8.8f, 0.048f, 0x22E5F6L, majorSegs = 48, minorSegs = 6, emissive = 0.90f)
        stageFloor = floorB.build()

        // Multi-tier sleek metallic lead pedestal
        val pmB = GLMeshBuilder()
        pmB.addCylinder(0f, 0.06f, 0f, 1.62f, 1.78f, 0.12f, 0x182A52L, segments = 32)
        pmB.addCylinder(0f, 0.17f, 0f, 1.42f, 1.54f, 0.10f, 0x28406EL, segments = 32)
        pmB.addTorusRing(0f, 0.22f, 0f, 1.40f, 0.050f, 0xFFD426L, majorSegs = 36, minorSegs = 6, emissive = 0.98f)
        pmB.addTorusRing(0f, 0.03f, 0f, 1.78f, 0.040f, 0xFF5C8AL, majorSegs = 36, minorSegs = 6, emissive = 0.94f)
        pedestalMain = pmB.build()

        // Side squad pedestal
        val psB = GLMeshBuilder()
        psB.addCylinder(0f, 0.08f, 0f, 0.96f, 1.12f, 0.16f, 0x1E335EL, segments = 24)
        psB.addTorusRing(0f, 0.16f, 0f, 0.96f, 0.040f, 0x22E5F6L, majorSegs = 28, minorSegs = 6, emissive = 0.94f)
        pedestalSide = psB.build()

        // Floating accent halo ring
        val hB = GLMeshBuilder()
        hB.addTorusRing(0f, 0f, 0f, 1.58f, 0.026f, 0x22D3EEL, majorSegs = 36, minorSegs = 6, emissive = 0.95f)
        haloRing = hB.build()

        // Distant Vice City skyline towers behind the lobby rooftop
        val archB = GLMeshBuilder()
        val towerSpecs = listOf(
            Triple(-14f, -18f, 14f), Triple(-9.5f, -20f, 20f), Triple(-5f, -22f, 16f),
            Triple(0f, -24f, 24f), Triple(5.5f, -21f, 18f), Triple(10f, -19f, 22f),
            Triple(14.5f, -17f, 15f),
        )
        towerSpecs.forEachIndexed { i, (tx, tz, th) ->
            val tw = 3.2f + (i % 3) * 0.7f
            val bCol = if (i % 2 == 0) 0x1E223AL else 0x261E3CL
            val glow = when (i % 3) { 0 -> 0xFB7185L; 1 -> 0x38BDF8L; else -> 0xFDBA74L }
            archB.addBox(tx, th * 0.5f - 2f, tz, tw, th, tw * 0.8f, bCol)
            archB.addBox(tx, th - 1.7f, tz, tw + 0.18f, 0.35f, tw * 0.8f + 0.18f, glow, emissive = 0.95f)
            var wy = 2.0f
            while (wy < th - 3.5f) {
                archB.addBox(tx, wy, tz, tw + 0.10f, 0.22f, tw * 0.8f + 0.10f, if (wy.toInt() % 2 == 0) 0xFDE68AL else glow, emissive = 0.85f)
                wy += 3.2f
            }
        }
        backdropCity = archB.build()

        // Coastal palms framing the rooftop edge
        val pB = GLMeshBuilder()
        pB.addPalmTree(-7.6f, 0f, -6.5f, height = 7.4f, leanX = 0.9f, leanZ = 0.4f, seed = 1)
        pB.addPalmTree(7.8f, 0f, -6.2f, height = 7.9f, leanX = -1.0f, leanZ = 0.3f, seed = 2)
        backdropPalms = pB.build()

        // Golden-hour ambient dust motes
        val mB = GLMeshBuilder()
        mB.addSphere(0f, 0f, 0f, 0.055f, 0.055f, 0.055f, 0xFDBA74L, stacks = 5, slices = 8, emissive = 1.0f)
        moteSphere = mB.build()

        // Ground contact shadow
        val csB = GLMeshBuilder()
        csB.addCylinder(0f, 0.008f, 0f, 0.82f, 0.82f, 0.015f, 0x0A0514L, segments = 20)
        contactShadow = csB.build()
    }

    override fun onSurfaceChanged(gl: GL10?, width: Int, height: Int) {
        GLES20.glViewport(0, 0, width, height)
        val aspect = width.toFloat() / height.coerceAtLeast(1)
        Matrix.perspectiveM(proj, 0, if (inspectorMode) 42f else 44f, aspect, 0.5f, 90f)
    }

    private fun getRig(heroId: String): HeroGLRig =
        heroRigs.getOrPut(heroId) { HeroGLBuilder.build(FraggoData.heroById(heroId)) }

    override fun onDrawFrame(gl: GL10?) {
        val nowNs = System.nanoTime()
        val dt = ((nowNs - lastFrameNs) / 1_000_000_000f).coerceIn(0.001f, 0.05f)
        lastFrameNs = nowNs
        val t = (nowNs - startTimeNs) / 1_000_000_000f
        if (!isDragging && abs(spinVelocityDeg) > 0.2f) {
            userYawOffsetDeg += spinVelocityDeg * dt
            spinVelocityDeg *= (1f - dt * 4.5f).coerceIn(0f, 1f)
        }
        val hero = FraggoData.heroById(selectedHeroId)
        val skin = FraggoData.getEquippedSkin(profile, hero.id)
        val accentR = ((hero.accentColor shr 16) and 0xFF) / 255f
        val accentG = ((hero.accentColor shr 8) and 0xFF) / 255f
        val accentB = (hero.accentColor and 0xFF) / 255f

        GLES20.glClearColor(0.18f, 0.36f, 0.64f, 1f)
        GLES20.glClear(GLES20.GL_COLOR_BUFFER_BIT or GLES20.GL_DEPTH_BUFFER_BIT)

        val camX = sin(t * 0.22f) * (if (inspectorMode) 0.08f else 0.20f)
        val camY = if (inspectorMode) 1.34f else 1.58f
        val camZ = if (inspectorMode) 2.95f else 4.45f
        val lookY = if (inspectorMode) 0.96f else 0.94f
        Matrix.setLookAtM(view, 0, camX, camY, camZ, 0f, lookY, 0f, 0f, 1f, 0f)
        matMul(vp, proj, view)

        shader.use()
        shader.setScene(
            fogR = 0.84f, fogG = 0.56f, fogB = 0.62f,
            fogDensity = 0.018f,
            lightX = 0.45f, lightY = 0.44f, lightZ = 0.72f,
            camX = camX, camY = camY, camZ = camZ,
            timeSec = t,
        )

        // Sunset Sky Dome behind rooftop
        GLES20.glDepthMask(false)
        GLES20.glDisable(GLES20.GL_CULL_FACE)
        Matrix.setIdentityM(model, 0)
        Matrix.translateM(model, 0, camX, 0f, camZ)
        matMul(mvp, vp, model)
        shader.setMaterial(surfaceMode = 3f)
        shader.setTransform(mvp, model)
        skyDome.draw(shader)
        GLES20.glEnable(GLES20.GL_CULL_FACE)
        GLES20.glDepthMask(true)

        // Wet-slate reflective rooftop floor
        Matrix.setIdentityM(model, 0)
        matMul(mvp, vp, model)
        shader.setMaterial(surfaceMode = 1f, gloss = 0.76f, rimR = 1.0f, rimG = 0.62f, rimB = 0.54f, rimStrength = 0.44f)
        shader.setTransform(mvp, model)
        stageFloor.draw(shader)

        // Distant Vice City skyline & coastal palms
        Matrix.setIdentityM(model, 0)
        matMul(mvp, vp, model)
        shader.setTransform(mvp, model)
        shader.setMaterial(surfaceMode = 2f, gloss = 0.35f)
        backdropCity.draw(shader)
        shader.setMaterial(surfaceMode = 0f, gloss = 0.25f)
        backdropPalms.draw(shader)

        // Main Lead Pedestal
        Matrix.setIdentityM(model, 0)
        matMul(mvp, vp, model)
        shader.setMaterial(surfaceMode = 2f, gloss = 0.60f)
        shader.setTransform(mvp, model)
        pedestalMain.draw(shader)

        // Ground contact shadow under lead hero
        Matrix.setIdentityM(model, 0)
        Matrix.translateM(model, 0, 0f, 0.22f, 0f)
        matMul(mvp, vp, model)
        shader.setMaterial(alpha = 0.46f, surfaceMode = 4f)
        shader.setTransform(mvp, model)
        contactShadow.draw(shader)

        // Floating accent holographic ring
        Matrix.setIdentityM(model, 0)
        Matrix.translateM(model, 0, 0f, 0.30f + sin(t * 2f) * 0.08f, 0f)
        Matrix.rotateM(model, 0, t * 28f, 0f, 1f, 0f)
        Matrix.rotateM(model, 0, sin(t) * 6f, 1f, 0f, 0f)
        matMul(mvp, vp, model)
        shader.setMaterial(tintR = accentR, tintG = accentG, tintB = accentB, tintStrength = 0.90f, alpha = 0.85f, surfaceMode = 4f)
        shader.setTransform(mvp, model)
        haloRing.draw(shader)

        // Lead Hero — athletic sculpted 3D model, drag-to-spin 360° with inertia
        val leadYaw = userYawOffsetDeg + sin(t * 0.65f) * 12f
        getRig(hero.id).draw(
            shader = shader,
            vpMatrix = vp,
            worldX = 0f,
            worldY = 0.22f,
            worldZ = 0f,
            yawDeg = leadYaw,
            scale = if (inspectorMode) 1.04f else 1.14f,
            animTime = t,
            walkAmp = 0.14f,
            recoil = 0f,
            tintHex = skin.tintHex,
            flash = 0f,
            rimR = accentR.coerceAtLeast(0.45f),
            rimG = accentG.coerceAtLeast(0.35f),
            rimB = accentB.coerceAtLeast(0.55f),
            rimStrength = 0.62f,
        )

        // Flanking Squad Mates
        if (showSquad && !inspectorMode) {
            val sideIds = battleDeck.filter { it != selectedHeroId }.take(3)
            val positions = arrayOf(
                Triple(-2.35f, -1.05f, 22f),
                Triple(2.35f, -1.05f, -22f),
                Triple(-3.85f, -2.50f, 28f),
            )
            sideIds.forEachIndexed { idx, sid ->
                val (sx, sz, sYaw) = positions[idx]
                Matrix.setIdentityM(model, 0)
                Matrix.translateM(model, 0, sx, 0f, sz)
                matMul(mvp, vp, model)
                shader.setMaterial(surfaceMode = 2f, gloss = 0.50f)
                shader.setTransform(mvp, model)
                pedestalSide.draw(shader)

                val sSkin = FraggoData.getEquippedSkin(profile, sid)
                getRig(sid).draw(
                    shader = shader,
                    vpMatrix = vp,
                    worldX = sx,
                    worldY = 0.16f,
                    worldZ = sz,
                    yawDeg = sYaw + sin(t * 0.6f + idx) * 10f,
                    scale = 0.92f,
                    animTime = t + idx * 1.4f,
                    walkAmp = 0.10f,
                    recoil = 0f,
                    tintHex = sSkin.tintHex,
                    flash = 0f,
                    rimR = 1.0f,
                    rimG = 0.45f,
                    rimB = 0.68f,
                    rimStrength = 0.52f,
                )
            }
        }

        // Golden-hour drifting light motes
        shader.setMaterial(alpha = 0.72f, surfaceMode = 4f)
        for (i in 0 until 12) {
            val phase = (t * 0.25f + i * 0.37f) % 1f
            val mx = sin(i * 2.1f + t * 0.3f) * (2.6f + (i % 3) * 1.2f)
            val my = phase * 5.2f
            val mz = -2.2f + (i % 4) * 0.9f
            Matrix.setIdentityM(model, 0)
            Matrix.translateM(model, 0, mx, my, mz)
            matMul(mvp, vp, model)
            shader.setTransform(mvp, model)
            moteSphere.draw(shader)
        }
    }
}

class InteractiveLobbyGLSurfaceView(
    context: Context,
    val renderer: LobbyGLRenderer,
    private val onTapHero: (() -> Unit)? = null,
) : GLSurfaceView(context) {
    private var lastX = 0f
    private var moved = false

    init {
        setEGLContextClientVersion(2)
        setEGLConfigChooser(8, 8, 8, 8, 16, 0)
        setRenderer(renderer)
        renderMode = RENDERMODE_CONTINUOUSLY
    }

    override fun onTouchEvent(event: MotionEvent): Boolean {
        when (event.actionMasked) {
            MotionEvent.ACTION_DOWN -> {
                lastX = event.x
                moved = false
                renderer.isDragging = true
                renderer.spinVelocityDeg = 0f
                return true
            }
            MotionEvent.ACTION_MOVE -> {
                val dx = event.x - lastX
                if (abs(dx) > 2f) moved = true
                lastX = event.x
                val deltaDeg = dx * 0.48f
                renderer.userYawOffsetDeg += deltaDeg
                renderer.spinVelocityDeg = (deltaDeg * 55f).coerceIn(-360f, 360f)
                return true
            }
            MotionEvent.ACTION_UP, MotionEvent.ACTION_CANCEL -> {
                renderer.isDragging = false
                if (!moved && event.actionMasked == MotionEvent.ACTION_UP && onTapHero != null) {
                    onTapHero.invoke()
                }
                return true
            }
        }
        return super.onTouchEvent(event)
    }
}

@Composable
fun LobbyGLStageView(
    selectedHeroId: String,
    battleDeck: List<String>,
    profile: PlayerProfile,
    showSquad: Boolean,
    inspectorMode: Boolean = false,
    onTapHero: (() -> Unit)? = null,
    modifier: Modifier = Modifier,
) {
    val renderer = remember { LobbyGLRenderer() }
    renderer.selectedHeroId = selectedHeroId
    renderer.battleDeck = battleDeck
    renderer.profile = profile
    renderer.showSquad = showSquad
    renderer.inspectorMode = inspectorMode

    val surfaceHolder = remember { arrayOfNulls<InteractiveLobbyGLSurfaceView>(1) }

    val lifecycleOwner = LocalLifecycleOwner.current
    DisposableEffect(lifecycleOwner) {
        val observer = LifecycleEventObserver { _, event ->
            when (event) {
                Lifecycle.Event.ON_RESUME -> surfaceHolder[0]?.onResume()
                Lifecycle.Event.ON_PAUSE -> surfaceHolder[0]?.onPause()
                else -> Unit
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose {
            lifecycleOwner.lifecycle.removeObserver(observer)
            surfaceHolder[0]?.onPause()
        }
    }

    AndroidView(
        factory = { ctx ->
            InteractiveLobbyGLSurfaceView(ctx, renderer, onTapHero).also {
                surfaceHolder[0] = it
            }
        },
        update = { view ->
            view.renderer.selectedHeroId = selectedHeroId
            view.renderer.battleDeck = battleDeck
            view.renderer.profile = profile
            view.renderer.showSquad = showSquad
            view.renderer.inspectorMode = inspectorMode
        },
        modifier = modifier,
    )
}
