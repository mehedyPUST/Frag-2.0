package com.fraggo.nativegame.render

import com.badlogic.gdx.graphics.Color
import com.badlogic.gdx.graphics.Pixmap
import com.badlogic.gdx.graphics.Texture
import com.badlogic.gdx.graphics.Texture.TextureFilter
import com.badlogic.gdx.graphics.Texture.TextureWrap
import com.badlogic.gdx.utils.Disposable
import kotlin.math.abs

/**
 * Generates crisp, tileable procedural textures on the CPU during scene setup.
 *
 * Avoids flat untextured surfaces in Phase 2 without bundling unlicensed external
 * assets. Replace or supplement with compressed ETC2/ASTC PBR texture maps
 * alongside rigged glTF models in Phase 3+.
 */
class ProceduralTextureFactory : Disposable {

    private val textures = mutableListOf<Texture>()

    val arenaFloorTexture: Texture by lazy { createArenaTileTexture() }
    val bridgeDeckTexture: Texture by lazy { createBridgeDeckTexture() }
    val coverPanelTexture: Texture by lazy { createCoverPanelTexture() }
    val teamTrimBlueTexture: Texture by lazy { createHazardStripeTexture(Color(0.14f, 0.56f, 0.96f, 1f)) }
    val teamTrimRedTexture: Texture by lazy { createHazardStripeTexture(Color(0.94f, 0.25f, 0.36f, 1f)) }

    private fun createArenaTileTexture(): Texture {
        val size = 256
        val pixmap = Pixmap(size, size, Pixmap.Format.RGBA8888)
        for (y in 0 until size) {
            for (x in 0 until size) {
                val tx = x % 64
                val ty = y % 64
                val border = tx == 0 || ty == 0 || tx == 63 || ty == 63
                val innerBevel = tx == 1 || ty == 1 || tx == 62 || ty == 62
                val microNoise = (((x * 37 + y * 17) xor (x * 13 - y * 29)) and 7) / 255f
                val checker = ((x / 64) + (y / 64)) % 2 == 0

                val baseR = if (checker) 0.12f else 0.105f
                val baseG = if (checker) 0.19f else 0.17f
                val baseB = if (checker) 0.34f else 0.31f

                val (r, g, b) = when {
                    border -> Triple(0.05f, 0.09f, 0.18f)
                    innerBevel -> Triple(baseR + 0.06f, baseG + 0.09f, baseB + 0.14f)
                    else -> Triple(baseR + microNoise, baseG + microNoise, baseB + microNoise * 1.4f)
                }

                // Subtle corner rivet dots
                val cornerDist = minOf(
                    maxOf(abs(tx - 6), abs(ty - 6)),
                    maxOf(abs(tx - 58), abs(ty - 6)),
                    maxOf(abs(tx - 6), abs(ty - 58)),
                    maxOf(abs(tx - 58), abs(ty - 58)),
                )
                if (cornerDist <= 2) {
                    pixmap.setColor(0.28f, 0.50f, 0.78f, 1f)
                } else {
                    pixmap.setColor(r.coerceIn(0f, 1f), g.coerceIn(0f, 1f), b.coerceIn(0f, 1f), 1f)
                }
                pixmap.drawPixel(x, y)
            }
        }
        return finishTexture(pixmap, repeat = true)
    }

    private fun createBridgeDeckTexture(): Texture {
        val size = 128
        val pixmap = Pixmap(size, size, Pixmap.Format.RGBA8888)
        for (y in 0 until size) {
            for (x in 0 until size) {
                val diag = (x + y) % 16
                val groove = x % 32 == 0 || y % 32 == 0
                val tread = diag in 0..2 && (x % 32 in 4..28) && (y % 32 in 4..28)
                val (r, g, b) = when {
                    groove -> Triple(0.07f, 0.12f, 0.22f)
                    tread -> Triple(0.28f, 0.36f, 0.50f)
                    else -> Triple(0.20f, 0.27f, 0.40f)
                }
                pixmap.setColor(r, g, b, 1f)
                pixmap.drawPixel(x, y)
            }
        }
        return finishTexture(pixmap, repeat = true)
    }

    private fun createCoverPanelTexture(): Texture {
        val size = 128
        val pixmap = Pixmap(size, size, Pixmap.Format.RGBA8888)
        for (y in 0 until size) {
            for (x in 0 until size) {
                val edge = x < 4 || x >= size - 4 || y < 4 || y >= size - 4
                val seam = x == size / 2 || y == size / 2
                val band = y in 18..26
                val noise = (((x * 19 + y * 31) xor (x * 7)) and 7) / 340f
                val (r, g, b) = when {
                    edge -> Triple(0.09f, 0.14f, 0.25f)
                    band -> Triple(0.26f, 0.42f, 0.66f)
                    seam -> Triple(0.11f, 0.17f, 0.29f)
                    else -> Triple(0.20f + noise, 0.28f + noise, 0.44f + noise)
                }
                pixmap.setColor(r.coerceIn(0f, 1f), g.coerceIn(0f, 1f), b.coerceIn(0f, 1f), 1f)
                pixmap.drawPixel(x, y)
            }
        }
        return finishTexture(pixmap, repeat = true)
    }

    private fun createHazardStripeTexture(accent: Color): Texture {
        val size = 64
        val pixmap = Pixmap(size, size, Pixmap.Format.RGBA8888)
        for (y in 0 until size) {
            for (x in 0 until size) {
                val stripe = ((x + y) / 10) % 2 == 0
                if (stripe) {
                    pixmap.setColor(accent)
                } else {
                    pixmap.setColor(0.08f, 0.12f, 0.22f, 1f)
                }
                pixmap.drawPixel(x, y)
            }
        }
        return finishTexture(pixmap, repeat = true)
    }

    private fun finishTexture(pixmap: Pixmap, repeat: Boolean): Texture {
        val tex = Texture(pixmap, true)
        pixmap.dispose()
        tex.setFilter(TextureFilter.MipMapLinearLinear, TextureFilter.Linear)
        val wrap = if (repeat) TextureWrap.Repeat else TextureWrap.ClampToEdge
        tex.setWrap(wrap, wrap)
        textures += tex
        return tex
    }

    override fun dispose() {
        textures.forEach { it.dispose() }
        textures.clear()
    }
}
