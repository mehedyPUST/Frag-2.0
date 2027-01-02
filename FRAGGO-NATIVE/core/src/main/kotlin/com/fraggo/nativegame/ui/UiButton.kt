package com.fraggo.nativegame.ui

import com.badlogic.gdx.graphics.Color
import com.badlogic.gdx.math.Rectangle

/**
 * Lightweight LibGDX hit-testable HUD button for native landscape controls.
 */
data class UiButton(
    val id: String,
    val label: () -> String,
    val bounds: Rectangle,
    val accent: Color,
    val fillWhenActive: Boolean = false,
    val isActive: () -> Boolean = { false },
    val isHeld: Boolean = false,
    val onClick: () -> Unit = {},
)
