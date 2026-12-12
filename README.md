# vanity-clock

A minimal full-screen 24-hour clock for a phone propped up by the mirror.

- Big `HH:MM` (hours above minutes when the phone is upright), Japanese date, a thin seconds line.
- Keeps the screen on with the Screen Wake Lock API; falls back to a silent looping video where that is blocked.
  If neither could start (the fallback may need a tap), tapping anywhere retries.
- Weather strip (upright only): current conditions at the phone's location; today's low/high, rain chance
  and 9–18h forecast for a chosen town. Long-press the strip to pick the town. Location and town are kept
  only in the browser's localStorage, rounded to ~1 km. Weather data by [Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0).
- Gruvbox colours, following the system light/dark setting.

- Installable as an app (web app manifest + service worker): in Firefox or Chrome on Android, use
  *Add to Home screen* / *Install*. It then opens full screen from its own icon and works offline.
- The only external requests go to Open-Meteo. The font (Barlow Condensed, SIL OFL 1.1, see `fonts/OFL.txt`) is bundled.

Static files only: serve the folder with GitHub Pages. After changing any file, bump `VERSION` in `sw.js`.
