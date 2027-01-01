package com.example.gl

import android.opengl.GLES20
import android.opengl.GLSurfaceView
import android.opengl.Matrix
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.viewinterop.AndroidView
import com.example.data.CameraMode
import com.example.data.FraggoData
import com.example.data.Team
import com.example.game.ArenaEngine
import javax.microedition.khronos.egl.EGLConfig
import javax.microedition.khronos.opengles.GL10
import kotlin.math.*

data class GLUnitSnap(
    val id: String,
    val heroId: String,
    val heroName: String,
    val team: Team,
    val isPlayer: Boolean,
    val x: Float,
    val y: Float,
    val z: Float,
    val yawRad: Float,
    val hpFrac: Float,
    val muzzleFlash: Float,
    val hurtFlash: Float,
    val skinTintHex: Long?,
    val walkAmp: Float,
)

data class GLStructSnap(
    val id: String,
    val team: Team,
    val kind: String,
    val x: Float,
    val z: Float,
    val radius: Float,
    val hpFrac: Float,
    val hurtFlash: Float,
)

data class GLTurretSnap(val x: Float, val z: Float, val team: Team, val colorHex: Long)
data class GLProjSnap(val x: Float, val z: Float, val colorHex: Long)
data class GLTracerSnap(val x1: Float, val z1: Float, val x2: Float, val z2: Float, val colorHex: Long, val alpha: Float, val width: Float)
data class GLWaveSnap(val x: Float, val z: Float, val colorHex: Long, val radius: Float, val alpha: Float)
data class GLSparkSnap(val x: Float, val y: Float, val z: Float, val colorHex: Long, val size: Float, val alpha: Float)

data class WorldHudMarker(
    val id: String,
    val label: String,
    val screenXFrac: Float,
    val screenYFrac: Float,
    val hpFrac: Float,
    val isEnemy: Boolean,
    val isStructure: Boolean,
    val distance: Float,
)

data class ArenaGLFrame(
    val playerX: Float,
    val playerY: Float,
    val playerZ: Float,
    val playerYawRad: Float,
    val playerPitchRad: Float,
    val playerHeroId: String,
    val shotKick: Float,
    val screenShake: Float,
    val walkBobPhase: Float,
    val overcharged: Boolean,
    val isAiming: Boolean,
    val scopeType: String,
    val cameraMode: CameraMode,
    val units: List<GLUnitSnap>,
    val structures: List<GLStructSnap>,
    val turrets: List<GLTurretSnap>,
    val projectiles: List<GLProjSnap>,
    val tracers: List<GLTracerSnap>,
    val waves: List<GLWaveSnap>,
    val sparks: List<GLSparkSnap>,
)

fun ArenaEngine.captureGLFrame(cameraMode: CameraMode): ArenaGLFrame {
    val p = playerUnit
    val pWalk = hypot(moveX, moveY).coerceIn(0f, 1f)
    return ArenaGLFrame(
        playerX = p.x,
        playerY = p.y,
        playerZ = p.z,
        playerYawRad = p.yaw,
        playerPitchRad = cameraPitch,
        playerHeroId = p.hero.id,
        shotKick = shotKick,
        screenShake = screenShake,
        walkBobPhase = walkBobPhase,
        overcharged = p.overchargeTimer > 0f,
        isAiming = isAiming,
        scopeType = p.hero.scopeType,
        cameraMode = cameraMode,
        units = units.filter { it.alive }.map { u ->
            val skin = FraggoData.getEquippedSkin(profile, u.hero.id)
            GLUnitSnap(
                id = u.id,
                heroId = u.hero.id,
                heroName = u.hero.name,
                team = u.team,
                isPlayer = u.isPlayer,
                x = u.x,
                y = u.y,
                z = u.z,
                yawRad = u.yaw,
                hpFrac = (u.hp.toFloat() / u.maxHp.coerceAtLeast(1)).coerceIn(0f, 1f),
                muzzleFlash = u.muzzleFlash,
                hurtFlash = u.hurtFlash,
                skinTintHex = if (u.team == Team.BLUE) skin.tintHex else null,
                walkAmp = if (u.isPlayer) pWalk else 0.72f,
            )
        },
        structures = structures.filter { it.alive }.map { st ->
            GLStructSnap(
                id = st.id,
                team = st.team,
                kind = st.kind,
                x = st.x,
                z = st.z,
                radius = st.radius,
                hpFrac = (st.hp.toFloat() / st.maxHp.coerceAtLeast(1)).coerceIn(0f, 1f),
                hurtFlash = st.hurtFlash,
            )
        },
        turrets = turrets.map { GLTurretSnap(it.x, it.z, it.team, it.colorHex and 0xFFFFFFL) },
        projectiles = projectiles.map { GLProjSnap(it.x, it.z, it.colorHex and 0xFFFFFFL) },
        tracers = tracers.map {
            GLTracerSnap(it.x1, it.z1, it.x2, it.z2, it.colorHex and 0xFFFFFFL, (it.life / it.maxLife).coerceIn(0f, 1f), it.width)
        },
        waves = waves.map {
            val prog = 1f - (it.life / it.maxLife).coerceIn(0f, 1f)
            GLWaveSnap(it.x, it.z, it.colorHex and 0xFFFFFFL, it.maxRadius * prog, (1f - prog).coerceIn(0f, 1f))
        },
        sparks = sparks.map {
            GLSparkSnap(it.x, it.y, it.z, it.colorHex and 0xFFFFFFL, it.size, (it.life / it.maxLife).coerceIn(0f, 1f))
        },
    )
}

/**
 * Projects live 3D enemy heroes and structures into normalized screen space (0..1)
 * matching the exact OpenGL camera matrices.
 */
fun projectWorldMarkers(frame: ArenaGLFrame, aspect: Float): List<WorldHudMarker> {
    if (aspect <= 0.1f) return emptyList()
    val proj = FloatArray(16)
    val view = FloatArray(16)
    val vp = FloatArray(16)
    val isFirst = frame.cameraMode == CameraMode.FIRST
    val fov = when {
        frame.isAiming && frame.scopeType == "scope" -> 26f
        frame.isAiming && frame.scopeType == "reddot" -> 42f
        frame.overcharged -> 67f
        else -> 60f
    }
    Matrix.perspectiveM(proj, 0, fov, aspect, 0.4f, 180f)
    val sinY = sin(frame.playerYawRad)
    val cosY = cos(frame.playerYawRad)
    val camBack = if (isFirst) 0f else 6.6f
    val camX = frame.playerX - sinY * camBack
    val camZ = frame.playerZ + cosY * camBack
    val camY = (if (isFirst) 2.15f else 3.85f) + frame.playerY * 0.85f
    val lookDist = 28f
    val lookX = frame.playerX + sinY * lookDist
    val lookZ = frame.playerZ - cosY * lookDist
    val lookY = camY + sin(frame.playerPitchRad + frame.shotKick * 0.04f) * lookDist - (if (isFirst) 0f else 1.5f)
    Matrix.setLookAtM(view, 0, camX, camY, camZ, lookX, lookY, lookZ, 0f, 1f, 0f)
    Matrix.multiplyMM(vp, 0, proj, 0, view, 0)

    val out = ArrayList<WorldHudMarker>(12)
    val vecIn = FloatArray(4)
    val vecOut = FloatArray(4)

    fun projectPoint(x: Float, y: Float, z: Float): Pair<Float, Float>? {
        vecIn[0] = x; vecIn[1] = y; vecIn[2] = z; vecIn[3] = 1f
        Matrix.multiplyMV(vecOut, 0, vp, 0, vecIn, 0)
        val w = vecOut[3]
        if (w <= 0.6f) return null
        val nx = (vecOut[0] / w) * 0.5f + 0.5f
        val ny = 0.5f - (vecOut[1] / w) * 0.5f
        if (nx < 0.03f || nx > 0.97f || ny < 0.06f || ny > 0.88f) return null
        return nx to ny
    }

    for (u in frame.units) {
        if (u.isPlayer) continue
        val dist = hypot(u.x - frame.playerX, u.z - frame.playerZ)
        if (dist > 58f) continue
        val pt = projectPoint(u.x, u.y + 3.05f, u.z) ?: continue
        out.add(WorldHudMarker(u.id, u.heroName, pt.first, pt.second, u.hpFrac, u.team == Team.RED, false, dist))
    }
    for (st in frame.structures) {
        val dist = hypot(st.x - frame.playerX, st.z - frame.playerZ)
        if (dist > 72f) continue
        val height = if (st.kind == "core") 5.9f else 3.85f
        val pt = projectPoint(st.x, height, st.z) ?: continue
        out.add(WorldHudMarker(st.id, if (st.kind == "core") "CORE" else "BUNKER", pt.first, pt.second, st.hpFrac, st.team == Team.RED, true, dist))
    }
    return out
}

class ArenaGLRenderer : GLSurfaceView.Renderer {
    @Volatile var frame: ArenaGLFrame? = null

    private lateinit var shader: FragGLShader
    private val heroRigs = mutableMapOf<String, HeroGLRig>()
    private lateinit var arenaWorld: GLMesh
    private lateinit var blueBunkerMesh: GLMesh
    private lateinit var redBunkerMesh: GLMesh
    private lateinit var blueCoreMesh: GLMesh
    private lateinit var redCoreMesh: GLMesh
    private lateinit var jumpPadMesh: GLMesh
    private lateinit var turretMesh: GLMesh
    private lateinit var unitRingBlue: GLMesh
    private lateinit var unitRingRed: GLMesh
    private lateinit var orbMesh: GLMesh
    private lateinit var waveRingMesh: GLMesh
    private lateinit var beamMesh: GLMesh
    private lateinit var fpGunMesh: GLMesh
    private lateinit var shadowDiscMesh: GLMesh
    private lateinit var skyHaloMesh: GLMesh

    private val proj = FloatArray(16)
    private val view = FloatArray(16)
    private val vp = FloatArray(16)
    private val model = FloatArray(16)
    private val mvp = FloatArray(16)
    private var aspect = 1.78f
    private var startNs = System.nanoTime()

    override fun onSurfaceCreated(gl: GL10?, config: EGLConfig?) {
        GLES20.glEnable(GLES20.GL_DEPTH_TEST)
        GLES20.glDepthFunc(GLES20.GL_LEQUAL)
        GLES20.glEnable(GLES20.GL_CULL_FACE)
        GLES20.glCullFace(GLES20.GL_BACK)
        GLES20.glEnable(GLES20.GL_BLEND)
        GLES20.glBlendFunc(GLES20.GL_SRC_ALPHA, GLES20.GL_ONE_MINUS_SRC_ALPHA)

        shader = FragGLShader()
        heroRigs.clear()

        // Build complete Solaris 3D Arena (floor, lanes, solid obstacles, stadium walls & floodlights)
        val wb = GLMeshBuilder()
        val hw = FraggoData.ARENA_HALF_W
        val hl = FraggoData.ARENA_HALF_L
        // Checkerboard tiled arena deck
        val tileW = 10f
        val tileL = 12f
        var xi = -3
        while (xi < 3) {
            var zi = -4
            while (zi < 4) {
                val tx = (xi + 0.5f) * tileW
                val tz = (zi + 0.5f) * tileL
                val alt = ((xi + zi) and 1) == 0
                val col = when {
                    tz > 0f && alt -> 0x102C60L
                    tz > 0f -> 0x0C224CL
                    alt -> 0x2D1B3DL
                    else -> 0x201534L
                }
                wb.addBox(tx, -0.25f, tz, tileW - 0.1f, 0.5f, tileL - 0.1f, col)
                zi++
            }
            xi++
        }
        // Center gold midfield line, center emblem ring & team perimeter strips
        wb.addBox(0f, 0.02f, 0f, hw * 2f, 0.04f, 0.65f, 0xFACC15L, emissive = 0.85f)
        wb.addTorusRing(0f, 0.04f, 0f, 6.2f, 0.16f, 0xFACC15L, majorSegs = 40, minorSegs = 6, emissive = 0.90f)
        wb.addTorusRing(0f, 0.04f, 0f, 3.0f, 0.10f, 0x38BDF8L, majorSegs = 28, minorSegs = 6, emissive = 0.90f)
        wb.addBox(-hw, 0.05f, 0f, 0.6f, 0.1f, hl * 2f, 0x38BDF8L, emissive = 0.7f)
        wb.addBox(hw, 0.05f, 0f, 0.6f, 0.1f, hl * 2f, 0xFB7185L, emissive = 0.7f)
        // Team spawn pads
        wb.addTorusRing(0f, 0.04f, 32f, 7.5f, 0.14f, 0x38BDF8L, majorSegs = 32, minorSegs = 6, emissive = 0.8f)
        wb.addTorusRing(0f, 0.04f, -32f, 7.5f, 0.14f, 0xFB7185L, majorSegs = 32, minorSegs = 6, emissive = 0.8f)

        // Solid 3D obstacles (houses, cover walls, pillars, platforms)
        for (obs in FraggoData.ARENA_OBSTACLES) {
            val cx = (obs.minX + obs.maxX) * 0.5f
            val cz = (obs.minZ + obs.maxZ) * 0.5f
            val sx = obs.maxX - obs.minX
            val sz = obs.maxZ - obs.minZ
            val h = obs.height
            val baseCol = when (obs.style) {
                "house" -> if (cz > 0) 0x1E3A8AL else 0x7F1D1DL
                "platform" -> 0x334155L
                "pillar" -> 0x475569L
                else -> 0x1E293BL
            }
            val trimCol = when {
                obs.style == "platform" -> 0xFACC15L
                cz > 0f -> 0x38BDF8L
                cz < 0f -> 0xFB7185L
                else -> 0xFACC15L
            }
            wb.addBox(cx, h * 0.5f, cz, sx, h, sz, baseCol)
            wb.addBox(cx, h + 0.12f, cz, sx + 0.25f, 0.24f, sz + 0.25f, trimCol, emissive = 0.55f)
        }

        // Outer stadium rim walls & floodlight towers
        wb.addBox(0f, 3.2f, -hl - 1.2f, hw * 2f + 4f, 6.4f, 2f, 0x0F2654L)
        wb.addBox(0f, 3.2f, hl + 1.2f, hw * 2f + 4f, 6.4f, 2f, 0x0F2654L)
        wb.addBox(-hw - 1.2f, 3.2f, 0f, 2f, 6.4f, hl * 2f + 4f, 0x0B1E44L)
        wb.addBox(hw + 1.2f, 3.2f, 0f, 2f, 6.4f, hl * 2f + 4f, 0x0B1E44L)
        for (zPos in listOf(-36f, -12f, 12f, 36f)) {
            for (xSide in listOf(-hw - 2.2f, hw + 2.2f)) {
                wb.addCylinder(xSide, 9f, zPos, 0.5f, 0.7f, 18f, 0x334155L)
                wb.addBox(xSide, 18.2f, zPos, 2.2f, 1.0f, 3.2f, if (zPos >= 0) 0x38BDF8L else 0xFACC15L, emissive = 0.95f)
            }
        }
        arenaWorld = wb.build()

        // Armored 3D Bunkers
        fun buildBunker(teamHex: Long): GLMesh {
            val b = GLMeshBuilder()
            b.addCylinder(0f, 0.75f, 0f, 2.15f, 2.55f, 1.5f, 0x1E293BL, segments = 8)
            b.addSphere(0f, 1.55f, 0f, 1.95f, 1.25f, 1.95f, teamHex, stacks = 8, slices = 12)
            b.addTorusRing(0f, 1.45f, 0f, 2.12f, 0.16f, 0xFACC15L, majorSegs = 24, minorSegs = 6, emissive = 0.9f)
            b.addCylinder(0f, 2.6f, 0f, 0.45f, 0.55f, 0.8f, 0x0F172AL, segments = 10)
            b.addSphere(0f, 3.1f, 0f, 0.42f, 0.42f, 0.42f, teamHex, emissive = 0.95f)
            return b.build()
        }
        blueBunkerMesh = buildBunker(0x38BDF8L)
        redBunkerMesh = buildBunker(0xFB7185L)

        // Glowing 3D Energy Cores
        fun buildCore(teamHex: Long): GLMesh {
            val b = GLMeshBuilder()
            b.addCylinder(0f, 0.4f, 0f, 3.0f, 3.4f, 0.8f, 0x1E293BL, segments = 12)
            b.addSphere(0f, 3.0f, 0f, 1.7f, 2.3f, 1.7f, teamHex, stacks = 6, slices = 6, emissive = 0.95f)
            b.addTorusRing(0f, 3.0f, 0f, 2.8f, 0.18f, 0xFACC15L, majorSegs = 28, minorSegs = 6, emissive = 0.95f)
            return b.build()
        }
        blueCoreMesh = buildCore(0x38BDF8L)
        redCoreMesh = buildCore(0xFB7185L)

        // Jump Pad glowing disc
        val jpB = GLMeshBuilder()
        jpB.addCylinder(0f, 0.12f, 0f, 2.4f, 2.6f, 0.24f, 0x0F172AL, segments = 20)
        jpB.addTorusRing(0f, 0.28f, 0f, 2.1f, 0.14f, 0x22D3EEL, majorSegs = 24, minorSegs = 6, emissive = 0.95f)
        jpB.addTorusRing(0f, 0.34f, 0f, 1.2f, 0.09f, 0xFFFFFFL, majorSegs = 20, minorSegs = 6, emissive = 0.95f)
        jumpPadMesh = jpB.build()

        // 3D Turret
        val tB = GLMeshBuilder()
        tB.addCylinder(0f, 0.45f, 0f, 0.65f, 0.85f, 0.9f, 0x334155L, segments = 12)
        tB.addSphere(0f, 1.05f, 0f, 0.55f, 0.55f, 0.55f, 0xA855F7L, stacks = 8, slices = 10)
        tB.addCylinder(0f, 1.05f, 0.72f, 0.12f, 0.15f, 0.8f, 0xFACC15L, emissive = 0.85f, rotX = (PI / 2.0).toFloat())
        turretMesh = tB.build()

        // Unit ground team rings
        fun buildRing(col: Long): GLMesh {
            val b = GLMeshBuilder()
            b.addTorusRing(0f, 0.06f, 0f, 0.95f, 0.065f, col, majorSegs = 22, minorSegs = 5, emissive = 0.95f)
            return b.build()
        }
        unitRingBlue = buildRing(0x38BDF8L)
        unitRingRed = buildRing(0xFB7185L)

        // Energy orb (projectiles & muzzle flash)
        val oB = GLMeshBuilder()
        oB.addSphere(0f, 0f, 0f, 0.42f, 0.42f, 0.42f, 0xFFFFFFL, stacks = 7, slices = 10, emissive = 1f)
        orbMesh = oB.build()

        // Expanding shockwave ring
        val wB = GLMeshBuilder()
        wB.addTorusRing(0f, 0.25f, 0f, 1.0f, 0.09f, 0xFFFFFFL, majorSegs = 28, minorSegs = 6, emissive = 0.95f)
        waveRingMesh = wB.build()

        // Unit laser beam box along +Z
        val bB = GLMeshBuilder()
        bB.addBox(0f, 0f, 0.5f, 0.14f, 0.14f, 1.0f, 0xFFFFFFL, emissive = 1f)
        beamMesh = bB.build()

        // First-person 3D weapon viewmodel
        val fpB = GLMeshBuilder()
        fpB.addBox(0f, 0f, -0.4f, 0.16f, 0.20f, 0.90f, 0x1E293BL)
        fpB.addCylinder(0f, 0.02f, -1.05f, 0.045f, 0.055f, 0.65f, 0x0F172AL, rotX = (PI / 2.0).toFloat())
        fpB.addBox(0f, 0.12f, -0.52f, 0.08f, 0.06f, 0.42f, 0x38BDF8L, emissive = 0.9f)
        fpGunMesh = fpB.build()

        // Soft grounded contact shadow disc
        val shB = GLMeshBuilder()
        shB.addCylinder(0f, 0.015f, 0f, 1.05f, 1.05f, 0.02f, 0x020617L, segments = 16)
        shadowDiscMesh = shB.build()

        // High stadium floating holographic ring
        val skB = GLMeshBuilder()
        skB.addTorusRing(0f, 0f, 0f, 34f, 0.45f, 0x38BDF8L, majorSegs = 48, minorSegs = 6, emissive = 0.9f)
        skyHaloMesh = skB.build()
    }

    override fun onSurfaceChanged(gl: GL10?, width: Int, height: Int) {
        GLES20.glViewport(0, 0, width, height)
        aspect = width.toFloat() / height.coerceAtLeast(1)
    }

    private fun getRig(heroId: String): HeroGLRig =
        heroRigs.getOrPut(heroId) { HeroGLBuilder.build(FraggoData.heroById(heroId)) }

    override fun onDrawFrame(gl: GL10?) {
        val f = frame ?: return
        val t = (System.nanoTime() - startNs) / 1_000_000_000f

        // Crisp Solaris sky gradient base
        GLES20.glClearColor(0.08f, 0.22f, 0.52f, 1f)
        GLES20.glClear(GLES20.GL_COLOR_BUFFER_BIT or GLES20.GL_DEPTH_BUFFER_BIT)

        val isFirst = f.cameraMode == CameraMode.FIRST
        val fov = when {
            f.isAiming && f.scopeType == "scope" -> 26f
            f.isAiming && f.scopeType == "reddot" -> 42f
            f.overcharged -> 67f
            else -> 60f
        }
        Matrix.perspectiveM(proj, 0, fov, aspect, 0.4f, 180f)

        val sinY = sin(f.playerYawRad)
        val cosY = cos(f.playerYawRad)
        val shakeAmp = f.screenShake * 0.22f
        val shakeX = sin(t * 71f) * shakeAmp
        val shakeY = cos(t * 59f) * shakeAmp
        val camBack = if (isFirst) 0f else 6.6f
        val camX = f.playerX - sinY * camBack + shakeX
        val camZ = f.playerZ + cosY * camBack
        val camY = (if (isFirst) 2.15f else 3.85f) + f.playerY * 0.85f + shakeY

        val lookDist = 28f
        val lookX = f.playerX + sinY * lookDist + shakeX * 1.4f
        val lookZ = f.playerZ - cosY * lookDist
        val lookY = camY + sin(f.playerPitchRad + f.shotKick * 0.04f) * lookDist - (if (isFirst) 0f else 1.5f)
        Matrix.setLookAtM(view, 0, camX, camY, camZ, lookX, lookY, lookZ, 0f, 1f, 0f)
        matMul(vp, proj, view)

        shader.use()
        shader.setScene(
            fogR = 0.09f, fogG = 0.24f, fogB = 0.54f,
            fogDensity = 0.0115f,
            lightX = 0.35f, lightY = 0.90f, lightZ = 0.45f,
            camX = camX, camY = camY, camZ = camZ,
        )

        // 1. Arena World + Floating Sky Halo
        Matrix.setIdentityM(model, 0)
        matMul(mvp, vp, model)
        shader.setMaterial()
        shader.setTransform(mvp, model)
        arenaWorld.draw(shader)

        Matrix.setIdentityM(model, 0)
        Matrix.translateM(model, 0, 0f, 24f + sin(t * 0.5f) * 1.2f, 0f)
        Matrix.rotateM(model, 0, t * 8f, 0f, 1f, 0f)
        matMul(mvp, vp, model)
        shader.setMaterial(alpha = 0.48f)
        shader.setTransform(mvp, model)
        skyHaloMesh.draw(shader)
        shader.setMaterial()

        // 2. Jump Pads
        for (pad in FraggoData.JUMP_PADS) {
            Matrix.setIdentityM(model, 0)
            Matrix.translateM(model, 0, pad.x, 0f, pad.z)
            Matrix.rotateM(model, 0, t * 55f, 0f, 1f, 0f)
            matMul(mvp, vp, model)
            shader.setTransform(mvp, model)
            jumpPadMesh.draw(shader)
        }

        // 3. Bunkers & Cores
        for (st in f.structures) {
            Matrix.setIdentityM(model, 0)
            Matrix.translateM(model, 0, st.x, 0f, st.z)
            if (st.kind == "core") {
                Matrix.rotateM(model, 0, t * 42f, 0f, 1f, 0f)
                Matrix.translateM(model, 0, 0f, sin(t * 2.5f) * 0.35f, 0f)
            }
            matMul(mvp, vp, model)
            shader.setMaterial(flash = st.hurtFlash * 0.7f)
            shader.setTransform(mvp, model)
            when {
                st.kind == "core" && st.team == Team.BLUE -> blueCoreMesh.draw(shader)
                st.kind == "core" -> redCoreMesh.draw(shader)
                st.team == Team.BLUE -> blueBunkerMesh.draw(shader)
                else -> redBunkerMesh.draw(shader)
            }
        }

        // 4. All Heroes — smooth articulated 3D rigs!
        for (u in f.units) {
            if (u.isPlayer && isFirst) continue
            // Soft grounded contact shadow + team ring
            Matrix.setIdentityM(model, 0)
            Matrix.translateM(model, 0, u.x, 0.01f, u.z)
            matMul(mvp, vp, model)
            shader.setMaterial(alpha = 0.42f)
            shader.setTransform(mvp, model)
            shadowDiscMesh.draw(shader)

            Matrix.setIdentityM(model, 0)
            Matrix.translateM(model, 0, u.x, 0.02f, u.z)
            matMul(mvp, vp, model)
            shader.setMaterial()
            shader.setTransform(mvp, model)
            if (u.team == Team.BLUE) unitRingBlue.draw(shader) else unitRingRed.draw(shader)

            // Engine uses yaw=0 facing -Z; HeroGLRig faces +Z, so convert yaw: 180 - deg(yaw)
            val meshYawDeg = 180f - (u.yawRad * 180f / PI.toFloat())
            getRig(u.heroId).draw(
                shader = shader,
                vpMatrix = vp,
                worldX = u.x,
                worldY = u.y,
                worldZ = u.z,
                yawDeg = meshYawDeg,
                scale = 1.28f,
                animTime = t + (u.id.hashCode() and 0x1F) * 0.25f,
                walkAmp = u.walkAmp,
                recoil = u.muzzleFlash,
                tintHex = u.skinTintHex,
                flash = u.hurtFlash * 0.85f,
            )

            if (u.muzzleFlash > 0.15f) {
                val mx = u.x + sin(u.yawRad) * 1.45f
                val mz = u.z - cos(u.yawRad) * 1.45f
                Matrix.setIdentityM(model, 0)
                Matrix.translateM(model, 0, mx, u.y + 1.50f, mz)
                val s = u.muzzleFlash * 0.9f
                Matrix.scaleM(model, 0, s, s, s)
                matMul(mvp, vp, model)
                shader.setMaterial(tintR = 1f, tintG = 0.82f, tintB = 0.15f, tintStrength = 1f)
                shader.setTransform(mvp, model)
                orbMesh.draw(shader)
            }
        }

        // 5. Drake 3D Turrets
        for (tur in f.turrets) {
            Matrix.setIdentityM(model, 0)
            Matrix.translateM(model, 0, tur.x, 0f, tur.z)
            Matrix.rotateM(model, 0, t * 70f, 0f, 1f, 0f)
            matMul(mvp, vp, model)
            shader.setMaterial()
            shader.setTransform(mvp, model)
            turretMesh.draw(shader)
        }

        // 6. Projectiles
        for (pr in f.projectiles) {
            val r = ((pr.colorHex shr 16) and 0xFF) / 255f
            val g = ((pr.colorHex shr 8) and 0xFF) / 255f
            val b = (pr.colorHex and 0xFF) / 255f
            Matrix.setIdentityM(model, 0)
            Matrix.translateM(model, 0, pr.x, 1.45f, pr.z)
            matMul(mvp, vp, model)
            shader.setMaterial(tintR = r, tintG = g, tintB = b, tintStrength = 0.95f)
            shader.setTransform(mvp, model)
            orbMesh.draw(shader)
        }

        // 7. 3D Laser Tracers
        for (tr in f.tracers) {
            val dx = tr.x2 - tr.x1
            val dz = tr.z2 - tr.z1
            val len = hypot(dx, dz).coerceAtLeast(0.1f)
            val angDeg = (atan2(dx, dz) * 180f / PI.toFloat())
            val r = ((tr.colorHex shr 16) and 0xFF) / 255f
            val g = ((tr.colorHex shr 8) and 0xFF) / 255f
            val b = (tr.colorHex and 0xFF) / 255f
            Matrix.setIdentityM(model, 0)
            Matrix.translateM(model, 0, tr.x1, 1.48f, tr.z1)
            Matrix.rotateM(model, 0, angDeg, 0f, 1f, 0f)
            val th = (tr.width * 0.25f).coerceIn(0.4f, 1.8f) * tr.alpha
            Matrix.scaleM(model, 0, th, th, len)
            matMul(mvp, vp, model)
            shader.setMaterial(tintR = r, tintG = g, tintB = b, tintStrength = 0.95f, alpha = tr.alpha)
            shader.setTransform(mvp, model)
            beamMesh.draw(shader)
        }

        // 8. Expanding 3D Shockwave Rings
        for (wv in f.waves) {
            val r = ((wv.colorHex shr 16) and 0xFF) / 255f
            val g = ((wv.colorHex shr 8) and 0xFF) / 255f
            val b = (wv.colorHex and 0xFF) / 255f
            Matrix.setIdentityM(model, 0)
            Matrix.translateM(model, 0, wv.x, 0.1f, wv.z)
            Matrix.scaleM(model, 0, wv.radius.coerceAtLeast(0.2f), 1f, wv.radius.coerceAtLeast(0.2f))
            matMul(mvp, vp, model)
            shader.setMaterial(tintR = r, tintG = g, tintB = b, tintStrength = 0.95f, alpha = wv.alpha * 0.85f)
            shader.setTransform(mvp, model)
            waveRingMesh.draw(shader)
        }

        // 8b. 3D Hit Sparks & Explosion Debris
        for (sp in f.sparks) {
            val r = ((sp.colorHex shr 16) and 0xFF) / 255f
            val g = ((sp.colorHex shr 8) and 0xFF) / 255f
            val b = (sp.colorHex and 0xFF) / 255f
            Matrix.setIdentityM(model, 0)
            Matrix.translateM(model, 0, sp.x, sp.y, sp.z)
            val s = sp.size * (0.4f + 0.6f * sp.alpha)
            Matrix.scaleM(model, 0, s, s, s)
            matMul(mvp, vp, model)
            shader.setMaterial(tintR = r, tintG = g, tintB = b, tintStrength = 1f, alpha = sp.alpha)
            shader.setTransform(mvp, model)
            orbMesh.draw(shader)
        }

        // 9. First-person 3D Weapon Viewmodel (attached to camera space with walk bob & recoil kick)
        if (isFirst && !(f.isAiming && f.scopeType == "scope")) {
            val hero = FraggoData.heroById(f.playerHeroId)
            val hr = ((hero.accentColor shr 16) and 0xFF) / 255f
            val hg = ((hero.accentColor shr 8) and 0xFF) / 255f
            val hb = (hero.accentColor and 0xFF) / 255f
            val bobX = sin(f.walkBobPhase) * 0.018f
            val bobY = abs(cos(f.walkBobPhase)) * 0.018f
            Matrix.setIdentityM(model, 0)
            Matrix.translateM(
                model, 0,
                (if (f.isAiming) 0.14f else 0.34f) + bobX,
                (if (f.isAiming) -0.26f else -0.34f) - f.shotKick * 0.05f - bobY,
                -0.55f + f.shotKick * 0.14f,
            )
            Matrix.rotateM(model, 0, f.shotKick * 12f, 1f, 0f, 0f)
            shader.setMaterial(tintR = hr, tintG = hg, tintB = hb, tintStrength = 0.25f)
            // Render directly in projection space (camera-local)
            matMul(mvp, proj, model)
            shader.setTransform(mvp, model)
            fpGunMesh.draw(shader)
        }
    }
}

@Composable
fun ArenaGLView(
    frame: ArenaGLFrame,
    modifier: Modifier = Modifier,
) {
    val renderer = remember { ArenaGLRenderer() }
    renderer.frame = frame
    val surfaceHolder = remember { arrayOfNulls<GLSurfaceView>(1) }

    DisposableEffect(Unit) {
        onDispose {
            surfaceHolder[0]?.onPause()
        }
    }

    AndroidView(
        factory = { ctx ->
            GLSurfaceView(ctx).apply {
                setEGLContextClientVersion(2)
                setEGLConfigChooser(8, 8, 8, 8, 16, 0)
                setRenderer(renderer)
                renderMode = GLSurfaceView.RENDERMODE_CONTINUOUSLY
                surfaceHolder[0] = this
            }
        },
        update = {
            renderer.frame = frame
        },
        modifier = modifier,
    )
}
