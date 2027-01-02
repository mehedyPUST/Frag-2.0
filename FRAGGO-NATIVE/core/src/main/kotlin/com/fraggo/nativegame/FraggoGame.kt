package com.fraggo.nativegame

import com.badlogic.gdx.Game
import com.badlogic.gdx.Screen
import com.fraggo.nativegame.match.MatchResultSummary
import com.fraggo.nativegame.render.RenderQualityProfile
import com.fraggo.nativegame.screens.BootLoadingScreen
import com.fraggo.nativegame.screens.LobbyScreen
import com.fraggo.nativegame.screens.MatchLoadingScreen
import com.fraggo.nativegame.screens.MatchResultScreen
import com.fraggo.nativegame.screens.MatchScreen
import ktx.log.info

/**
 * Root LibGDX entry point for FRAGGO-NATIVE (Phases 1–8).
 *
 * Screen flow:
 *   BootLoadingScreen (5s Free Fire-style)
 *     -> LobbyScreen
 *     -> MatchLoadingScreen (5s pre-match prep)
 *     -> MatchScreen (3v3 real-time arena)
 *     -> MatchResultScreen -> Rematch (5s MatchLoadingScreen) or LobbyScreen
 */
class FraggoGame : Game() {

    var qualityProfile: RenderQualityProfile = RenderQualityProfile.MEDIUM

    override fun create() {
        info("FRAGGO") { "FRAGGO-NATIVE initialized (Kotlin + LibGDX/KTX)." }
        replaceWith(BootLoadingScreen(this, durationSec = 5.0f))
    }

    fun openLobby() {
        replaceWith(LobbyScreen(this))
    }

    fun startMatch(heroId: String, mapId: String) {
        replaceWith(MatchLoadingScreen(this, heroId, mapId, durationSec = 5.0f))
    }

    fun enterMatch(heroId: String, mapId: String) {
        replaceWith(MatchScreen(this, heroId, mapId))
    }

    fun openResults(summary: MatchResultSummary, heroId: String, mapId: String) {
        replaceWith(MatchResultScreen(this, summary, heroId, mapId))
    }

    private fun replaceWith(next: Screen) {
        val old = screen
        setScreen(next)
        old?.dispose()
    }

    override fun dispose() {
        screen?.dispose()
        super.dispose()
    }
}
