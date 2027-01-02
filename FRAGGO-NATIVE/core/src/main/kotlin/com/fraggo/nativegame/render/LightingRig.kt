package com.fraggo.nativegame.render

import com.badlogic.gdx.graphics.Color
import com.badlogic.gdx.graphics.g3d.Environment
import com.badlogic.gdx.graphics.g3d.ModelBatch
import com.badlogic.gdx.graphics.g3d.ModelInstance
import com.badlogic.gdx.graphics.g3d.attributes.ColorAttribute
import com.badlogic.gdx.graphics.g3d.environment.DirectionalLight
import com.badlogic.gdx.graphics.g3d.environment.DirectionalShadowLight
import com.badlogic.gdx.graphics.g3d.utils.DepthShaderProvider
import com.badlogic.gdx.math.Vector3
import com.badlogic.gdx.utils.Disposable

/**
 * Manages the Solaris Arena 3-point lighting, exponential distance fog,
 * and real-time directional shadow map pass.
 *
 * Uses LibGDX's [DirectionalShadowLight] + [DepthShaderProvider] so shadows work
 * cleanly across OpenGL ES 2.0 and 3.0 mobile GPUs with configurable resolution.
 */
@Suppress("DEPRECATION") // DirectionalShadowLight is standard in LibGDX 1.13.1
class LightingRig(initialProfile: RenderQualityProfile) : Disposable {

    val environment = Environment()

    private val shadowBatch = ModelBatch(DepthShaderProvider())
    private val keySunDirection = Vector3(-0.55f, -0.78f, -0.46f).nor()
    private val sunColor = Color(1.0f, 0.94f, 0.84f, 1f)
    private val rimColor = Color(0.32f, 0.68f, 1.0f, 1f)
    private val bounceColor = Color(0.18f, 0.25f, 0.42f, 1f)
    private val fogColor = Color(0.28f, 0.43f, 0.64f, 1f)

    private var shadowLight: DirectionalShadowLight? = null
    private var plainSunLight: DirectionalLight? = null

    var profile: RenderQualityProfile = initialProfile
        private set
    var shadowsEnabled: Boolean = initialProfile.shadowsEnabledDefault
        private set

    init {
        rebuildEnvironment(initialProfile, shadowsEnabled)
    }

    fun setQuality(newProfile: RenderQualityProfile) {
        if (profile == newProfile) return
        profile = newProfile
        rebuildEnvironment(newProfile, shadowsEnabled)
    }

    fun setShadowsEnabled(enabled: Boolean) {
        if (shadowsEnabled == enabled) return
        shadowsEnabled = enabled
        rebuildEnvironment(profile, enabled)
    }

    private fun rebuildEnvironment(targetProfile: RenderQualityProfile, enableShadows: Boolean) {
        shadowLight?.dispose()
        shadowLight = null
        plainSunLight = null

        environment.clear()
        environment.set(ColorAttribute(ColorAttribute.AmbientLight, 0.36f, 0.42f, 0.56f, 1f))

        if (targetProfile.fogEnabled) {
            environment.set(ColorAttribute(ColorAttribute.Fog, fogColor))
        }

        if (enableShadows) {
            val sLight = DirectionalShadowLight(
                targetProfile.shadowMapSize,
                targetProfile.shadowMapSize,
                targetProfile.shadowViewportWidth,
                targetProfile.shadowViewportHeight,
                1f,
                95f,
            ).apply {
                set(sunColor, keySunDirection)
            }
            shadowLight = sLight
            environment.add(sLight)
            environment.shadowMap = sLight
        } else {
            val sun = DirectionalLight().set(sunColor, keySunDirection)
            plainSunLight = sun
            environment.add(sun)
            environment.shadowMap = null
        }

        // Cool cyan-blue rim light to sharpen hero silhouettes against Solaris walls
        environment.add(DirectionalLight().set(rimColor, 0.62f, -0.32f, 0.68f))
        // Subtle warm-blue upward fill/bounce light
        environment.add(DirectionalLight().set(bounceColor, 0.1f, 0.92f, -0.1f))
    }

    /**
     * Renders all shadow-casting instances into the directional shadow map centered on [focusTarget].
     */
    fun renderShadowPass(focusTarget: Vector3, casters: List<ModelInstance>) {
        val activeShadow = shadowLight ?: return
        activeShadow.begin(focusTarget, keySunDirection)
        shadowBatch.begin(activeShadow.camera)
        for (i in casters.indices) {
            shadowBatch.render(casters[i])
        }
        shadowBatch.end()
        activeShadow.end()
    }

    override fun dispose() {
        shadowLight?.dispose()
        shadowLight = null
        shadowBatch.dispose()
    }
}
