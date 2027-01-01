package com.example.ui.game

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import com.example.data.CameraMode
import com.example.data.FraggoData
import com.example.data.Team
import com.example.game.ArenaEngine
import com.example.ui.components.drawHero3DMesh
import com.example.ui.theme.*
import kotlin.math.*

private data class ProjectedPt(val x: Float, val y: Float, val depth: Float, val scale: Float)

/**
 * Real-time 3D-perspective Solaris Arena renderer on Jetpack Compose Canvas.
 * Renders sky, stadium rim, ground grid, depth-sorted cover walls/houses, jump pads,
 * Bunkers & Cores, hero silhouettes with HP bars, turrets, laser tracers, projectiles, and shockwaves.
 */
@Composable
fun ArenaRenderer(
    engine: ArenaEngine,
    cameraMode: CameraMode,
    tick: Long,
    modifier: Modifier = Modifier,
) {
    Canvas(modifier = modifier.fillMaxSize()) {
        // Read tick so Compose invalidates every simulation frame
        if (tick < 0L) return@Canvas

        val w = size.width
        val h = size.height
        val player = engine.playerUnit
        val isFirst = cameraMode == CameraMode.FIRST
        val zoomMult = when {
            engine.isAiming && player.hero.scopeType == "scope" -> 2.35f
            engine.isAiming && player.hero.scopeType == "reddot" -> 1.45f
            else -> 1.0f
        }
        val focal = h * 0.85f * zoomMult
        val camBack = if (isFirst) 0f else 4.8f
        val sinY = sin(player.yaw)
        val cosY = cos(player.yaw)
        val camX = player.x - sinY * camBack
        val camZ = player.z + cosY * camBack
        val camH = (if (isFirst) 2.25f else 3.25f) + player.y * 0.72f
        val horizonY = h * (0.46f + engine.cameraPitch) + engine.shotKick * 12f

        fun project(wx: Float, wy: Float, wz: Float): ProjectedPt? {
            val dx = wx - camX
            val dz = wz - camZ
            val forward = dx * sinY - dz * cosY
            val right = dx * cosY + dz * sinY
            if (forward < 0.7f) return null
            val scale = focal / forward
            val sx = w * 0.5f + right * scale
            val sy = horizonY + (camH - wy) * scale
            return ProjectedPt(sx, sy, forward, scale)
        }

        // 1. Vibrant Solaris Stadium Sky
        drawRect(
            brush = Brush.verticalGradient(
                colors = listOf(Color(0xFF0A2463), Color(0xFF1D4ED8), Color(0xFF38BDF8)),
                startY = 0f,
                endY = horizonY.coerceAtLeast(10f),
            ),
            size = Size(w, horizonY.coerceAtLeast(0f)),
        )

        // Glowing stadium arch silhouettes on horizon
        for (i in -3..3) {
            val ax = w * 0.5f + i * (w * 0.16f) - (player.yaw * 160f) % (w * 0.32f)
            drawRect(
                color = Color(0xFF0F295C).copy(alpha = 0.55f),
                topLeft = Offset(ax, horizonY - h * 0.12f),
                size = Size(w * 0.08f, h * 0.12f),
            )
            drawRect(
                color = (if (i % 2 == 0) FragSky else FragAmber).copy(alpha = 0.35f),
                topLeft = Offset(ax + w * 0.01f, horizonY - h * 0.105f),
                size = Size(w * 0.06f, 4f),
            )
        }

        // 2. Arena Floor
        drawRect(
            brush = Brush.verticalGradient(
                colors = listOf(Color(0xFF0F2B57), Color(0xFF0C1F42), Color(0xFF071533)),
                startY = horizonY,
                endY = h,
            ),
            topLeft = Offset(0f, horizonY),
            size = Size(w, (h - horizonY).coerceAtLeast(0f)),
        )

        // Team-colored floor lane stripes & arena grid
        for (gx in -30..30 step 10) {
            val a = project(gx.toFloat(), 0f, -48f)
            val b = project(gx.toFloat(), 0f, 48f)
            if (a != null && b != null) {
                drawLine(Color(0xFF38BDF8).copy(alpha = 0.16f), Offset(a.x, a.y), Offset(b.x, b.y), strokeWidth = 1.5f)
            }
        }
        for (gz in -48..48 step 8) {
            val a = project(-30f, 0f, gz.toFloat())
            val b = project(30f, 0f, gz.toFloat())
            if (a != null && b != null) {
                val isMid = gz == 0
                drawLine(
                    color = if (isMid) FragAmber.copy(alpha = 0.48f) else (if (gz > 0) FragSky else FragRose).copy(alpha = 0.16f),
                    start = Offset(a.x, a.y),
                    end = Offset(b.x, b.y),
                    strokeWidth = if (isMid) 3f else 1.5f,
                )
            }
        }

        // Jump Pads glowing circles on ground
        for (pad in FraggoData.JUMP_PADS) {
            val p = project(pad.x, 0.08f, pad.z) ?: continue
            val rx = (pad.radius * p.scale).coerceIn(4f, 160f)
            drawOval(
                color = FragCyan.copy(alpha = 0.45f),
                topLeft = Offset(p.x - rx, p.y - rx * 0.35f),
                size = Size(rx * 2f, rx * 0.7f),
            )
            drawOval(
                color = Color.White,
                topLeft = Offset(p.x - rx * 0.65f, p.y - rx * 0.22f),
                size = Size(rx * 1.3f, rx * 0.44f),
                style = Stroke(width = 2f),
            )
        }

        // Expanding shockwaves on ground
        for (wv in engine.waves) {
            val p = project(wv.x, 0.2f, wv.z) ?: continue
            val prog = 1f - (wv.life / wv.maxLife).coerceIn(0f, 1f)
            val rad = (wv.maxRadius * prog * p.scale).coerceIn(6f, w * 0.9f)
            drawOval(
                color = Color(wv.colorHex).copy(alpha = (1f - prog) * 0.85f),
                topLeft = Offset(p.x - rad, p.y - rad * 0.36f),
                size = Size(rad * 2f, rad * 0.72f),
                style = Stroke(width = (1f - prog) * 7f + 2f),
            )
        }

        // 3. Depth-sorted world drawables (walls, houses, bunkers, cores, turrets, heroes)
        val drawList = mutableListOf<Pair<Float, DrawScope.() -> Unit>>()

        // Walls & Houses
        for (obs in FraggoData.ARENA_OBSTACLES) {
            val cx = (obs.minX + obs.maxX) * 0.5f
            val cz = (obs.minZ + obs.maxZ) * 0.5f
            val center = project(cx, obs.height * 0.5f, cz) ?: continue
            if (center.depth > 110f) continue
            val baseColor = when (obs.style) {
                "house" -> if (cz > 0) Color(0xFF1E3A8A) else Color(0xFF7F1D1D)
                "platform" -> Color(0xFF334155)
                "pillar" -> Color(0xFF475569)
                else -> Color(0xFF1E293B)
            }
            val trimColor = when {
                obs.style == "platform" -> FragAmber
                cz > 0 -> FragSky
                cz < 0 -> FragRose
                else -> FragAmber
            }
            val halfW = (obs.maxX - obs.minX) * 0.5f
            val halfD = (obs.maxZ - obs.minZ) * 0.5f
            val projWidth = max(abs(cosY) * halfW, abs(sinY) * halfD) * 2f * center.scale
            val projH = obs.height * center.scale
            val topY = horizonY + (camH - obs.height) * center.scale
            drawList.add(center.depth to {
                drawRect(
                    color = baseColor,
                    topLeft = Offset(center.x - projWidth * 0.5f, topY),
                    size = Size(projWidth, projH),
                )
                drawRect(
                    color = trimColor.copy(alpha = 0.85f),
                    topLeft = Offset(center.x - projWidth * 0.5f, topY),
                    size = Size(projWidth, (projH * 0.14f).coerceAtLeast(3f)),
                )
                drawRect(
                    color = FragOutline.copy(alpha = 0.8f),
                    topLeft = Offset(center.x - projWidth * 0.5f, topY),
                    size = Size(projWidth, projH),
                    style = Stroke(width = 2f),
                )
            })
        }

        // Structures (Bunkers & Cores)
        for (st in engine.structures) {
            if (!st.alive) continue
            val p = project(st.x, if (st.kind == "core") 2.6f else 1.8f, st.z) ?: continue
            val color = if (st.hurtFlash > 0.2f) Color.White else if (st.team == Team.BLUE) FragSky else FragRose
            val sizePx = (st.radius * (if (st.kind == "core") 1.55f else 1.35f) * p.scale).coerceIn(10f, 240f)
            drawList.add(p.depth to {
                if (st.kind == "core") {
                    // Glowing Diamond Core
                    val diamond = Path().apply {
                        moveTo(p.x, p.y - sizePx * 0.72f)
                        lineTo(p.x + sizePx * 0.5f, p.y)
                        lineTo(p.x, p.y + sizePx * 0.72f)
                        lineTo(p.x - sizePx * 0.5f, p.y)
                        close()
                    }
                    drawCircle(color.copy(alpha = 0.28f), radius = sizePx * 0.78f, center = Offset(p.x, p.y))
                    drawPath(diamond, color)
                    drawPath(diamond, FragOutline, style = Stroke(width = 3f))
                } else {
                    // Armored Bunker
                    drawRoundRect(
                        color = color,
                        topLeft = Offset(p.x - sizePx * 0.5f, p.y - sizePx * 0.42f),
                        size = Size(sizePx, sizePx * 0.84f),
                        cornerRadius = CornerRadius(6f),
                    )
                    drawRoundRect(
                        color = FragOutline,
                        topLeft = Offset(p.x - sizePx * 0.5f, p.y - sizePx * 0.42f),
                        size = Size(sizePx, sizePx * 0.84f),
                        cornerRadius = CornerRadius(6f),
                        style = Stroke(width = 3f),
                    )
                    drawCircle(FragAmber, radius = (sizePx * 0.14f).coerceAtLeast(3f), center = Offset(p.x, p.y))
                }
                // Floating HP bar
                val barW = (sizePx * 1.1f).coerceIn(28f, 96f)
                val pct = (st.hp.toFloat() / st.maxHp).coerceIn(0f, 1f)
                val by = p.y - sizePx * 0.85f
                drawRect(FragOutline, topLeft = Offset(p.x - barW * 0.5f, by), size = Size(barW, 7f))
                drawRect(color, topLeft = Offset(p.x - barW * 0.5f + 1f, by + 1f), size = Size((barW - 2f) * pct, 5f))
            })
        }

        // Turrets
        for (t in engine.turrets) {
            val p = project(t.x, 0.9f, t.z) ?: continue
            val sz = (1.1f * p.scale).coerceIn(8f, 70f)
            val col = Color(t.colorHex)
            drawList.add(p.depth to {
                drawCircle(col, radius = sz * 0.55f, center = Offset(p.x, p.y))
                drawCircle(FragOutline, radius = sz * 0.55f, center = Offset(p.x, p.y), style = Stroke(width = 2.5f))
                drawCircle(FragAmber, radius = sz * 0.22f, center = Offset(p.x, p.y - sz * 0.15f))
            })
        }

        // Heroes — full articulated 3D models facing real yaw direction
        for (u in engine.units) {
            if (!u.alive || (u.isPlayer && isFirst)) continue
            val feet = project(u.x, u.y, u.z) ?: continue
            if (feet.depth > 115f) continue
            val teamCol = if (u.team == Team.BLUE) FragSky else FragRose
            val pxPerUnit = (1.12f * feet.scale).coerceIn(8f, 115f)
            val skin = FraggoData.getEquippedSkin(engine.profile, u.hero.id)
            // Compute hero yaw relative to camera facing (+Z faces camera in mesh local space)
            val relYaw = (PI.toFloat() - (u.yaw - player.yaw))
            val walkAmp = if (u.isPlayer) hypot(engine.moveX, engine.moveY).coerceIn(0f, 1f) else 0.72f
            val animPhase = (engine.renderTick * 0.14f) + (u.id.hashCode() and 0xFF) * 0.1f

            drawList.add(feet.depth to {
                // Ground shadow
                drawOval(
                    color = Color.Black.copy(alpha = 0.44f),
                    topLeft = Offset(feet.x - pxPerUnit * 0.62f, feet.y - pxPerUnit * 0.16f),
                    size = Size(pxPerUnit * 1.24f, pxPerUnit * 0.34f),
                )
                // Team ring on ground
                drawOval(
                    color = teamCol.copy(alpha = 0.85f),
                    topLeft = Offset(feet.x - pxPerUnit * 0.66f, feet.y - pxPerUnit * 0.18f),
                    size = Size(pxPerUnit * 1.32f, pxPerUnit * 0.38f),
                    style = Stroke(width = (pxPerUnit * 0.08f).coerceIn(1.5f, 4f)),
                )
                // Real 3D articulated character mesh
                drawHero3DMesh(
                    hero = u.hero,
                    centerX = feet.x,
                    feetY = feet.y,
                    pxPerUnit = pxPerUnit,
                    yaw = relYaw,
                    pitch = -0.06f,
                    animPhase = animPhase,
                    walkAmp = walkAmp,
                    recoil = u.muzzleFlash,
                    skinTintHex = if (u.isPlayer || u.team == Team.BLUE) skin.tintHex else null,
                    skinAuraHex = if (u.team == Team.BLUE) skin.auraHex else 0xFFFB7185L,
                    flashWhite = u.hurtFlash > 0.22f,
                    outlineWidth = (pxPerUnit / 36f).coerceIn(0.6f, 2.0f),
                )
                // Muzzle flash flare
                if (u.muzzleFlash > 0.12f) {
                    drawCircle(
                        color = FragAmber.copy(alpha = u.muzzleFlash * 0.85f),
                        radius = (pxPerUnit * 0.34f * u.muzzleFlash).coerceAtLeast(3f),
                        center = Offset(feet.x + sin(relYaw) * pxPerUnit * 0.55f, feet.y - pxPerUnit * 1.25f),
                    )
                }
                // HP bar above head for non-player units
                if (!u.isPlayer) {
                    val bw = (pxPerUnit * 1.35f).coerceIn(28f, 76f)
                    val pct = (u.hp.toFloat() / u.maxHp).coerceIn(0f, 1f)
                    val by = feet.y - pxPerUnit * 2.75f
                    drawRect(FragOutline, topLeft = Offset(feet.x - bw * 0.5f, by), size = Size(bw, 6.5f))
                    drawRect(teamCol, topLeft = Offset(feet.x - bw * 0.5f + 1f, by + 1f), size = Size((bw - 2f) * pct, 4.5f))
                }
            })
        }

        // Draw sorted back-to-front
        drawList.sortByDescending { it.first }
        drawList.forEach { it.second.invoke(this) }

        // 4. Laser Tracers & Projectiles
        for (tr in engine.tracers) {
            val a = project(tr.x1, 1.45f, tr.z1) ?: continue
            val b = project(tr.x2, 1.45f, tr.z2) ?: continue
            val alpha = (tr.life / tr.maxLife).coerceIn(0f, 1f)
            drawLine(
                color = Color(tr.colorHex).copy(alpha = alpha),
                start = Offset(a.x, a.y),
                end = Offset(b.x, b.y),
                strokeWidth = tr.width * alpha + 1.5f,
                cap = StrokeCap.Round,
            )
            drawLine(
                color = Color.White.copy(alpha = alpha * 0.85f),
                start = Offset(a.x, a.y),
                end = Offset(b.x, b.y),
                strokeWidth = (tr.width * 0.45f).coerceAtLeast(1f),
                cap = StrokeCap.Round,
            )
        }
        for (pr in engine.projectiles) {
            val p = project(pr.x, 1.4f, pr.z) ?: continue
            val r = (0.45f * p.scale).coerceIn(4f, 24f)
            drawCircle(Color(pr.colorHex), radius = r, center = Offset(p.x, p.y))
            drawCircle(Color.White, radius = r * 0.45f, center = Offset(p.x, p.y))
        }

        // 5. First-person stylized weapon silhouette on right side
        if (isFirst && !(engine.isAiming && player.hero.scopeType == "scope")) {
            val kickX = engine.shotKick * 18f
            val kickY = engine.shotKick * 24f
            val gunCol = player.hero.accent
            val gunPath = Path().apply {
                moveTo(w * 0.68f + kickX, h + kickY)
                lineTo(w * 0.58f + kickX, h * 0.72f + kickY)
                lineTo(w * 0.63f + kickX, h * 0.69f + kickY)
                lineTo(w * 0.80f + kickX, h + kickY)
                close()
            }
            drawPath(gunPath, Color(0xFF0F172A))
            drawLine(gunCol, Offset(w * 0.61f + kickX, h * 0.73f + kickY), Offset(w * 0.74f + kickX, h * 0.98f + kickY), strokeWidth = 5f)
            if (player.muzzleFlash > 0.1f) {
                drawCircle(
                    color = FragAmber.copy(alpha = player.muzzleFlash * 0.85f),
                    radius = 28f * player.muzzleFlash,
                    center = Offset(w * 0.60f + kickX, h * 0.70f + kickY),
                )
            }
        }
    }
}
