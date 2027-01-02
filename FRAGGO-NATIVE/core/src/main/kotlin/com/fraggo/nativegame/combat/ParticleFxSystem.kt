package com.fraggo.nativegame.combat

import com.badlogic.gdx.graphics.Color
import com.badlogic.gdx.graphics.VertexAttributes.Usage
import com.badlogic.gdx.graphics.g3d.Material
import com.badlogic.gdx.graphics.g3d.Model
import com.badlogic.gdx.graphics.g3d.ModelBatch
import com.badlogic.gdx.graphics.g3d.ModelInstance
import com.badlogic.gdx.graphics.g3d.attributes.ColorAttribute
import com.badlogic.gdx.graphics.g3d.utils.ModelBuilder
import com.badlogic.gdx.math.Vector3
import com.badlogic.gdx.utils.Disposable
import kotlin.math.cos
import kotlin.math.sin

private class TracerFx {
    var active = false
    var life = 0f
    var maxLife = 0.09f
    val start = Vector3()
    val end = Vector3()
    val color = Color(Color.WHITE)
}

private class SparkFx {
    var active = false
    var life = 0f
    var maxLife = 0.35f
    val pos = Vector3()
    val vel = Vector3()
    var scale = 0.14f
    val color = Color(Color.YELLOW)
}

private class RingFx {
    var active = false
    var life = 0f
    var maxLife = 0.45f
    val pos = Vector3()
    var maxRadius = 4f
    val color = Color(Color.CYAN)
}

/**
 * Lightweight zero-allocation pooled 3D particle & tracer renderer optimized
 * for mid-range Android GPUs.
 *
 * Renders muzzle flashes, oriented bullet tracer beams, impact sparks, and
 * expanding ability/explosion shockwave rings.
 */
class ParticleFxSystem : Disposable {

    private val tracerPool = Array(28) { TracerFx() }
    private val sparkPool = Array(72) { SparkFx() }
    private val ringPool = Array(10) { RingFx() }

    private val tracerModel: Model
    private val sparkModel: Model
    private val ringModel: Model
    private val tracerInstance: ModelInstance
    private val sparkInstance: ModelInstance
    private val ringInstance: ModelInstance

    private val tmpDir = Vector3()
    private val tmpMid = Vector3()
    private val zAxis = Vector3(0f, 0f, 1f)
    private val quat = com.badlogic.gdx.math.Quaternion()

    init {
        val builder = ModelBuilder()
        val attrs = Usage.Position.toLong()
        tracerModel = builder.createBox(0.06f, 0.06f, 1f, Material(ColorAttribute.createDiffuse(Color.WHITE)), attrs)
        sparkModel = builder.createBox(1f, 1f, 1f, Material(ColorAttribute.createDiffuse(Color.WHITE)), attrs)
        ringModel = builder.createCylinder(2f, 0.08f, 2f, 24, Material(ColorAttribute.createDiffuse(Color.WHITE)), attrs)
        tracerInstance = ModelInstance(tracerModel)
        sparkInstance = ModelInstance(sparkModel)
        ringInstance = ModelInstance(ringModel)
    }

    fun spawnTracer(from: Vector3, to: Vector3, color: Color, duration: Float = 0.09f) {
        val slot = tracerPool.firstOrNull { !it.active } ?: tracerPool.minByOrNull { it.life } ?: return
        slot.active = true
        slot.life = duration
        slot.maxLife = duration
        slot.start.set(from)
        slot.end.set(to)
        slot.color.set(color)
    }

    fun spawnImpact(pos: Vector3, color: Color, count: Int = 6) {
        var spawned = 0
        for (slot in sparkPool) {
            if (slot.active) continue
            slot.active = true
            slot.life = 0.22f + (Math.random() * 0.20f).toFloat()
            slot.maxLife = slot.life
            slot.pos.set(pos)
            val ang = (Math.random() * Math.PI * 2.0).toFloat()
            val spd = 2.4f + (Math.random() * 5.2f).toFloat()
            slot.vel.set(cos(ang) * spd, 2.2f + (Math.random() * 4.5f).toFloat(), sin(ang) * spd)
            slot.scale = 0.09f + (Math.random() * 0.11f).toFloat()
            slot.color.set(color)
            spawned++
            if (spawned >= count) break
        }
    }

    fun spawnShockRing(pos: Vector3, maxRadius: Float, color: Color, duration: Float = 0.45f) {
        val slot = ringPool.firstOrNull { !it.active } ?: ringPool.minByOrNull { it.life } ?: return
        slot.active = true
        slot.life = duration
        slot.maxLife = duration
        slot.pos.set(pos.x, pos.y + 0.18f, pos.z)
        slot.maxRadius = maxRadius
        slot.color.set(color)
    }

    fun update(dt: Float) {
        for (t in tracerPool) {
            if (!t.active) continue
            t.life -= dt
            if (t.life <= 0f) t.active = false
        }
        for (s in sparkPool) {
            if (!s.active) continue
            s.life -= dt
            if (s.life <= 0f) {
                s.active = false
            } else {
                s.vel.y -= 16f * dt
                s.pos.mulAdd(s.vel, dt)
            }
        }
        for (r in ringPool) {
            if (!r.active) continue
            r.life -= dt
            if (r.life <= 0f) r.active = false
        }
    }

    fun render(batch: ModelBatch) {
        val tracerMat = tracerInstance.materials.first().get(ColorAttribute.Diffuse) as ColorAttribute
        for (t in tracerPool) {
            if (!t.active) continue
            tmpDir.set(t.end).sub(t.start)
            val len = tmpDir.len().coerceAtLeast(0.1f)
            tmpDir.scl(1f / len)
            tmpMid.set(t.start).lerp(t.end, 0.5f)
            quat.setFromCross(zAxis, tmpDir)
            val thickness = (0.7f + 0.8f * (t.life / t.maxLife))
            tracerInstance.transform.set(tmpMid, quat).scale(thickness, thickness, len)
            tracerMat.color.set(t.color)
            batch.render(tracerInstance)
        }

        val sparkMat = sparkInstance.materials.first().get(ColorAttribute.Diffuse) as ColorAttribute
        for (s in sparkPool) {
            if (!s.active) continue
            val sz = s.scale * (s.life / s.maxLife).coerceIn(0.1f, 1f)
            sparkInstance.transform.setToTranslation(s.pos).scale(sz, sz, sz)
            sparkMat.color.set(s.color)
            batch.render(sparkInstance)
        }

        val ringMat = ringInstance.materials.first().get(ColorAttribute.Diffuse) as ColorAttribute
        for (r in ringPool) {
            if (!r.active) continue
            val progress = 1f - (r.life / r.maxLife).coerceIn(0f, 1f)
            val radius = r.maxRadius * (0.18f + progress * 0.82f)
            ringInstance.transform.setToTranslation(r.pos).scale(radius, 0.45f * (1f - progress * 0.7f), radius)
            ringMat.color.set(r.color)
            batch.render(ringInstance)
        }
    }

    override fun dispose() {
        tracerModel.dispose()
        sparkModel.dispose()
        ringModel.dispose()
    }
}
