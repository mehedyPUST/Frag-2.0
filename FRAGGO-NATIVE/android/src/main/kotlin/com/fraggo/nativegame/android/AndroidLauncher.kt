package com.fraggo.nativegame.android

import android.os.Bundle
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import com.badlogic.gdx.backends.android.AndroidApplication
import com.badlogic.gdx.backends.android.AndroidApplicationConfiguration
import com.fraggo.nativegame.FraggoGame

/**
 * Native Android launcher activity hosting the LibGDX OpenGL ES game surface.
 * Runs in landscape fullscreen immersive mode.
 */
class AndroidLauncher : AndroidApplication() {

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        enableImmersiveFullscreen()

        val config = AndroidApplicationConfiguration().apply {
            useImmersiveMode = true
            useWakelock = true
            useAccelerometer = false
            useCompass = false
            useGyroscope = false
            // Safe baseline for Phase 1 across mid-range devices & emulators.
            // OpenGL ES 3.0 shaders/PBR pipeline evaluation is scheduled for Phase 2.
            useGL30 = false
            numSamples = 2
            r = 8
            g = 8
            b = 8
            a = 8
            depth = 24
            stencil = 0
        }

        initialize(FraggoGame(), config)
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) enableImmersiveFullscreen()
    }

    private fun enableImmersiveFullscreen() {
        WindowCompat.setDecorFitsSystemWindows(window, false)
        WindowCompat.getInsetsController(window, window.decorView).apply {
            systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            hide(WindowInsetsCompat.Type.systemBars())
        }
    }
}
