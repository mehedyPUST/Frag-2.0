# FRAGGO-NATIVE (v1.0.0)

Native **Kotlin + LibGDX/KTX + OpenGL ES** Android 3D hero shooter.
Completely separate from the root `:app` module — zero React, Vite, Three.js, WebView, or Capacitor.

## Screen Flow & Branding Assets
1. **App Launcher Icon** — User-provided sniper emblem (`android/src/main/res/drawable/ic_launcher_fraggo.jpg`) configured as an adaptive icon (`#52E6FF` background, 66dp safe zone foreground) plus square and circular-masked PNG fallbacks across `mdpi`–`xxxhdpi`.
2. **Boot Loading Screen (`BootLoadingScreen`, 5.0s)** — Free Fire-style fullscreen landscape loader with `android/src/main/assets/loading_boot.jpg`, gradient scrim, glowing progress bar (`0% → 100%`), rotating tactical tips, and ready countdown before entering the lobby.
3. **3D Lobby (`LobbyScreen`)** — Rotating illuminated hero pedestal, 6-hero carousel, weapon/ability stats card, 3-map picker, `LOW / MED / HIGH` quality preset toggle, persistent career stats (`fraggo_native_stats` preferences), and `PLAY MATCH`.
4. **Match Preparation Screen (`MatchLoadingScreen`, 5.0s)** — Fullscreen landscape transition shown before every match or rematch with `android/src/main/assets/loading_match.jpg`, selected map/hero summary, 3v3 objective (`First to 15 KOs`), `5..1` countdown badge, and progress bar.
5. **3v3 Match Arena (`MatchScreen`)** — Real-time 3v3 third-person combat with multi-touch-isolated controls, shadow-mapped lighting, skybox, tracers/sparks/shockwaves, live radar mini-map, dynamic crosshair & hit markers, killfeed, HP/ammo HUD, and pause menu (`RESUME`, `RESTART MATCH`, `EXIT TO LOBBY`).
6. **Match Results (`MatchResultScreen`)** — Victory/Defeat summary, K/D, damage, accuracy %, saved career stats, `REMATCH`, and `BACK TO LOBBY`.

## Completed Phases (1–8)
- **Phase 1 — Foundation:** Standalone Gradle multi-module setup (`:core`, `:android`), LibGDX 1.13.1 + LibKTX 1.13.1-rc1, native `.so` extraction (`armeabi-v7a`, `arm64-v8a`, `x86`, `x86_64`), sticky immersive `sensorLandscape` launcher.
- **Phase 2 — 3D Engine & Camera:** Quality presets (`LOW`/`MED`/`HIGH`), procedural tileable textures, GLSL ES 2.0 `SolarisSkybox`, 3-point shadow-mapped `LightingRig` (`DirectionalShadowLight`), spring-damped `ThirdPersonCameraRig` (ADS FOV `60° ↔ 42°`, AABB wall pullback, shake).
- **Phase 3 — Character Controller & Rigs:** 6 heroes (`LONGSHOT`, `ANDROMETA`, `RONIN`, `TITAN`, `LUNA`, `DRAKE`), `CharacterController` (wall sliding, coyote time, standable deck tops, jump pads, dash), articulated multi-joint `HeroRig` behind `CharacterVisual` contract for future glTF/GLB swap.
- **Phase 4 — Weapons, FX & Haptics:** 7 weapons (`rail_sniper`, `plasma_smg`, `burst_rifle`, `blade_wave`, `rotary_cannon`, `med_blaster`, `pulse_pistol`), zero-GC pooled `ParticleFxSystem` (tracers, impact sparks, shockwave rings), `CombatAudio` haptic feedback with pluggable `assets/sfx/` slots.
- **Phase 5 — Lobby & Abilities:** 3D rotating showcase lobby, weapon/ability stats card, all 6 hero abilities (`PIERCING_LOCK`, `BLADE_GALE`, `PHASE_SURGE`, `SHIELD_SLAM`, `HEAL_PULSE`, `OVERCHARGE`).
- **Phase 6 — Maps, AI & Networking Contracts:** 3 maps (`SOLARIS ARENA`, `TITAN COURTYARD`, `SKY CITADEL`), tactical `BotBrain` AI, `MatchSession` 3v3 simulation with headshots/respawns/killfeed/persistence, and `MultiplayerContracts.kt` (`LocalOfflineTransport` ready for future live relay server).
- **Phase 7 — Mobile Controls & Optimization:** Pointer-isolated virtual analog joystick, look/aim drag pad, hold-to-fire, ADS toggle, jump, reload, swap, ability cooldown button, pause overlay, pooled FX, and cached shadow-caster lists.
- **Phase 8 — Packaging (APK & AAB):** Version bumped to `1.0.0` (`versionCode = 2`), verified debug APK and release AAB builds.

## Asset & Testing Transparency
- **Hero models:** Current characters use procedural articulated humanoid rigs (`HeroRig.kt`) with multi-joint animations (`IDLE`, `WALK`, `RUN`, `JUMP`, `FALL`, `SHOOT`, `RELOAD`, `ABILITY`, `DEATH`) and are **not** finished artist-authored PBR glTF/GLB meshes. `CharacterVisual` is designed so real rigged `.glb` models can drop in directly with `gdx-gltf`.
- **SFX audio:** Device vibration/haptics are live; drop real `.ogg`/`.wav` clips into `android/src/main/assets/sfx/` to enable sound playback in `CombatAudio.kt`.
- **Emulator QA:** This cloud build environment has no Android Emulator or ADB, so runtime gameplay testing must be performed locally in Android Studio or on a physical device.

## Verified Build Outputs
```text
FRAGGO-NATIVE/android/build/outputs/apk/debug/android-debug.apk      (5.3 MB)
FRAGGO-NATIVE/android/build/outputs/bundle/release/android-release.aab (3.8 MB)
```

## Dependencies (`gradle/libs.versions.toml`)
| Library | Version | Purpose |
| --- | --- | --- |
| Kotlin | `2.2.10` | Primary language |
| Android Gradle Plugin | `9.1.1` | Android toolchain (built-in Kotlin) |
| LibGDX | `1.13.1` | Cross-platform OpenGL ES 3D framework |
| LibKTX | `1.13.1-rc1` | Kotlin extensions matched to LibGDX 1.13.1 |
| Kotlinx Coroutines | `1.10.1` | Async/networking foundation |
| AndroidX Core KTX | `1.16.0` | Edge-to-edge & `WindowInsetsControllerCompat` |

## Build Commands
Run from inside `FRAGGO-NATIVE/`:
```bash
# Installable Debug APK
./gradlew :android:assembleDebug

# Release App Bundle (AAB) — configure your release signingConfig before Play upload
./gradlew :android:bundleRelease
```

## Launching in Android Studio Emulator
1. Open **Android Studio → File → Open…** and select **`FRAGGO-NATIVE/`**.
2. Wait for Gradle Sync (JDK 21, bytecode target 17, compile/target SDK 36, min SDK 24).
3. Create an **x86_64** phone AVD (API 34–36, **Hardware - GLES 2.0/3.0** graphics).
4. Select the **`android`** run configuration and click **Run ▶**.
5. Verify QA flow:
   - Launcher icon displays the sniper emblem cleanly on square/circle masks.
   - 5s Free Fire-style boot screen loads and enters the 3D lobby automatically.
   - Rotating hero pedestal, hero/map switching, and quality toggle work smoothly.
   - `PLAY MATCH` plays the 5s match-prep screen and launches into the 3v3 arena.
   - Multi-touch test: move joystick + aim drag + hold `FIRE` simultaneously, test `ADS`, `JMP`, `RLD`, `SWP`, `ABTY`, and `PAUSE`.
   - Finish a match (15 KOs or 2:00 timer) and confirm saved career stats persist across restart.
