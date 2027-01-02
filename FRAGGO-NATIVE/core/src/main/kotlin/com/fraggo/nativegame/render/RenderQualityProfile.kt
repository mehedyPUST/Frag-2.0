package com.fraggo.nativegame.render

/**
 * Runtime rendering quality presets tuned for mid-range and flagship Android devices.
 * Phase 7 will expose these in the player settings menu and add dynamic scaling.
 */
enum class RenderQualityProfile(
    val label: String,
    val shadowMapSize: Int,
    val shadowViewportWidth: Float,
    val shadowViewportHeight: Float,
    val fogEnabled: Boolean,
    val shadowsEnabledDefault: Boolean,
    val maxAnisotropy: Int,
) {
    LOW(
        label = "LOW",
        shadowMapSize = 512,
        shadowViewportWidth = 34f,
        shadowViewportHeight = 34f,
        fogEnabled = false,
        shadowsEnabledDefault = false,
        maxAnisotropy = 1,
    ),
    MEDIUM(
        label = "MED",
        shadowMapSize = 1024,
        shadowViewportWidth = 42f,
        shadowViewportHeight = 42f,
        fogEnabled = true,
        shadowsEnabledDefault = true,
        maxAnisotropy = 2,
    ),
    HIGH(
        label = "HIGH",
        shadowMapSize = 2048,
        shadowViewportWidth = 50f,
        shadowViewportHeight = 50f,
        fogEnabled = true,
        shadowsEnabledDefault = true,
        maxAnisotropy = 4,
    );

    fun next(): RenderQualityProfile = entries[(ordinal + 1) % entries.size]
}
