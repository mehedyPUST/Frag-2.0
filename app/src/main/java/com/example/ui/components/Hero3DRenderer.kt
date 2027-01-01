package com.example.ui.components

import androidx.compose.animation.core.*
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.gestures.detectHorizontalDragGestures
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.pointer.pointerInput
import com.example.data.FraggoData
import com.example.data.HeroSpec
import com.example.data.PlayerProfile
import com.example.ui.theme.FragAmber
import com.example.ui.theme.FragOutline
import kotlin.math.*

data class Vec3(val x: Float, val y: Float, val z: Float)

data class Box3D(
    val cx: Float,
    val cy: Float,
    val cz: Float,
    val hx: Float,
    val hy: Float,
    val hz: Float,
    val color: Color,
    val localPitch: Float = 0f,
    val localYaw: Float = 0f,
    val localRoll: Float = 0f,
    val emissive: Boolean = false,
)

private data class QuadFace(
    val pts: Array<Offset>,
    val depth: Float,
    val fill: Color,
    val strokeAlpha: Float,
)

private fun blendColor(base: Color, tint: Color?, amount: Float): Color {
    if (tint == null) return base
    return Color(
        red = (base.red * (1f - amount) + tint.red * amount).coerceIn(0f, 1f),
        green = (base.green * (1f - amount) + tint.green * amount).coerceIn(0f, 1f),
        blue = (base.blue * (1f - amount) + tint.blue * amount).coerceIn(0f, 1f),
        alpha = base.alpha,
    )
}

private fun shadeColor(base: Color, normal: Vec3, emissive: Boolean, flashWhite: Boolean): Color {
    if (flashWhite) return Color.White
    if (emissive) return base
    // Key light from front-top-right, cool fill from left, subtle bottom bounce
    val lx = 0.42f; val ly = 0.72f; val lz = 0.55f
    val lLen = sqrt(lx * lx + ly * ly + lz * lz)
    val dot = ((normal.x * lx + normal.y * ly + normal.z * lz) / lLen).coerceIn(-1f, 1f)
    val diff = 0.58f + dot.coerceAtLeast(0f) * 0.42f
    val backRim = ((-normal.z).coerceAtLeast(0f) * 0.14f)
    val r = (base.red * diff + backRim * 0.4f).coerceIn(0f, 1f)
    val g = (base.green * diff + backRim * 0.7f).coerceIn(0f, 1f)
    val b = (base.blue * diff + backRim * 1.0f).coerceIn(0f, 1f)
    return Color(r, g, b, base.alpha)
}

/**
 * Builds articulated 3D box primitives for each of the 10 FRAGGO heroes.
 * Local coordinates: origin at feet (y=0), head top ~y=2.35, facing +Z.
 */
fun buildHero3DMesh(
    hero: HeroSpec,
    skinTintHex: Long? = null,
    skinAuraHex: Long? = null,
    animPhase: Float = 0f,
    walkAmp: Float = 0f,
    recoil: Float = 0f,
    flashWhite: Boolean = false,
): List<Box3D> {
    val tintColor = skinTintHex?.let { Color(it).copy(alpha = 1f) }
    val basePrimary = blendColor(Color(hero.primaryColor), tintColor, if (tintColor != null) 0.42f else 0f)
    val baseSecondary = blendColor(Color(hero.secondaryColor), tintColor, if (tintColor != null) 0.25f else 0f)
    val accent = skinAuraHex?.let { Color(it).copy(alpha = 1f) } ?: hero.accent
    val darkSteel = Color(0xFF1E293B)
    val skinTone = Color(0xFFF3C6A5)

    val breath = sin(animPhase) * 0.032f
    val legSwing = sin(animPhase * 2f) * 0.46f * walkAmp
    val armBob = sin(animPhase * 1.2f) * 0.035f
    val isHeavy = hero.id == "titan"
    val bodyW = if (isHeavy) 0.48f else 0.34f
    val bodyD = if (isHeavy) 0.28f else 0.21f
    val shoulderX = bodyW + (if (isHeavy) 0.14f else 0.11f)
    val gunKickZ = -recoil * 0.18f

    val boxes = mutableListOf<Box3D>()

    // --- Legs & Armored Boots ---
    boxes += Box3D(-0.15f, 0.40f, sin(legSwing) * 0.12f, 0.11f, 0.30f, 0.11f, baseSecondary, localPitch = legSwing)
    boxes += Box3D(0.15f, 0.40f, -sin(legSwing) * 0.12f, 0.11f, 0.30f, 0.11f, baseSecondary, localPitch = -legSwing)
    boxes += Box3D(-0.15f, 0.10f, 0.05f + sin(legSwing) * 0.16f, 0.125f, 0.10f, 0.17f, darkSteel, localPitch = legSwing * 0.4f)
    boxes += Box3D(0.15f, 0.10f, 0.05f - sin(legSwing) * 0.16f, 0.125f, 0.10f, 0.17f, darkSteel, localPitch = -legSwing * 0.4f)
    // Knee glow pads
    boxes += Box3D(-0.15f, 0.34f, 0.12f + sin(legSwing) * 0.10f, 0.07f, 0.05f, 0.03f, accent, emissive = true)
    boxes += Box3D(0.15f, 0.34f, 0.12f - sin(legSwing) * 0.10f, 0.07f, 0.05f, 0.03f, accent, emissive = true)

    // --- Waist Belt ---
    boxes += Box3D(0f, 0.78f + breath * 0.4f, 0f, bodyW * 0.94f, 0.09f, bodyD * 0.96f, darkSteel)
    boxes += Box3D(0f, 0.78f + breath * 0.4f, bodyD + 0.01f, 0.10f, 0.06f, 0.03f, FragAmber, emissive = true)

    // --- Torso Armor ---
    val torsoY = 1.24f + breath
    boxes += Box3D(0f, torsoY, 0f, bodyW, 0.38f, bodyD, basePrimary)
    // Chest plate + glowing core strip
    boxes += Box3D(0f, torsoY + 0.08f, bodyD + 0.02f, bodyW * 0.74f, 0.20f, 0.05f, baseSecondary)
    boxes += Box3D(0f, torsoY + 0.08f, bodyD + 0.07f, 0.08f, 0.08f, 0.025f, accent, emissive = true)

    // --- Shoulders (Pauldrons) ---
    val pauldronSz = if (isHeavy) 0.18f else 0.14f
    boxes += Box3D(-shoulderX, torsoY + 0.25f, 0f, pauldronSz, pauldronSz * 0.85f, pauldronSz, baseSecondary)
    boxes += Box3D(shoulderX, torsoY + 0.25f, 0f, pauldronSz, pauldronSz * 0.85f, pauldronSz, baseSecondary)
    boxes += Box3D(-shoulderX - 0.02f, torsoY + 0.28f, 0.02f, pauldronSz * 0.8f, 0.04f, pauldronSz * 0.7f, accent, emissive = true)
    boxes += Box3D(shoulderX + 0.02f, torsoY + 0.28f, 0.02f, pauldronSz * 0.8f, 0.04f, pauldronSz * 0.7f, accent, emissive = true)

    // --- Arms ---
    boxes += Box3D(-shoulderX, torsoY - 0.05f + armBob, 0.08f, 0.095f, 0.27f, 0.095f, basePrimary, localPitch = -0.35f)
    boxes += Box3D(shoulderX, torsoY - 0.03f - armBob, 0.20f + gunKickZ * 0.5f, 0.095f, 0.26f, 0.095f, basePrimary, localPitch = -1.15f)

    // --- Head & Helmet ---
    val headY = 1.92f + breath * 1.1f
    val headLook = sin(animPhase * 0.5f) * 0.10f
    boxes += Box3D(0f, headY - 0.16f, 0f, 0.11f, 0.08f, 0.11f, darkSteel) // neck
    boxes += Box3D(0f, headY + 0.06f, 0f, 0.23f, 0.22f, 0.23f, if (hero.id in listOf("ranger", "luna", "andrometa")) skinTone else basePrimary, localYaw = headLook)
    // Helmet top dome
    boxes += Box3D(0f, headY + 0.22f, -0.02f, 0.25f, 0.09f, 0.25f, baseSecondary, localYaw = headLook)
    // Glowing tactical visor
    boxes += Box3D(0f, headY + 0.08f, 0.23f, 0.20f, 0.075f, 0.04f, accent, localYaw = headLook, emissive = true)

    // --- Signature Back Gear, Helmets & 3D Weapons per Hero ---
    when (hero.id) {
        "longshot" -> {
            // Hood/Scarf cape + long scoped rail sniper rifle
            boxes += Box3D(0f, torsoY - 0.12f, -bodyD - 0.10f, 0.28f, 0.44f, 0.05f, baseSecondary, localPitch = 0.16f)
            boxes += Box3D(shoulderX + 0.04f, torsoY + 0.02f, 0.62f + gunKickZ, 0.055f, 0.075f, 0.56f, darkSteel)
            boxes += Box3D(shoulderX + 0.04f, torsoY + 0.13f, 0.44f + gunKickZ, 0.045f, 0.045f, 0.18f, Color(0xFF0F172A)) // scope
            boxes += Box3D(shoulderX + 0.04f, torsoY + 0.13f, 0.63f + gunKickZ, 0.04f, 0.04f, 0.02f, accent, emissive = true) // lens
            boxes += Box3D(shoulderX + 0.04f, torsoY + 0.02f, 1.18f + gunKickZ, 0.04f, 0.04f, 0.08f, accent, emissive = true)
        }
        "drcrow" -> {
            // Plague beak visor + glowing toxic vials backpack + plasma caster
            boxes += Box3D(0f, headY + 0.02f, 0.30f, 0.06f, 0.05f, 0.12f, Color(0xFF0F172A), localYaw = headLook)
            boxes += Box3D(-0.14f, torsoY + 0.04f, -bodyD - 0.12f, 0.07f, 0.24f, 0.07f, accent, emissive = true)
            boxes += Box3D(0.14f, torsoY + 0.04f, -bodyD - 0.12f, 0.07f, 0.24f, 0.07f, accent, emissive = true)
            boxes += Box3D(shoulderX + 0.04f, torsoY, 0.46f + gunKickZ, 0.08f, 0.10f, 0.32f, darkSteel)
            boxes += Box3D(shoulderX + 0.04f, torsoY, 0.78f + gunKickZ, 0.065f, 0.065f, 0.06f, accent, emissive = true)
        }
        "andrometa" -> {
            // Starlight winged jetpack + cyber pulse rifle
            boxes += Box3D(-0.44f, torsoY + 0.16f, -bodyD - 0.12f, 0.28f, 0.14f, 0.04f, accent, localRoll = 0.38f, emissive = true)
            boxes += Box3D(0.44f, torsoY + 0.16f, -bodyD - 0.12f, 0.28f, 0.14f, 0.04f, accent, localRoll = -0.38f, emissive = true)
            boxes += Box3D(0f, torsoY + 0.05f, -bodyD - 0.12f, 0.18f, 0.24f, 0.10f, darkSteel)
            boxes += Box3D(shoulderX + 0.04f, torsoY + 0.01f, 0.50f + gunKickZ, 0.06f, 0.085f, 0.36f, baseSecondary)
            boxes += Box3D(shoulderX + 0.04f, torsoY + 0.04f, 0.62f + gunKickZ, 0.07f, 0.03f, 0.26f, accent, emissive = true)
        }
        "ronin" -> {
            // Samurai Kabuto golden horn crest + katana blade + back sheath
            boxes += Box3D(-0.16f, headY + 0.32f, 0.10f, 0.04f, 0.16f, 0.03f, FragAmber, localRoll = -0.55f, emissive = true)
            boxes += Box3D(0.16f, headY + 0.32f, 0.10f, 0.04f, 0.16f, 0.03f, FragAmber, localRoll = 0.55f, emissive = true)
            boxes += Box3D(-0.08f, torsoY + 0.10f, -bodyD - 0.10f, 0.045f, 0.48f, 0.045f, darkSteel, localRoll = 0.48f)
            // Glowing katana in right hand
            boxes += Box3D(shoulderX + 0.05f, torsoY + 0.05f, 0.26f, 0.05f, 0.05f, 0.14f, darkSteel)
            boxes += Box3D(shoulderX + 0.05f, torsoY + 0.18f, 0.68f + gunKickZ, 0.025f, 0.045f, 0.52f, accent, localPitch = -0.25f, emissive = true)
        }
        "ranger" -> {
            // Tactical antenna + heavy pulse rifle
            boxes += Box3D(-0.22f, headY + 0.32f, -0.10f, 0.025f, 0.16f, 0.025f, FragAmber)
            boxes += Box3D(0f, torsoY + 0.02f, -bodyD - 0.10f, 0.22f, 0.26f, 0.10f, darkSteel)
            boxes += Box3D(shoulderX + 0.04f, torsoY + 0.02f, 0.52f + gunKickZ, 0.065f, 0.09f, 0.38f, darkSteel)
            boxes += Box3D(shoulderX + 0.04f, torsoY + 0.07f, 0.56f + gunKickZ, 0.07f, 0.025f, 0.22f, accent, emissive = true)
        }
        "titan" -> {
            // Massive exo-pack + giant rotary minigun
            boxes += Box3D(0f, torsoY + 0.12f, -bodyD - 0.16f, 0.34f, 0.34f, 0.16f, baseSecondary)
            boxes += Box3D(shoulderX + 0.08f, torsoY - 0.04f, 0.56f + gunKickZ, 0.13f, 0.13f, 0.44f, darkSteel)
            boxes += Box3D(shoulderX + 0.08f, torsoY - 0.04f, 1.00f + gunKickZ, 0.10f, 0.10f, 0.08f, accent, emissive = true)
            boxes += Box3D(shoulderX - 0.04f, torsoY - 0.20f, 0.42f + gunKickZ, 0.09f, 0.10f, 0.12f, FragAmber)
        }
        "vex" -> {
            // Floating halo crest + silenced carbon sniper
            boxes += Box3D(0f, headY + 0.36f, 0f, 0.24f, 0.025f, 0.24f, accent, emissive = true)
            boxes += Box3D(shoulderX + 0.04f, torsoY + 0.02f, 0.60f + gunKickZ, 0.05f, 0.07f, 0.52f, Color(0xFF0F172A))
            boxes += Box3D(shoulderX + 0.04f, torsoY + 0.11f, 0.40f + gunKickZ, 0.04f, 0.04f, 0.18f, accent, emissive = true)
        }
        "luna" -> {
            // Medic halo ring pack + energy support beam emitter
            boxes += Box3D(0f, torsoY + 0.12f, -bodyD - 0.12f, 0.22f, 0.22f, 0.06f, Color.White)
            boxes += Box3D(0f, torsoY + 0.12f, -bodyD - 0.18f, 0.06f, 0.14f, 0.03f, accent, emissive = true)
            boxes += Box3D(0f, torsoY + 0.12f, -bodyD - 0.18f, 0.14f, 0.06f, 0.03f, accent, emissive = true)
            boxes += Box3D(shoulderX + 0.04f, torsoY + 0.02f, 0.44f + gunKickZ, 0.06f, 0.08f, 0.28f, Color.White)
            boxes += Box3D(shoulderX + 0.04f, torsoY + 0.02f, 0.72f + gunKickZ, 0.07f, 0.07f, 0.06f, accent, emissive = true)
        }
        "bolt" -> {
            // Speed lightning fins + dual compact SMGs
            boxes += Box3D(-0.24f, torsoY + 0.26f, -bodyD - 0.12f, 0.04f, 0.26f, 0.12f, accent, localPitch = -0.45f, emissive = true)
            boxes += Box3D(0.24f, torsoY + 0.26f, -bodyD - 0.12f, 0.04f, 0.26f, 0.12f, accent, localPitch = -0.45f, emissive = true)
            boxes += Box3D(0f, headY + 0.30f, -0.02f, 0.035f, 0.12f, 0.22f, accent, emissive = true)
            boxes += Box3D(shoulderX + 0.03f, torsoY + 0.02f, 0.42f + gunKickZ, 0.055f, 0.07f, 0.24f, darkSteel)
            boxes += Box3D(-shoulderX - 0.03f, torsoY - 0.04f, 0.26f, 0.055f, 0.07f, 0.22f, darkSteel)
        }
        "drake" -> {
            // Engineer turret pylons on back + welding visor + plasma cannon
            boxes += Box3D(-0.24f, torsoY + 0.30f, -bodyD - 0.12f, 0.09f, 0.18f, 0.09f, darkSteel)
            boxes += Box3D(0.24f, torsoY + 0.30f, -bodyD - 0.12f, 0.09f, 0.18f, 0.09f, darkSteel)
            boxes += Box3D(-0.24f, torsoY + 0.48f, -bodyD - 0.12f, 0.05f, 0.05f, 0.05f, accent, emissive = true)
            boxes += Box3D(0.24f, torsoY + 0.48f, -bodyD - 0.12f, 0.05f, 0.05f, 0.05f, accent, emissive = true)
            boxes += Box3D(shoulderX + 0.05f, torsoY + 0.01f, 0.46f + gunKickZ, 0.085f, 0.10f, 0.32f, baseSecondary)
            boxes += Box3D(shoulderX + 0.05f, torsoY + 0.01f, 0.78f + gunKickZ, 0.07f, 0.07f, 0.05f, accent, emissive = true)
        }
    }

    return boxes.map { if (flashWhite) it.copy(color = Color.White, emissive = true) else it }
}

private val CUBE_VERTS = arrayOf(
    Vec3(-1f, -1f, -1f), Vec3(1f, -1f, -1f), Vec3(1f, 1f, -1f), Vec3(-1f, 1f, -1f),
    Vec3(-1f, -1f, 1f), Vec3(1f, -1f, 1f), Vec3(1f, 1f, 1f), Vec3(-1f, 1f, 1f),
)

// Faces defined in counter-clockwise outward winding
private val CUBE_FACES = arrayOf(
    intArrayOf(4, 5, 6, 7), // front +Z
    intArrayOf(1, 0, 3, 2), // back -Z
    intArrayOf(5, 1, 2, 6), // right +X
    intArrayOf(0, 4, 7, 3), // left -X
    intArrayOf(7, 6, 2, 3), // top +Y
    intArrayOf(0, 1, 5, 4), // bottom -Y
)

private val FACE_NORMALS = arrayOf(
    Vec3(0f, 0f, 1f),
    Vec3(0f, 0f, -1f),
    Vec3(1f, 0f, 0f),
    Vec3(-1f, 0f, 0f),
    Vec3(0f, 1f, 0f),
    Vec3(0f, -1f, 0f),
)

private fun rotateVec(v: Vec3, pitch: Float, yaw: Float, roll: Float): Vec3 {
    var x = v.x
    var y = v.y
    var z = v.z
    if (roll != 0f) {
        val c = cos(roll); val s = sin(roll)
        val nx = x * c - y * s
        val ny = x * s + y * c
        x = nx; y = ny
    }
    if (pitch != 0f) {
        val c = cos(pitch); val s = sin(pitch)
        val ny = y * c - z * s
        val nz = y * s + z * c
        y = ny; z = nz
    }
    if (yaw != 0f) {
        val c = cos(yaw); val s = sin(yaw)
        val nx = x * c + z * s
        val nz = -x * s + z * c
        x = nx; z = nz
    }
    return Vec3(x, y, z)
}

/**
 * Renders a 3D hero mesh directly into a Compose DrawScope centered at (screenX, feetY)
 * with given pixel height scale and yaw/pitch orientation.
 */
fun DrawScope.drawHero3DMesh(
    hero: HeroSpec,
    centerX: Float,
    feetY: Float,
    pxPerUnit: Float,
    yaw: Float,
    pitch: Float = -0.10f,
    animPhase: Float = 0f,
    walkAmp: Float = 0f,
    recoil: Float = 0f,
    skinTintHex: Long? = null,
    skinAuraHex: Long? = null,
    flashWhite: Boolean = false,
    outlineWidth: Float = 1.6f,
    alphaMult: Float = 1f,
) {
    val boxes = buildHero3DMesh(hero, skinTintHex, skinAuraHex, animPhase, walkAmp, recoil, flashWhite)
    val camDist = 6.4f
    val faces = ArrayList<QuadFace>(boxes.size * 4)

    for (box in boxes) {
        val worldVerts = Array(8) { i ->
            val lv = Vec3(CUBE_VERTS[i].x * box.hx, CUBE_VERTS[i].y * box.hy, CUBE_VERTS[i].z * box.hz)
            val rotatedLocal = rotateVec(lv, box.localPitch, box.localYaw, box.localRoll)
            val heroSpace = Vec3(rotatedLocal.x + box.cx, rotatedLocal.y + box.cy, rotatedLocal.z + box.cz)
            rotateVec(heroSpace, pitch, yaw, 0f)
        }

        for (fi in 0 until 6) {
            val nLocal = rotateVec(FACE_NORMALS[fi], box.localPitch, box.localYaw, box.localRoll)
            val nWorld = rotateVec(nLocal, pitch, yaw, 0f)
            // Back-face culling (camera sits at +Z looking toward -Z)
            if (nWorld.z <= -0.04f) continue

            val idx = CUBE_FACES[fi]
            var avgZ = 0f
            val proj = Array(4) { k ->
                val wv = worldVerts[idx[k]]
                avgZ += wv.z
                val perspective = camDist / (camDist - wv.z).coerceAtLeast(1.4f)
                Offset(
                    x = centerX + wv.x * pxPerUnit * perspective,
                    y = feetY - wv.y * pxPerUnit * perspective,
                )
            }
            avgZ *= 0.25f
            val shaded = shadeColor(box.color, nWorld, box.emissive, flashWhite).copy(alpha = alphaMult)
            faces.add(QuadFace(proj, avgZ, shaded, strokeAlpha = (if (box.emissive) 0.25f else 0.85f) * alphaMult))
        }
    }

    // Painter's algorithm: draw farthest faces first
    faces.sortBy { it.depth }

    val path = Path()
    for (f in faces) {
        path.reset()
        path.moveTo(f.pts[0].x, f.pts[0].y)
        path.lineTo(f.pts[1].x, f.pts[1].y)
        path.lineTo(f.pts[2].x, f.pts[2].y)
        path.lineTo(f.pts[3].x, f.pts[3].y)
        path.close()
        drawPath(path, f.fill)
        if (outlineWidth > 0.2f) {
            drawPath(path, FragOutline.copy(alpha = f.strokeAlpha), style = Stroke(width = outlineWidth))
        }
    }
}

/**
 * Interactive 360-degree rotatable 3D Hero Viewer composable for the Lobby pedestal
 * and Hero Inspector modal.
 */
@Composable
fun Hero3DModelView(
    hero: HeroSpec,
    profile: PlayerProfile,
    modifier: Modifier = Modifier,
    initialYaw: Float = 0.28f,
    interactiveSpin: Boolean = true,
    autoSpinSpeed: Float = 0.45f,
    alphaMult: Float = 1f,
    onTap: (() -> Unit)? = null,
) {
    val skin = FraggoData.getEquippedSkin(profile, hero.id)
    var userYaw by remember(hero.id) { mutableFloatStateOf(initialYaw) }

    val infinite = rememberInfiniteTransition(label = "hero3d_${hero.id}")
    val animTime by infinite.animateFloat(
        initialValue = 0f,
        targetValue = (PI * 20.0).toFloat(),
        animationSpec = infiniteRepeatable(tween(42000, easing = LinearEasing), RepeatMode.Restart),
        label = "anim",
    )

    val gestureMod = modifier
        .let { m ->
            if (interactiveSpin) {
                m.pointerInput(hero.id) {
                    detectHorizontalDragGestures { _, dragAmount ->
                        userYaw += dragAmount * 0.014f
                    }
                }
            } else m
        }
        .let { m ->
            if (onTap != null) {
                m.pointerInput(hero.id) {
                    detectTapGestures { onTap() }
                }
            } else m
        }

    Canvas(modifier = gestureMod.fillMaxSize()) {
        val w = size.width
        val h = size.height
        val feetY = h * 0.89f
        val pxPerUnit = h * 0.34f
        val liveYaw = userYaw + if (autoSpinSpeed != 0f) sin(animTime * autoSpinSpeed) * 0.24f else 0f

        // Ground contact shadow + skin aura ring
        val aura = Color(skin.auraHex).copy(alpha = 0.55f * alphaMult)
        drawOval(
            color = Color.Black.copy(alpha = 0.48f * alphaMult),
            topLeft = Offset(w * 0.5f - pxPerUnit * 0.68f, feetY - pxPerUnit * 0.14f),
            size = androidx.compose.ui.geometry.Size(pxPerUnit * 1.36f, pxPerUnit * 0.32f),
        )
        drawOval(
            color = aura,
            topLeft = Offset(w * 0.5f - pxPerUnit * 0.62f, feetY - pxPerUnit * 0.12f),
            size = androidx.compose.ui.geometry.Size(pxPerUnit * 1.24f, pxPerUnit * 0.27f),
            style = Stroke(width = 3f),
        )

        drawHero3DMesh(
            hero = hero,
            centerX = w * 0.5f,
            feetY = feetY,
            pxPerUnit = pxPerUnit,
            yaw = liveYaw,
            pitch = -0.10f,
            animPhase = animTime * 1.6f,
            walkAmp = 0.18f,
            skinTintHex = skin.tintHex,
            skinAuraHex = skin.auraHex,
            outlineWidth = (h / 145f).coerceIn(1.1f, 2.2f),
            alphaMult = alphaMult,
        )
    }
}
