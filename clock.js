{
const $ = s => document.querySelector(s);
const pad = n => String(n).padStart(2, '0');
const WEEKDAYS = '日月火水木金土';

/* ---- clock ---- */
function tick() {
  const d = new Date();
  $('#h').textContent = pad(d.getHours());
  $('#m').textContent = pad(d.getMinutes());
  $('#sec i').style.width = d.getSeconds() / 60 * 100 + '%';
  $('#date').textContent = `${d.getMonth() + 1}月${d.getDate()}日（${WEEKDAYS[d.getDay()]}）`;
}
tick();
setInterval(tick, 500);

/* ---- keep the screen on ----
   1. Screen Wake Lock API.
   2. Where it is missing or blocked (e.g. inside a sandboxed iframe), play a tiny
      looping video with a silent audio track; browsers keep the display on while it plays.
      Starting it may need a tap, so any tap retries. */
let lock = null;
let video = null;

async function keepAwake() {
  if (document.visibilityState !== 'visible') return;
  if (lock && !lock.released) return;
  try {
    lock = await navigator.wakeLock.request('screen');
    return;
  } catch {}
  try { await playVideo(); } catch {}
}

async function playVideo() {
  if (!video) video = makeVideo();
  await video.play();
}

function makeVideo() {
  const canvas = Object.assign(document.createElement('canvas'), { width: 8, height: 8 });
  const g = canvas.getContext('2d');
  let flip = false;
  setInterval(() => { g.fillStyle = (flip = !flip) ? '#000' : '#010101'; g.fillRect(0, 0, 8, 8); }, 500);
  const tracks = canvas.captureStream(4).getVideoTracks();
  try {
    const ac = new AudioContext();
    const dest = ac.createMediaStreamDestination();
    const osc = ac.createOscillator();
    const mute = ac.createGain();
    mute.gain.value = 0;
    osc.connect(mute).connect(dest);
    osc.start();
    tracks.push(...dest.stream.getAudioTracks());
  } catch {}
  const v = document.createElement('video');
  v.playsInline = true;
  v.srcObject = new MediaStream(tracks);
  Object.assign(v.style, { position: 'fixed', right: 0, bottom: 0, width: '8px', height: '8px', opacity: .01, pointerEvents: 'none' });
  document.body.append(v);
  return v;
}

document.addEventListener('click', keepAwake);
document.addEventListener('visibilitychange', keepAwake);

keepAwake();

/* ---- back button ----
   In the installed app, Back can lead to an empty page left before the app loaded.
   Keep one extra history entry on top of the clock; Back pops it, and we try to close
   the app, or else stay on the clock. Browsers may ignore entries added before the
   first tap, so the entry is added again after a tap. */
function guardBack() {
  if (!history.state?.guard) history.pushState({ guard: true }, '');
}
addEventListener('popstate', () => {
  window.close();
  guardBack();
});
guardBack();
document.addEventListener('click', guardBack);

/* ---- offline / installable app ---- */
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}
