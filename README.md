# vanity-clock

A minimal full-screen 24-hour clock for a phone propped up by the mirror.

- Big `HH:MM` (hours above minutes when the phone is upright), Japanese date, a thin seconds line.
- Keeps the screen on with the Screen Wake Lock API; falls back to a silent looping video where that is blocked.
  The status in the corner shows `画面ON` (wake lock), `画面ON*` (fallback) or `タップで画面ON` (tap to retry).
- Tap anywhere for full screen.
- Gruvbox colours, following the system light/dark setting.

Static files only: open `index.html`, or serve the folder with GitHub Pages.
