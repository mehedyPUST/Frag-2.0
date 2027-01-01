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
import com.example.data.FraggoData
import com.example.data.PlayerProfile
import javax.microedition.khronos.egl.EGLConfig
import javax.microedition.khronos.opengles.GL10
import kotlin.math.PI
import kotlin.math.abs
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
    private lateinit var stageFloor: GLMesh
    private lateinit var pedestalMain: GLMesh
    private lateinit var pedestalSide: GLMesh
    private lateinit var haloRing: GLMesh
    private lateinit var backdropArches: GLMesh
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

        // Arena Hangar Deck Floor
        val floorB = GLMeshBuilder()
        floorB.addCylinder(0f, -0.08f, 0f, 14f, 14f, 0.16f, 0x0A1D42L, segments = 40)
        // Radial neon floor strips
        for (i in 0 until 8) {
            val a = i * (PI.toFloat() / 4f)
            floorB.addBox(0f, 0.005f, 0f, 24f, 0.01f, 0.08f, 0x38BDF8L, emissive = 0.85f, rotY = a)
        }
        floorB.addTorusRing(0f, 0.02f, 0f, 5.2f, 0.04f, 0x38BDF8L, majorSegs = 48, minorSegs = 6, emissive = 0.9f)
        floorB.addTorusRing(0f, 0.02f, 0f, 8.6f, 0.04f, 0x1D4ED8L, majorSegs = 48, minorSegs = 6, emissive = 0.8f)
        stageFloor = floorB.build()

        // Main glossy 3D pedestal
        val pmB = GLMeshBuilder()
        pmB.addCylinder(0f, 0.11f, 0f, 1.36f, 1.54f, 0.22f, 0x132B5EL, segments = 32)
        pmB.addTorusRing(0f, 0.22f, 0f, 1.35f, 0.055f, 0xFACC15L, majorSegs = 36, minorSegs = 8, emissive = 0.95f)
        pmB.addTorusRing(0f, 0.03f, 0f, 1.55f, 0.04f, 0x38BDF8L, majorSegs = 36, minorSegs = 8, emissive = 0.9f)
        pedestalMain = pmB.build()

        // Supporting side pedestal
        val psB = GLMeshBuilder()
        psB.addCylinder(0f, 0.08f, 0f, 0.92f, 1.06f, 0.16f, 0x102550L, segments = 24)
        psB.addTorusRing(0f, 0.16f, 0f, 0.92f, 0.04f, 0x38BDF8L, majorSegs = 28, minorSegs = 6, emissive = 0.9f)
        pedestalSide = psB.build()

        // Spinning holographic halo ring
        val hB = GLMeshBuilder()
        hB.addTorusRing(0f, 0f, 0f, 1.55f, 0.028f, 0x22D3EEL, majorSegs = 36, minorSegs = 6, emissive = 0.95f)
        haloRing = hB.build()

        // Distant stadium arches & floodlight pillars
        val archB = GLMeshBuilder()
        for (i in -3..3) {
            val a = i * 0.38f + PI.toFloat()
            val x = sin(a) * 11.5f
            val z = kotlin.math.cos(a) * 11.5f
            archB.addBox(x, 3.2f, z, 1.2f, 7.2f, 0.7f, 0x0F2654L, rotY = a)
            archB.addBox(x, 6.2f, z, 1.4f, 0.25f, 0.8f, if (i % 2 == 0) 0x38BDF8L else 0xFACC15L, emissive = 0.95f, rotY = a)
        }
        backdropArches = archB.build()

        // Floating energy mote
        val mB = GLMeshBuilder()
        mB.addSphere(0f, 0f, 0f, 0.07f, 0.07f, 0.07f, 0x38BDF8L, stacks = 5, slices = 8, emissive = 0.95f)
        moteSphere = mB.build()

        // Soft contact shadow under heroes on pedestals
        val csB = GLMeshBuilder()
        csB.addCylinder(0f, 0.008f, 0f, 0.78f, 0.78f, 0.015f, 0x020617L, segments = 20)
        contactShadow = csB.build()
    }

    override fun onSurfaceChanged(gl: GL10?, width: Int, height: Int) {
        GLES20.glViewport(0, 0, width, height)
        val aspect = width.toFloat() / height.coerceAtLeast(1)
        Matrix.perspectiveM(proj, 0, if (inspectorMode) 42f else 44f, aspect, 0.5f, 60f)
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

        // Deep Solaris navy sky background
        GLES20.glClearColor(0.03f, 0.09f, 0.22f, 1f)
        GLES20.glClear(GLES20.GL_COLOR_BUFFER_BIT or GLES20.GL_DEPTH_BUFFER_BIT)

        val camX = sin(t * 0.22f) * (if (inspectorMode) 0.08f else 0.22f)
        val camY = if (inspectorMode) 1.44f else 1.72f
        val camZ = if (inspectorMode) 2.95f else 4.55f
        val lookY = if (inspectorMode) 1.08f else 1.02f
        Matrix.setLookAtM(view, 0, camX, camY, camZ, 0f, lookY, 0f, 0f, 1f, 0f)
        matMul(vp, proj, view)

        shader.use()
        shader.setScene(
            fogR = 0.04f, fogG = 0.12f, fogB = 0.28f,
            fogDensity = 0.042f,
            lightX = 0.45f, lightY = 0.85f, lightZ = 0.65f,
            camX = camX, camY = camY, camZ = camZ,
        )

        // Floor & Arches
        Matrix.setIdentityM(model, 0)
        matMul(mvp, vp, model)
        shader.setMaterial()
        shader.setTransform(mvp, model)
        stageFloor.draw(shader)
        backdropArches.draw(shader)

        // Main Pedestal
        Matrix.setIdentityM(model, 0)
        matMul(mvp, vp, model)
        shader.setTransform(mvp, model)
        pedestalMain.draw(shader)

        // Grounded contact shadow under lead hero
        Matrix.setIdentityM(model, 0)
        Matrix.translateM(model, 0, 0f, 0.22f, 0f)
        matMul(mvp, vp, model)
        shader.setMaterial(alpha = 0.45f)
        shader.setTransform(mvp, model)
        contactShadow.draw(shader)

        // Spinning tilted holographic ring tinted to active hero accent
        Matrix.setIdentityM(model, 0)
        Matrix.translateM(model, 0, 0f, 0.30f + sin(t * 2f) * 0.08f, 0f)
        Matrix.rotateM(model, 0, t * 28f, 0f, 1f, 0f)
        Matrix.rotateM(model, 0, sin(t) * 6f, 1f, 0f, 0f)
        matMul(mvp, vp, model)
        shader.setMaterial(tintR = accentR, tintG = accentG, tintB = accentB, tintStrength = 0.88f, alpha = 0.80f)
        shader.setTransform(mvp, model)
        haloRing.draw(shader)

        // Lead Hero — smooth, real 3D human-proportioned model, drag-to-spin 360° with inertia
        val leadYaw = userYawOffsetDeg + sin(t * 0.7f) * 14f
        getRig(hero.id).draw(
            shader = shader,
            vpMatrix = vp,
            worldX = 0f,
            worldY = 0.22f,
            worldZ = 0f,
            yawDeg = leadYaw,
            scale = if (inspectorMode) 1.02f else 1.12f,
            animTime = t,
            walkAmp = 0.14f,
            recoil = 0f,
            tintHex = skin.tintHex,
            flash = 0f,
        )

        // Flanking Squad Mates in full 3D on side pedestals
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
                shader.setMaterial()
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
                )
            }
        }

        // Rising ambient light motes
        shader.setMaterial(alpha = 0.72f)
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

    DisposableEffect(Unit) {
        onDispose {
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
