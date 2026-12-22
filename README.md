# Samsung Stream Deck — USB PC Control Center

Turn a Samsung Android phone into a wired Stream-Deck-style control panel for
a Windows PC, connected over USB only (no Wi-Fi, no Bluetooth).

```
/samsung-streamdeck
  /desktop   Electron + React + TypeScript app (Windows)   — built, typechecked, runnable
  /android   Kotlin + Jetpack Compose app (Samsung phone)  — written, not gradle-built here
  /shared    Canonical protocol types (reference / renderer use)
```

## How the connection works

1. Phone plugs into the PC with a USB cable, USB debugging on.
2. Desktop app runs `adb forward tcp:5595 tcp:5595` against the attached
   device (`electron/adbBridge.ts`), tunnelling that TCP port over the cable.
3. Desktop app's own WebSocket server listens on `127.0.0.1:5595`
   (`electron/wsServer.ts`).
4. Phone app opens a plain WebSocket to `ws://127.0.0.1:5595` — from its
   point of view that's just localhost; ADB makes it the same socket as the
   PC's. No network, router or pairing involved.
5. Press → `{"type":"press","buttonId":...}` → desktop looks up the button's
   action in SQLite and executes it → sends back an `ack`.

## Desktop app (Windows)

```
cd desktop
npm install
npm run rebuild      # rebuilds better-sqlite3's native binding for Electron's ABI
npm run build        # vite build (renderer) + tsc (main process)
npm start            # launches the built app
```

Requires `adb` (Android Platform Tools) on PATH. Verified in this
environment: `npm install`, the renderer `vite build`, and `tsc --noEmit`
on both the renderer and Electron projects all pass clean. Launching the
actual Electron window and exercising the native SQLite binding was **not**
verified here — there's no Windows/display target in this sandbox.

What's real and working: WebSocket server + protocol, SQLite-backed
profiles/pages/buttons/actions with a seeded default layout, the React
dashboard/editor/profiles UI wired to it over IPC, active-window polling for
auto profile-switching, and action execution for every category in the spec
(volume/mute/screenshot/lock, app launch/close, URLs, keyboard shortcuts,
macros, OBS scene/record/stream/mic via `obs-websocket-js`, media keys,
arbitrary HTTP, and an explicitly-approved PowerShell action).

System-level actions (volume, media keys, lock, screenshot, foreground-app
detection) shell out to PowerShell + Win32 rather than a native key-sim
module like robotjs — those are notoriously fragile to compile against a
given Electron/Node ABI, while PowerShell ships on every Windows box. This
is the trade-off called out in the "Custom actions → PowerShell scripts"
line of the spec, generalized to the built-in actions too.

## Android app (Samsung phone)

Kotlin + Jetpack Compose, Material 3, OkHttp WebSocket client,
kotlinx.serialization for the wire protocol. Source is complete:
`MainActivity.kt`, `ws/StreamDeckClient.kt` (connect/reconnect/backoff),
`ui/DeckScreen.kt` (button grid, page dots, live connection + CPU/RAM
status, haptic press feedback), `model/Models.kt`.

**Not built or run here** — this sandbox has no Android SDK/Gradle/emulator.
To build:

```
cd android
./gradlew assembleDebug   # needs Android Studio / cmdline-tools installed first
```

Known gaps against the full spec, left for a follow-up pass rather than
guessed at: drag-to-reorder and folders on the phone grid (desktop editor
has drag-to-reorder; phone only has long-press stubbed in `DeckButton`),
multi-device support, theme/profile import-export, and a real launcher icon
(a placeholder vector icon is in place so the manifest resolves).

## Protocol

See `shared/types/protocol.ts` for the authoritative TypeScript shape and
`android/.../model/Models.kt` for its Kotlin mirror (desktop's own
`electron/protocolTypes.ts` is a third mirror, kept local so the Electron
main-process TypeScript project doesn't reach outside its own folder). All
three must stay in sync if the wire format changes.
