# FRAGGO Android App

The full native Android project is already generated in **`android/`** using **Capacitor 7** with:
- Package ID: **`com.fraggo.arena`**
- Fullscreen immersive mode (`MainActivity.java`) with screen kept awake during matches
- Landscape orientation locked (`android:screenOrientation="sensorLandscape"`)
- Custom launcher icons (`mipmap-*`) and landscape splash screens (`drawable-land-*`)
- Offline-ready bundled web game inside `android/app/src/main/assets/public/`

## Build the `.apk` (GitHub Actions — no Android Studio needed)
1. Push this project to GitHub.
2. Open the **Actions** tab → **Build Android APK** → click **Run workflow**.
3. Download **`FRAGGO-debug-apk`** (`app-debug.apk`) and install it on your Android device.

## Build the `.apk` Locally (Android Studio)
```bash
npm install
npm run build
npx cap sync android
npx cap open android
```
Then choose **Build → Build Bundle(s) / APK(s) → Build APK(s)**.

## Or Install Immediately Without Building
Open the live web app link on Android Chrome or iOS Safari and tap **Install** in the top bar (or **Settings**) to add FRAGGO fullscreen to your home screen.
