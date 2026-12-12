/* Weather strip under the clock (upright phone only).
   - Now:   current conditions at the phone's location.
   - Today: high/low, highest rain chance and 09–18 forecast for the commute town
            (or the phone's location until a town is set).
   Data: Open-Meteo (https://open-meteo.com), CC BY 4.0, no API key.
   The location and the town are stored only in this browser's localStorage. */
{
const $ = s => document.querySelector(s);
const API = 'https://api.open-meteo.com/v1/forecast';
const GEO = 'https://geocoding-api.open-meteo.com/v1/search';
const HOURS = [9, 12, 15, 18];
const REFRESH = 30 * 60e3;
const STALE = 90 * 60e3;

const store = {
  get(k) { try { return JSON.parse(localStorage.getItem('vc.' + k)); } catch { return null; } },
  set(k, v) { try { v == null ? localStorage.removeItem('vc.' + k) : localStorage.setItem('vc.' + k, JSON.stringify(v)); } catch {} },
};
const round = n => Math.round(n * 100) / 100;          // ~1 km: enough for weather
const deg = t => Math.round(t) + '°';
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

/* ---- icons (WMO weather codes) ---- */
const CLOUD = 'M7 15.5h10a3.5 3.5 0 0 0 .4-7A5.5 5.5 0 0 0 6.7 9.6 3 3 0 0 0 7 15.5z';
const SUN = '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>';
const MOON = '<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5z"/>';
const ICONS = {
  clear: day => day ? SUN : MOON,
  partly: day => (day
    ? '<path d="M9 3v1.5M3 9h1.5M4.8 4.8l1 1M13.2 4.8l-1 1"/><path d="M5.6 11a3.5 3.5 0 0 1 6.3-3.6"/>'
    : '<path d="M12 5.5A4 4 0 0 1 5.5 11 4 4 0 1 0 12 5.5z"/>')
    + '<path d="M9 20h8.5a3.5 3.5 0 0 0 .3-7A5 5 0 0 0 8.4 14.6 2.8 2.8 0 0 0 9 20z"/>',
  cloud: () => `<path d="${CLOUD}" transform="translate(0 2)"/>`,
  fog: () => '<path d="M4 8h16M6 12h12M4 16h16"/>',
  rain: () => `<path d="${CLOUD}" transform="translate(0 -2)"/><path d="M8 17l-1 3M12 17l-1 3M16 17l-1 3"/>`,
  snow: () => `<path d="${CLOUD}" transform="translate(0 -2)"/><path d="M8 18.5h.01M12 20h.01M16 18.5h.01" stroke-width="2.6"/>`,
  storm: () => `<path d="${CLOUD}" transform="translate(0 -2)"/><path d="M12.5 15l-2 3.2h3l-2 3.3"/>`,
};
function kind(code) {
  if (code <= 1) return 'clear';
  if (code === 2) return 'partly';
  if (code === 3) return 'cloud';
  if (code === 45 || code === 48) return 'fog';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (code >= 95) return 'storm';
  return 'rain';                                       // 51–67, 80–82
}
const icon = (code, day = 1) =>
  `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[kind(code)](day)}</svg>`;
const UMBRELLA = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 0 1 18 0zM12 12v6.5a2 2 0 0 1-4 0M12 3v0"/></svg>';

/* ---- data ---- */
async function getJSON(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(r.status);
  return r.json();
}

function here() {
  return new Promise(res => {
    if (!navigator.geolocation) return res(store.get('here'));
    navigator.geolocation.getCurrentPosition(
      p => { const h = { lat: round(p.coords.latitude), lon: round(p.coords.longitude) }; store.set('here', h); res(h); },
      () => res(store.get('here')),
      { maximumAge: REFRESH, timeout: 15e3 },
    );
  });
}

async function refresh() {
  const pos = await here();
  const town = store.get('town') || pos;
  const cache = store.get('wx') || {};
  const jobs = [];
  if (pos) jobs.push(getJSON(`${API}?latitude=${pos.lat}&longitude=${pos.lon}&current=temperature_2m,weather_code,is_day&timezone=auto`)
    .then(d => { cache.now = { t: d.current.temperature_2m, code: d.current.weather_code, day: d.current.is_day, at: Date.now() }; }));
  if (town) jobs.push(getJSON(`${API}?latitude=${town.lat}&longitude=${town.lon}&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&hourly=temperature_2m,weather_code,is_day&timezone=auto&forecast_days=1`)
    .then(d => {
      const hours = HOURS.map(h => {
        const i = d.hourly.time.findIndex(t => +t.slice(11, 13) === h);
        return i < 0 ? null : { h, t: d.hourly.temperature_2m[i], code: d.hourly.weather_code[i], day: d.hourly.is_day[i] };
      }).filter(Boolean);
      cache.day = {
        date: d.daily.time[0], hi: d.daily.temperature_2m_max[0], lo: d.daily.temperature_2m_min[0],
        rain: d.daily.precipitation_probability_max[0], hours, at: Date.now(),
      };
    }));
  await Promise.allSettled(jobs);
  store.set('wx', cache);
  render();
}

/* ---- view ---- */
const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

function render() {
  const { now, day } = store.get('wx') || {};
  const wx = $('#wx');
  const today = day && day.date === todayStr() ? day : null;
  wx.hidden = false;
  if (!now && !today) {
    wx.className = 'empty';
    $('#wx-now').innerHTML = '';
    $('#wx-day').textContent = '長押しで天気設定';      // long-press to set up weather
    $('#wx-hours').innerHTML = '';
    $('#wx-age').textContent = '';
    return;
  }
  const oldest = Math.min(now?.at ?? Infinity, today?.at ?? Infinity);
  const stale = Date.now() - oldest > STALE;
  wx.className = stale ? 'stale' : '';
  $('#wx-now').innerHTML = now ? icon(now.code, now.day) + `<b>${deg(now.t)}</b>` : '';
  $('#wx-day').innerHTML = today
    ? `<span>${deg(today.lo)} / ${deg(today.hi)}</span><span>${UMBRELLA}${today.rain ?? 0}%</span>` : '';
  const h = new Date().getHours();
  $('#wx-hours').innerHTML = today ? today.hours.map(x =>
    `<div class="${x.h + 2 < h ? 'past' : ''}"><small>${x.h}</small>${icon(x.code, x.day)}<span>${deg(x.t)}</span></div>`).join('') : '';
  const t = new Date(oldest);
  $('#wx-age').textContent = stale ? `${t.getHours()}:${String(t.getMinutes()).padStart(2, '0')}時点` : '';
}

/* ---- settings: long-press the strip ---- */
const dlg = $('#set');
function openSettings() {
  const town = store.get('town');
  $('#set-town').textContent = town ? town.name : '未設定（現在地を使用）';   // not set (using current location)
  $('#set-results').innerHTML = '';
  $('#set-q').value = '';
  dlg.showModal();
}
let press;
$('#wx').addEventListener('pointerdown', () => { press = setTimeout(openSettings, 600); });
['pointerup', 'pointerleave', 'pointercancel'].forEach(e => $('#wx').addEventListener(e, () => clearTimeout(press)));
$('#wx').addEventListener('contextmenu', e => { e.preventDefault(); clearTimeout(press); openSettings(); });

let results = [];
$('#set-form').addEventListener('submit', async e => {
  e.preventDefault();
  const q = $('#set-q').value.trim();
  if (!q) return;
  $('#set-results').innerHTML = '<li>…</li>';
  try {
    const d = await getJSON(`${GEO}?name=${encodeURIComponent(q)}&count=6&language=ja&format=json`);
    results = d.results || [];
    $('#set-results').innerHTML = results.length
      ? results.map((r, i) => `<li><button type="button" data-i="${i}">${esc(r.name)}<small>${esc([r.admin1, r.country].filter(Boolean).join('、'))}</small></button></li>`).join('')
      : '<li>見つかりません</li>';                                        // not found
  } catch {
    $('#set-results').innerHTML = '<li>接続できません</li>';               // can't connect
  }
});
$('#set-results').addEventListener('click', e => {
  const b = e.target.closest('button[data-i]');
  if (!b) return;
  const r = results[b.dataset.i];
  store.set('town', { name: r.name, lat: round(r.latitude), lon: round(r.longitude) });
  dlg.close();
  refresh();
});
$('#set-clear').addEventListener('click', () => { store.set('town', null); dlg.close(); refresh(); });
$('#set-close').addEventListener('click', () => dlg.close());
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });

/* ---- schedule ---- */
render();
refresh();
setInterval(refresh, REFRESH);
setInterval(render, 60e3);                              // dim past hours, mark stale data
document.addEventListener('visibilitychange', () => {
  const at = store.get('wx')?.now?.at ?? 0;
  if (document.visibilityState === 'visible' && Date.now() - at > REFRESH) refresh();
});
}
