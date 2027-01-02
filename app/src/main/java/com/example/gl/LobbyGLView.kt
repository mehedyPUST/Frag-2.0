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
import kotlinx.coroutines.delay
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.sin

class LobbyGLRenderer : GLSurfaceView.Renderer {
    @Volatile var selectedHeroId: String = "luna"
    @Volatile var battleDeck: List<String> = listOf("luna", "luna_copy_1", "luna_copy_2", "luna_copy_3")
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

        // Clear cached GPU handles only — defer shader compile & mesh creation past Frame 1
        // so SurfaceSyncGroup receives its first buffer transaction immediately (<1ms).
        shader = null
        skyDome = null
        stageFloor = null
        heroRigs.clear()
        pedestalMain = null
        pedestalSide = null
        haloRing = null
        backdropCity = null
        backdropPalms = null
        moteSphere = null
        contactShadow = null
        frameIndex = 0
    }

    private fun ensureBaseMeshes() {
        if (shader == null) {
            shader = FragGLShader()
        }
        if (skyDome == null) {
            val skyB = GLMeshBuilder()
            skyB.addSkyDome(radius = 52f, stacks = 10, slices = 20)
            skyDome = skyB.build()
        }
        if (stageFloor == null) {
            val floorB = GLMeshBuilder()
            // Sunlit weathered coastal concrete plaza
            floorB.addCylinder(0f, -0.10f, 0f, 18f, 18f, 0.20f, 0x7A7E86L, segments = 44)
            // Subtle expansion joint rings on concrete plaza
            floorB.addTorusRing(0f, 0.008f, 0f, 10.6f, 0.025f, 0x5B606BL, majorSegs = 44, minorSegs = 4)
            // Giant sweeping outer cyan glowing squad arena circle (matches reference!)
            floorB.addTorusRing(0f, 0.020f, -0.75f, 5.85f, 0.042f, 0x4FE7FFL, majorSegs = 56, minorSegs = 6, emissive = 0.98f)
            floorB.addTorusRing(0f, 0.012f, -0.75f, 5.95f, 0.095f, 0x0EA5E9L, majorSegs = 48, minorSegs = 4, emissive = 0.55f)
            stageFloor = floorB.build()
        }
    }

    private fun ensureSceneMeshes() {
        if (pedestalMain == null) {
            // Sleek light-concrete center hero pedestal with bright double glowing cyan rings
            val pmB = GLMeshBuilder()
            pmB.addCylinder(0f, 0.05f, 0f, 1.72f, 1.88f, 0.10f, 0x6D7480L, segments = 36)
            pmB.addCylinder(0f, 0.13f, 0f, 1.46f, 1.60f, 0.08f, 0x9CA3AFL, segments = 36)
            // Outer & inner glowing cyan rings
            pmB.addTorusRing(0f, 0.095f, 0f, 1.78f, 0.042f, 0x67E8F9L, majorSegs = 44, minorSegs = 6, emissive = 1.0f)
            pmB.addTorusRing(0f, 0.175f, 0f, 1.48f, 0.036f, 0xA5F3FCL, majorSegs = 40, minorSegs = 6, emissive = 1.0f)
            pedestalMain = pmB.build()

            // Flanking teammate pedestals — matching low concrete discs with double cyan halo
            val psB = GLMeshBuilder()
            psB.addCylinder(0f, 0.045f, 0f, 1.06f, 1.18f, 0.09f, 0x6F7785L, segments = 28)
            psB.addCylinder(0f, 0.10f, 0f, 0.88f, 0.98f, 0.06f, 0x9AA1AEL, segments = 28)
            psB.addTorusRing(0f, 0.09f, 0f, 1.10f, 0.034f, 0x4FE7FFL, majorSegs = 32, minorSegs = 6, emissive = 0.98f)
            psB.addTorusRing(0f, 0.13f, 0f, 0.92f, 0.024f, 0xA5F3FCL, majorSegs = 28, minorSegs = 5, emissive = 0.94f)
            pedestalSide = psB.build()

            val hB = GLMeshBuilder()
            hB.addTorusRing(0f, 0f, 0f, 1.56f, 0.020f, 0x67E8F9L, majorSegs = 36, minorSegs = 6, emissive = 0.92f)
            haloRing = hB.build()

            val csB = GLMeshBuilder()
            csB.addCylinder(0f, 0.008f, 0f, 0.78f, 0.78f, 0.015f, 0x1A1E28L, segments = 16)
            contactShadow = csB.build()
            return
        }
        if (backdropCity == null) {
            val archB = GLMeshBuilder()
            // Distant sunlit ocean strip behind the beachfront plaza
            archB.addBox(0f, -0.15f, -34f, 96f, 0.25f, 24f, 0x5A8AB5L)
            // Concrete boardwalk curb & low planters separating plaza from beachfront buildings
            archB.addBox(0f, 0.22f, -10.2f, 44f, 0.44f, 1.1f, 0xBEB4A8L)
            archB.addBox(0f, 0.12f, -11.4f, 44f, 0.24f, 1.6f, 0x9E958CL)

            // Modern white/cream beachfront condo towers with dark glass strips & balconies
            val condos = listOf(
                // Left foreground condo block
                Triple(-9.6f, -16.8f, 14.5f),
                // Center distant high-rise tower (framing center sky gap)
                Triple(-0.8f, -29.0f, 22.0f),
                // Right foreground condo block
                Triple(7.8f, -17.2f, 15.0f),
                // Far flank condos
                Triple(-16.5f, -19.5f, 13.0f),
                Triple(15.2f, -19.2f, 12.5f),
            )
            condos.forEachIndexed { i, (tx, tz, th) ->
                val tw = when (i) {
                    1 -> 4.6f
                    0, 2 -> 8.2f
                    else -> 6.0f
                }
                val td = if (i == 1) 4.2f else 5.2f
                val wallCol = if (i % 2 == 0) 0xD9D0C7L else 0xCFC8C1L
                val trimCol = 0xE8E1D9L
                val glassCol = 0x3D4C5CL
                // Main stucco facade
                archB.addBox(tx, th * 0.5f, tz, tw, th, td, wallCol)
                // Ground-floor coastal lobby recess
                archB.addBox(tx, 1.35f, tz + td * 0.5f + 0.02f, tw * 0.88f, 2.5f, 0.18f, 0x2F3744L)
                // Horizontal balcony floors + glass curtain bands
                var wy = 3.2f
                while (wy < th - 1.2f) {
                    archB.addBox(tx, wy, tz + td * 0.5f + 0.12f, tw + 0.25f, 0.28f, 0.42f, trimCol)
                    archB.addBox(tx, wy - 0.95f, tz + td * 0.5f + 0.03f, tw * 0.90f, 1.45f, 0.10f, glassCol)
                    wy += 2.3f
                }
                // Warm pink beachfront awning glow on left condo ground floor
                if (i == 0) {
                    archB.addBox(tx + 1.8f, 2.3f, tz + td * 0.5f + 0.35f, 2.4f, 0.22f, 0.45f, 0xFF66B2L, emissive = 0.95f)
                    archB.addBox(tx + 1.8f, 1.9f, tz + td * 0.5f + 0.25f, 1.2f, 0.45f, 0.14f, 0xFF8CC6L, emissive = 0.88f)
                }
                // Soft warm lobby overhang light on right condo
                if (i == 2) {
                    archB.addBox(tx - 1.6f, 2.4f, tz + td * 0.5f + 0.32f, 2.8f, 0.20f, 0.40f, 0xFDE68AL, emissive = 0.78f)
                }
            }
            backdropCity = archB.build()

            val pB = GLMeshBuilder()
            // Framing tropical coastal palm trees echoing the beachfront avenue
            pB.addPalmTree(-8.4f, 0f, -8.8f, height = 7.6f, leanX = 0.7f, leanZ = 0.3f, seed = 1)
            pB.addPalmTree(-4.8f, 0f, -10.8f, height = 6.9f, leanX = 0.5f, leanZ = 0.2f, seed = 3)
            pB.addPalmTree(3.2f, 0f, -11.2f, height = 7.1f, leanX = -0.4f, leanZ = 0.2f, seed = 4)
            pB.addPalmTree(7.4f, 0f, -8.6f, height = 8.0f, leanX = -0.9f, leanZ = 0.3f, seed = 2)
            pB.addPalmTree(11.6f, 0f, -10.4f, height = 6.8f, leanX = -0.6f, leanZ = 0.4f, seed = 5)
            backdropPalms = pB.build()

            val mB = GLMeshBuilder()
            mB.addSphere(0f, 0f, 0f, 0.042f, 0.042f, 0.042f, 0xFDE68AL, stacks = 5, slices = 8, emissive = 1.0f)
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
        frameIndex++
        rigsBuiltThisFrame = 0

        GLES20.glClearColor(0.28f, 0.48f, 0.72f, 1f)
        GLES20.glClear(GLES20.GL_COLOR_BUFFER_BIT or GLES20.GL_DEPTH_BUFFER_BIT)

        // Frame 1 swaps immediately (<1ms) so SurfaceSyncGroup never times out on software GL.
        if (frameIndex == 1) return

        ensureBaseMeshes()
        val sh = shader ?: return
        val sky = skyDome ?: return
        val floor = stageFloor ?: return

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

        val camX = sin(t * 0.18f) * (if (inspectorMode) 0.08f else 0.14f)
        val camY = if (inspectorMode) 1.34f else 1.62f
        val camZ = if (inspectorMode) 2.95f else 5.05f
        val lookY = if (inspectorMode) 0.96f else 1.02f
        Matrix.setLookAtM(view, 0, camX, camY, camZ, 0f, lookY, -0.5f, 0f, 1f, 0f)
        matMul(vp, proj, view)

        sh.use()
        sh.setScene(
            fogR = 0.94f, fogG = 0.72f, fogB = 0.68f,
            fogDensity = 0.011f,
            lightX = 0.42f, lightY = 0.46f, lightZ = 0.78f,
            camX = camX, camY = camY, camZ = camZ,
            timeSec = t,
        )
        // Soft cyan up-glow from the glowing squad ring
        sh.setFlashLight(0f, 0.7f, 1.3f, r = 0.30f, g = 0.88f, b = 1.0f, intensity = 0.48f)

        // Warm sunset beachfront sky dome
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

        // Weathered sunlit concrete plaza
        Matrix.setIdentityM(model, 0)
        matMul(mvp, vp, model)
        sh.setMaterial(
            surfaceMode = 1f, gloss = 0.36f, metallic = 0.06f, roughness = 0.68f,
            rimR = 1.0f, rimG = 0.78f, rimB = 0.62f, rimStrength = 0.24f,
        )
        sh.setTransform(mvp, model)
        floor.draw(sh)

        // Frame 2 exits right after sky + floor so each startup frame stays ultra-light
        if (frameIndex <= 2) return

        // Progressively build secondary stage props on frames 2 & 3
        ensureSceneMeshes()

        val city = backdropCity
        val palms = backdropPalms
        if (city != null && palms != null) {
            Matrix.setIdentityM(model, 0)
            matMul(mvp, vp, model)
            sh.setTransform(mvp, model)
            sh.setMaterial(surfaceMode = 2f, gloss = 0.38f, metallic = 0.14f, roughness = 0.56f)
            city.draw(sh)
            sh.setMaterial(surfaceMode = 0f, gloss = 0.20f, metallic = 0.02f, roughness = 0.78f)
            palms.draw(sh)
        }

        val pm = pedestalMain
        if (pm != null) {
            Matrix.setIdentityM(model, 0)
            matMul(mvp, vp, model)
            sh.setMaterial(surfaceMode = 2f, gloss = 0.52f, metallic = 0.22f, roughness = 0.42f)
            sh.setTransform(mvp, model)
            pm.draw(sh)
        }

        val cs = contactShadow
        if (cs != null) {
            Matrix.setIdentityM(model, 0)
            Matrix.translateM(model, 0, 0f, 0.174f, 0f)
            matMul(mvp, vp, model)
            sh.setMaterial(alpha = 0.36f, surfaceMode = 4f)
            sh.setTransform(mvp, model)
            cs.draw(sh)
        }

        // Subtle breathing cyan floor pulse ring hugging the center pedestal
        val halo = haloRing
        if (halo != null) {
            val pulse = 1.0f + sin(t * 2.2f) * 0.025f
            Matrix.setIdentityM(model, 0)
            Matrix.translateM(model, 0, 0f, 0.095f, 0f)
            Matrix.scaleM(model, 0, pulse * 1.18f, 1f, pulse * 1.18f)
            matMul(mvp, vp, model)
            sh.setMaterial(tintR = 0.32f, tintG = 0.92f, tintB = 1.0f, tintStrength = 0.85f, alpha = 0.38f, surfaceMode = 4f)
            sh.setTransform(mvp, model)
            halo.draw(sh)
        }

        // Wait until scene meshes exist before building hero rigs (max 1 rig per frame)
        if (frameIndex < 4) return

        // Lead Hero — athletic sculpted 3D model, drag-to-spin 360° with inertia
        val leadYaw = userYawOffsetDeg + sin(t * 0.55f) * 9f
        getRigOrNull(hero.id)?.draw(
            shader = sh,
            vpMatrix = vp,
            worldX = 0f,
            worldY = 0.17f,
            worldZ = 0f,
            yawDeg = leadYaw,
            scale = if (inspectorMode) 1.04f else 1.18f,
            animTime = t,
            walkAmp = 0.12f,
            recoil = 0f,
            tintHex = skin.tintHex,
            flash = 0f,
            rimR = 0.32f.coerceAtLeast(accentR * 0.65f),
            rimG = 0.86f.coerceAtLeast(accentG * 0.65f),
            rimB = 1.0f,
            rimStrength = 0.58f,
        )

        // Flanking Squad Mates — 2 left, 1 right on glowing cyan pedestals
        val ps = pedestalSide
        if (showSquad && !inspectorMode && ps != null) {
            val sideIds = battleDeck.filter { it != selectedHeroId }.take(3)
            val positions = arrayOf(
                Triple(-2.38f, -1.05f, 18f),
                Triple(2.38f, -1.05f, -18f),
                Triple(-3.82f, -2.35f, 24f),
            )
            sideIds.forEachIndexed { idx, sid ->
                val (sx, sz, sYaw) = positions[idx]
                Matrix.setIdentityM(model, 0)
                Matrix.translateM(model, 0, sx, 0f, sz)
                matMul(mvp, vp, model)
                sh.setMaterial(surfaceMode = 2f, gloss = 0.48f, metallic = 0.18f, roughness = 0.46f)
                sh.setTransform(mvp, model)
                ps.draw(sh)

                val sSkin = FraggoData.getEquippedSkin(profile, sid)
                getRigOrNull(sid)?.draw(
                    shader = sh,
                    vpMatrix = vp,
                    worldX = sx,
                    worldY = 0.13f,
                    worldZ = sz,
                    yawDeg = sYaw + sin(t * 0.55f + idx) * 8f,
                    scale = 0.96f,
                    animTime = t + idx * 1.4f,
                    walkAmp = 0.08f,
                    recoil = 0f,
                    tintHex = sSkin.tintHex,
                    flash = 0f,
                    rimR = 0.38f,
                    rimG = 0.88f,
                    rimB = 1.0f,
                    rimStrength = 0.48f,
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
    // Let Compose finish committing & releasing SurfaceSyncGroup before attaching SurfaceView
    var mountGL by remember { mutableStateOf(false) }
    LaunchedEffect(Unit) {
        withFrameNanos { }
        withFrameNanos { }
        delay(220L)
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
