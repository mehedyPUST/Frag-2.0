package com.fraggo.nativegame.render

import com.badlogic.gdx.Gdx
import com.badlogic.gdx.graphics.Camera
import com.badlogic.gdx.graphics.GL20
import com.badlogic.gdx.graphics.Mesh
import com.badlogic.gdx.graphics.VertexAttribute
import com.badlogic.gdx.graphics.VertexAttributes.Usage
import com.badlogic.gdx.graphics.glutils.ShaderProgram
import com.badlogic.gdx.math.Vector3
import com.badlogic.gdx.utils.Disposable
import ktx.log.error
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

/**
 * GLSL ES 2.0-compatible procedural atmospheric sky dome for Solaris Arena.
 *
 * Renders a smooth zenith-to-horizon gradient, glowing sun disc aligned with the
 * key directional light, subtle cloud shimmer, and horizon atmospheric haze.
 * Falls back cleanly to the clear color if a driver refuses the shader.
 */
class SolarisSkybox : Disposable {

    private val sunDirection = Vector3(0.55f, 0.42f, 0.46f).nor()
    private val shader: ShaderProgram?
    private val mesh: Mesh

    init {
        val vert = """
            attribute vec3 a_position;
            uniform mat4 u_projViewTrans;
            uniform vec3 u_camPos;
            varying vec3 v_dir;
            void main() {
                v_dir = normalize(a_position);
                gl_Position = u_projViewTrans * vec4(a_position + u_camPos, 1.0);
            }
        """.trimIndent()

        val frag = """
            #ifdef GL_ES
            precision mediump float;
            #endif
            varying vec3 v_dir;
            uniform vec3 u_sunDir;
            void main() {
                vec3 d = normalize(v_dir);
                float h = clamp(d.y, -1.0, 1.0);

                vec3 zenithColor = vec3(0.055, 0.145, 0.340);
                vec3 midSkyColor = vec3(0.115, 0.330, 0.620);
                vec3 horizonColor = vec3(0.560, 0.720, 0.890);
                vec3 groundColor = vec3(0.035, 0.075, 0.165);

                vec3 sky = mix(horizonColor, midSkyColor, smoothstep(0.0, 0.32, max(h, 0.0)));
                sky = mix(sky, zenithColor, smoothstep(0.28, 0.92, max(h, 0.0)));
                if (h < 0.0) {
                    sky = mix(horizonColor * 0.48, groundColor, smoothstep(0.0, -0.35, h));
                }

                // Warm atmospheric horizon band
                float horizonGlow = pow(1.0 - abs(h), 7.0);
                sky += vec3(0.32, 0.22, 0.10) * horizonGlow * 0.45;

                // Sun disc + soft bloom halo
                float sunDot = max(dot(d, normalize(u_sunDir)), 0.0);
                float sunHalo = pow(sunDot, 12.0) * 0.42;
                float sunCore = smoothstep(0.9965, 0.9990, sunDot);
                sky += vec3(1.0, 0.82, 0.46) * sunHalo;
                sky += vec3(1.0, 0.97, 0.88) * sunCore * 1.4;

                gl_FragColor = vec4(sky, 1.0);
            }
        """.trimIndent()

        val program = ShaderProgram(vert, frag)
        if (!program.isCompiled) {
            error("SolarisSkybox") { "Sky shader failed to compile: ${program.log}" }
            program.dispose()
            shader = null
        } else {
            shader = program
        }
        mesh = buildSphereMesh(radius = 88f, stacks = 18, slices = 28)
    }

    fun render(camera: Camera) {
        val activeShader = shader ?: return
        Gdx.gl.glDisable(GL20.GL_CULL_FACE)
        Gdx.gl.glDepthMask(false)

        activeShader.bind()
        activeShader.setUniformMatrix("u_projViewTrans", camera.combined)
        activeShader.setUniformf("u_camPos", camera.position)
        activeShader.setUniformf("u_sunDir", sunDirection)
        mesh.render(activeShader, GL20.GL_TRIANGLES)

        Gdx.gl.glDepthMask(true)
        Gdx.gl.glEnable(GL20.GL_CULL_FACE)
    }

    private fun buildSphereMesh(radius: Float, stacks: Int, slices: Int): Mesh {
        val vertices = FloatArray((stacks + 1) * (slices + 1) * 3)
        var vIdx = 0
        for (i in 0..stacks) {
            val phi = PI * i / stacks
            val sinPhi = sin(phi).toFloat()
            val cosPhi = cos(phi).toFloat()
            for (j in 0..slices) {
                val theta = 2.0 * PI * j / slices
                vertices[vIdx++] = radius * sinPhi * cos(theta).toFloat()
                vertices[vIdx++] = radius * cosPhi
                vertices[vIdx++] = radius * sinPhi * sin(theta).toFloat()
            }
        }

        val indices = ShortArray(stacks * slices * 6)
        var iIdx = 0
        val stride = slices + 1
        for (i in 0 until stacks) {
            for (j in 0 until slices) {
                val first = (i * stride + j).toShort()
                val second = (first + stride).toShort()
                indices[iIdx++] = first
                indices[iIdx++] = second
                indices[iIdx++] = (first + 1).toShort()
                indices[iIdx++] = second
                indices[iIdx++] = (second + 1).toShort()
                indices[iIdx++] = (first + 1).toShort()
            }
        }

        return Mesh(
            true,
            vertices.size / 3,
            indices.size,
            VertexAttribute(Usage.Position, 3, ShaderProgram.POSITION_ATTRIBUTE),
        ).apply {
            setVertices(vertices)
            setIndices(indices)
        }
    }

    override fun dispose() {
        shader?.dispose()
        mesh.dispose()
    }
}
