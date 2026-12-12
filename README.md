# vanity-clock

A minimal full-screen 24-hour clock for a phone propped up by the mirror.

- Big `HH:MM` (hours above minutes when the phone is upright), Japanese date, a thin seconds line.
- Keeps the screen on with the Screen Wake Lock API; falls back to a silent looping video where that is blocked.
  The status in the corner shows `画面ON` (wake lock), `画面ON*` (fallback) or `タップで画面ON` (tap to retry).
- Tap anywhere for full screen.
- Gruvbox colours, following the system light/dark setting.

- Installable as an app (web app manifest + service worker): in Firefox or Chrome on Android, use
  *Add to Home screen* / *Install*. It then opens full screen from its own icon and works offline.
- No external requests: the font (Barlow Condensed, SIL OFL 1.1, see `fonts/OFL.txt`) is bundled.

Static files only: serve the folder with GitHub Pages. After changing any file, bump `VERSION` in `sw.js`.
