# FRAGGO — Android Arena Hero Shooter

A native **Kotlin + Jetpack Compose** rewrite of the `mehedyPUST/Frag-2.0` arena hero shooter.

## Features
- **10 Playable Heroes**: Longshot, Dr. Crow, Andrometa, Ronin, Ranger, Titan, Vex, Luna, Bolt, and Drake — each with individually cropped portrait/art assets, unique roles, weapons, active skills, ultimates, and unlockable skins.
- **Solaris Arena Lobby**: Live animated 3D-inspired pedestal showcase, 4-hero Battle Deck management, hero upgrades, Shop (free chest, daily crate, card deals, chests, gem-to-coin exchange), Trophy Road, Gifts Hunt, FRAG Pass, Daily Missions, 4 live chest countdown slots, Club chest & leaderboard, Lucky Lottery Wheel, Piggy Gem Bank, Friends, Gift Codes (`FRAGGO`, `FREESKIN`, `SOLARIS`), Profile editing, and Settings.
- **Real-Time Arena Combat**: Custom 60Hz Kotlin simulation engine and GPU-accelerated OpenGL ES 3D arena renderer supporting **Classic 4v4**, **2x Mayhem**, **Practice Range**, and **1v1 Duel (first to 5 KOs)** with instant squad switching, solid cover collision, jump pads, Bunkers & Cores, Drake turrets, Luna healing, optical ADS sniper scope, procedural SFX, tactical radar, killfeed, and scoreboard.
- **Multi-Touch Landscape Controls**: Isolated left analog movement joystick, right drag-to-look pad, press-and-hold `FIRE`, `AIM`, `RLD`, `JMP`, `SKL`, `ULT`, and optional Auto-Fire & 1P/3P camera toggle.
- **Fixes Applied Over Original Repo**:
  - All 10 heroes are selectable and playable in 1v1 Duel Rooms.
  - Individually cropped, clean PNG hero portrait and art drawables plus local bundled TTF fonts (`Barlow Condensed` and `Plus Jakarta Sans`).
  - Smooth horizontal hero picker scroller showing all 10 heroes in landscape.
  - Replaced browser `localStorage` and WebSocket room state with 3-tier durable on-device storage (SQLite with SHA-256 checksums, atomic JSON backup file, and `SharedPreferences`) plus local 1v1 custom room ID/password support and instant AI bot duels.

## Note on Multiplayer
This Android app runs fully offline on-device with no remote WebSocket server required; 1v1 Duel Rooms support creating/joining local rooms with an 8-digit ID & 4-digit password and launching instant 1v1 matches against an AI bot.