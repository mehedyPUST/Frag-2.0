package com.example.gl

import android.content.Context
import android.graphics.PixelFormat
import android.opengl.GLES20
import android.opengl.GLSurfaceView
import android.opengl.Matrix
import android.view.MotionEvent
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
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

    private var shader: FragGLShader? = null
    private val heroRigs = mutableMapOf<String, HeroGLRig>()
    private var skyDome: GLMesh? = null
    private var stageFloor: GLMesh? = null
    private var pedestalMain: GLMesh? = null
    private var pedestalSide: GLMesh? = null
    private var haloRing: GLMesh? = null
    private var backdropCity: GLMesh? = null
    private var backdropPalms: GLMesh? = null
    private var moteSphere: GLMesh? = null
    private var contactShadow: GLMesh? = null
    private var frameIndex: Int = 0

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
        pedestalMain = null
        pedestalSide = null
        haloRing = null
        backdropCity = null
        backdropPalms = null
        moteSphere = null
        contactShadow = null
        frameIndex = 0

        // Fast minimal Frame-1 geometry so SurfaceSyncGroup finishes immediately
        val skyB = GLMeshBuilder()
        skyB.addSkyDome(radius = 52f, stacks = 10, slices = 20)
        skyDome = skyB.build()

        val floorB = GLMeshBuilder()
        floorB.addCylinder(0f, -0.10f, 0f, 14f, 14f, 0.20f, 0x1E3258L, segments = 36)
        for (i in 0 until 8) {
            val a = i * (PI.toFloat() / 4f)
            floorB.addBox(0f, 0.008f, 0f, 22f, 0.012f, 0.06f, 0xFF6B8BL, emissive = 0.78f, rotY = a)
        }
        floorB.addTorusRing(0f, 0.025f, 0f, 5.2f, 0.045f, 0xFFD426L, majorSegs = 40, minorSegs = 6, emissive = 0.96f)
        floorB.addTorusRing(0f, 0.025f, 0f, 8.8f, 0.048f, 0x22E5F6L, majorSegs = 40, minorSegs = 6, emissive = 0.90f)
        stageFloor = floorB.build()
    }

    private fun ensureSceneMeshes() {
        if (pedestalMain == null) {
            val pmB = GLMeshBuilder()
            pmB.addCylinder(0f, 0.06f, 0f, 1.62f, 1.78f, 0.12f, 0x182A52L, segments = 28)
            pmB.addCylinder(0f, 0.17f, 0f, 1.42f, 1.54f, 0.10f, 0x28406EL, segments = 28)
            pmB.addTorusRing(0f, 0.22f, 0f, 1.40f, 0.050f, 0xFFD426L, majorSegs = 32, minorSegs = 6, emissive = 0.98f)
            pmB.addTorusRing(0f, 0.03f, 0f, 1.78f, 0.040f, 0xFF5C8AL, majorSegs = 32, minorSegs = 6, emissive = 0.94f)
            pedestalMain = pmB.build()

            val psB = GLMeshBuilder()
            psB.addCylinder(0f, 0.08f, 0f, 0.96f, 1.12f, 0.16f, 0x1E335EL, segments = 22)
            psB.addTorusRing(0f, 0.16f, 0f, 0.96f, 0.040f, 0x22E5F6L, majorSegs = 24, minorSegs = 6, emissive = 0.94f)
            pedestalSide = psB.build()

            val hB = GLMeshBuilder()
            hB.addTorusRing(0f, 0f, 0f, 1.58f, 0.026f, 0x22D3EEL, majorSegs = 32, minorSegs = 6, emissive = 0.95f)
            haloRing = hB.build()

            val csB = GLMeshBuilder()
            csB.addCylinder(0f, 0.008f, 0f, 0.82f, 0.82f, 0.015f, 0x0A0514L, segments = 16)
            contactShadow = csB.build()
            return
        }
        if (backdropCity == null) {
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

            val pB = GLMeshBuilder()
            pB.addPalmTree(-7.6f, 0f, -6.5f, height = 7.4f, leanX = 0.9f, leanZ = 0.4f, seed = 1)
            pB.addPalmTree(7.8f, 0f, -6.2f, height = 7.9f, leanX = -1.0f, leanZ = 0.3f, seed = 2)
            backdropPalms = pB.build()

            val mB = GLMeshBuilder()
            mB.addSphere(0f, 0f, 0f, 0.055f, 0.055f, 0.055f, 0xFDBA74L, stacks = 5, slices = 8, emissive = 1.0f)
            moteSphere = mB.build()
        }
    }

    override fun onSurfaceChanged(gl: GL10?, width: Int, height: Int) {
        GLES20.glViewport(0, 0, width, height)
        val aspect = width.toFloat() / height.coerceAtLeast(1)
        Matrix.perspectiveM(proj, 0, if (inspectorMode) 42f else 44f, aspect, 0.5f, 90f)
    }

    private var rigsBuiltThisFrame = 0

    private fun getRigOrNull(heroId: String): HeroGLRig? {
        heroRigs[heroId]?.let { return it }
        if (rigsBuiltThisFrame >= 1) return null
        rigsBuiltThisFrame++
        val built = HeroGLBuilder.build(FraggoData.heroById(heroId))
        heroRigs[heroId] = built
        return built
    }

    override fun onDrawFrame(gl: GL10?) {
        val sh = shader ?: return
        val sky = skyDome ?: return
        val floor = stageFloor ?: return

        frameIndex++
        rigsBuiltThisFrame = 0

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

        sh.use()
        sh.setScene(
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
        sh.setMaterial(surfaceMode = 3f)
        sh.setTransform(mvp, model)
        sky.draw(sh)
        GLES20.glEnable(GLES20.GL_CULL_FACE)
        GLES20.glDepthMask(true)

        // Wet-slate reflective rooftop floor
        Matrix.setIdentityM(model, 0)
        matMul(mvp, vp, model)
        sh.setMaterial(surfaceMode = 1f, gloss = 0.76f, rimR = 1.0f, rimG = 0.62f, rimB = 0.54f, rimStrength = 0.44f)
        sh.setTransform(mvp, model)
        floor.draw(sh)

        // Frame 1 exits right after sky + floor so BLASTBufferQueue / SurfaceSyncGroup clears immediately
        if (frameIndex == 1) return

        // Progressively build secondary stage props on frames 2 & 3
        ensureSceneMeshes()

        val city = backdropCity
        val palms = backdropPalms
        if (city != null && palms != null) {
            Matrix.setIdentityM(model, 0)
            matMul(mvp, vp, model)
            sh.setTransform(mvp, model)
            sh.setMaterial(surfaceMode = 2f, gloss = 0.35f)
            city.draw(sh)
            sh.setMaterial(surfaceMode = 0f, gloss = 0.25f)
            palms.draw(sh)
        }

        val pm = pedestalMain
        if (pm != null) {
            Matrix.setIdentityM(model, 0)
            matMul(mvp, vp, model)
            sh.setMaterial(surfaceMode = 2f, gloss = 0.60f)
            sh.setTransform(mvp, model)
            pm.draw(sh)
        }

        val cs = contactShadow
        if (cs != null) {
            Matrix.setIdentityM(model, 0)
            Matrix.translateM(model, 0, 0f, 0.22f, 0f)
            matMul(mvp, vp, model)
            sh.setMaterial(alpha = 0.46f, surfaceMode = 4f)
            sh.setTransform(mvp, model)
            cs.draw(sh)
        }

        val halo = haloRing
        if (halo != null) {
            Matrix.setIdentityM(model, 0)
            Matrix.translateM(model, 0, 0f, 0.30f + sin(t * 2f) * 0.08f, 0f)
            Matrix.rotateM(model, 0, t * 28f, 0f, 1f, 0f)
            Matrix.rotateM(model, 0, sin(t) * 6f, 1f, 0f, 0f)
            matMul(mvp, vp, model)
            sh.setMaterial(tintR = accentR, tintG = accentG, tintB = accentB, tintStrength = 0.90f, alpha = 0.85f, surfaceMode = 4f)
            sh.setTransform(mvp, model)
            halo.draw(sh)
        }

        // Wait until scene meshes exist before building hero rigs (max 1 rig per frame)
        if (frameIndex < 3) return

        // Lead Hero — athletic sculpted 3D model, drag-to-spin 360° with inertia
        val leadYaw = userYawOffsetDeg + sin(t * 0.65f) * 12f
        getRigOrNull(hero.id)?.draw(
            shader = sh,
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
        val ps = pedestalSide
        if (showSquad && !inspectorMode && ps != null) {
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
                sh.setMaterial(surfaceMode = 2f, gloss = 0.50f)
                sh.setTransform(mvp, model)
                ps.draw(sh)

                val sSkin = FraggoData.getEquippedSkin(profile, sid)
                getRigOrNull(sid)?.draw(
                    shader = sh,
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
        val mote = moteSphere
        if (mote != null) {
            sh.setMaterial(alpha = 0.72f, surfaceMode = 4f)
            for (i in 0 until 12) {
                val phase = (t * 0.25f + i * 0.37f) % 1f
                val mx = sin(i * 2.1f + t * 0.3f) * (2.6f + (i % 3) * 1.2f)
                val my = phase * 5.2f
                val mz = -2.2f + (i % 4) * 0.9f
                Matrix.setIdentityM(model, 0)
                Matrix.translateM(model, 0, mx, my, mz)
                matMul(mvp, vp, model)
                sh.setTransform(mvp, model)
                mote.draw(sh)
            }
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
    private var isPausedState = false

    init {
        holder.setFormat(PixelFormat.OPAQUE)
        setEGLContextClientVersion(2)
        setEGLConfigChooser(8, 8, 8, 0, 16, 0)
        preserveEGLContextOnPause = true
        setRenderer(renderer)
        renderMode = RENDERMODE_CONTINUOUSLY
    }

    fun safeResume() {
        if (isPausedState) {
            isPausedState = false
            onResume()
        }
    }

    fun safePause() {
        if (!isPausedState) {
            isPausedState = true
            onPause()
        }
    }

    override fun performClick(): Boolean {
        super.performClick()
        onTapHero?.invoke()
        return true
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
                if (!moved && event.actionMasked == MotionEvent.ACTION_UP) {
                    performClick()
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
    // Let the first Compose frame commit & sync cleanly before attaching SurfaceView
    var mountGL by remember { mutableStateOf(false) }
    LaunchedEffect(Unit) {
        withFrameNanos { }
        mountGL = true
    }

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
                Lifecycle.Event.ON_RESUME -> surfaceHolder[0]?.safeResume()
                Lifecycle.Event.ON_PAUSE -> surfaceHolder[0]?.safePause()
                else -> Unit
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose {
            lifecycleOwner.lifecycle.removeObserver(observer)
            surfaceHolder[0]?.safePause()
        }
    }

    if (mountGL) {
        AndroidView(
            factory = { ctx ->
                InteractiveLobbyGLSurfaceView(ctx, renderer, onTapHero).also {
                    surfaceHolder[0] = it
                    if (!lifecycleOwner.lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED)) {
                        it.safePause()
                    }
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
}
