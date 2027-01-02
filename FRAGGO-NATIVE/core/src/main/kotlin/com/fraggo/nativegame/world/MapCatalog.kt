package com.fraggo.nativegame.world

import com.badlogic.gdx.graphics.Color
import com.badlogic.gdx.math.Vector3
import com.fraggo.nativegame.character.JumpPad

data class MapPropDef(
    val id: String,
    val cx: Float,
    val cy: Float,
    val cz: Float,
    val w: Float,
    val h: Float,
    val d: Float,
    val kind: String = "cover", // cover, deck, pillar, arch_blue, arch_red
)

data class MapDefinition(
    val id: String,
    val name: String,
    val subtitle: String,
    val halfW: Float,
    val halfL: Float,
    val accentColor: Color,
    val props: List<MapPropDef>,
    val jumpPads: List<JumpPad>,
    val blueSpawns: List<Vector3>,
    val redSpawns: List<Vector3>,
)

object MapCatalog {
    val MAPS: List<MapDefinition> = listOf(
        MapDefinition(
            id = "solaris_arena",
            name = "SOLARIS ARENA",
            subtitle = "Balanced 3v3 · Flank Decks & Mid Lanes",
            halfW = 19f,
            halfL = 25f,
            accentColor = Color(0.22f, 0.74f, 0.97f, 1f),
            props = listOf(
                MapPropDef("west-deck", -14.2f, 0.9f, 0f, 5.4f, 1.8f, 12f, "deck"),
                MapPropDef("east-deck", 14.2f, 0.9f, 0f, 5.4f, 1.8f, 12f, "deck"),
                MapPropDef("p-nw", -6.8f, 2.1f, -6.8f, 1.8f, 4.2f, 1.8f, "pillar"),
                MapPropDef("p-ne", 6.8f, 2.1f, -6.8f, 1.8f, 4.2f, 1.8f, "pillar"),
                MapPropDef("p-sw", -6.8f, 2.1f, 6.8f, 1.8f, 4.2f, 1.8f, "pillar"),
                MapPropDef("p-se", 6.8f, 2.1f, 6.8f, 1.8f, 4.2f, 1.8f, "pillar"),
                MapPropDef("b-cov-l", -7.2f, 0.95f, 13.5f, 5.2f, 1.9f, 1.4f, "arch_blue"),
                MapPropDef("b-cov-r", 7.2f, 0.95f, 13.5f, 5.2f, 1.9f, 1.4f, "arch_blue"),
                MapPropDef("r-cov-l", -7.2f, 0.95f, -13.5f, 5.2f, 1.9f, 1.4f, "arch_red"),
                MapPropDef("r-cov-r", 7.2f, 0.95f, -13.5f, 5.2f, 1.9f, 1.4f, "arch_red"),
                MapPropDef("mid-low", 0f, 0.65f, 0f, 4.2f, 1.3f, 2.0f, "cover"),
            ),
            jumpPads = listOf(
                JumpPad(-10.0f, 0f, 2.0f, 13.5f),
                JumpPad(10.0f, 0f, 2.0f, 13.5f),
            ),
            blueSpawns = listOf(Vector3(0f, 0f, 19f), Vector3(-6f, 0f, 19f), Vector3(6f, 0f, 19f)),
            redSpawns = listOf(Vector3(0f, 0f, -19f), Vector3(-6f, 0f, -19f), Vector3(6f, 0f, -19f)),
        ),
        MapDefinition(
            id = "titan_courtyard",
            name = "TITAN COURTYARD",
            subtitle = "Close Quarters · Central Fortress Ring",
            halfW = 17f,
            halfL = 22f,
            accentColor = Color(1.0f, 0.60f, 0.22f, 1f),
            props = listOf(
                MapPropDef("center-fort", 0f, 1.1f, 0f, 6.2f, 2.2f, 6.2f, "deck"),
                MapPropDef("cp-1", -8.5f, 2.0f, -9.5f, 2.2f, 4.0f, 2.2f, "pillar"),
                MapPropDef("cp-2", 8.5f, 2.0f, -9.5f, 2.2f, 4.0f, 2.2f, "pillar"),
                MapPropDef("cp-3", -8.5f, 2.0f, 9.5f, 2.2f, 4.0f, 2.2f, "pillar"),
                MapPropDef("cp-4", 8.5f, 2.0f, 9.5f, 2.2f, 4.0f, 2.2f, "pillar"),
                MapPropDef("b-bar", 0f, 0.9f, 12.2f, 6.4f, 1.8f, 1.3f, "arch_blue"),
                MapPropDef("r-bar", 0f, 0.9f, -12.2f, 6.4f, 1.8f, 1.3f, "arch_red"),
            ),
            jumpPads = listOf(
                JumpPad(-6.0f, 0f, 1.9f, 14.0f),
                JumpPad(6.0f, 0f, 1.9f, 14.0f),
            ),
            blueSpawns = listOf(Vector3(0f, 0f, 17f), Vector3(-7f, 0f, 17f), Vector3(7f, 0f, 17f)),
            redSpawns = listOf(Vector3(0f, 0f, -17f), Vector3(-7f, 0f, -17f), Vector3(7f, 0f, -17f)),
        ),
        MapDefinition(
            id = "sky_citadel",
            name = "SKY CITADEL",
            subtitle = "Long Sightlines · Twin Sniper Towers",
            halfW = 20f,
            halfL = 27f,
            accentColor = Color(0.82f, 0.44f, 1.0f, 1f),
            props = listOf(
                MapPropDef("sky-tower-l", -13.5f, 1.15f, -7f, 5.2f, 2.3f, 7.0f, "deck"),
                MapPropDef("sky-tower-r", 13.5f, 1.15f, 7f, 5.2f, 2.3f, 7.0f, "deck"),
                MapPropDef("ob-n", 0f, 2.5f, -10.5f, 2.2f, 5.0f, 2.2f, "pillar"),
                MapPropDef("ob-s", 0f, 2.5f, 10.5f, 2.2f, 5.0f, 2.2f, "pillar"),
                MapPropDef("lane-l", -6.2f, 0.85f, 0f, 2.0f, 1.7f, 6.2f, "cover"),
                MapPropDef("lane-r", 6.2f, 0.85f, 0f, 2.0f, 1.7f, 6.2f, "cover"),
                MapPropDef("b-flank", -10f, 0.95f, 17f, 5.4f, 1.9f, 1.4f, "arch_blue"),
                MapPropDef("r-flank", 10f, 0.95f, -17f, 5.4f, 1.9f, 1.4f, "arch_red"),
            ),
            jumpPads = listOf(
                JumpPad(-13.5f, 11f, 2.0f, 14.5f),
                JumpPad(13.5f, -11f, 2.0f, 14.5f),
            ),
            blueSpawns = listOf(Vector3(0f, 0f, 21f), Vector3(-7f, 0f, 22f), Vector3(7f, 0f, 22f)),
            redSpawns = listOf(Vector3(0f, 0f, -21f), Vector3(-7f, 0f, -22f), Vector3(7f, 0f, -22f)),
        ),
    )

    fun byId(id: String): MapDefinition = MAPS.firstOrNull { it.id == id } ?: MAPS.first()
}
