package com.example.gl

import android.graphics.PixelFormat
import android.opengl.GLES20
import android.opengl.GLSurfaceView
import android.opengl.Matrix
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
import com.example.data.CameraMode
import com.example.data.FraggoData
import com.example.data.Team
import com.example.game.ArenaEngine
import javax.microedition.khronos.egl.EGLConfig
import javax.microedition.khronos.opengles.GL10
import kotlinx.coroutines.delay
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
data class GLProjSnap(val x: Float, val y: Float, val z: Float, val colorHex: Long)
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
    val cameraRollDeg: Float,
    val cameraDip: Float,
    val fovSurge: Float,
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
        cameraRollDeg = cameraRoll,
        cameraDip = cameraDip,
        fovSurge = fovSurge,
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
        projectiles = projectiles.map { GLProjSnap(it.x, it.y, it.z, it.colorHex and 0xFFFFFFL) },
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
        frame.overcharged -> (66f + frame.fovSurge * 0.5f).coerceIn(54f, 74f)
        else -> (60f + frame.fovSurge).coerceIn(54f, 70f)
    }
    Matrix.perspectiveM(proj, 0, fov, aspect, 0.4f, 240f)
    val sinY = sin(frame.playerYawRad)
    val cosY = cos(frame.playerYawRad)
    val camBack = if (isFirst) 0f else 6.4f
    val camX = frame.playerX - sinY * camBack
    val camZ = frame.playerZ + cosY * camBack
    val camY = (if (isFirst) 2.15f else 3.72f) + frame.playerY * 0.85f + frame.cameraDip
    val lookDist = 28f
    val lookX = frame.playerX + sinY * lookDist
    val lookZ = frame.playerZ - cosY * lookDist
    val lookY = camY + sin(frame.playerPitchRad + frame.shotKick * 0.04f) * lookDist - (if (isFirst) 0f else 1.4f)
    val rollRad = frame.cameraRollDeg * PI.toFloat() / 180f
    val upX = sin(rollRad) * cosY
    val upZ = sin(rollRad) * sinY
    val upY = cos(rollRad)
    Matrix.setLookAtM(view, 0, camX, camY, camZ, lookX, lookY, lookZ, upX, upY, upZ)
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
    private lateinit var skyDome: GLMesh
    private lateinit var arenaFloor: GLMesh
    private lateinit var arenaProps: GLMesh
    private lateinit var citySkyline: GLMesh
    private lateinit var palmTrees: GLMesh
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
    private var frameIndex = 0
    private var rigsBuiltThisFrame = 0
    private var propsStage = 0
    private var baseReady = false

    override fun onSurfaceCreated(gl: GL10?, config: EGLConfig?) {
        GLES20.glEnable(GLES20.GL_DEPTH_TEST)
        GLES20.glDepthFunc(GLES20.GL_LEQUAL)
        GLES20.glEnable(GLES20.GL_CULL_FACE)
        GLES20.glCullFace(GLES20.GL_BACK)
        GLES20.glEnable(GLES20.GL_BLEND)
        GLES20.glBlendFunc(GLES20.GL_SRC_ALPHA, GLES20.GL_ONE_MINUS_SRC_ALPHA)

        heroRigs.clear()
        frameIndex = 0
        propsStage = 0
        baseReady = false
    }

    private fun ensureBaseMeshes() {
        if (baseReady) return
        baseReady = true
        shader = FragGLShader()

        val hw = FraggoData.ARENA_HALF_W
        val hl = FraggoData.ARENA_HALF_L

        // 1. Atmospheric Vice City Sunset Sky Dome
        val skyB = GLMeshBuilder()
        skyB.addSkyDome(radius = 185f, stacks = 14, slices = 28)
        skyDome = skyB.build()

        // 2. High-Detail Wet-Asphalt Coastal Boulevard & Arena Deck
        val flB = GLMeshBuilder()
        // Outer sunset coastal boulevard terrace
        flB.addBox(0f, -0.45f, 0f, hw * 2f + 36f, 0.5f, hl * 2f + 36f, 0x1D2233L)
        // Main wet asphalt arena surface (subtle slate blue-charcoal vs warm dusk)
        val tileW = 10f
        val tileL = 12f
        for (xi in -3 until 3) {
            for (zi in -4 until 4) {
                val tx = (xi + 0.5f) * tileW
                val tz = (zi + 0.5f) * tileL
                val alt = ((xi + zi) and 1) == 0
                val col = when {
                    tz > 0f && alt -> 0x263450L
                    tz > 0f -> 0x1E2B44L
                    alt -> 0x332B48L
                    else -> 0x28213CL
                }
                flB.addBox(tx, -0.22f, tz, tileW - 0.08f, 0.44f, tileL - 0.08f, col)
            }
        }
        // Center boulevard double gold divider + dashed lane markings
        flB.addBox(0f, 0.018f, 0f, hw * 2f, 0.036f, 0.58f, 0xFACC15L, emissive = 0.72f)
        flB.addBox(0f, 0.02f, -0.95f, hw * 2f, 0.03f, 0.14f, 0xF8FAFCL, emissive = 0.25f)
        flB.addBox(0f, 0.02f, 0.95f, hw * 2f, 0.03f, 0.14f, 0xF8FAFCL, emissive = 0.25f)
        for (zLane in -40..40 step 8) {
            if (abs(zLane) < 8) continue
            flB.addBox(-11f, 0.016f, zLane.toFloat(), 0.22f, 0.024f, 3.6f, 0xE2E8F0L, emissive = 0.18f)
            flB.addBox(11f, 0.016f, zLane.toFloat(), 0.22f, 0.024f, 3.6f, 0xE2E8F0L, emissive = 0.18f)
        }
        // Crosswalk stripes near both team spawn zones
        for (xi in -4..4) {
            flB.addBox(xi * 2.2f, 0.018f, 29f, 1.0f, 0.026f, 2.4f, 0xE2E8F0L, emissive = 0.2f)
            flB.addBox(xi * 2.2f, 0.018f, -29f, 1.0f, 0.026f, 2.4f, 0xE2E8F0L, emissive = 0.2f)
        }
        // Center emblem neon halo rings
        flB.addTorusRing(0f, 0.035f, 0f, 6.2f, 0.15f, 0xFACC15L, majorSegs = 40, minorSegs = 6, emissive = 0.88f)
        flB.addTorusRing(0f, 0.035f, 0f, 3.1f, 0.10f, 0x38BDF8L, majorSegs = 28, minorSegs = 6, emissive = 0.92f)
        // Team glowing neon side rails & spawn pads
        flB.addBox(-hw, 0.06f, 0f, 0.55f, 0.12f, hl * 2f, 0x22D3EEL, emissive = 0.88f)
        flB.addBox(hw, 0.06f, 0f, 0.55f, 0.12f, hl * 2f, 0xFB7185L, emissive = 0.88f)
        flB.addTorusRing(0f, 0.035f, 32f, 7.6f, 0.14f, 0x38BDF8L, majorSegs = 32, minorSegs = 6, emissive = 0.86f)
        flB.addTorusRing(0f, 0.035f, -32f, 7.6f, 0.14f, 0xFB7185L, majorSegs = 32, minorSegs = 6, emissive = 0.86f)
        arenaFloor = flB.build()
    }

    private fun ensureArenaMeshes(): Boolean {
        val hw = FraggoData.ARENA_HALF_W
        val hl = FraggoData.ARENA_HALF_L
        if (propsStage == 0) {
            propsStage = 1
            // 3. Detailed Coastal Modern Architecture, Cover Walls & Floodlight Gantries
            val prB = GLMeshBuilder()
            for (obs in FraggoData.ARENA_OBSTACLES) {
                val cx = (obs.minX + obs.maxX) * 0.5f
                val cz = (obs.minZ + obs.maxZ) * 0.5f
                val sx = obs.maxX - obs.minX
                val sz = obs.maxZ - obs.minZ
                val h = obs.height
                val neonCol = when {
                    obs.style == "platform" -> 0xFACC15L
                    cz > 0f -> 0x38BDF8L
                    cz < 0f -> 0xFB7185L
                    else -> 0xF472B6L
                }
                when (obs.style) {
                    "house" -> {
                        val facadeCol = if (cz > 0f) 0x2C3A52L else 0x4A2B3FL
                        val plinthCol = 0x1A202CL
                        // Base concrete plinth
                        prB.addBox(cx, 0.35f, cz, sx + 0.2f, 0.7f, sz + 0.2f, plinthCol)
                        // Main Art Deco body
                        prB.addBox(cx, h * 0.5f, cz, sx, h, sz, facadeCol)
                        // Recessed glass window bands
                        val floors = (h / 1.6f).toInt().coerceAtLeast(2)
                        for (fl in 1 until floors) {
                            val wy = fl * (h / floors)
                            prB.addBox(cx, wy, cz, sx + 0.08f, 0.55f, sz + 0.08f, 0x132642L)
                            // Subtle warm interior window glow strips
                            prB.addBox(cx, wy, cz, sx + 0.11f, 0.14f, sz + 0.11f, if (fl % 2 == 0) 0xFDBA74L else neonCol, emissive = 0.65f)
                        }
                        // Overhanging roof cornice + neon parapet + rooftop HVAC unit
                        prB.addBox(cx, h + 0.16f, cz, sx + 0.55f, 0.32f, sz + 0.55f, 0x1E2636L)
                        prB.addBox(cx, h + 0.36f, cz, sx + 0.42f, 0.10f, sz + 0.42f, neonCol, emissive = 0.88f)
                        prB.addBox(cx - sx * 0.18f, h + 0.62f, cz, sx * 0.32f, 0.44f, sz * 0.32f, 0x334155L)
                    }
                    "platform" -> {
                        // Elevated concrete deck with steel side girders & glowing trim
                        prB.addBox(cx, h * 0.5f - 0.1f, cz, sx - 0.2f, h - 0.2f, sz - 0.2f, 0x283244L)
                        prB.addBox(cx, h - 0.14f, cz, sx + 0.22f, 0.28f, sz + 0.22f, 0x3B4659L)
                        prB.addBox(cx, h + 0.04f, cz, sx + 0.28f, 0.09f, sz + 0.28f, neonCol, emissive = 0.78f)
                    }
                    "pillar" -> {
                        // Fluted modern stadium column with capital & glowing band
                        prB.addBox(cx, 0.35f, cz, sx + 0.35f, 0.7f, sz + 0.35f, 0x1B2230L)
                        prB.addBox(cx, h * 0.5f, cz, sx, h, sz, 0x3F4B60L)
                        prB.addBox(cx, h * 0.55f, cz, sx + 0.12f, 0.24f, sz + 0.12f, neonCol, emissive = 0.88f)
                        prB.addBox(cx, h + 0.16f, cz, sx + 0.36f, 0.32f, sz + 0.36f, 0x1E2636L)
                        prB.addBox(cx, h + 0.36f, cz, sx + 0.22f, 0.12f, sz + 0.22f, neonCol, emissive = 0.92f)
                    }
                    else -> {
                        // Beveled concrete jersey barrier with yellow-black / team hazard strip
                        prB.addBox(cx, 0.22f, cz, sx + 0.26f, 0.44f, sz + 0.26f, 0x1F2735L)
                        prB.addBox(cx, h * 0.52f, cz, sx, h * 0.88f, sz, 0x344156L)
                        prB.addBox(cx, h * 0.72f, cz, sx + 0.10f, 0.14f, sz + 0.10f, 0xFACC15L, emissive = 0.42f)
                        prB.addBox(cx, h + 0.08f, cz, sx + 0.18f, 0.18f, sz + 0.18f, neonCol, emissive = 0.80f)
                    }
                }
            }
            // Perimeter stadium low walls with glass rail caps
            prB.addBox(0f, 2.2f, -hl - 1.2f, hw * 2f + 4f, 4.4f, 1.8f, 0x1E2638L)
            prB.addBox(0f, 4.5f, -hl - 1.2f, hw * 2f + 4f, 0.24f, 2.1f, 0xFB7185L, emissive = 0.82f)
            prB.addBox(0f, 2.2f, hl + 1.2f, hw * 2f + 4f, 4.4f, 1.8f, 0x1E2638L)
            prB.addBox(0f, 4.5f, hl + 1.2f, hw * 2f + 4f, 0.24f, 2.1f, 0x38BDF8L, emissive = 0.82f)
            prB.addBox(-hw - 1.2f, 2.2f, 0f, 1.8f, 4.4f, hl * 2f + 4f, 0x1B2335L)
            prB.addBox(-hw - 1.2f, 4.5f, 0f, 2.1f, 0.24f, hl * 2f + 4f, 0xFACC15L, emissive = 0.76f)
            prB.addBox(hw + 1.2f, 2.2f, 0f, 1.8f, 4.4f, hl * 2f + 4f, 0x1B2335L)
            prB.addBox(hw + 1.2f, 4.5f, 0f, 2.1f, 0.24f, hl * 2f + 4f, 0xF472B6L, emissive = 0.76f)

            // Sleek stadium floodlight towers & glowing street lamps
            for (zPos in listOf(-36f, -12f, 12f, 36f)) {
                for (xSide in listOf(-hw - 2.4f, hw + 2.4f)) {
                    prB.addCylinder(xSide, 9.5f, zPos, 0.36f, 0.62f, 19f, 0x2B3447L, segments = 8)
                    prB.addBox(xSide, 19.2f, zPos, 3.0f, 0.85f, 4.2f, 0x181E2CL)
                    prB.addBox(xSide, 19.2f, zPos, 3.1f, 0.36f, 3.8f, if (zPos >= 0) 0xFDE68AL else 0xF9A8D4L, emissive = 1.0f)
                }
            }
            arenaProps = prB.build()
            return false
        }
        if (propsStage == 1) {
            propsStage = 2
        // 4. Distant Vice City Skyline Silhouettes + Lit Emissive Windows
        val cityB = GLMeshBuilder()
        val rng = java.util.Random(42L)
        val numTowers = 28
        for (i in 0 until numTowers) {
            val ang = i * (2f * PI.toFloat() / numTowers)
            val dist = 82f + (i % 3) * 14f
            val tx = cos(ang) * dist
            val tz = sin(ang) * dist
            val tw = 7f + rng.nextFloat() * 10f
            val td = 7f + rng.nextFloat() * 10f
            val th = 22f + rng.nextFloat() * 44f
            val bCol = when (i % 4) {
                0 -> 0x1E223AL
                1 -> 0x251F3EL
                2 -> 0x1A2438L
                else -> 0x2B1F36L
            }
            val glowCol = when (i % 4) {
                0 -> 0xFB7185L
                1 -> 0x38BDF8L
                2 -> 0xFDBA74L
                else -> 0xC084FCL
            }
            cityB.addBox(tx, th * 0.5f - 4f, tz, tw, th, td, bCol, rotY = -ang)
            // Rooftop crown beacon strip & Art Deco spire
            cityB.addBox(tx, th - 3.6f, tz, tw + 0.3f, 0.7f, td + 0.3f, glowCol, emissive = 0.95f, rotY = -ang)
            if (i % 3 == 0) {
                cityB.addCylinder(tx, th + 3.5f, tz, 0.15f, 0.55f, 14f, 0x283244L, segments = 6)
                cityB.addSphere(tx, th + 10.6f, tz, 0.7f, 0.7f, 0.7f, 0xFF4D6DL, emissive = 1.0f)
            }
            // Horizontal glowing window bands
            var wy = 8f
            while (wy < th - 6f) {
                cityB.addBox(tx, wy, tz, tw + 0.18f, 0.48f, td + 0.18f, if ((wy.toInt() + i) % 2 == 0) 0xFDE68AL else glowCol, emissive = 0.85f, rotY = -ang)
                wy += 7.5f
            }
        }
        citySkyline = cityB.build()

        // 5. Coastal Vice City Palm Trees lining outer stadium perimeter
        val palmB = GLMeshBuilder()
        val palmSpots = listOf(
            Triple(-hw - 5.5f, 0f, -24f), Triple(-hw - 5.5f, 0f, 0f), Triple(-hw - 5.5f, 0f, 24f),
            Triple(hw + 5.5f, 0f, -24f), Triple(hw + 5.5f, 0f, 0f), Triple(hw + 5.5f, 0f, 24f),
            Triple(-18f, 0f, -hl - 5.5f), Triple(0f, 0f, -hl - 6.5f), Triple(18f, 0f, -hl - 5.5f),
            Triple(-18f, 0f, hl + 5.5f), Triple(18f, 0f, hl + 5.5f),
        )
        palmSpots.forEachIndexed { idx, (px, py, pz) ->
            val leanDirX = if (px < 0f) 1.3f else -1.3f
            val leanDirZ = if (pz < 0f) 0.9f else -0.9f
            palmB.addPalmTree(px, py, pz, height = 12f + (idx % 3) * 1.8f, leanX = leanDirX, leanZ = leanDirZ, seed = idx)
        }
        palmTrees = palmB.build()

        // Armored 3D Bunkers
        fun buildBunker(teamHex: Long): GLMesh {
            val b = GLMeshBuilder()
            b.addCylinder(0f, 0.75f, 0f, 2.25f, 2.65f, 1.5f, 0x1E2638L, segments = 10)
            b.addTorusRing(0f, 0.14f, 0f, 2.66f, 0.12f, teamHex, majorSegs = 24, minorSegs = 5, emissive = 0.8f)
            b.addSphere(0f, 1.58f, 0f, 2.02f, 1.28f, 2.02f, teamHex, stacks = 8, slices = 14)
            b.addTorusRing(0f, 1.48f, 0f, 2.16f, 0.15f, 0xFACC15L, majorSegs = 24, minorSegs = 6, emissive = 0.92f)
            b.addCylinder(0f, 2.62f, 0f, 0.48f, 0.58f, 0.82f, 0x141925L, segments = 10)
            b.addSphere(0f, 3.16f, 0f, 0.46f, 0.46f, 0.46f, teamHex, emissive = 1.0f)
            return b.build()
        }
        blueBunkerMesh = buildBunker(0x38BDF8L)
        redBunkerMesh = buildBunker(0xFB7185L)

        // Glowing 3D Energy Cores
        fun buildCore(teamHex: Long): GLMesh {
            val b = GLMeshBuilder()
            b.addCylinder(0f, 0.42f, 0f, 3.05f, 3.5f, 0.84f, 0x1E2638L, segments = 14)
            b.addTorusRing(0f, 0.86f, 0f, 3.05f, 0.12f, teamHex, majorSegs = 28, minorSegs = 5, emissive = 0.95f)
            b.addSphere(0f, 3.05f, 0f, 1.72f, 2.38f, 1.72f, teamHex, stacks = 8, slices = 10, emissive = 0.95f)
            b.addTorusRing(0f, 3.05f, 0f, 2.88f, 0.18f, 0xFACC15L, majorSegs = 28, minorSegs = 6, emissive = 0.95f)
            return b.build()
        }
        blueCoreMesh = buildCore(0x38BDF8L)
        redCoreMesh = buildCore(0xFB7185L)

        // Jump Pad glowing disc
        val jpB = GLMeshBuilder()
        jpB.addCylinder(0f, 0.12f, 0f, 2.4f, 2.65f, 0.24f, 0x131A28L, segments = 20)
        jpB.addTorusRing(0f, 0.28f, 0f, 2.1f, 0.14f, 0x22D3EEL, majorSegs = 24, minorSegs = 6, emissive = 0.95f)
        jpB.addTorusRing(0f, 0.34f, 0f, 1.2f, 0.09f, 0xFFFFFFL, majorSegs = 20, minorSegs = 6, emissive = 0.95f)
        jumpPadMesh = jpB.build()

        // 3D Turret
        val tB = GLMeshBuilder()
        tB.addCylinder(0f, 0.45f, 0f, 0.65f, 0.88f, 0.9f, 0x2C3649L, segments = 12)
        tB.addSphere(0f, 1.05f, 0f, 0.56f, 0.56f, 0.56f, 0xA855F7L, stacks = 8, slices = 10)
        tB.addCylinder(0f, 1.05f, 0.72f, 0.12f, 0.16f, 0.85f, 0xFACC15L, emissive = 0.88f, rotX = (PI / 2.0).toFloat())
        turretMesh = tB.build()

        // Unit ground team rings
        fun buildRing(col: Long): GLMesh {
            val b = GLMeshBuilder()
            b.addTorusRing(0f, 0.06f, 0f, 0.96f, 0.068f, col, majorSegs = 24, minorSegs = 5, emissive = 0.95f)
            return b.build()
        }
        unitRingBlue = buildRing(0x38BDF8L)
        unitRingRed = buildRing(0xFB7185L)

        // Energy orb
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

        // Detailed First-Person 3D Tactical Weapon Viewmodel
        val fpB = GLMeshBuilder()
        fpB.addBox(0f, 0f, -0.42f, 0.14f, 0.18f, 0.86f, 0x222938L)
        fpB.addBox(0f, 0.06f, -0.34f, 0.15f, 0.05f, 0.52f, 0x334155L)
        fpB.addCylinder(0f, 0.02f, -1.04f, 0.036f, 0.044f, 0.58f, 0x111827L, segments = 10, rotX = (PI / 2.0).toFloat())
        fpB.addBox(0f, 0.135f, -0.48f, 0.065f, 0.055f, 0.22f, 0x181E2CL) // optic rail
        fpB.addBox(0f, 0.135f, -0.36f, 0.055f, 0.040f, 0.02f, 0x38BDF8L, emissive = 1f) // holo lens
        fpB.addBox(0.075f, 0.01f, -0.58f, 0.018f, 0.032f, 0.36f, 0xFACC15L, emissive = 0.9f) // side glow rail
        fpGunMesh = fpB.build()

        // Soft directional ground contact shadow
        val shB = GLMeshBuilder()
        shB.addCylinder(0f, 0.015f, 0f, 1.15f, 1.15f, 0.02f, 0x090414L, segments = 16)
        shadowDiscMesh = shB.build()

        // High floating golden-hour arena halo ring
        val skB = GLMeshBuilder()
        skB.addTorusRing(0f, 0f, 0f, 34f, 0.42f, 0xFB7185L, majorSegs = 48, minorSegs = 6, emissive = 0.92f)
        skyHaloMesh = skB.build()
        }
        return true
    }

    override fun onSurfaceChanged(gl: GL10?, width: Int, height: Int) {
        GLES20.glViewport(0, 0, width, height)
        aspect = width.toFloat() / height.coerceAtLeast(1)
    }

    private fun getRigOrNull(heroId: String): HeroGLRig? {
        heroRigs[heroId]?.let { return it }
        if (rigsBuiltThisFrame >= 1) return null
        rigsBuiltThisFrame++
        val built = HeroGLBuilder.build(FraggoData.heroById(heroId))
        heroRigs[heroId] = built
        return built
    }

    override fun onDrawFrame(gl: GL10?) {
        val t = (System.nanoTime() - startNs) / 1_000_000_000f
        frameIndex++
        rigsBuiltThisFrame = 0

        // Vibrant sunny coastal Miami horizon clear color
        GLES20.glClearColor(0.18f, 0.36f, 0.64f, 1f)
        GLES20.glClear(GLES20.GL_COLOR_BUFFER_BIT or GLES20.GL_DEPTH_BUFFER_BIT)

        // Frame 1 swaps immediately (<1ms) so SurfaceSyncGroup never times out on software GL.
        if (frameIndex == 1) return
        ensureBaseMeshes()

        val f = frame ?: return

        val isFirst = f.cameraMode == CameraMode.FIRST
        val fov = when {
            f.isAiming && f.scopeType == "scope" -> 26f
            f.isAiming && f.scopeType == "reddot" -> 42f
            f.overcharged -> (66f + f.fovSurge * 0.5f).coerceIn(54f, 74f)
            else -> (60f + f.fovSurge).coerceIn(54f, 70f)
        }
        Matrix.perspectiveM(proj, 0, fov, aspect, 0.4f, 240f)

        val sinY = sin(f.playerYawRad)
        val cosY = cos(f.playerYawRad)
        val shakeAmp = f.screenShake * 0.22f
        val shakeX = sin(t * 71f) * shakeAmp
        val shakeY = cos(t * 59f) * shakeAmp
        val camBack = if (isFirst) 0f else 6.4f
        val camX = f.playerX - sinY * camBack + shakeX
        val camZ = f.playerZ + cosY * camBack
        val camY = (if (isFirst) 2.15f else 3.72f) + f.playerY * 0.85f + shakeY + f.cameraDip

        val lookDist = 28f
        val lookX = f.playerX + sinY * lookDist + shakeX * 1.4f
        val lookZ = f.playerZ - cosY * lookDist
        val lookY = camY + sin(f.playerPitchRad + f.shotKick * 0.04f) * lookDist - (if (isFirst) 0f else 1.4f)
        // Dynamic subtle strafe banking camera roll
        val rollRad = f.cameraRollDeg * PI.toFloat() / 180f
        val upX = sin(rollRad) * cosY
        val upZ = sin(rollRad) * sinY
        val upY = cos(rollRad)
        Matrix.setLookAtM(view, 0, camX, camY, camZ, lookX, lookY, lookZ, upX, upY, upZ)
        matMul(vp, proj, view)

        // Bright golden-hour coastal sun direction
        val sunX = 0.48f
        val sunY = 0.42f
        val sunZ = -0.76f

        shader.use()
        shader.setScene(
            fogR = 0.84f, fogG = 0.56f, fogB = 0.62f,
            fogDensity = 0.0068f,
            lightX = sunX, lightY = sunY, lightZ = sunZ,
            camX = camX, camY = camY, camZ = camZ,
            timeSec = t,
        )

        // Drive live dynamic muzzle-flash point light from the brightest active firing unit
        val flashUnit = f.units.maxByOrNull { it.muzzleFlash }
        if (flashUnit != null && flashUnit.muzzleFlash > 0.12f) {
            val flx = flashUnit.x + sin(flashUnit.yawRad) * 1.48f
            val flz = flashUnit.z - cos(flashUnit.yawRad) * 1.48f
            shader.setFlashLight(
                x = flx,
                y = flashUnit.y + 1.50f,
                z = flz,
                r = 1.0f,
                g = 0.74f,
                b = 0.26f,
                intensity = flashUnit.muzzleFlash * 2.4f,
            )
        } else {
            shader.setFlashLight(0f, 0f, 0f, intensity = 0f)
        }

        // 0. Atmospheric Vice City Sunset Sky Dome (centered on camera, no depth write)
        GLES20.glDepthMask(false)
        GLES20.glDisable(GLES20.GL_CULL_FACE)
        Matrix.setIdentityM(model, 0)
        Matrix.translateM(model, 0, camX, camY * 0.3f, camZ)
        matMul(mvp, vp, model)
        shader.setMaterial(surfaceMode = 3f)
        shader.setTransform(mvp, model)
        skyDome.draw(shader)
        GLES20.glEnable(GLES20.GL_CULL_FACE)
        GLES20.glDepthMask(true)

        // 1. Wet-Asphalt Arena Deck (surfaceMode = 1f for puddle sunset reflections + PBR!)
        Matrix.setIdentityM(model, 0)
        matMul(mvp, vp, model)
        shader.setMaterial(
            surfaceMode = 1f, gloss = 0.76f, metallic = 0.14f, roughness = 0.56f,
            rimR = 1.0f, rimG = 0.46f, rimB = 0.62f, rimStrength = 0.36f,
        )
        shader.setTransform(mvp, model)
        arenaFloor.draw(shader)

        // Frame 2 finishes right after sky + arena floor so each startup frame stays ultra-light
        if (frameIndex <= 2) return
        if (!ensureArenaMeshes()) return

        // 2. Modern Coastal Architecture, Barriers & Floodlight Gantries (surfaceMode = 2f)
        shader.setMaterial(
            surfaceMode = 2f, gloss = 0.44f, metallic = 0.22f, roughness = 0.62f,
            rimR = 1.0f, rimG = 0.50f, rimB = 0.60f, rimStrength = 0.44f,
        )
        arenaProps.draw(shader)
        citySkyline.draw(shader)

        // 3. Coastal Palm Trees catching warm sunset rim light
        shader.setMaterial(
            surfaceMode = 0f, gloss = 0.24f, metallic = 0.04f, roughness = 0.74f,
            rimR = 1.0f, rimG = 0.62f, rimB = 0.38f, rimStrength = 0.50f,
        )
        palmTrees.draw(shader)

        // 4. Floating Sunset Neon Stadium Halo
        Matrix.setIdentityM(model, 0)
        Matrix.translateM(model, 0, 0f, 24f + sin(t * 0.5f) * 1.2f, 0f)
        Matrix.rotateM(model, 0, t * 7f, 0f, 1f, 0f)
        matMul(mvp, vp, model)
        shader.setMaterial(alpha = 0.52f, surfaceMode = 4f)
        shader.setTransform(mvp, model)
        skyHaloMesh.draw(shader)

        // 5. Jump Pads
        shader.setMaterial(surfaceMode = 0f, gloss = 0.58f)
        for (pad in FraggoData.JUMP_PADS) {
            Matrix.setIdentityM(model, 0)
            Matrix.translateM(model, 0, pad.x, 0f, pad.z)
            Matrix.rotateM(model, 0, t * 55f, 0f, 1f, 0f)
            matMul(mvp, vp, model)
            shader.setTransform(mvp, model)
            jumpPadMesh.draw(shader)
        }

        // 6. Bunkers & Cores
        for (st in f.structures) {
            Matrix.setIdentityM(model, 0)
            Matrix.translateM(model, 0, st.x, 0f, st.z)
            if (st.kind == "core") {
                Matrix.rotateM(model, 0, t * 42f, 0f, 1f, 0f)
                Matrix.translateM(model, 0, 0f, sin(t * 2.5f) * 0.35f, 0f)
            }
            matMul(mvp, vp, model)
            shader.setMaterial(flash = st.hurtFlash * 0.7f, surfaceMode = 0f, gloss = 0.62f)
            shader.setTransform(mvp, model)
            when {
                st.kind == "core" && st.team == Team.BLUE -> blueCoreMesh.draw(shader)
                st.kind == "core" -> redCoreMesh.draw(shader)
                st.team == Team.BLUE -> blueBunkerMesh.draw(shader)
                else -> redBunkerMesh.draw(shader)
            }
        }

        // 7. All Heroes — athletic AAA sculpted 3D rigs with warm sun key & sunset rim!
        for (u in f.units) {
            if (u.isPlayer && isFirst) continue
            // Elongated directional sun contact shadow
            Matrix.setIdentityM(model, 0)
            Matrix.translateM(model, 0, u.x - sunX * 0.45f, 0.012f, u.z - sunZ * 0.45f)
            Matrix.scaleM(model, 0, 1.05f, 1f, 1.38f)
            matMul(mvp, vp, model)
            shader.setMaterial(alpha = 0.44f, surfaceMode = 4f)
            shader.setTransform(mvp, model)
            shadowDiscMesh.draw(shader)

            Matrix.setIdentityM(model, 0)
            Matrix.translateM(model, 0, u.x, 0.024f, u.z)
            matMul(mvp, vp, model)
            shader.setMaterial(surfaceMode = 4f)
            shader.setTransform(mvp, model)
            if (u.team == Team.BLUE) unitRingBlue.draw(shader) else unitRingRed.draw(shader)

            val meshYawDeg = 180f - (u.yawRad * 180f / PI.toFloat())
            getRigOrNull(u.heroId)?.draw(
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
                rimR = if (u.team == Team.BLUE) 0.45f else 1.0f,
                rimG = if (u.team == Team.BLUE) 0.84f else 0.42f,
                rimB = if (u.team == Team.BLUE) 1.0f else 0.60f,
                rimStrength = 0.56f,
            )

            if (u.muzzleFlash > 0.12f) {
                val mx = u.x + sin(u.yawRad) * 1.50f
                val mz = u.z - cos(u.yawRad) * 1.50f
                val s = u.muzzleFlash * 1.08f
                val yawDeg = 180f - (u.yawRad * 180f / PI.toFloat())
                // Outer fiery gold starburst flash
                Matrix.setIdentityM(model, 0)
                Matrix.translateM(model, 0, mx, u.y + 1.50f, mz)
                Matrix.rotateM(model, 0, yawDeg, 0f, 1f, 0f)
                Matrix.scaleM(model, 0, s * 1.15f, s * 1.15f, s * 2.1f)
                matMul(mvp, vp, model)
                shader.setMaterial(tintR = 1f, tintG = 0.58f, tintB = 0.14f, tintStrength = 1f, alpha = 0.85f, surfaceMode = 4f)
                shader.setTransform(mvp, model)
                orbMesh.draw(shader)
                // Inner incandescent white-hot muzzle core
                Matrix.setIdentityM(model, 0)
                Matrix.translateM(model, 0, mx, u.y + 1.50f, mz)
                Matrix.scaleM(model, 0, s * 0.55f, s * 0.55f, s * 0.55f)
                matMul(mvp, vp, model)
                shader.setMaterial(tintR = 1f, tintG = 0.98f, tintB = 0.82f, tintStrength = 1f, alpha = 1f, surfaceMode = 4f)
                shader.setTransform(mvp, model)
                orbMesh.draw(shader)
            }
        }

        // 8. Drake 3D Turrets
        shader.setMaterial(surfaceMode = 0f, gloss = 0.55f)
        for (tur in f.turrets) {
            Matrix.setIdentityM(model, 0)
            Matrix.translateM(model, 0, tur.x, 0f, tur.z)
            Matrix.rotateM(model, 0, t * 70f, 0f, 1f, 0f)
            matMul(mvp, vp, model)
            shader.setTransform(mvp, model)
            turretMesh.draw(shader)
        }

        // 9. Projectiles, Tracers, Shockwave Rings & Hit Sparks (crisp unlit VFX)
        for (pr in f.projectiles) {
            val r = ((pr.colorHex shr 16) and 0xFF) / 255f
            val g = ((pr.colorHex shr 8) and 0xFF) / 255f
            val b = (pr.colorHex and 0xFF) / 255f
            Matrix.setIdentityM(model, 0)
            Matrix.translateM(model, 0, pr.x, pr.y, pr.z)
            matMul(mvp, vp, model)
            shader.setMaterial(tintR = r, tintG = g, tintB = b, tintStrength = 0.95f, surfaceMode = 4f)
            shader.setTransform(mvp, model)
            orbMesh.draw(shader)
        }

        for (tr in f.tracers) {
            val dx = tr.x2 - tr.x1
            val dz = tr.z2 - tr.z1
            val len = hypot(dx, dz).coerceAtLeast(0.1f)
            val angDeg = (atan2(dx, dz) * 180f / PI.toFloat())
            val r = ((tr.colorHex shr 16) and 0xFF) / 255f
            val g = ((tr.colorHex shr 8) and 0xFF) / 255f
            val b = (tr.colorHex and 0xFF) / 255f
            // Outer energy sheath
            Matrix.setIdentityM(model, 0)
            Matrix.translateM(model, 0, tr.x1, 1.48f, tr.z1)
            Matrix.rotateM(model, 0, angDeg, 0f, 1f, 0f)
            val th = (tr.width * 0.34f).coerceIn(0.55f, 2.2f) * tr.alpha
            Matrix.scaleM(model, 0, th, th, len)
            matMul(mvp, vp, model)
            shader.setMaterial(tintR = r, tintG = g, tintB = b, tintStrength = 0.96f, alpha = tr.alpha * 0.72f, surfaceMode = 4f)
            shader.setTransform(mvp, model)
            beamMesh.draw(shader)
            // Hot inner tracer core
            Matrix.setIdentityM(model, 0)
            Matrix.translateM(model, 0, tr.x1, 1.48f, tr.z1)
            Matrix.rotateM(model, 0, angDeg, 0f, 1f, 0f)
            val thCore = th * 0.38f
            Matrix.scaleM(model, 0, thCore, thCore, len)
            matMul(mvp, vp, model)
            shader.setMaterial(tintR = 1f, tintG = 0.98f, tintB = 0.90f, tintStrength = 1f, alpha = tr.alpha, surfaceMode = 4f)
            shader.setTransform(mvp, model)
            beamMesh.draw(shader)
        }

        for (wv in f.waves) {
            val r = ((wv.colorHex shr 16) and 0xFF) / 255f
            val g = ((wv.colorHex shr 8) and 0xFF) / 255f
            val b = (wv.colorHex and 0xFF) / 255f
            Matrix.setIdentityM(model, 0)
            Matrix.translateM(model, 0, wv.x, 0.1f, wv.z)
            Matrix.scaleM(model, 0, wv.radius.coerceAtLeast(0.2f), 1f, wv.radius.coerceAtLeast(0.2f))
            matMul(mvp, vp, model)
            shader.setMaterial(tintR = r, tintG = g, tintB = b, tintStrength = 0.95f, alpha = wv.alpha * 0.85f, surfaceMode = 4f)
            shader.setTransform(mvp, model)
            waveRingMesh.draw(shader)
        }

        for (sp in f.sparks) {
            val r = ((sp.colorHex shr 16) and 0xFF) / 255f
            val g = ((sp.colorHex shr 8) and 0xFF) / 255f
            val b = (sp.colorHex and 0xFF) / 255f
            Matrix.setIdentityM(model, 0)
            Matrix.translateM(model, 0, sp.x, sp.y, sp.z)
            val s = sp.size * (0.4f + 0.6f * sp.alpha)
            Matrix.scaleM(model, 0, s, s, s)
            matMul(mvp, vp, model)
            shader.setMaterial(tintR = r, tintG = g, tintB = b, tintStrength = 1f, alpha = sp.alpha, surfaceMode = 4f)
            shader.setTransform(mvp, model)
            orbMesh.draw(shader)
        }

        // Golden-hour drifting sun-dust motes around the player for rich atmospheric depth
        shader.setMaterial(tintR = 1.0f, tintG = 0.80f, tintB = 0.52f, tintStrength = 1f, alpha = 0.52f, surfaceMode = 4f)
        for (i in 0 until 14) {
            val mx = f.playerX + sin(i * 2.13f + t * 0.25f) * (7f + (i % 4) * 3.5f)
            val my = 1.2f + ((t * 0.45f + i * 0.65f) % 6.5f)
            val mz = f.playerZ + cos(i * 1.71f + t * 0.22f) * (7f + (i % 3) * 4.0f)
            Matrix.setIdentityM(model, 0)
            Matrix.translateM(model, 0, mx, my, mz)
            Matrix.scaleM(model, 0, 0.14f, 0.14f, 0.14f)
            matMul(mvp, vp, model)
            shader.setTransform(mvp, model)
            orbMesh.draw(shader)
        }

        // 10. First-person 3D Weapon Viewmodel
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
            shader.setMaterial(
                tintR = hr, tintG = hg, tintB = hb, tintStrength = 0.22f,
                surfaceMode = 0f, gloss = 0.80f, metallic = 0.78f, roughness = 0.24f,
            )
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
    var mountGL by remember { mutableStateOf(false) }
    LaunchedEffect(Unit) {
        withFrameNanos { }
        withFrameNanos { }
        delay(180L)
        mountGL = true
    }

    val renderer = remember { ArenaGLRenderer() }
    renderer.frame = frame
    val surfaceHolder = remember { arrayOfNulls<GLSurfaceView>(1) }
    val pausedFlag = remember { booleanArrayOf(false) }

    fun safeResume() {
        if (pausedFlag[0]) {
            pausedFlag[0] = false
            surfaceHolder[0]?.onResume()
        }
    }

    fun safePause() {
        if (!pausedFlag[0]) {
            pausedFlag[0] = true
            surfaceHolder[0]?.onPause()
        }
    }

    val lifecycleOwner = LocalLifecycleOwner.current
    DisposableEffect(lifecycleOwner) {
        val observer = LifecycleEventObserver { _, event ->
            when (event) {
                Lifecycle.Event.ON_RESUME -> safeResume()
                Lifecycle.Event.ON_PAUSE -> safePause()
                else -> Unit
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose {
            lifecycleOwner.lifecycle.removeObserver(observer)
            safePause()
        }
    }

    if (mountGL) {
        AndroidView(
            factory = { ctx ->
                GLSurfaceView(ctx).apply {
                    holder.setFormat(PixelFormat.OPAQUE)
                    setEGLContextClientVersion(2)
                    setEGLConfigChooser(8, 8, 8, 0, 16, 0)
                    preserveEGLContextOnPause = true
                    setRenderer(renderer)
                    renderMode = GLSurfaceView.RENDERMODE_CONTINUOUSLY
                    surfaceHolder[0] = this
                    if (!lifecycleOwner.lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED)) {
                        safePause()
                    }
                }
            },
            update = {
                renderer.frame = frame
            },
            modifier = modifier,
        )
    }
}
