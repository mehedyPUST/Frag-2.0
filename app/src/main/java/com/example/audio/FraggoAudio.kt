package com.example.audio

import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import java.util.concurrent.atomic.AtomicInteger
import kotlin.math.PI
import kotlin.math.exp
import kotlin.math.sin
import kotlin.random.Random

/**
 * Rich procedural game audio engine for FRAGGO.
 * Layered sub-bass punch + crack + harmonic chimes with concurrency limiting for zero lag.
 */
class FraggoAudio {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val activeTracks = AtomicInteger(0)
    private val maxConcurrentTracks = 6

    @Volatile
    var muted: Boolean = false

    fun playUiClick() = playLayered(
        freqStart = 640f, freqEnd = 920f, harmonic = 1.5f,
        durationMs = 46, noiseMix = 0.08f, volume = 0.13f, decay = 7.5f,
    )

    fun playSwitch() = playLayered(
        freqStart = 390f, freqEnd = 820f, harmonic = 2.0f,
        durationMs = 95, noiseMix = 0.05f, volume = 0.18f, decay = 5.2f,
    )

    fun playReload() = playLayered(
        freqStart = 280f, freqEnd = 520f, harmonic = 1.8f,
        durationMs = 110, noiseMix = 0.35f, volume = 0.16f, decay = 5.8f,
    )

    fun playShoot(isSniper: Boolean = false, isHeavy: Boolean = false) {
        when {
            isSniper -> playLayered(
                freqStart = 1150f, freqEnd = 110f, harmonic = 0.5f,
                durationMs = 155, noiseMix = 0.52f, volume = 0.25f, decay = 4.2f,
            )
            isHeavy -> playLayered(
                freqStart = 220f, freqEnd = 52f, harmonic = 0.5f,
                durationMs = 130, noiseMix = 0.56f, volume = 0.26f, decay = 4.8f,
            )
            else -> playLayered(
                freqStart = 580f, freqEnd = 125f, harmonic = 0.65f,
                durationMs = 72, noiseMix = 0.44f, volume = 0.17f, decay = 6.2f,
            )
        }
    }

    fun playHit(crit: Boolean) = playLayered(
        freqStart = if (crit) 1380f else 920f,
        freqEnd = if (crit) 1960f else 660f,
        harmonic = if (crit) 1.5f else 1.2f,
        durationMs = if (crit) 78 else 40,
        noiseMix = if (crit) 0.12f else 0.05f,
        volume = if (crit) 0.24f else 0.14f,
        decay = if (crit) 5.5f else 8.0f,
    )

    fun playElim() {
        playLayered(
            freqStart = 320f, freqEnd = 960f, harmonic = 1.5f,
            durationMs = 210, noiseMix = 0.16f, volume = 0.26f, decay = 3.8f,
        )
        playLayered(
            freqStart = 523f, freqEnd = 1046f, harmonic = 1.25f,
            durationMs = 240, noiseMix = 0f, volume = 0.18f, decay = 3.5f, delayMs = 60L,
        )
    }

    fun playAbility() = playLayered(
        freqStart = 320f, freqEnd = 1220f, harmonic = 1.5f,
        durationMs = 210, noiseMix = 0.18f, volume = 0.22f, decay = 3.8f,
    )

    fun playUltimate() {
        playLayered(
            freqStart = 180f, freqEnd = 1380f, harmonic = 1.5f,
            durationMs = 360, noiseMix = 0.22f, volume = 0.28f, decay = 2.8f,
        )
        playLayered(
            freqStart = 440f, freqEnd = 880f, harmonic = 1.25f,
            durationMs = 320, noiseMix = 0f, volume = 0.16f, decay = 3.2f, delayMs = 80L,
        )
    }

    fun playExplosion() = playLayered(
        freqStart = 175f, freqEnd = 36f, harmonic = 0.5f,
        durationMs = 290, noiseMix = 0.76f, volume = 0.29f, decay = 3.4f,
    )

    fun playJump() = playLayered(
        freqStart = 240f, freqEnd = 680f, harmonic = 1.3f,
        durationMs = 105, noiseMix = 0.08f, volume = 0.16f, decay = 5.0f,
    )

    fun playVictory() {
        playLayered(523f, 523f, 1.5f, 150, 0f, 0.2f, 3.8f, 0L)
        playLayered(659f, 659f, 1.5f, 150, 0f, 0.2f, 3.8f, 110L)
        playLayered(784f, 1046f, 1.25f, 340, 0f, 0.24f, 2.6f, 220L)
    }

    fun playDefeat() {
        playLayered(392f, 294f, 0.5f, 220, 0.06f, 0.2f, 3.5f, 0L)
        playLayered(262f, 174f, 0.5f, 380, 0.08f, 0.22f, 2.5f, 180L)
    }

    fun playCountdown(go: Boolean) = playLayered(
        freqStart = if (go) 880f else 440f,
        freqEnd = if (go) 1320f else 440f,
        harmonic = if (go) 1.5f else 1.0f,
        durationMs = if (go) 260 else 110,
        noiseMix = if (go) 0.08f else 0f,
        volume = 0.22f,
        decay = 4.2f,
    )

    private fun playLayered(
        freqStart: Float,
        freqEnd: Float,
        harmonic: Float,
        durationMs: Int,
        noiseMix: Float,
        volume: Float,
        decay: Float,
        delayMs: Long = 0L,
    ) {
        if (muted) return
        if (activeTracks.get() >= maxConcurrentTracks) return
        activeTracks.incrementAndGet()
        scope.launch {
            try {
                if (delayMs > 0L) Thread.sleep(delayMs)
                val sampleRate = 22050
                val samples = (sampleRate * durationMs) / 1000
                val pcm = ShortArray(samples)
                var phase1 = 0.0
                var phase2 = 0.0
                for (i in 0 until samples) {
                    val t = i.toFloat() / samples
                    val attack = (t / 0.04f).coerceIn(0f, 1f)
                    val env = attack * exp(-t * decay)
                    val freq = freqStart + (freqEnd - freqStart) * t
                    phase1 += 2.0 * PI * freq / sampleRate
                    phase2 += 2.0 * PI * (freq * harmonic) / sampleRate
                    val tone = sin(phase1).toFloat() * 0.72f + sin(phase2).toFloat() * 0.28f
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
            } catch (_: Throwable) {
            } finally {
                activeTracks.decrementAndGet()
            }
        }
    }
}

