package com.fraggo.nativegame.combat

import com.badlogic.gdx.Gdx
import com.badlogic.gdx.audio.Sound
import com.badlogic.gdx.utils.Disposable

/**
 * Haptic & SFX feedback controller.
 *
 * Uses safe device haptics immediately on Android. Real `.ogg` / `.wav` SFX clips
 * can be placed under `android/assets/sfx/` and loaded cleanly here without
 * changing any combat or UI callers.
 */
class CombatAudio : Disposable {

    var muted: Boolean = false
    private val loadedSounds = mutableMapOf<String, Sound>()

    fun onShoot(isPlayer: Boolean, isCrit: Boolean = false) {
        if (muted || !isPlayer) return
        Gdx.input.vibrate(if (isCrit) 26 else 12)
        loadedSounds["shoot"]?.play(0.35f)
    }

    fun onHitConfirm(isElim: Boolean) {
        if (muted) return
        if (isElim) Gdx.input.vibrate(42)
        loadedSounds[if (isElim) "elim" else "hit"]?.play(if (isElim) 0.5f else 0.3f)
    }

    fun onAbility() {
        if (muted) return
        Gdx.input.vibrate(28)
        loadedSounds["ability"]?.play(0.45f)
    }

    fun onReload() {
        if (muted) return
        loadedSounds["reload"]?.play(0.35f)
    }

    fun onPlayerHurt() {
        if (muted) return
        Gdx.input.vibrate(22)
    }

    override fun dispose() {
        loadedSounds.values.forEach { it.dispose() }
        loadedSounds.clear()
    }
}
