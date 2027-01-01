package com.example.audio

import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import kotlin.math.PI
import kotlin.math.exp
import kotlin.math.sin
import kotlin.random.Random

/**
 * Lightweight procedural sound effects engine for FRAGGO.
 * Produces crisp arcade shots, sniper cracks, hitmarkers, abilities, KO booms, and UI clicks.
 */
class FraggoAudio {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    @Volatile
    var muted: Boolean = false

    fun playUiClick() = playTone(freqStart = 580f, freqEnd = 820f, durationMs = 55, volume = 0.14f)
    fun playSwitch() = playTone(freqStart = 420f, freqEnd = 740f, durationMs = 95, volume = 0.18f)
    fun playShoot(isSniper: Boolean = false, isHeavy: Boolean = false) {
        if (isSniper) {
            playNoiseAndTone(freqStart = 980f, freqEnd = 160f, durationMs = 135, noiseMix = 0.45f, volume = 0.24f)
        } else if (isHeavy) {
            playNoiseAndTone(freqStart = 240f, freqEnd = 70f, durationMs = 120, noiseMix = 0.5f, volume = 0.25f)
        } else {
            playNoiseAndTone(freqStart = 520f, freqEnd = 150f, durationMs = 68, noiseMix = 0.4f, volume = 0.16f)
        }
    }

    fun playHit(crit: Boolean) = playTone(
        freqStart = if (crit) 1240f else 880f,
        freqEnd = if (crit) 1680f else 620f,
        durationMs = if (crit) 65 else 42,
        volume = if (crit) 0.22f else 0.13f,
    )

    fun playElim() = playTone(freqStart = 320f, freqEnd = 880f, durationMs = 190, volume = 0.25f)
    fun playAbility() = playTone(freqStart = 340f, freqEnd = 1120f, durationMs = 210, volume = 0.22f)
    fun playUltimate() = playTone(freqStart = 220f, freqEnd = 1320f, durationMs = 340, volume = 0.28f)
    fun playExplosion() = playNoiseAndTone(freqStart = 180f, freqEnd = 42f, durationMs = 260, noiseMix = 0.72f, volume = 0.28f)
    fun playJump() = playTone(freqStart = 260f, freqEnd = 620f, durationMs = 100, volume = 0.16f)
    fun playCountdown(go: Boolean) = playTone(
        freqStart = if (go) 880f else 440f,
        freqEnd = if (go) 1320f else 440f,
        durationMs = if (go) 240 else 110,
        volume = 0.22f,
    )

    private fun playTone(freqStart: Float, freqEnd: Float, durationMs: Int, volume: Float) {
        if (muted) return
        playNoiseAndTone(freqStart, freqEnd, durationMs, 0f, volume)
    }

    private fun playNoiseAndTone(
        freqStart: Float,
        freqEnd: Float,
        durationMs: Int,
        noiseMix: Float,
        volume: Float,
    ) {
        if (muted) return
        scope.launch {
            runCatching {
                val sampleRate = 22050
                val samples = (sampleRate * durationMs) / 1000
                val pcm = ShortArray(samples)
                var phase = 0.0
                for (i in 0 until samples) {
                    val t = i.toFloat() / samples
                    val env = exp(-t * 4.5f) * (1f - t * 0.2f)
                    val freq = freqStart + (freqEnd - freqStart) * t
                    phase += 2.0 * PI * freq / sampleRate
                    val tone = sin(phase).toFloat()
                    val noise = (Random.nextFloat() * 2f - 1f)
                    val mixed = tone * (1f - noiseMix) + noise * noiseMix
                    pcm[i] = (mixed * env * volume * Short.MAX_VALUE).toInt()
                        .coerceIn(Short.MIN_VALUE.toInt(), Short.MAX_VALUE.toInt())
                        .toShort()
                }
                val track = AudioTrack.Builder()
                    .setAudioAttributes(
                        AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_GAME)
                            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                            .build()
                    )
                    .setAudioFormat(
                        AudioFormat.Builder()
                            .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
                            .setSampleRate(sampleRate)
                            .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
                            .build()
                    )
                    .setBufferSizeInBytes(pcm.size * 2)
                    .setTransferMode(AudioTrack.MODE_STATIC)
                    .build()
                track.write(pcm, 0, pcm.size)
                track.play()
                Thread.sleep(durationMs.toLong() + 40L)
                track.release()
            }
        }
    }
}
