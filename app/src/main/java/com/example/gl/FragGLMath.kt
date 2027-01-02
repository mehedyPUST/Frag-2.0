package com.example.gl

import android.opengl.GLES20
import android.opengl.Matrix
import android.util.Log
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.nio.FloatBuffer
import java.nio.ShortBuffer
import kotlin.math.*

/**
 * Interleaved vertex format: [pos.x, pos.y, pos.z, norm.x, norm.y, norm.z, r, g, b, emissive]
 * Total: 10 floats (40 bytes) per vertex.
 */
class GLMesh(
    val vertexData: FloatArray,
    val indexData: ShortArray,
) {
    private var vboId = 0
    private var iboId = 0
    private var uploaded = false
    val indexCount: Int get() = indexData.size

    fun upload() {
        if (uploaded || indexData.isEmpty()) return
        val ids = IntArray(2)
        GLES20.glGenBuffers(2, ids, 0)
        vboId = ids[0]
        iboId = ids[1]

        val vBuf: FloatBuffer = ByteBuffer.allocateDirect(vertexData.size * 4)
            .order(ByteOrder.nativeOrder()).asFloatBuffer()
        vBuf.put(vertexData).position(0)

        val iBuf: ShortBuffer = ByteBuffer.allocateDirect(indexData.size * 2)
            .order(ByteOrder.nativeOrder()).asShortBuffer()
        iBuf.put(indexData).position(0)

        GLES20.glBindBuffer(GLES20.GL_ARRAY_BUFFER, vboId)
        GLES20.glBufferData(GLES20.GL_ARRAY_BUFFER, vertexData.size * 4, vBuf, GLES20.GL_STATIC_DRAW)

        GLES20.glBindBuffer(GLES20.GL_ELEMENT_ARRAY_BUFFER, iboId)
        GLES20.glBufferData(GLES20.GL_ELEMENT_ARRAY_BUFFER, indexData.size * 2, iBuf, GLES20.GL_STATIC_DRAW)

        GLES20.glBindBuffer(GLES20.GL_ARRAY_BUFFER, 0)
        GLES20.glBindBuffer(GLES20.GL_ELEMENT_ARRAY_BUFFER, 0)
        uploaded = true
    }

    fun draw(program: FragGLShader) {
        if (indexData.isEmpty()) return
        if (!uploaded) upload()
        val stride = 10 * 4
        GLES20.glBindBuffer(GLES20.GL_ARRAY_BUFFER, vboId)
        GLES20.glBindBuffer(GLES20.GL_ELEMENT_ARRAY_BUFFER, iboId)

        GLES20.glEnableVertexAttribArray(program.aPos)
        GLES20.glVertexAttribPointer(program.aPos, 3, GLES20.GL_FLOAT, false, stride, 0)

        GLES20.glEnableVertexAttribArray(program.aNormal)
        GLES20.glVertexAttribPointer(program.aNormal, 3, GLES20.GL_FLOAT, false, stride, 3 * 4)

        GLES20.glEnableVertexAttribArray(program.aColor)
        GLES20.glVertexAttribPointer(program.aColor, 3, GLES20.GL_FLOAT, false, stride, 6 * 4)

        GLES20.glEnableVertexAttribArray(program.aEmissive)
        GLES20.glVertexAttribPointer(program.aEmissive, 1, GLES20.GL_FLOAT, false, stride, 9 * 4)

        GLES20.glDrawElements(GLES20.GL_TRIANGLES, indexData.size, GLES20.GL_UNSIGNED_SHORT, 0)

        GLES20.glBindBuffer(GLES20.GL_ARRAY_BUFFER, 0)
        GLES20.glBindBuffer(GLES20.GL_ELEMENT_ARRAY_BUFFER, 0)
    }

    fun dispose() {
        if (uploaded) {
            GLES20.glDeleteBuffers(2, intArrayOf(vboId, iboId), 0)
            uploaded = false
        }
    }
}

/**
 * High-graphics OpenGL ES 2.0 cinematic shader (Vice City golden-hour PBR-inspired lighting,
 * procedural wet-asphalt reflections, concrete micro-grain, ACES filmic tone mapping, and sunset sky dome).
 *
 * surfaceMode:
 *  0f = Hero / Prop (soft wrapped diffuse, dual-lobe specular, warm sun key + pink sunset rim + teal bounce)
 *  1f = Wet Asphalt Deck (procedural micro-tarmac grain, wet puddle roughness pockets, glossy sunset reflection)
 *  2f = Coastal Architecture / Cover (subtle concrete seams, plaster grain, specular window/edge response)
 *  3f = Atmospheric Sky Dome (unlit sunset gradient, volumetric sun disc, stylized glowing clouds)
 *  4f = Unlit VFX / Shadow / Neon (minimal fogging, crisp glow or soft alpha shadow)
 */
class FragGLShader {
    val programId: Int
    val aPos: Int
    val aNormal: Int
    val aColor: Int
    val aEmissive: Int

    val uMvp: Int
    val uModel: Int
    val uFlash: Int
    val uTint: Int
    val uTintStrength: Int
    val uAlpha: Int
    val uFogColor: Int
    val uFogDensity: Int
    val uLightDir: Int
    val uCamPos: Int
    val uRimColor: Int
    val uRimStrength: Int
    val uSurfaceMode: Int
    val uTime: Int
    val uGloss: Int
    val uMetallic: Int
    val uRoughness: Int
    val uFlashLightPos: Int
    val uFlashLightColor: Int
    val uFlashLightIntensity: Int

    init {
        val vs = compile(GLES20.GL_VERTEX_SHADER, VERTEX_SHADER)
        val fs = compile(GLES20.GL_FRAGMENT_SHADER, FRAGMENT_SHADER)
        programId = GLES20.glCreateProgram()
        GLES20.glAttachShader(programId, vs)
        GLES20.glAttachShader(programId, fs)
        GLES20.glLinkProgram(programId)
        val linkStatus = IntArray(1)
        GLES20.glGetProgramiv(programId, GLES20.GL_LINK_STATUS, linkStatus, 0)
        if (linkStatus[0] == 0) {
            Log.e("FragGLShader", "Link error: ${GLES20.glGetProgramInfoLog(programId)}")
        }
        GLES20.glDeleteShader(vs)
        GLES20.glDeleteShader(fs)

        aPos = GLES20.glGetAttribLocation(programId, "aPos")
        aNormal = GLES20.glGetAttribLocation(programId, "aNormal")
        aColor = GLES20.glGetAttribLocation(programId, "aColor")
        aEmissive = GLES20.glGetAttribLocation(programId, "aEmissive")

        uMvp = GLES20.glGetUniformLocation(programId, "uMvp")
        uModel = GLES20.glGetUniformLocation(programId, "uModel")
        uFlash = GLES20.glGetUniformLocation(programId, "uFlash")
        uTint = GLES20.glGetUniformLocation(programId, "uTint")
        uTintStrength = GLES20.glGetUniformLocation(programId, "uTintStrength")
        uAlpha = GLES20.glGetUniformLocation(programId, "uAlpha")
        uFogColor = GLES20.glGetUniformLocation(programId, "uFogColor")
        uFogDensity = GLES20.glGetUniformLocation(programId, "uFogDensity")
        uLightDir = GLES20.glGetUniformLocation(programId, "uLightDir")
        uCamPos = GLES20.glGetUniformLocation(programId, "uCamPos")
        uRimColor = GLES20.glGetUniformLocation(programId, "uRimColor")
        uRimStrength = GLES20.glGetUniformLocation(programId, "uRimStrength")
        uSurfaceMode = GLES20.glGetUniformLocation(programId, "uSurfaceMode")
        uTime = GLES20.glGetUniformLocation(programId, "uTime")
        uGloss = GLES20.glGetUniformLocation(programId, "uGloss")
        uMetallic = GLES20.glGetUniformLocation(programId, "uMetallic")
        uRoughness = GLES20.glGetUniformLocation(programId, "uRoughness")
        uFlashLightPos = GLES20.glGetUniformLocation(programId, "uFlashLightPos")
        uFlashLightColor = GLES20.glGetUniformLocation(programId, "uFlashLightColor")
        uFlashLightIntensity = GLES20.glGetUniformLocation(programId, "uFlashLightIntensity")
    }

    fun use() {
        GLES20.glUseProgram(programId)
    }

    fun setTransform(mvp: FloatArray, model: FloatArray) {
        GLES20.glUniformMatrix4fv(uMvp, 1, false, mvp, 0)
        GLES20.glUniformMatrix4fv(uModel, 1, false, model, 0)
    }

    fun setMaterial(
        flash: Float = 0f,
        tintR: Float = 0f,
        tintG: Float = 0f,
        tintB: Float = 0f,
        tintStrength: Float = 0f,
        alpha: Float = 1f,
        rimR: Float = 1.0f,
        rimG: Float = 0.42f,
        rimB: Float = 0.68f,
        rimStrength: Float = 0.42f,
        surfaceMode: Float = 0f,
        gloss: Float = 0.34f,
        metallic: Float = 0.18f,
        roughness: Float = 0.42f,
    ) {
        GLES20.glUniform1f(uFlash, flash)
        GLES20.glUniform3f(uTint, tintR, tintG, tintB)
        GLES20.glUniform1f(uTintStrength, tintStrength)
        GLES20.glUniform1f(uAlpha, alpha)
        GLES20.glUniform3f(uRimColor, rimR, rimG, rimB)
        GLES20.glUniform1f(uRimStrength, rimStrength)
        GLES20.glUniform1f(uSurfaceMode, surfaceMode)
        GLES20.glUniform1f(uGloss, gloss)
        GLES20.glUniform1f(uMetallic, metallic.coerceIn(0f, 1f))
        GLES20.glUniform1f(uRoughness, roughness.coerceIn(0.06f, 1f))
    }

    fun setFlashLight(
        x: Float,
        y: Float,
        z: Float,
        r: Float = 1.0f,
        g: Float = 0.72f,
        b: Float = 0.28f,
        intensity: Float = 0f,
    ) {
        GLES20.glUniform3f(uFlashLightPos, x, y, z)
        GLES20.glUniform3f(uFlashLightColor, r, g, b)
        GLES20.glUniform1f(uFlashLightIntensity, intensity.coerceAtLeast(0f))
    }

    fun setScene(
        fogR: Float,
        fogG: Float,
        fogB: Float,
        fogDensity: Float,
        lightX: Float,
        lightY: Float,
        lightZ: Float,
        camX: Float,
        camY: Float,
        camZ: Float,
        timeSec: Float = 0f,
    ) {
        GLES20.glUniform3f(uFogColor, fogR, fogG, fogB)
        GLES20.glUniform1f(uFogDensity, fogDensity)
        GLES20.glUniform3f(uLightDir, lightX, lightY, lightZ)
        GLES20.glUniform3f(uCamPos, camX, camY, camZ)
        GLES20.glUniform1f(uTime, timeSec)
    }

    private fun compile(type: Int, src: String): Int {
        val shader = GLES20.glCreateShader(type)
        GLES20.glShaderSource(shader, src)
        GLES20.glCompileShader(shader)
        val status = IntArray(1)
        GLES20.glGetShaderiv(shader, GLES20.GL_COMPILE_STATUS, status, 0)
        if (status[0] == 0) {
            Log.e("FragGLShader", "Compile error ($type): ${GLES20.glGetShaderInfoLog(shader)}")
        }
        return shader
    }

    companion object {
        private const val VERTEX_SHADER = """
            uniform mat4 uMvp;
            uniform mat4 uModel;
            attribute vec3 aPos;
            attribute vec3 aNormal;
            attribute vec3 aColor;
            attribute float aEmissive;
            varying vec3 vWorldPos;
            varying vec3 vNormal;
            varying vec3 vColor;
            varying float vEmissive;
            void main() {
                vec4 wp = uModel * vec4(aPos, 1.0);
                vWorldPos = wp.xyz;
                vec3 nRaw = mat3(uModel) * aNormal;
                vNormal = length(nRaw) > 0.0001 ? normalize(nRaw) : vec3(0.0, 1.0, 0.0);
                vColor = aColor;
                vEmissive = aEmissive;
                gl_Position = uMvp * vec4(aPos, 1.0);
            }
        """

        private const val FRAGMENT_SHADER = """
            precision mediump float;
            uniform float uFlash;
            uniform vec3 uTint;
            uniform float uTintStrength;
            uniform float uAlpha;
            uniform vec3 uFogColor;
            uniform float uFogDensity;
            uniform vec3 uLightDir;
            uniform vec3 uCamPos;
            uniform vec3 uRimColor;
            uniform float uRimStrength;
            uniform float uSurfaceMode;
            uniform float uTime;
            uniform float uGloss;
            uniform float uMetallic;
            uniform float uRoughness;
            uniform vec3 uFlashLightPos;
            uniform vec3 uFlashLightColor;
            uniform float uFlashLightIntensity;
            varying vec3 vWorldPos;
            varying vec3 vNormal;
            varying vec3 vColor;
            varying float vEmissive;

            const float PI = 3.14159265;

            float hash21(vec2 p) {
                p = fract(p * vec2(123.34, 456.21));
                p += dot(p, p + 45.32);
                return fract(p.x * p.y);
            }

            float vnoise(vec2 p) {
                vec2 i = floor(p);
                vec2 f = fract(p);
                f = f * f * (3.0 - 2.0 * f);
                float a = hash21(i);
                float b = hash21(i + vec2(1.0, 0.0));
                float c = hash21(i + vec2(0.0, 1.0));
                float d = hash21(i + vec2(1.0, 1.0));
                return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
            }

            float distributionGGX(float ndh, float rough) {
                float a = rough * rough;
                float a2 = a * a;
                float denom = (ndh * ndh * (a2 - 1.0) + 1.0);
                return a2 / max(PI * denom * denom, 0.0001);
            }

            float geometrySchlickGGX(float ndv, float rough) {
                float r = rough + 1.0;
                float k = (r * r) / 8.0;
                return ndv / max(ndv * (1.0 - k) + k, 0.0001);
            }

            vec3 fresnelSchlick(float cosTheta, vec3 F0) {
                return F0 + (1.0 - F0) * pow(clamp(1.0 - cosTheta, 0.0, 1.0), 5.0);
            }

            vec3 acesToneMap(vec3 x) {
                return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
            }

            void main() {
                vec3 sunDir = normalize(uLightDir);

                // Mode 3: Atmospheric Vice City Sunset Sky Dome
                if (uSurfaceMode > 2.5 && uSurfaceMode < 3.5) {
                    vec3 d = normalize(vWorldPos - uCamPos);
                    float h = clamp(d.y, -0.08, 1.0);

                    vec3 colZenith = vec3(0.08, 0.34, 0.72);
                    vec3 colUpper  = vec3(0.22, 0.56, 0.88);
                    vec3 colMid    = vec3(0.96, 0.44, 0.62);
                    vec3 colHoriz  = vec3(1.00, 0.74, 0.40);

                    vec3 sky = mix(colHoriz, colMid, smoothstep(0.0, 0.16, h));
                    sky = mix(sky, colUpper, smoothstep(0.14, 0.38, h));
                    sky = mix(sky, colZenith, smoothstep(0.36, 0.82, h));

                    // Radiant sunlit golden disc + warm tropical Mie glow
                    float sunDot = max(dot(d, sunDir), 0.0001);
                    float sunHalo = pow(sunDot, 9.0) * 0.56 + pow(sunDot, 44.0) * 0.82;
                    float sunDisc = smoothstep(0.9942, 0.9978, sunDot);
                    sky += vec3(1.00, 0.72, 0.36) * sunHalo;
                    sky += vec3(1.00, 0.96, 0.80) * sunDisc * 2.0;

                    // Crisp drifting tropical sunset cloud bands
                    if (h > 0.03) {
                        vec2 cloudUv = d.xz / (h + 0.22) * 1.35 + vec2(uTime * 0.008, uTime * 0.004);
                        float c1 = vnoise(cloudUv * 2.2);
                        float c2 = vnoise(cloudUv * 5.0 + vec2(3.7, -1.9));
                        float cloud = smoothstep(0.48, 0.80, c1 * 0.68 + c2 * 0.32);
                        float cloudMask = smoothstep(0.04, 0.18, h) * (1.0 - smoothstep(0.55, 0.95, h));
                        vec3 cloudDark = vec3(0.42, 0.34, 0.58);
                        vec3 cloudLit = mix(vec3(1.00, 0.58, 0.66), vec3(1.00, 0.88, 0.62), pow(sunDot, 1.8));
                        vec3 cloudCol = mix(cloudDark, cloudLit, 0.52 + pow(sunDot, 1.4) * 0.48);
                        sky = mix(sky, cloudCol, cloud * cloudMask * 0.58);
                    }

                    // Warm ocean-horizon mist below horizon
                    sky = mix(sky, vec3(0.24, 0.38, 0.60), smoothstep(0.01, -0.08, d.y));
                    gl_FragColor = vec4(acesToneMap(sky * 1.12), uAlpha);
                    return;
                }

                vec3 baseCol = mix(vColor, uTint, uTintStrength * (1.0 - vEmissive * 0.35));

                // Mode 4: Crisp Unlit VFX / Ground Shadow / Beams
                if (uSurfaceMode > 3.5) {
                    vec3 fx = mix(baseCol, baseCol * 1.45, vEmissive);
                    fx = mix(fx, vec3(1.0), clamp(uFlash, 0.0, 1.0));
                    gl_FragColor = vec4(acesToneMap(fx), uAlpha);
                    return;
                }

                vec3 n = length(vNormal) > 0.0001 ? normalize(vNormal) : vec3(0.0, 1.0, 0.0);
                vec3 vRaw = uCamPos - vWorldPos;
                vec3 v = length(vRaw) > 0.0001 ? normalize(vRaw) : vec3(0.0, 0.0, 1.0);
                vec3 hRaw = sunDir + v;
                vec3 hVec = length(hRaw) > 0.0001 ? normalize(hRaw) : n;

                float wetMask = 0.0;
                float roughnessBoost = 0.0;

                // Mode 1: High-Detail Wet Asphalt Arena Deck
                if (uSurfaceMode > 0.5 && uSurfaceMode < 1.5 && n.y > 0.7 && vEmissive < 0.2) {
                    vec2 wp = vWorldPos.xz;
                    float grain = vnoise(wp * 4.5) * 0.6 + vnoise(wp * 13.0) * 0.4;
                    float macro = vnoise(wp * 0.16);
                    baseCol *= (0.86 + grain * 0.24) * (0.92 + macro * 0.14);

                    // Subtle wet rain-puddle patches mirroring the sunset & neon skyline
                    float puddle = smoothstep(0.56, 0.74, vnoise(wp * 0.19 + vec2(4.2, -2.7)));
                    wetMask = puddle;
                    baseCol = mix(baseCol, baseCol * 0.58, puddle * 0.55);
                    roughnessBoost = puddle * 0.55;

                    // Crisp micro road-tar shimmer
                    float shimmer = (vnoise(wp * 2.8 + vec2(uTime * 0.25, 0.0)) - 0.5) * 0.04 * puddle;
                    n = normalize(n + vec3(shimmer, 0.0, shimmer));
                    hVec = normalize(sunDir + v);
                }

                // Mode 2: Coastal Concrete / Modern Architecture Paneling
                if (uSurfaceMode > 1.5 && uSurfaceMode < 2.5 && vEmissive < 0.2) {
                    vec2 wallUv = abs(n.y) > 0.7 ? vWorldPos.xz : (abs(n.x) > 0.7 ? vWorldPos.zy : vWorldPos.xy);
                    float grain = vnoise(wallUv * 3.8);
                    float gx = abs(fract(wallUv.x * 0.42) - 0.5);
                    float gy = abs(fract(wallUv.y * 0.42) - 0.5);
                    float seam = smoothstep(0.46, 0.495, max(gx, gy));
                    baseCol *= (0.90 + grain * 0.16) * (1.0 - seam * 0.20);
                }

                // Convert toward linear space for accurate PBR energy conservation
                vec3 albedo = pow(max(baseCol, vec3(0.001)), vec3(1.18));
                float rough = clamp(uRoughness - wetMask * 0.34, 0.08, 0.96);
                float metal = clamp(uMetallic, 0.0, 1.0);
                vec3 F0 = mix(vec3(0.04 + uGloss * 0.03), albedo, metal);

                float ndv = clamp(dot(n, v), 0.001, 0.9999);
                float ndl = max(dot(n, sunDir), 0.0);
                float ndlWrap = clamp((dot(n, sunDir) + 0.16) / 1.16, 0.0, 1.0);
                float ndh = max(dot(n, hVec), 0.001);
                float hdv = clamp(dot(hVec, v), 0.0, 1.0);

                // Cook-Torrance GGX sun key BRDF
                float D = distributionGGX(ndh, rough);
                float G = geometrySchlickGGX(ndv, rough) * geometrySchlickGGX(max(ndl, 0.001), rough);
                vec3 F = fresnelSchlick(hdv, F0);
                vec3 specularKey = (D * G * F) / max(4.0 * ndv * max(ndl, 0.05), 0.001);
                vec3 kD = (vec3(1.0) - F) * (1.0 - metal * 0.78);
                vec3 sunRadiance = vec3(1.00, 0.84, 0.62) * 1.38;
                vec3 directKey = (kD * albedo / PI + specularKey * (0.45 + uGloss * 0.55)) * sunRadiance * ndlWrap * (1.0 - vEmissive * 0.75);

                // Cool opposite skylight fill for crisp three-quarter character modeling
                vec3 fillDir = normalize(vec3(-sunDir.x * 0.82, 0.36, -sunDir.z));
                float fillNdl = max(dot(n, fillDir), 0.0);
                vec3 fillLight = albedo * vec3(0.24, 0.62, 0.96) * (0.44 * fillNdl);

                // Hemisphere IBL ambient + soft ground contact AO
                float hemi = n.y * 0.5 + 0.5;
                vec3 skyBounce = vec3(0.38, 0.48, 0.72);
                vec3 groundBounce = vec3(0.26, 0.16, 0.28);
                float ao = mix(0.62, 1.0, smoothstep(0.0, 0.72, vWorldPos.y));
                vec3 ambient = albedo * mix(groundBounce, skyBounce, hemi) * (0.98 * ao);

                // Specular IBL reflection approximation on armor, weapons & wet asphalt
                vec3 rDir = reflect(-v, n);
                float rH = clamp(rDir.y, 0.0, 1.0);
                vec3 envSky = mix(vec3(1.00, 0.60, 0.40), vec3(0.76, 0.28, 0.58), smoothstep(0.0, 0.26, rH));
                envSky = mix(envSky, vec3(0.16, 0.26, 0.54), smoothstep(0.24, 0.78, rH));
                float rSun = pow(max(dot(rDir, sunDir), 0.0001), mix(8.0, 32.0, 1.0 - rough));
                envSky += vec3(1.0, 0.84, 0.56) * rSun * 0.95;
                vec3 fresEnv = fresnelSchlick(ndv, F0);
                vec3 iblSpec = envSky * fresEnv * ((1.0 - rough) * 0.58 + wetMask * 0.68) * (1.0 - vEmissive * 0.85);

                // Dynamic muzzle-flash point light illuminating weapons, armor, and nearby cover
                vec3 flashLight = vec3(0.0);
                if (uFlashLightIntensity > 0.001) {
                    vec3 flVec = uFlashLightPos - vWorldPos;
                    float flDist2 = dot(flVec, flVec) + 1.2;
                    vec3 flDir = flVec * inversesqrt(flDist2);
                    float flNdl = max(dot(n, flDir), 0.0);
                    float atten = uFlashLightIntensity / flDist2;
                    flashLight = (albedo * 0.85 + fresEnv * 0.65) * uFlashLightColor * (flNdl * atten * 4.5);
                }

                // Grazing Fresnel silhouette rim (premium mobile shooter character pop)
                float fres = pow(max(1.0 - ndv, 0.0001), 3.0);
                vec3 rim = uRimColor * fres * (uRimStrength + wetMask * 0.42) * (1.0 - vEmissive * 0.6);

                vec3 lit = ambient + directKey + fillLight + iblSpec + flashLight + rim;

                // Emissive neon / visor / optic boost
                vec3 emiCol = baseCol * (1.38 + vEmissive * 0.42);
                vec3 col = mix(lit, emiCol, vEmissive);

                // ACES filmic tone mapping & slight gamma polish
                col = acesToneMap(col * 1.08);

                // Damage / hit white flash
                col = mix(col, vec3(1.0, 0.98, 0.95), clamp(uFlash, 0.0, 1.0));

                // Exponential sunset haze distance fog
                float dist = max(length(uCamPos - vWorldPos), 0.0001);
                float fog = 1.0 - exp(-pow(max(dist * uFogDensity, 0.0001), 1.38));
                col = mix(col, uFogColor, clamp(fog, 0.0, 0.84));

                gl_FragColor = vec4(col, uAlpha);
            }
        """
    }
}

/**
 * Cross-section slice for continuous organic anatomical lofting (zero primitive seams!).
 */
data class LoftRing(
    val cx: Float,
    val cy: Float,
    val cz: Float,
    val rx: Float,
    val rz: Float,
    val hex: Long,
    val zBiasFront: Float = 1f,
    val zBiasBack: Float = 1f,
    val squareness: Float = 0f,
    val emissive: Float = 0f,
)

/**
 * Procedural smooth 3D geometry builder.
 */
class GLMeshBuilder {
    private val verts = ArrayList<Float>(8192)
    private val indices = ArrayList<Short>(8192)

    private fun pushVert(
        x: Float, y: Float, z: Float,
        nx: Float, ny: Float, nz: Float,
        r: Float, g: Float, b: Float,
        emissive: Float,
        tx: Float = 0f, ty: Float = 0f, tz: Float = 0f,
        rotX: Float = 0f, rotY: Float = 0f, rotZ: Float = 0f,
    ): Short {
        var px = x; var py = y; var pz = z
        var mx = nx; var my = ny; var mz = nz
        if (rotZ != 0f) {
            val c = cos(rotZ); val s = sin(rotZ)
            val rx = px * c - py * s; val ry = px * s + py * c; px = rx; py = ry
            val rnx = mx * c - my * s; val rny = mx * s + my * c; mx = rnx; my = rny
        }
        if (rotX != 0f) {
            val c = cos(rotX); val s = sin(rotX)
            val ry = py * c - pz * s; val rz = py * s + pz * c; py = ry; pz = rz
            val rny = my * c - mz * s; val rnz = my * s + mz * c; my = rny; mz = rnz
        }
        if (rotY != 0f) {
            val c = cos(rotY); val s = sin(rotY)
            val rx = px * c + pz * s; val rz = -px * s + pz * c; px = rx; pz = rz
            val rnx = mx * c + mz * s; val rnz = -mx * s + mz * c; mx = rnx; mz = rnz
        }
        val idx = (verts.size / 10).toShort()
        verts.add(px + tx); verts.add(py + ty); verts.add(pz + tz)
        verts.add(mx); verts.add(my); verts.add(mz)
        verts.add(r); verts.add(g); verts.add(b)
        verts.add(emissive)
        return idx
    }

    private fun rgb(hex: Long): Triple<Float, Float, Float> {
        val r = ((hex shr 16) and 0xFF) / 255f
        val g = ((hex shr 8) and 0xFF) / 255f
        val b = (hex and 0xFF) / 255f
        return Triple(r, g, b)
    }

    fun vertexCount(): Int = verts.size / 10

    fun addLoftedSurface(
        rings: List<LoftRing>,
        segments: Int = 18,
        closeBottom: Boolean = true,
        closeTop: Boolean = true,
    ) {
        if (rings.size < 2) return
        val m = rings.size
        val cols = segments + 1
        val pos = Array(m) { Array(cols) { FloatArray(3) } }
        val nor = Array(m) { Array(cols) { FloatArray(3) } }

        for (i in 0 until m) {
            val ring = rings[i]
            val pExp = (1f - ring.squareness.coerceIn(0f, 0.7f) * 0.55f)
            for (j in 0..segments) {
                val theta = (j.toFloat() / segments) * (2f * PI.toFloat())
                val ct = cos(theta)
                val st = sin(theta)
                val sx = sign(ct) * abs(ct).pow(pExp)
                val sz = sign(st) * abs(st).pow(pExp)
                val zScale = if (sz >= 0f) ring.zBiasFront else ring.zBiasBack
                pos[i][j][0] = ring.cx + sx * ring.rx
                pos[i][j][1] = ring.cy
                pos[i][j][2] = ring.cz + sz * ring.rz * zScale
            }
        }

        for (i in 0 until m) {
            val iPrev = (i - 1).coerceAtLeast(0)
            val iNext = (i + 1).coerceAtMost(m - 1)
            for (j in 0..segments) {
                val jPrev = if (j == 0) segments - 1 else j - 1
                val jNext = if (j == segments) 1 else j + 1
                val ux = pos[i][jNext][0] - pos[i][jPrev][0]
                val uy = pos[i][jNext][1] - pos[i][jPrev][1]
                val uz = pos[i][jNext][2] - pos[i][jPrev][2]
                val vx = pos[iNext][j][0] - pos[iPrev][j][0]
                val vy = pos[iNext][j][1] - pos[iPrev][j][1]
                val vz = pos[iNext][j][2] - pos[iPrev][j][2]
                var nx = vy * uz - vz * uy
                var ny = vz * ux - vx * uz
                var nz = vx * uy - vy * ux
                val len = sqrt(nx * nx + ny * ny + nz * nz).coerceAtLeast(0.0001f)
                nx /= len; ny /= len; nz /= len
                nor[i][j][0] = nx; nor[i][j][1] = ny; nor[i][j][2] = nz
            }
        }

        val base = verts.size / 10
        for (i in 0 until m) {
            val ring = rings[i]
            val (r, g, b) = rgb(ring.hex)
            for (j in 0..segments) {
                val p = pos[i][j]
                val n = nor[i][j]
                pushVert(p[0], p[1], p[2], n[0], n[1], n[2], r, g, b, ring.emissive)
            }
        }
        for (i in 0 until m - 1) {
            for (j in 0 until segments) {
                val a = (base + i * cols + j).toShort()
                val b1 = (base + i * cols + j + 1).toShort()
                val c = (base + (i + 1) * cols + j + 1).toShort()
                val d = (base + (i + 1) * cols + j).toShort()
                indices.add(a); indices.add(d); indices.add(b1)
                indices.add(b1); indices.add(d); indices.add(c)
            }
        }
        if (closeBottom) {
            val bot = rings.first()
            val (r, g, b) = rgb(bot.hex)
            val centerIdx = pushVert(bot.cx, bot.cy, bot.cz, 0f, -1f, 0f, r, g, b, bot.emissive)
            for (j in 0 until segments) {
                indices.add(centerIdx)
                indices.add((base + j).toShort())
                indices.add((base + j + 1).toShort())
            }
        }
        if (closeTop) {
            val top = rings.last()
            val (r, g, b) = rgb(top.hex)
            val topRow = base + (m - 1) * cols
            val centerIdx = pushVert(top.cx, top.cy, top.cz, 0f, 1f, 0f, r, g, b, top.emissive)
            for (j in 0 until segments) {
                indices.add(centerIdx)
                indices.add((topRow + j + 1).toShort())
                indices.add((topRow + j).toShort())
            }
        }
    }

    fun addEllipsoid(
        cx: Float, cy: Float, cz: Float,
        rx: Float, ry: Float, rz: Float,
        hex: Long,
        stacks: Int = 8,
        slices: Int = 12,
        emissive: Float = 0f,
        rotX: Float = 0f, rotY: Float = 0f, rotZ: Float = 0f,
    ) {
        val (r, g, b) = rgb(hex)
        val base = verts.size / 10
        for (i in 0..stacks) {
            val phi = (i.toFloat() / stacks) * PI.toFloat()
            val sinP = sin(phi)
            val cosP = cos(phi)
            for (j in 0..slices) {
                val theta = (j.toFloat() / slices) * (2f * PI.toFloat())
                val ux = sinP * cos(theta)
                val uy = cosP
                val uz = sinP * sin(theta)
                val gx = ux / rx.coerceAtLeast(0.001f)
                val gy = uy / ry.coerceAtLeast(0.001f)
                val gz = uz / rz.coerceAtLeast(0.001f)
                val gl = sqrt(gx * gx + gy * gy + gz * gz).coerceAtLeast(0.001f)
                pushVert(ux * rx, uy * ry, uz * rz, gx / gl, gy / gl, gz / gl, r, g, b, emissive, cx, cy, cz, rotX, rotY, rotZ)
            }
        }
        val row = slices + 1
        for (i in 0 until stacks) {
            for (j in 0 until slices) {
                val a = (base + i * row + j).toShort()
                val b1 = (base + (i + 1) * row + j).toShort()
                val c = (base + (i + 1) * row + j + 1).toShort()
                val d = (base + i * row + j + 1).toShort()
                indices.add(a); indices.add(d); indices.add(b1)
                indices.add(b1); indices.add(d); indices.add(c)
            }
        }
    }

    /**
     * Inverted sky dome sphere (faces point inward so visible from inside arena/lobby).
     */
    fun addSkyDome(radius: Float, stacks: Int = 12, slices: Int = 24) {
        val base = verts.size / 10
        for (i in 0..stacks) {
            val phi = (i.toFloat() / stacks) * PI.toFloat()
            val sinP = sin(phi)
            val cosP = cos(phi)
            for (j in 0..slices) {
                val theta = (j.toFloat() / slices) * (2f * PI.toFloat())
                val ux = sinP * cos(theta)
                val uy = cosP
                val uz = sinP * sin(theta)
                pushVert(ux * radius, uy * radius, uz * radius, -ux, -uy, -uz, 1f, 1f, 1f, 1f)
            }
        }
        val row = slices + 1
        for (i in 0 until stacks) {
            for (j in 0 until slices) {
                val a = (base + i * row + j).toShort()
                val b1 = (base + (i + 1) * row + j).toShort()
                val c = (base + (i + 1) * row + j + 1).toShort()
                val d = (base + i * row + j + 1).toShort()
                // Inward winding
                indices.add(a); indices.add(b1); indices.add(d)
                indices.add(b1); indices.add(c); indices.add(d)
            }
        }
    }

    fun addTaperedLimb(
        x1: Float, y1: Float, z1: Float,
        x2: Float, y2: Float, z2: Float,
        r1: Float, r2: Float,
        hex: Long,
        segments: Int = 10,
        emissive: Float = 0f,
    ) {
        val dx = x2 - x1; val dy = y2 - y1; val dz = z2 - z1
        val len = sqrt(dx * dx + dy * dy + dz * dz).coerceAtLeast(0.001f)
        val cx = (x1 + x2) * 0.5f; val cy = (y1 + y2) * 0.5f; val cz = (z1 + z2) * 0.5f
        val horiz = sqrt(dx * dx + dz * dz)
        val rotX = atan2(horiz, dy)
        val rotY = atan2(dx, dz)
        addCylinder(cx, cy, cz, r2, r1, len, hex, segments, emissive, rotX = rotX, rotY = rotY)
        addSphere(x1, y1, z1, r1, r1, r1, hex, 4, segments, emissive)
        addSphere(x2, y2, z2, r2, r2, r2, hex, 4, segments, emissive)
    }

    fun addBox(
        cx: Float, cy: Float, cz: Float,
        sx: Float, sy: Float, sz: Float,
        hex: Long,
        emissive: Float = 0f,
        rotX: Float = 0f, rotY: Float = 0f, rotZ: Float = 0f,
    ) {
        val (r, g, b) = rgb(hex)
        val hx = sx * 0.5f; val hy = sy * 0.5f; val hz = sz * 0.5f
        fun quad(
            p0: FloatArray, p1: FloatArray, p2: FloatArray, p3: FloatArray,
            nx: Float, ny: Float, nz: Float,
        ) {
            val i0 = pushVert(p0[0], p0[1], p0[2], nx, ny, nz, r, g, b, emissive, cx, cy, cz, rotX, rotY, rotZ)
            val i1 = pushVert(p1[0], p1[1], p1[2], nx, ny, nz, r, g, b, emissive, cx, cy, cz, rotX, rotY, rotZ)
            val i2 = pushVert(p2[0], p2[1], p2[2], nx, ny, nz, r, g, b, emissive, cx, cy, cz, rotX, rotY, rotZ)
            val i3 = pushVert(p3[0], p3[1], p3[2], nx, ny, nz, r, g, b, emissive, cx, cy, cz, rotX, rotY, rotZ)
            indices.add(i0); indices.add(i1); indices.add(i2)
            indices.add(i0); indices.add(i2); indices.add(i3)
        }
        quad(floatArrayOf(-hx, -hy, hz), floatArrayOf(hx, -hy, hz), floatArrayOf(hx, hy, hz), floatArrayOf(-hx, hy, hz), 0f, 0f, 1f)
        quad(floatArrayOf(hx, -hy, -hz), floatArrayOf(-hx, -hy, -hz), floatArrayOf(-hx, hy, -hz), floatArrayOf(hx, hy, -hz), 0f, 0f, -1f)
        quad(floatArrayOf(hx, -hy, hz), floatArrayOf(hx, -hy, -hz), floatArrayOf(hx, hy, -hz), floatArrayOf(hx, hy, hz), 1f, 0f, 0f)
        quad(floatArrayOf(-hx, -hy, -hz), floatArrayOf(-hx, -hy, hz), floatArrayOf(-hx, hy, hz), floatArrayOf(-hx, hy, -hz), -1f, 0f, 0f)
        quad(floatArrayOf(-hx, hy, hz), floatArrayOf(hx, hy, hz), floatArrayOf(hx, hy, -hz), floatArrayOf(-hx, hy, -hz), 0f, 1f, 0f)
        quad(floatArrayOf(-hx, -hy, -hz), floatArrayOf(hx, -hy, -hz), floatArrayOf(hx, -hy, hz), floatArrayOf(-hx, -hy, hz), 0f, -1f, 0f)
    }

    /**
     * Adds a stylized coastal Vice City palm tree with curved segmented trunk and arched fronds.
     */
    fun addPalmTree(baseX: Float, baseY: Float, baseZ: Float, height: Float = 11f, leanX: Float = 0.9f, leanZ: Float = 0.6f, seed: Int = 0) {
        val segs = 5
        var px = baseX; var py = baseY; var pz = baseZ
        val stepH = height / segs
        for (i in 0 until segs) {
            val t0 = i.toFloat() / segs
            val t1 = (i + 1).toFloat() / segs
            val curve0 = t0 * t0
            val curve1 = t1 * t1
            val nx = baseX + leanX * curve1
            val ny = baseY + stepH * (i + 1)
            val nz = baseZ + leanZ * curve1
            val rBot = 0.42f * (1f - t0 * 0.42f)
            val rTop = 0.42f * (1f - t1 * 0.42f)
            val bark = if (i % 2 == 0) 0x5C4332L else 0x4E3829L
            addCylinder((px + nx) * 0.5f, (py + ny) * 0.5f, (pz + nz) * 0.5f, rTop, rBot, stepH * 1.06f, bark, segments = 6,
                rotX = atan2(nz - pz, ny - py), rotZ = -atan2(nx - px, ny - py))
            px = nx; py = ny; pz = nz
        }
        // Coconuts cluster
        addSphere(px, py - 0.15f, pz, 0.45f, 0.35f, 0.45f, 0x3F2A1DL, stacks = 4, slices = 6)
        // 7 arched palm fronds radiating from crown
        val fronds = 7
        for (f in 0 until fronds) {
            val ang = f * (2f * PI.toFloat() / fronds) + (seed * 0.4f)
            val ca = cos(ang); val sa = sin(ang)
            val leafCol = if (f % 2 == 0) 0x1E6B45L else 0x298752L
            val innerCol = 0x359C5AL
            // Inner rising frond segment
            val l1 = 2.6f
            addBox(px + ca * l1 * 0.5f, py + 0.55f, pz + sa * l1 * 0.5f, l1, 0.08f, 0.92f, innerCol, rotY = -ang, rotZ = 0.28f)
            // Outer drooping frond blade
            val l2 = 2.8f
            addBox(px + ca * (l1 + l2 * 0.40f), py - 0.05f, pz + sa * (l1 + l2 * 0.40f), l2, 0.06f, 0.66f, leafCol, rotY = -ang, rotZ = -0.45f)
            // Tip taper
            val l3 = 1.6f
            addBox(px + ca * (l1 + l2 * 0.85f + l3 * 0.2f), py - 1.25f, pz + sa * (l1 + l2 * 0.85f + l3 * 0.2f), l3, 0.05f, 0.32f, 0x175235L, rotY = -ang, rotZ = -0.88f)
        }
    }

    fun addSphere(
        cx: Float, cy: Float, cz: Float,
        rx: Float, ry: Float = rx, rz: Float = rx,
        hex: Long,
        stacks: Int = 8,
        slices: Int = 12,
        emissive: Float = 0f,
    ) {
        val (r, g, b) = rgb(hex)
        val base = (verts.size / 10)
        for (i in 0..stacks) {
            val v = i.toFloat() / stacks
            val phi = v * PI.toFloat()
            val sinP = sin(phi)
            val cosP = cos(phi)
            for (j in 0..slices) {
                val u = j.toFloat() / slices
                val theta = u * (2f * PI.toFloat())
                val nx = sinP * cos(theta)
                val ny = cosP
                val nz = sinP * sin(theta)
                pushVert(nx * rx, ny * ry, nz * rz, nx, ny, nz, r, g, b, emissive, cx, cy, cz)
            }
        }
        val row = slices + 1
        for (i in 0 until stacks) {
            for (j in 0 until slices) {
                val a = (base + i * row + j).toShort()
                val b1 = (base + (i + 1) * row + j).toShort()
                val c = (base + (i + 1) * row + j + 1).toShort()
                val d = (base + i * row + j + 1).toShort()
                indices.add(a); indices.add(d); indices.add(b1)
                indices.add(b1); indices.add(d); indices.add(c)
            }
        }
    }

    fun addCylinder(
        cx: Float, cy: Float, cz: Float,
        topRadius: Float, bottomRadius: Float,
        height: Float,
        hex: Long,
        segments: Int = 12,
        emissive: Float = 0f,
        rotX: Float = 0f, rotY: Float = 0f, rotZ: Float = 0f,
    ) {
        val (r, g, b) = rgb(hex)
        val hy = height * 0.5f
        val slope = (bottomRadius - topRadius) / height.coerceAtLeast(0.001f)
        val nLen = sqrt(1f + slope * slope)

        val sideBase = verts.size / 10
        for (j in 0..segments) {
            val a = j.toFloat() / segments * (2f * PI.toFloat())
            val ca = cos(a); val sa = sin(a)
            val nx = ca / nLen; val ny = slope / nLen; val nz = sa / nLen
            pushVert(ca * bottomRadius, -hy, sa * bottomRadius, nx, ny, nz, r, g, b, emissive, cx, cy, cz, rotX, rotY, rotZ)
            pushVert(ca * topRadius, hy, sa * topRadius, nx, ny, nz, r, g, b, emissive, cx, cy, cz, rotX, rotY, rotZ)
        }
        for (j in 0 until segments) {
            val i0 = (sideBase + j * 2).toShort()
            val i1 = (sideBase + j * 2 + 1).toShort()
            val i2 = (sideBase + (j + 1) * 2).toShort()
            val i3 = (sideBase + (j + 1) * 2 + 1).toShort()
            indices.add(i0); indices.add(i1); indices.add(i2)
            indices.add(i2); indices.add(i1); indices.add(i3)
        }

        if (topRadius > 0.001f) {
            val tc = pushVert(0f, hy, 0f, 0f, 1f, 0f, r, g, b, emissive, cx, cy, cz, rotX, rotY, rotZ)
            val ring = verts.size / 10
            for (j in 0..segments) {
                val a = j.toFloat() / segments * (2f * PI.toFloat())
                pushVert(cos(a) * topRadius, hy, sin(a) * topRadius, 0f, 1f, 0f, r, g, b, emissive, cx, cy, cz, rotX, rotY, rotZ)
            }
            for (j in 0 until segments) {
                indices.add(tc); indices.add((ring + j + 1).toShort()); indices.add((ring + j).toShort())
            }
        }
        if (bottomRadius > 0.001f) {
            val bc = pushVert(0f, -hy, 0f, 0f, -1f, 0f, r, g, b, emissive, cx, cy, cz, rotX, rotY, rotZ)
            val ring = verts.size / 10
            for (j in 0..segments) {
                val a = j.toFloat() / segments * (2f * PI.toFloat())
                pushVert(cos(a) * bottomRadius, -hy, sin(a) * bottomRadius, 0f, -1f, 0f, r, g, b, emissive, cx, cy, cz, rotX, rotY, rotZ)
            }
            for (j in 0 until segments) {
                indices.add(bc); indices.add((ring + j).toShort()); indices.add((ring + j + 1).toShort())
            }
        }
    }

    fun addCapsule(
        cx: Float, cy: Float, cz: Float,
        radius: Float,
        cylHeight: Float,
        hex: Long,
        segments: Int = 10,
        emissive: Float = 0f,
        rotX: Float = 0f, rotY: Float = 0f, rotZ: Float = 0f,
    ) {
        addCylinder(cx, cy, cz, radius, radius, cylHeight, hex, segments, emissive, rotX, rotY, rotZ)
        val half = cylHeight * 0.5f
        val (upX, upY, upZ) = rotatePoint(0f, half, 0f, rotX, rotY, rotZ)
        addSphere(cx + upX, cy + upY, cz + upZ, radius, radius, radius, hex, 5, segments, emissive)
        addSphere(cx - upX, cy - upY, cz - upZ, radius, radius, radius, hex, 5, segments, emissive)
    }

    fun addTorusRing(
        cx: Float, cy: Float, cz: Float,
        majorR: Float, minorR: Float,
        hex: Long,
        majorSegs: Int = 28,
        minorSegs: Int = 8,
        emissive: Float = 0.85f,
    ) {
        val (r, g, b) = rgb(hex)
        val base = verts.size / 10
        for (i in 0..majorSegs) {
            val u = i.toFloat() / majorSegs * (2f * PI.toFloat())
            val cu = cos(u); val su = sin(u)
            for (j in 0..minorSegs) {
                val v = j.toFloat() / minorSegs * (2f * PI.toFloat())
                val cv = cos(v); val sv = sin(v)
                val x = (majorR + minorR * cv) * cu
                val y = minorR * sv
                val z = (majorR + minorR * cv) * su
                val nx = cv * cu; val ny = sv; val nz = cv * su
                pushVert(x, y, z, nx, ny, nz, r, g, b, emissive, cx, cy, cz)
            }
        }
        val row = minorSegs + 1
        for (i in 0 until majorSegs) {
            for (j in 0 until minorSegs) {
                val a = (base + i * row + j).toShort()
                val b1 = (base + (i + 1) * row + j).toShort()
                val c = (base + (i + 1) * row + j + 1).toShort()
                val d = (base + i * row + j + 1).toShort()
                indices.add(a); indices.add(b1); indices.add(d)
                indices.add(b1); indices.add(c); indices.add(d)
            }
        }
    }

    private fun rotatePoint(x: Float, y: Float, z: Float, rx: Float, ry: Float, rz: Float): Triple<Float, Float, Float> {
        var px = x; var py = y; var pz = z
        if (rz != 0f) { val c = cos(rz); val s = sin(rz); val nx = px * c - py * s; py = px * s + py * c; px = nx }
        if (rx != 0f) { val c = cos(rx); val s = sin(rx); val ny = py * c - pz * s; pz = py * s + pz * c; py = ny }
        if (ry != 0f) { val c = cos(ry); val s = sin(ry); val nx = px * c + pz * s; pz = -px * s + pz * c; px = nx }
        return Triple(px, py, pz)
    }

    fun build(): GLMesh = GLMesh(verts.toFloatArray(), indices.toShortArray())
}

fun matMul(out: FloatArray, a: FloatArray, b: FloatArray) {
    Matrix.multiplyMM(out, 0, a, 0, b, 0)
}
