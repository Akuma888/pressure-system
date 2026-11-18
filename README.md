# Pressure System

An original weather-mischief game for Android phones and tablets. **You are the sky over Bayside**, a tiny Gulf Coast town. You zap, freeze, soak, gust and pollinate the townsfolk for cartoon discomfort. Nobody is ever hurt for long, and nobody dies.

All characters, art, sounds and music are original.

- **Three areas:** Downtown Bayside, Shoreline Park and Seaside Lane.
- **13 weather tools**, including Twister, Mosquitoes, Rainbow and Sunshine.
- **72 Almanac pranks**, plus 13 holiday and seasonal pranks.
- **11 random events**, such as the crab invasion, the UFO and the pirate ship.
- **Live weather:** day, night, rain and wind follow the real weather in Milton, FL.
- **Screen saver:** the town plays itself while the device charges.

See [CHANGELOG.md](CHANGELOG.md) for every version and [PRANK-GUIDE.md](PRANK-GUIDE.md) for every prank and interaction.

## Layout

| Path | What it is |
|---|---|
| `assets/` | The game: `index.html`, `game.js`, `style.css`, music |
| `src/` | Android shell: `MainActivity` (full-screen WebView) and `BaysideDream` (screen saver) |
| `res/` | App icon |
| `tools/build_game.ps1` | Builds, signs and installs the APK over ADB |
| `tools/preview_game.js` | Browser preview on http://localhost:8766 |
| `tools/make_game_music.ps1` | Synthesizes the three chiptunes |
| `tools/make_game_icon.ps1` | Draws the app icon |

## Build

No Android Studio is needed. The build uses a folder holding `tools-android\` (JDK 17, build-tools 34.0.0 and android-34) and `platform-tools\`. By default that's the folder this repository sits in; set `$env:PS_TOOLCHAIN` to use another one.

Signing settings live in `signing.local.ps1`, which is never committed:

```powershell
$KeystorePath = 'C:\path\to\your.keystore'
$KeystorePass = 'your-password'
```

Then build and install:

```powershell
powershell -ExecutionPolicy Bypass -File tools\build_game.ps1 -Device ip:port,ip:port
```

Add `-NoInstall` to only build. The APK lands in `build\` and in Downloads.

## Preview in a browser

```powershell
node tools\preview_game.js
```

Then open http://localhost:8766. Add `?date=2026-12-20` to try a holiday, `?dusk=1` for dusk, `?event=ufo` to start an event, or `?auto=1` for screen saver mode.
