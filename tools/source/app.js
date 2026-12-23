// ============================================================
// APP
// ============================================================
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const slug = s => String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ── kinds of animal ─────────────────────────────────────────────────
const TYPES = {
  dino: ['🦖', 'Dinosaurs'], bird: ['🐦', 'Birds'], ptero: ['🪶', 'Pterosaurs'], marine: ['🌊', 'Sea reptiles'],
  croc: ['🐊', 'Crocodile line'], reptile: ['🦎', 'Reptiles'], synapsid: ['🦴', 'Proto-mammals'], mammal: ['🐘', 'Mammals'],
  hominin: ['🧍', 'Human family'], amphib: ['🐸', 'Amphibians'], fish: ['🐟', 'Fishes'], invert: ['🦐', 'Invertebrates'],
  plant: ['🌿', 'Plants & fungi'], micro: ['🦠', 'Microbes'],
};
const TYPE_ORDER = Object.keys(TYPES);
const DIET = { unknown: '❔ How it fed is unknown', sun: '☀️ Makes its own food from sunlight', absorb: '🍄 Breaks down dead matter', herb: '🌿 Plant-eater', carn: '🥩 Meat-eater', omni: '🍖 Eats both', pred: '⚡ Predator', filter: '💧 Filter feeder' };

// ── index every animal ──────────────────────────────────────────────
const ALL = [], BY_KEY = {};
PERIODS.forEach(p => p.creatures.forEach(c => { c.key = slug(c.name); c.home = p; ALL.push(c); }));
HOMININS.forEach(h => {
  ALL.push({ key: h.id, name: h.name, nick: h.nick, emoji: h.emoji, diet: h.diet, size: h.height, habitat: h.habitat, lived: h.lived,
    fact: h.fact, know: h.know, t: h.t, g: 'hominin', c: HOMININ_LINEAGE[h.group], sites: h.sites, hom: h });
});
ALL.forEach(c => {
  BY_KEY[c.key] = c; c.path = c.c.split(' › ');
  // largest length mentioned in the size text, in metres — good enough to sort by
  let best = NaN; const re = /(\d+(?:\.\d+)?)\s*(?:[–-]\s*(\d+(?:\.\d+)?)\s*)?(mm|cm|meters?|metres?|m)\b/gi; let m;
  while ((m = re.exec(c.size || ''))) { const v = Math.max(+m[1], +(m[2] || 0)) * (/^mm/i.test(m[3]) ? 0.001 : /^cm/i.test(m[3]) ? 0.01 : 1); if (!(v <= best)) best = v; }
  c.len = best;
  c.search = (c.name + ' ' + (c.nick || '') + ' ' + c.c + ' ' + (c.means || '')).toLowerCase();
});
const sitesOf = c => c._s || (c._s = (c.sites || []).map(([la, lo, label, age]) => ({ at: WorldMap.attach(la, lo, c.t[0]), label, age })));
// a site that carries the age of its own rocks stands for the animal only within that age; one with none, for its whole life
const stands = (age, t = S.t) => !age || (t <= age[0] && t >= age[1]), sitesNow = c => sitesOf(c).filter(s => stands(s.age));

// ── time ────────────────────────────────────────────────────────────
const T_MAX = 4567, MIN_SPAN = 0.006;
// recorded history: the last few thousand years are shown in calendar years
const NOW_YEAR = 2025, HIST_T = 0.0056;
const yearAt = t => NOW_YEAR - t * 1e6, tOfYear = y => Math.max(0, (NOW_YEAR - y) / 1e6);
const fmtYear = y => { y = Math.round(y); return y < 0 ? -y + ' BCE' : y === 0 ? '1 BCE' : y + ' CE'; };   // -250 is 250 BCE
const calYear = (t, step = 1) => fmtYear(Math.round(yearAt(t) / step) * step);
// The "storybook" scale used when the whole of time is in view: recent time
// is stretched, or the last few million years would be one pixel wide.
const STORY = [[0, 4567], [25, 1800], [45, 1000], [62, 720], [95, 539], [247, 359], [373, 252], [666, 66], [820, 7], [940, 0.3], [985, 0.0117], [1000, 0]];
function storyTime(u) {
  u = clamp(u, 0, 1000);
  for (let i = 0; i < STORY.length - 1; i++) { const [u0, t0] = STORY[i], [u1, t1] = STORY[i + 1]; if (u <= u1) return t0 + (u - u0) / (u1 - u0) * (t1 - t0); }
  return 0;
}
function storyPos(t) {
  t = clamp(t, 0, T_MAX);
  for (let i = 0; i < STORY.length - 1; i++) { const [u0, t0] = STORY[i], [u1, t1] = STORY[i + 1]; if (t >= t1) return u0 + (t0 - t) / (t0 - t1) * (u1 - u0); }
  return 1000;
}
const tidy = t => { if (t <= 0) return 0; const m = Math.pow(10, 3 - Math.floor(Math.log10(t))); return Math.round(t * m) / m; };

const S = { t: 150, view: 'list', weird: false, period: null, chapter: null, ambient: null, tab: 'life', sel: null, scope: 'now', type: 'all', branch: 'all', sort: 'known', q: '', win: [T_MAX, 0], playing: false };
const isFull = () => S.win[0] >= T_MAX - 1e-6 && S.win[1] <= 1e-9;
const span = () => S.win[0] - S.win[1];
// position (0..1) across the detail timeline ⇄ time. Linear once zoomed in.
const posOf = t => isFull() ? storyPos(t) / 1000 : clamp((S.win[0] - t) / span(), 0, 1);
const timeAt = x => { x = clamp(x, 0, 1); return isFull() ? storyTime(x * 1000) : S.win[0] - x * span(); };

function getPeriod(t) {
  for (const p of PERIODS) if (t <= p.start && (t > p.end || p.end === 0)) return p;   // a boundary belongs to the younger period, as in the epoch rows
  return t > PERIODS[0].start ? PERIODS[0] : PERIODS[PERIODS.length - 1];
}
// the Age of Mammals is told epoch by epoch (data_mammals.js): the chapter, if any, at a moment
const getChapter = t => CHAPTERS.find(c => t <= c.start && t > c.end) || null;
function divAt(t, rank) { for (const d of DIVS) if (d[3] === rank && t <= d[1] && t > d[2]) return d[0]; return ''; }
const years = n => n.toLocaleString('en-US');
function fmtAgo(t) {
  if (t < 0.00002) return 'Today';
  const sp = span();
  if (t < HIST_T && sp <= 0.03) return calYear(t, sp > 0.004 ? 10 : sp > 0.0015 ? 5 : 1);
  if (t < 0.02) return years(Math.round(t * 1e6 / 100) * 100) + ' years ago';
  if (t < 1) return years(sp < 0.3 ? Math.round(t * 1e4) * 100 : Math.round(t * 1000) * 1000) + ' years ago';
  if (t < 10) return (sp < 3 ? t.toFixed(2) : t.toFixed(1)) + ' MYA';
  return (sp < 40 ? t.toFixed(1) : String(Math.round(t))) + ' MYA';
}
const fmtBound = t => t === 0 ? 'today' : t < 0.1 ? years(Math.round(t * 1e6)) + ' years ago' : t < 10 ? t + ' million' : String(t);
// a time written out in full: "2.58 million years ago", "11,700 years ago", "today"
const fmtLong = t => t <= 1e-9 ? 'today' : t < 1 ? years(Math.round(t * 1e6 / 100) * 100) + ' years ago' : tidy(t) + ' million years ago';
function fmtTick(t, step) {
  if (t <= 1e-9) return 'today';
  if (t < 0.012 && step < 0.001) return calYear(t, step >= 0.0005 ? 100 : step >= 0.00005 ? 10 : 1);
  if (step >= 1) return Math.round(t) + ' M';
  if (step >= 0.1) return (Math.round(t * 10) / 10) + ' M';
  if (t >= 1) return (Math.round(t * 100) / 100) + ' M';
  const k = t * 1000; return (step >= 0.001 ? Math.round(k) : Math.round(k * 10) / 10) + 'k';
}
// how much time a few pixels of timeline cover here — the slack allowed when asking "was it alive now?"
function slack(t) {
  const w = $('rowPeriods').clientWidth || 800, x = posOf(t);
  return Math.max(Math.abs(timeAt(Math.min(1, x + 2 / w)) - timeAt(Math.max(0, x - 2 / w))) / 2, t * 0.0015);
}
const alive = (c, t, pad = slack(t)) => t <= c.t[0] + pad && t >= c.t[1] - pad;
const inPeriod = (c, p) => c.home === p || (!c.home && c.t[0] > p.end && c.t[1] < p.start);

// ── the clock: everything that follows the time cursor ─────────────
let lastAliveKey = '', panelTimer = 0, hashTimer = 0, tween = 0, lastSub = '';
function setTime(t, o = {}) {
  if (tween && !o.tween) cancelTween();   // a new choice of time stops a glide still on its way (else the glide pulls the clock back)
  t = clamp(tidy(t), 0, T_MAX); S.t = t;
  WorldMap.setTime(t);
  const p = getPeriod(t), ch = getChapter(t), changed = p !== S.period || ch !== S.chapter;
  if (changed) { S.period = p; S.chapter = ch; renderPeriod(); }
  updateClock(o.fromSlider);
  const now = ALL.filter(c => alive(c, t));
  const key = now.map(c => c.key).join('|');
  if (key !== lastAliveKey || changed) {
    lastAliveKey = key;
    if (S.sel && BY_KEY[S.sel] && !tween && !now.includes(BY_KEY[S.sel])) { S.sel = null; WorldMap.select(null); }
    updateMarkers(now);
    schedulePanel(o.fast ? 140 : 0);
  }
  if (S.pin) updatePinCard();
  updateYou();
  if (S.tab === 'humans') {
    updateHumansCursor();
    const vk = svKey(); if (vk !== lastSvKey) { lastSvKey = vk; const el = $('hfSurv'); if (el) el.innerHTML = survHTML(); }
    const ck = histKey() + '#' + CULTURES.filter(c => culActive(c)).map(c => c.id).join('|') + '#' + DROWNED.filter(d => drwShown(d)).map(d => d.id + (drwWet(d) ? 'w' : 'd')).join('|');
    if (ck !== lastCulKey) { lastCulKey = ck; updatePlaces(); document.querySelectorAll('.cul-item').forEach(el => el.classList.toggle('now', ck.split('|').includes(el.dataset.cul))); histMark(); }
  }
  clearTimeout(hashTimer); hashTimer = setTimeout(writeHash, 350);
}
// ── sounds of the time: made in the browser, and only what there is evidence for ──
// Wind and sea always (louder wind in a colder world; only wind in a Snowball Earth). Insect song from
// 165 Ma: a ~6.4 kHz pure note in short pulses, as rebuilt for Archaboilus musicus (Gu et al. 2012).
// Bird calls from 67 Ma: Vegavis has the oldest fossil syrinx (Clarke et al. 2016). Off by default;
// the noise comes from a fixed seed, so the soundscape is the same every time.
const SoundOfTime = (() => {
  let an = null, ac = null, on = false, master = null, surfG = null, windG = null, windF = null, beat = 0, n = 0, lastKey = '';
  const snowball = t => (t <= 716 && t >= 661) || (t <= 649 && t >= 636);
  function layers(t) {
    const T = globalTemp(t), cold = T == null ? 0.3 : clamp((18 - T) / 12, 0, 1);
    return { surf: snowball(t) ? 0 : 1, wind: snowball(t) ? 1 : 0.25 + 0.55 * cold, insects: t <= 165, birds: t <= 67 };
  }
  function noise(len) {                                   // a fixed-seed noise buffer (mulberry32)
    const b = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate), d = b.getChannelData(0); let s = 0x9e3779b9;
    for (let i = 0; i < d.length; i++) { s |= 0; s = s + 0x6D2B79F5 | 0; let x = Math.imul(s ^ s >>> 15, 1 | s); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; d[i] = ((x ^ x >>> 14) >>> 0) / 2147483648 - 1; }
    return b;
  }
  function start() {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = 1.0; master.connect(ac.destination);
    an = ac.createAnalyser(); an.fftSize = 2048; master.connect(an);
    const buf = noise(4);
    const src = () => { const s = ac.createBufferSource(); s.buffer = buf; s.loop = true; s.start(); return s; };
    // the sea: low noise rising and falling like waves on a shore
    const sf = ac.createBiquadFilter(); sf.type = 'lowpass'; sf.frequency.value = 520; surfG = ac.createGain(); surfG.gain.value = 0;
    const sw = ac.createGain(); sw.gain.value = 0.5; const lfo = ac.createOscillator(); lfo.frequency.value = 0.11; const lg = ac.createGain(); lg.gain.value = 0.42; lfo.connect(lg).connect(sw.gain); lfo.start();
    src().connect(sf).connect(sw).connect(surfG).connect(master);
    // the wind: a band of noise whose pitch wanders slowly
    windF = ac.createBiquadFilter(); windF.type = 'bandpass'; windF.frequency.value = 520; windF.Q.value = 0.9; windG = ac.createGain(); windG.gain.value = 0;
    const wl = ac.createOscillator(); wl.frequency.value = 0.07; const wlg = ac.createGain(); wlg.gain.value = 260; wl.connect(wlg).connect(windF.frequency); wl.start();
    src().connect(windF).connect(windG).connect(master);
    beat = setInterval(tick, 400);
  }
  function blip(f0, f1, at, dur, vol) {                   // one short note, gliding from f0 to f1
    const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine';
    o.frequency.setValueAtTime(f0, at); o.frequency.linearRampToValueAtTime(f1, at + dur);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + Math.min(0.005, dur / 4)); g.gain.linearRampToValueAtTime(0, at + dur);
    o.connect(g).connect(master); o.start(at); o.stop(at + dur + 0.02);
  }
  function tick() {                                       // insect pulses and bird calls on a fixed rhythm
    if (!on || !ac) return; n++;
    const L = layers(S.t), now = ac.currentTime + 0.05;
    if (L.insects && n % 3 === 0) for (let k = 0; k < 3; k++) blip(6400, 6400, now + k * 0.06, 0.016, 0.035);   // the katydid: a pure ~6.4 kHz note, 16 ms pulses
    if (L.birds && n % 11 === 4) { const m = 2 + (n % 3); for (let k = 0; k < m; k++) blip(2600 + (n * 37 % 500), 4100 + (n * 53 % 700), now + k * 0.13, 0.09, 0.05); }
  }
  function update() {
    if (!on || !ac) return;
    const L = layers(S.t), at = ac.currentTime;
    surfG.gain.setTargetAtTime(0.5 * L.surf, at, 0.6); windG.gain.setTargetAtTime(0.55 * L.wind, at, 0.6);
    const key = [L.surf, L.insects, L.birds].join();
    if (key !== lastKey) { lastKey = key; $('soundBtn').title = describe(L); }
  }
  function describe(L) {
    return L.surf ? ('Wind and waves' + (L.insects ? ', insect song' : '') + (L.birds ? ' and bird calls' : '') + '.' + (!L.insects ? ' No animal song is known from this far back — the oldest rebuilt is a katydid’s, 165 million years ago.' : '')) : 'Only wind, over a frozen world.';
  }
  return {
    toggle() {
      on = !on; $('soundBtn').setAttribute('aria-pressed', String(on)); $('soundBtn').textContent = on ? '🔊 Sound' : '🔈 Sound';
      if (on) { if (!ac) start(); else ac.resume(); lastKey = ''; update(); showFact('🔊', esc(describe(layers(S.t))) + ' <small>Made in your browser; only sounds there is evidence for. See “How this map is made”.</small>', 5000); }
      else if (ac) ac.suspend();
    },
    update, layers, get on() { return on; }, get running() { return !!ac && ac.state; },
    _level() { if (!an) return null; const d = new Float32Array(an.fftSize); an.getFloatTimeDomainData(d); let r = 0, pk = 0; for (const v of d) { r += v * v; pk = Math.max(pk, Math.abs(v)); } return { rms: +Math.sqrt(r / d.length).toFixed(4), peak: +pk.toFixed(3) }; },
  };
})();

// Before the oldest plate map, the map says so on its face (WorldMap draws the banner over the sea)
let lastBanner = '';
function bannerFor(t) {
  if (t <= WorldMap.MAXT) return null;
  return t > 4430 ? ['No map exists this far back', 'The young Earth’s surface may have been molten · liquid water by 4.4 billion years ago']
    : ['Nobody knows where the land was', 'The oldest map of the continents begins 1.8 billion years ago'];
}
// the map's key line, by era — and for the great cities while they are on the map
function mapKey(t, sea) {
  const cities = S.tab === 'humans' && histOn('cty') && t <= 0.0058 && typeof CITIES_PAST !== 'undefined';
  $('mnLong').textContent = cities ? '◉ a city of a million people or more · ● a quarter million or more · • fewer (old counts, many rough) · tap for how this map is made'
    : sea ? 'Pale blue: shallow sea · ripples: land the sea covered at times · shells: sea creatures’ fossils show it' + (t < 405 ? ' · dotted: today’s coast' : '') + ' · tap for how this map is made' : t >= 0.015 && t <= 0.026 ? 'Colours: what grew at the peak of the last ice age, from a preliminary reconstruction · tap for how this map is made' : t >= 0.0052 && t <= 0.0122 ? 'Green over the Sahara: grassland and savanna of the wet millennia, as reconstructed for 6,000 years ago · tap for how this map is made' : t <= 0.006 ? 'Tufts: marshes and deltas · stippled, in a dashed shore: salt pans · tap for how this map is made' : 'Continents move with their plates · tap for how this map is made';
}
function updateClock(fromSlider) {
  SoundOfTime.update(); ambientFx();
  { const bn = bannerFor(S.t), k = bn ? bn.join('|') : ''; if (k !== lastBanner) { lastBanner = k; WorldMap.setLayers({ banner: bn }); } }
  const t = S.t, p = S.period;
  $('myaDisplay').textContent = fmtAgo(t);
  { const c = plateCredit(t); if (c !== lastCredit) { lastCredit = c; $('plateCredit').textContent = c; $('ctCredit').textContent = c; plateScale(); } }
  const sl = WorldMap.seaLevel(t);
  $('ctDate').textContent = fmtAgo(t).toUpperCase() + (sl <= -10 ? ' · SEA ' + sl + ' M' : sl >= 4 ? ' · SEA +' + sl + ' M' : '');
  const T = globalTemp(t), dT = T == null ? 0 : T - TEMP_TODAY;
  $('ctTemp').textContent = T == null ? '' : '🌡 about ' + Math.round(T) + ' °C · ' + (Math.abs(dT) < 0.75 ? 'much like today' : Math.round(Math.abs(dT)) + '° ' + (dT > 0 ? 'warmer' : 'colder') + ' than today');
  $('ctMini').textContent = T == null ? '' : ' · ' + Math.round(T) + ' °C';
  const sea = WorldMap.seaShare(t);
  $('ctSea').textContent = sea ? '🌊 sea over ' + Math.round(sea.pct) + '% of the continents · today ' + Math.round(sea.today) + '%' : '';
  $('ctSea').title = sea ? 'How much of the continents (with their drowned edges, down to about 1,400 m) lay under the sea around ' + sea.map + ' million years ago, on the elevation maps of Scotese and Wright (2018); ' + Math.round(sea.high) + '% when the sea rose highest (Kocsis and Scotese, 2021)' : '';
  mapKey(t, sea);
  if (S.tab === 'geo') seasMark();
  $('ctDate').title = sl <= -10 ? 'Sea level about ' + (-sl) + ' m lower than today — the paler land around today’s coasts was dry ground' : '';
  if (!fromSlider) $('timeSlider').value = Math.round(posOf(t) * 10000);
  $('timeSlider').setAttribute('aria-valuetext', p.name + ', ' + fmtAgo(t));
  $('ovCursor').style.left = storyPos(t) / 10 + '%';
  const ep = divAt(t, 1), ag = divAt(t, 2), sub = p.id + '|' + ep + '|' + ag;
  if (sub !== lastSub) {
    lastSub = sub;
    $('periodEraLabel').innerHTML = esc(p.era) + (ep ? ' · <b>' + esc(ep) + '</b>' : '') + (ag ? ' · ' + esc(ag) : '');
    document.querySelectorAll('#tlDetail .tb').forEach(el => el.classList.toggle('cur', t <= +el.dataset.s && t > +el.dataset.e - 1e-9));
  }
}
// ── the plate (Release 14.1): the atlas as a bound book of plates, one for each period, with the Age of Mammals one plate an
//    epoch (its chapters), numbered from the birth of the Earth; the engraver’s line names whose evidence drew the plate now ──
const PLATES = PERIODS.flatMap(p => { const chs = CHAPTERS.filter(c => c.start <= p.start && c.end >= p.end); return chs.length ? chs.map(c => c.id) : [p.id]; });
const plateOf = (p, ch) => PLATES.indexOf(ch && PLATES.includes(ch.id) ? ch.id : p.id) + 1;
function roman(n) { let r = ''; for (const [v, d] of [[100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]) while (n >= v) { r += d; n -= v; } return r; }
function plateCredit(t) {
  if (t > WorldMap.MAXT) return '';
  if (t > 1000) return 'Plates after Cao et al. 2024';
  if (t > 540) return 'Plates and coasts after Merdith et al. 2021';
  if (t > 3.6) return 'Coasts after Scotese & Wright 2018 · plates after Merdith et al. 2021';
  const sea = t <= 0.03 ? 'Lambeck et al. 2014' : t <= 0.798 ? 'Spratt & Lisiecki 2016' : 'Berends et al. 2021';
  return 'Sea level after ' + sea + ' · ice after ' + (t <= 0.08 ? 'Gowan et al. 2021' : 'Batchelor et al. 2019');
}
let lastCredit = null, lastScale = '';
function plateScale() {                              // a scale bar 60–150 px long, at a round number of kilometres, and in miles
  const k = WorldMap.kmPerPx && WorldMap.kmPerPx(), el = $('ctScale'); if (!el) return;
  if (!k || S.t > WorldMap.MAXT) { if (lastScale) { el.innerHTML = ''; lastScale = ''; } return; }
  const want = k * 150, mag = Math.pow(10, Math.floor(Math.log10(want))), km = [5, 2, 1].map(m => m * mag).find(v => v <= want) || mag;
  const px = Math.round(km / k), mi = Math.round(km * 0.621371), key = km + '|' + px; if (key === lastScale) return; lastScale = key;
  el.innerHTML = '<div class="sb" style="width:' + px + 'px">' + '<span style="width:25%"></span>'.repeat(4) + '</div><div>' + years(km) + ' km · ' + years(mi) + ' miles' + (WorldMap.mode === 'globe' ? ' at the centre' : '') + '</div>';
}
function renderPeriod() {
  const p = S.period;
  $('eraBadge').textContent = p.era;
  const ch = S.chapter;
  $('periodName').innerHTML = ch ? esc(ch.title) + '<small>' + esc(ch.name) + ' · ' + esc(p.name) + '</small>' : esc(p.title || p.name + ' ' + (p.kind || 'Period')) + (p.title ? '<small>' + esc(p.name) + '</small>' : '');
  $('periodName').style.color = p.textColor;
  $('periodInfo').style.borderLeftColor = p.color;
  $('periodYears').textContent = ch ? ch.start + ' – ' + ch.end + ' million years ago' : p.end === 0 ? fmtLong(p.start) + ' – today'
    : p.end < 0.1 ? p.start + ' million – ' + fmtLong(p.end) : p.start + ' – ' + p.end + ' million years ago';
  $('periodDesc').textContent = ch ? ch.desc : p.desc;
  $('ctTitle').textContent = ch ? ch.mapTitle : p.mapTitle || 'The ' + p.name + ' World';
  { const n = plateOf(p, ch); $('ctPlate').textContent = 'PLATE ' + roman(n) + ' OF ' + roman(PLATES.length); }
  const rib = $('eventsRibbon');
  rib.classList.toggle('hidden', !p.event);
  if (p.event) { $('eventIcon').textContent = p.eventIcon || '💥'; $('eventText').textContent = p.event; }
  updatePlaces();
}

// ── what the map shows ──────────────────────────────────────────────
const typeOK = c => (S.type === 'all' || c.g === S.type) && (S.branch === 'all' || c.path[1] === S.branch) && (!S.weird || c.weird);
function updateMarkers(now) {
  now = now || ALL.filter(c => alive(c, S.t));
  WorldMap.setTileFinds(now.filter(c => c.sites && c.sites.length).flatMap(c => c.sites.filter(s => stands(s[3])).map(([la, lo]) => ({ key: c.key, name: c.name, lat: la, lon: lo }))));   // the hex map's Fossils lens: every animal of the moment, whatever the tab
  if (S.story) now = [];                                                 // a story has the map to itself
  if (gravityShown()) now = [];                                          // so does the Earth's gravity shape
  if (S.tab === 'humans' && inHistory()) now = now.filter(c => c.hom);   // recorded history: the map is for empires and beliefs
  if (S.tab === 'finds') { const f = S.sel && S.sel.startsWith('find:') && FIND[S.sel.slice(5)]; now = now.filter(c => f && f.animal === c.name); }   // the find pins have the map to themselves
  if (S.tab === 'life' && S.view === 'kin' && KIN[S.kin] && !S.story && !gravityShown()) {
    WorldMap.setLayers({ markers: KIN[S.kin].filter(c => c.sites && c.sites.length).map(c => ({ key: c.key, emoji: c.emoji, pic: picFn(c), mark: monogram(c), name: c.name, sites: sitesOf(c), dim: !alive(c, S.t), tag: ageTag(c.t[0]) })), fauna: [] });
    return;
  }
  const shown = now.filter(c => typeOK(c) && c.sites && c.sites.some(s => stands(s[3])));
  WorldMap.setLayers({ markers: shown.map(c => ({ key: c.key, emoji: c.emoji, pic: picFn(c), mark: monogram(c), name: c.name, sites: sitesNow(c) })), fauna: faunaOf(shown) });
}
// life on the map (data_mapfauna.js): the animals of the moment that have a body plan walk, swim or fly round each of their
// fossil sites when the map is zoomed in. The engine draws them (creatures.js); each knows its card, so a tap opens it.
const LIFE = Object.fromEntries(LIFE_ON_MAP.map(f => [f.name, f]));
// off on the live page until the close-up is redrawn; How this map is made describes it only while it is on
function setLifeUpClose(on) { WorldMap.setLifeUpClose(on); const n = document.getElementById('lifeNote'); if (n) n.hidden = !on; }
const faunaOf = list => list.flatMap(c => LIFE[c.name] ? sitesNow(c).map((s, j) => ({ ...LIFE[c.name], key: c.key, at: s.at, seed: ((c.key.length * 7919 + j * 104729 + c.name.charCodeAt(0) * 31) % 997) / 997 })) : []);
const placeCache = {};
// cultures shown at the current moment: active now, with a little give so short-lived ones can be found
const CUL = Object.fromEntries(CULTURES.map(c => [c.id, c]));
const culActive = (c, t = S.t) => t <= c.t[0] * 1.06 + Math.max(0.0002, slack(t)) && t >= c.t[1] * 0.94 - Math.max(0.0002, slack(t));
const fmtYearsAgo = t => t <= 1e-9 ? 'today' : t >= 1 ? t + ' million years ago' : years(Math.round(t * 1e6 / 100) * 100) + ' years ago';
let lastCulKey = '';
// ── what helped people and what threatened them, where the timeline stands (data_survival.js) ──
// A help or threat is shown from its oldest evidence to its end (or today); calendar-year ones are converted.
// A little slack catches short windows on a zoomed-out timeline — never so much that the Black Death shows in 2200 BCE.
const svWin = v => v.t || [tOfYear(v.y[0]), tOfYear(v.y[1])];
const svActive = (v, t = S.t) => { const [a, b] = svWin(v), pad = Math.min(slack(t), t * 0.1) + 0.00002; return t <= a + pad && t >= b - pad; };
const svWhen = v => v.y ? `${fmtYear(v.y[0])} – ${fmtYear(v.y[1])}` : v.t[1] === 0 ? 'from ' + fmtYearsAgo(v.t[0]) : `${fmtYearsAgo(v.t[0]).replace(' years ago', '')} – ${fmtYearsAgo(v.t[1])}`;
const svKey = () => S.t > 7.05 ? 'none' : SURVIVAL.filter(v => svActive(v)).map(v => v.id).join('|');
const svOpen = new Set();
let lastSvKey = '';
function survHTML() {
  if (S.t > 7.05) return '';
  const on = SURVIVAL.filter(v => svActive(v)), by = k => on.filter(v => v.kind === k).sort((a, b) => svWin(a)[0] - svWin(b)[0]);   // the newest first
  const item = v => `<details class="sv-item"${svOpen.has(v.id) ? ' open' : ''} data-sv="${v.id}"><summary><span class="sv-i">${v.icon}</span><b>${esc(v.name)}</b><span class="sv-w">${svWhen(v)}</span></summary>
    <div class="sv-body">${esc(v.text)}<div class="sv-where">📍 ${esc(v.where)}</div>${v.debate ? `<div class="sv-debate">⚖️ ${esc(v.debate)}</div>` : ''}${srcHTML('v:' + v.id)}</div></details>`;
  const col = (k, h, none) => { const l = by(k); return `<div class="sv-col sv-${k}"><h5>${h}</h5>${l.length ? l.map(item).join('') : `<div class="sv-none">${none}</div>`}</div>`; };
  return `<div class="list-h" style="padding-left:2px">At this time <small>what helped them, and what threatened them — tap one to read how we know</small></div>
    <div class="sv-cols">${col('help', '🧰 What helped', 'No tools are known from this far back. The oldest stone tools yet found are 3.3 million years old.')}${col('threat', '⚠️ What threatened', 'Nothing in this list for this moment.')}</div>
    <div class="sv-note">Each one starts at the oldest evidence found so far. Most began earlier than that, and new finds keep pushing the dates back.</div>`;
}
document.addEventListener('toggle', e => { const d = e.target; if (d.classList && d.classList.contains('sv-item')) d.open ? svOpen.add(d.dataset.sv) : svOpen.delete(d.dataset.sv); }, true);
// drowned places: shown from when people lived there until today
const DRW = Object.fromEntries(DROWNED.map(d => [d.id, d]));
const drwShown = (d, t = S.t) => t <= d.lived[0] * 1.15 + 0.0005;
const drwWet = (d, t = S.t) => t <= d.drowned;
const CAUSE = { sea: '🌊 Drowned by the rising sea', lake: '🌊 Drowned by a rising lake', quake: '💥 Sank in earthquakes', volcano: '🌋 Sank as volcanic ground subsided' };
function updatePlaces() {
  mapKey(S.t, WorldMap.seaShare(S.t));                // (a tab or a chip can change what the key should say)
  const p = S.period; let places = [];
  const mid = (p.start + p.end) / 2;
  if (S.tab === 'insights') places = SITES.filter(s => s[3].includes(p.id)).map(s => placeCache['s' + s[0] + p.id] || (placeCache['s' + s[0] + p.id] = { key: 'site:' + slug(s[0]), name: s[0], note: s[4], at: WorldMap.attach(s[1], s[2], mid) }));
  else if (S.tab === 'humans') places = CULTURES.filter(c => culActive(c)).flatMap(c => c.sites.map((s, i) => placeCache['c' + c.id + i] || (placeCache['c' + c.id + i] = { key: 'cul:' + c.id, name: s[2].split(/,| —/)[0], note: c.name, icon: c.icon, at: WorldMap.attach(s[0], s[1], (c.t[0] + c.t[1]) / 2) })))
    .concat(histPlaces())
    .concat(DROWNED.filter(d => drwShown(d) && (!inHistory() || d.lived[0] <= HIST_T * 1.2 || S.sel === 'drw:' + d.id)).map(d => { const pc = placeCache['d' + d.id] || (placeCache['d' + d.id] = { key: 'drw:' + d.id, name: d.name.split(' —')[0], note: d.story, at: WorldMap.attach(d.site[0], d.site[1], 0.1) }); pc.icon = drwWet(d) ? '🌊' : d.icon; return pc; }));
  else if (S.tab === 'finds') places = FINDS.filter(f => f.at && (S.sel === 'find:' + f.id || (f.age == null ? S.t < 0.0117 : f.age <= p.start && f.age > p.end)))
    .map(f => placeCache['f' + f.id] || (placeCache['f' + f.id] = { key: 'find:' + f.id, name: f.title, note: f.when + ' · ' + f.where, icon: f.icon, at: WorldMap.attach(f.at[0], f.at[1], f.age || 0) }));
  else if (S.tab === 'geo') places = GEO_FEATURES.filter(f => f.at && f.periods.includes(p.id)).map(f => placeCache['g' + f.id + p.id] || (placeCache['g' + f.id + p.id] = { key: 'geo:' + f.id, name: f.name, note: f.shortDesc, icon: f.icon, at: WorldMap.attach(f.at[0], f.at[1], mid) }));
  WorldMap.setLayers({ places, regions: S.tab === 'humans' ? HIST_REGIONS.filter(r => histOn('emp') || r.key === S.sel).concat(OLD_REGIONS.filter(r => histOn('old') || r.key === S.sel)) : [], routes: S.tab === 'humans' ? histRoutes() : [],
    cities: S.tab === 'humans' && histOn('cty') && typeof CITIES_PAST !== 'undefined' ? cityLayer() : [],
    peoples: S.tab === 'humans' && histOn('ppl') && typeof PEOPLES !== 'undefined' ? peopleLayer() : [] });
}

// Turn the map to a place — unless the reader has just tapped the map itself. They are already looking
// at what they tapped, so moving the view under their finger (or changing the time) would only be jarring.
let noLook = 0;
const lookAt = at => { if (performance.now() < noLook) return; WorldMap.lookAt(at); };
const fromMapNow = () => performance.now() < noLook;

// ── selecting things ────────────────────────────────────────────────
function select(key, o = {}) {
  if (key === S.sel && !o.keep) key = null;
  S.sel = key; WorldMap.select(key);
  const c = key && BY_KEY[key];
  if (c) {
    const look = () => { const s = sitesOf(c)[0]; if (s) lookAt(s.at); };
    if (!alive(c, S.t)) {
      let a = c.t[0], b = c.t[1];
      if (c.home) { a = Math.min(a, c.home.start); b = Math.max(b, c.home.end); if (a < b) { a = c.t[0]; b = c.t[1]; } }
      if (c.sites && c.sites.length && !c.sites.some(s => stands(s[3], (a + b) / 2))) { a = Math.min(c.t[0], c.sites[0][3][0]); b = Math.max(c.t[1], c.sites[0][3][1]); }   // no site of the middle of its life: the middle of its first site's rocks
      goTo(tidy((a + b) / 2), look);
    } else look();
    if (o.fromMap) {
      if (!(S.tab === 'humans' && c.hom) && S.tab !== 'life') switchTab('life');
      if (window.innerWidth < 768) showFact(mini(c), '<b>' + esc(c.name) + '</b> — ' + esc(c.fact));
    }
  }
  updateMarkers(); schedulePanel(0);
  clearTimeout(hashTimer); hashTimer = setTimeout(writeHash, 350);
  if (c && S.tab === 'life') setTimeout(() => { const el = document.querySelector('#lifeList [data-key="' + key + '"].active'); if (el && window.innerWidth >= 768) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 60);
}
function selectPlace(key, at, icon, html) {
  S.sel = S.sel === key ? null : key; WorldMap.select(S.sel);
  if (S.sel) { lookAt(at); if (html) showFact(icon, html); }
  document.querySelectorAll('.site,.geo-card').forEach(el => el.classList.toggle('sel', el.dataset.key === S.sel));
}

// ── moving through time ─────────────────────────────────────────────
function cancelTween() { if (tween) { cancelAnimationFrame(tween); tween = 0; } }
function goTo(t, done) {
  stopPlay(); cancelTween();
  t = clamp(t, 0, T_MAX);
  if (!isFull() && (t > S.win[0] || t < S.win[1])) { const sp = span(), a = clamp(t + sp / 2, sp, T_MAX); setWindow(a, a - sp, true); }
  const s0 = storyPos(S.t), s1 = storyPos(t), dur = clamp(Math.abs(s1 - s0) * 4.5, 300, 1700), t0 = performance.now();
  const step = now => {
    const k = Math.min(1, (now - t0) / dur), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    if (k >= 1) { tween = 0; setTime(t); if (done) done(); return; }
    setTime(storyTime(s0 + (s1 - s0) * e), { fast: true, tween: true });
    tween = requestAnimationFrame(step);
  };
  tween = requestAnimationFrame(step);
}
let playRaf = 0;
function stopPlay() { if (!S.playing) return; S.playing = false; cancelAnimationFrame(playRaf); $('playBtn').textContent = '▶ Play'; schedulePanel(0); }
function startPlay() {
  cancelTween();
  let x = posOf(S.t); if (x > 0.998) x = 0;
  S.playing = true; $('playBtn').textContent = '⏸ Pause';
  let last = performance.now(), lastSet = 0; const dur = isFull() ? 110 : 50;
  const step = now => {
    if (!S.playing) return;
    x += Math.min(0.1, (now - last) / 1000) / dur; last = now;
    if (x >= 1) { setTime(S.win[1]); stopPlay(); return; }
    // the map moves on about 30 times a second: smooth for a slow drift, and each new picture has time to finish
    if (now - lastSet >= 30) { lastSet = now; setTime(timeAt(x), { fast: true }); }
    playRaf = requestAnimationFrame(step);
  };
  playRaf = requestAnimationFrame(step);
}
function jumpPeriod(dir) {
  const i = PERIODS.indexOf(S.period), n = PERIODS[clamp(i + dir, 0, PERIODS.length - 1)];
  if (n && n !== S.period) goTo(tidy((n.start + n.end) / 2));
}

// ── the zoomable timeline ───────────────────────────────────────────
const PRESETS = [['All time', T_MAX, 0], ['Paleozoic', 539, 252], ['Age of Dinosaurs', 252, 66], ['Age of Mammals', 66, 0],
  ['Last 10 million years', 10, 0], ['Last million years', 1, 0], ['Last 100,000 years', 0.1, 0], ['Since the Ice Age', 0.03, 0], ['Recorded history', HIST_T, 0]];
const ABBR = { hadean: 'Had', eoarchean: 'Eo', paleoarchean: 'Pa', mesoarchean: 'Me', neoarchean: 'Ne', siderian: 'Sid', rhyacian: 'Rhy', orosirian: 'Oro', statherian: 'Sta', calymmian: 'Cal', ectasian: 'Ect', stenian: 'Ste', tonian: 'Ton', cryogenian: 'Cryo', ediacaran: 'Edi', cambrian: 'Cam', ordovician: 'Ord', silurian: 'Sil', devonian: 'Dev', carboniferous: 'Carb', permian: 'Perm',
  triassic: 'Tri', jurassic: 'Jur', cretaceous: 'Cret', paleogene: 'Pg', neogene: 'Ng', quaternary: 'Q', holocene: 'H' };
function setWindow(a, b, keepTime) {
  a = Math.min(a, T_MAX); b = Math.max(b, 0);
  if (a - b < MIN_SPAN) { const m = (a + b) / 2; a = Math.min(T_MAX, m + MIN_SPAN / 2); b = Math.max(0, a - MIN_SPAN); a = b + MIN_SPAN; }
  if (a - b > T_MAX * 0.97) { a = T_MAX; b = 0; }
  S.win = [a, b];
  renderTimeline();
  if (!keepTime && (S.t > a || S.t < b)) setTime(clamp(S.t, b, a)); else { lastSub = ''; updateClock(); }
  if (S.scope === 'view') schedulePanel(60);
}
function zoomAbout(tA, x, f) {
  if (isFull() && f > 1) return;
  const sp = clamp(span() * f, MIN_SPAN, T_MAX);
  if (sp > T_MAX * 0.97) return setWindow(T_MAX, 0);
  let a = tA + x * sp, b = a - sp;
  if (a > T_MAX) { a = T_MAX; b = a - sp; } if (b < 0) { b = 0; a = sp; }
  setWindow(a, b);
}
function renderTimeline() {
  const W = $('rowPeriods').clientWidth || 800, sp = span(), full = isFull();
  const block = (name, s, e, color, abbr) => {
    const x0 = posOf(Math.min(s, S.win[0])), x1 = posOf(Math.max(e, S.win[1]));
    if (s <= S.win[1] || e >= S.win[0] || x1 - x0 <= 0) return '';
    const px = (x1 - x0) * W, lab = name.length * 6.1 + 8 <= px ? name : abbr && abbr.length * 6.1 + 6 <= px ? abbr : '';
    return `<div class="tb" data-s="${s}" data-e="${e}" title="${esc(name)}" style="left:${(x0 * 100).toFixed(3)}%;width:${((x1 - x0) * 100).toFixed(3)}%;background:${color}">${esc(lab)}</div>`;
  };
  $('rowPeriods').innerHTML = PERIODS.map(p => block(p.name, p.start, p.end, p.color, ABBR[p.id])).join('');
  const shade = (rank, a1, a2) => DIVS.filter(d => d[3] === rank).map((d, i) => {
    const p = getPeriod((d[1] + d[2]) / 2);
    return block(d[0], d[1], d[2], `color-mix(in srgb, ${p.color} ${i % 2 ? a1 : a2}%, #0b1020)`, d[0].replace(/^(Early|Middle|Late) .*/, '$1'));
  }).join('');
  $('rowEpochs').innerHTML = shade(1, 62, 78);
  const ages = !full && W / sp * 4 >= 30;
  $('rowAges').classList.toggle('show', ages); $('timeSlider').classList.toggle('ages', ages);
  $('rowAges').innerHTML = ages ? shade(2, 44, 58) : '';
  // ticks
  let ticks = [];
  if (full) ticks = [700, 635, 539, 487, 443, 420, 359, 299, 252, 201, 143, 66, 23, 2.58, 0].map(t => [t, t === 0 ? 'today' : t + ' M']);
  else {
    const want = sp / Math.max(3, W / 84), steps = [200, 100, 50, 20, 10, 5, 2, 1, 0.5, 0.2, 0.1, 0.05, 0.02, 0.01, 0.005, 0.002, 0.001, 0.0005];
    let st = steps[0]; for (const s of steps) if (s >= want) st = s;
    if (S.win[0] < 0.012 && st <= 0.002) {            // recorded history: ticks on round calendar years
      const ys = [2000, 1000, 500, 200, 100, 50, 20, 10].find(v => v <= st * 1e6 * 1.0001) || 10;
      for (let y = Math.ceil(yearAt(S.win[0]) / ys) * ys; y <= yearAt(S.win[1]); y += ys) ticks.push([tOfYear(y), fmtYear(y)]);
    } else
    for (let t = Math.floor(S.win[0] / st + 1e-9) * st; t >= S.win[1] - 1e-9; t -= st) ticks.push([Math.max(0, t), fmtTick(Math.max(0, t), st)]);
  }
  let lastX = -99, firstX = 1e9;                       // ticks run left to right; skip any that would collide
  $('tlTicks').innerHTML = ticks.map(([t, lab]) => { const x = posOf(t) * W; if (x < lastX + 44 || x < 10 || x > W - 14) return ''; lastX = x; firstX = Math.min(firstX, x); return `<span class="tk" style="left:${(x / W * 100).toFixed(2)}%">${lab}</span>`; }).join('')
    + (firstX > 110 ? `<span class="tk" style="left:0;transform:none;color:#5f6c85">${full ? 'million years ago →' : 'M = million years ago →'}</span>` : '');
  // events: more of them the further in you zoom
  const maxLevel = full ? 2 : sp > 300 ? 2 : sp > 60 ? 3 : sp > 6 ? 4 : 5;
  const evs = EVENTS.filter(e => e[1] <= maxLevel && e[0] <= S.win[0] && e[0] >= S.win[1]).sort((a, b) => a[1] - b[1] || b[0] - a[0]);
  const taken = [], placed = [];
  const clear = (x0, x1) => !taken.some(([a, b]) => x0 < b && x1 > a);
  for (const e of evs) { const x = clamp(posOf(e[0]) * W, 8, W - 8); if (clear(x - 9, x + 9)) { taken.push([x - 9, x + 9]); placed.push({ e, x, lab: false }); } }
  for (const p of placed) { const w = p.e[3].length * 5.7 + 10; if (p.x + 10 + w < W && clear(p.x + 9.5, p.x + 10 + w)) { taken.push([p.x + 9.5, p.x + 10 + w]); p.lab = true; } }
  $('tlEvents').innerHTML = placed.map(p => `<button class="ev${p.e[1] === 1 ? ' big' : ''}${p.lab ? ' lab' : ''}" data-ev="${EVENTS.indexOf(p.e)}" style="left:${(p.x / W * 100).toFixed(2)}%" title="${esc(p.e[3])} — ${esc(fmtLong(p.e[0]))}">${p.e[2]}${p.lab ? '<b>' + esc(p.e[3]) + '</b>' : ''}</button>`).join('');
  // overview
  $('ovBlocks').innerHTML = PERIODS.map(p => `<div class="ovb" style="left:${storyPos(p.start) / 10}%;width:${(storyPos(p.end) - storyPos(p.start)) / 10}%;background:${p.color}"></div>`).join('');
  const b = $('ovBrush'); b.style.left = storyPos(S.win[0]) / 10 + '%'; b.style.width = (storyPos(S.win[1]) - storyPos(S.win[0])) / 10 + '%';
  b.classList.toggle('full', full);
  $('tlOut').disabled = full; $('tlIn').disabled = sp <= MIN_SPAN * 1.01;
  document.querySelectorAll('#tlPresets .chip').forEach((el, i) => el.classList.toggle('on', Math.abs(PRESETS[i][1] - S.win[0]) < 1e-6 && Math.abs(PRESETS[i][2] - S.win[1]) < 1e-9));
  $('timelineHint').textContent = full ? 'Drag to travel through time · scroll or pinch on the timeline to zoom in · or pick a range above'
    : 'Showing ' + fmtLong(S.win[0]) + ' → ' + fmtLong(S.win[1]) + ' · drag the white window above to move along';
}
function bindTimeline() {
  $('tlPresets').innerHTML = PRESETS.map((p, i) => `<button class="chip" data-i="${i}">${p[0]}</button>`).join('');
  $('tlPresets').addEventListener('click', e => { const el = e.target.closest('.chip'); if (!el) return; stopPlay(); cancelTween(); const p = PRESETS[+el.dataset.i]; setWindow(p[1], p[2]); });
  $('tlIn').onclick = () => zoomAbout(S.t, posOf(S.t), 0.5);
  $('tlOut').onclick = () => zoomAbout(S.t, posOf(S.t), 2);
  const sl = $('timeSlider');
  sl.addEventListener('input', () => { stopPlay(); cancelTween(); WorldMap.interact(); setTime(timeAt(sl.value / 10000), { fast: true, fromSlider: true }); });   // light frames while the hand moves
  sl.addEventListener('change', () => schedulePanel(0));
  const det = $('tlDetail'), xIn = cx => { const r = $('rowPeriods').getBoundingClientRect(); return clamp((cx - r.left) / r.width, 0, 1); };
  det.addEventListener('wheel', e => { e.preventDefault(); const x = xIn(e.clientX); zoomAbout(timeAt(x), x, e.deltaY < 0 ? 0.72 : 1 / 0.72); }, { passive: false });
  let pinch = 0;
  const dist = e => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
  det.addEventListener('touchstart', e => { if (e.touches.length === 2) { pinch = dist(e); e.preventDefault(); } }, { passive: false });
  det.addEventListener('touchmove', e => {
    if (!pinch || e.touches.length !== 2) return; e.preventDefault();
    const d = dist(e), f = pinch / d; if (Math.abs(f - 1) < 0.05) return;
    const x = xIn((e.touches[0].clientX + e.touches[1].clientX) / 2); zoomAbout(timeAt(x), x, f); pinch = d;
  }, { passive: false });
  det.addEventListener('touchend', () => { pinch = 0; });
  $('tlEvents').addEventListener('click', e => { const el = e.target.closest('.ev'); if (!el) return; showEvent(EVENTS[+el.dataset.ev]); });
  // overview: drag the window, drag its edges, or click to jump
  const ov = $('tlOverview'), br = $('ovBrush');
  const tAt = cx => { const r = ov.getBoundingClientRect(); return storyTime(clamp((cx - r.left) / r.width, 0, 1) * 1000); };
  br.addEventListener('pointerdown', e => {
    e.stopPropagation(); stopPlay(); cancelTween();
    const mode = e.target.classList.contains('l') ? 'l' : e.target.classList.contains('r') ? 'r' : 'move', t0 = tAt(e.clientX), w0 = S.win.slice();
    br.setPointerCapture(e.pointerId);
    const move = ev => {
      const tp = tAt(ev.clientX); let [a, b] = w0;
      if (mode === 'l') a = Math.max(tp, b + MIN_SPAN);
      else if (mode === 'r') b = Math.min(tp, a - MIN_SPAN);
      else { const sp = a - b; a = clamp(w0[0] + (tp - t0), sp, T_MAX); b = a - sp; }
      setWindow(a, b);
    };
    const up = () => { br.removeEventListener('pointermove', move); br.removeEventListener('pointerup', up); br.removeEventListener('pointercancel', up); };
    br.addEventListener('pointermove', move); br.addEventListener('pointerup', up); br.addEventListener('pointercancel', up);
  });
  ov.addEventListener('pointerdown', e => {
    if (e.target.closest('#ovBrush')) return;
    const t = tAt(e.clientX);
    if (!isFull()) { const sp = span(), a = clamp(t + sp / 2, sp, T_MAX); setWindow(a, a - sp, true); }
    goTo(tidy(t));
  });
  $('playBtn').onclick = () => S.playing ? stopPlay() : startPlay();
  $('prevBtn').onclick = () => jumpPeriod(-1); $('nextBtn').onclick = () => jumpPeriod(1);
  window.addEventListener('resize', () => renderTimeline());
}

// ── the panel ───────────────────────────────────────────────────────
function schedulePanel(ms) { clearTimeout(panelTimer); panelTimer = setTimeout(renderPanel, ms); }
function renderPanel() {
  if (S.tab === 'life') renderLife();
  else if (S.tab === 'humans') renderHumans();
  else if (S.tab === 'insights') renderInsights();
  else if (S.tab === 'quiz') renderQuiz();
  else if (S.tab === 'finds') renderFinds();
  else if (S.tab === 'ext') renderExt();
  else renderGeo();
}
// ── phones: the panel is a sheet over the map at three heights; desktop is untouched ──
const isPhone = () => window.innerWidth < 768;
function sheet(st) {
  const rp = $('rightPanel'); rp.style.height = ''; rp.classList.remove('dragging');
  if (!isPhone() || !st) { delete document.body.dataset.sheet; S.sheet = null; return; }
  S.sheet = st; document.body.dataset.sheet = st;
  const g = $('sheetGrip'); g.setAttribute('aria-expanded', st === 'peek' ? 'false' : 'true'); g.setAttribute('aria-label', st === 'peek' ? 'Open the panel' : 'Close the panel');
}
const peekH = () => $('sheetGrip').offsetHeight + document.querySelector('.tab-bar').offsetHeight;
function sheetSetup() {
  if (isPhone()) { $('main').style.setProperty('--peek', peekH() + 'px'); if (!S.sheet) sheet('peek'); } else if (S.sheet) sheet(null);
}
const sheetDown = () => { if (isPhone() && S.sheet && S.sheet !== 'peek') sheet('peek'); };
function switchTab(tab) {
  if (S.scene && tab !== 'ext') stopScene();
  if (S.story && tab !== 'geo') stopStory();
  S.tab = tab; closeFact();
  document.querySelectorAll('.tab-btn').forEach(b => { const on = b.dataset.tab === tab; b.classList.toggle('active', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
  document.querySelectorAll('.tabpane').forEach(p => p.classList.toggle('on', p.id === 'pane-' + tab));
  if (S.sel && !BY_KEY[S.sel] && !(tab === 'humans' && /^(cul|drw|emp|bel|rt|wk|old):/.test(S.sel)) && !(tab === 'finds' && /^find:/.test(S.sel)) && !(tab === 'ext' && /^ext:/.test(S.sel))) { S.sel = null; WorldMap.select(null); }
  updateMarkers(); updatePlaces(); renderPanel();
  $('panelContent').scrollTop = 0;
}

// --- Life ---
function scopeItems() {
  if (S.q) return ALL.filter(c => c.search.includes(S.q));
  if (S.scope === 'now') { const pad = slack(S.t); return ALL.filter(c => alive(c, S.t, pad)); }
  if (S.scope === 'view') return ALL.filter(c => c.t[0] >= S.win[1] && c.t[1] <= S.win[0]);
  if (S.scope === 'period') return ALL.filter(c => inPeriod(c, S.period));
  return ALL;
}
// how big, next to a 10-year-old (about 1.4 m tall)
function sizeHTML(c) {
  const L = c.len; if (!(L > 0)) return '';
  if (L < 0.12) return `<div class="sizecmp"><span>📏 Small enough to sit in your hand.</span></div>`;
  const KID = 1.4, maxM = Math.max(L, KID), W = 250, px = W / maxM, kidH = KID * px, bar = Math.max(3, L * px), H = Math.max(kidH, 22) + 16;
  const ratio = L / KID, words = ratio >= 1.5 ? `About ${ratio >= 10 ? Math.round(ratio) : ratio.toFixed(1)} times as long as a 10-year-old is tall` : ratio >= 0.75 ? 'About as big as a 10-year-old' : ratio >= 0.35 ? 'About as long as a 10-year-old\'s leg' : 'About as long as your arm';
  const kid = (x, h) => { const s = h / 140; return `<g transform="translate(${x},${H - 2 - h}) scale(${s})" fill="#8fb4ff"><circle cx="20" cy="14" r="13"/><rect x="8" y="30" width="24" height="52" rx="10"/><rect x="9" y="76" width="9" height="62" rx="4.5"/><rect x="22" y="76" width="9" height="62" rx="4.5"/><rect x="-3" y="34" width="8" height="44" rx="4" transform="rotate(12 1 34)"/><rect x="35" y="34" width="8" height="44" rx="4" transform="rotate(-12 39 34)"/></g>`; };
  return `<div class="sizecmp"><svg viewBox="0 0 ${W + 70} ${H}" width="100%" style="max-width:${W + 70}px" role="img" aria-label="${esc(words)}">
    ${kid(4, kidH)}<rect x="${Math.max(10, kidH * 0.3) + 18}" y="${H - 12}" width="${bar.toFixed(1)}" height="10" rx="5" fill="#f0c040"/>
    <text x="${Math.max(10, kidH * 0.3) + 22 + bar}" y="${H - 3}" font-size="10" fill="#d9c27a">${L >= 1 ? (+L.toFixed(1)) + ' m' : Math.round(L * 100) + ' cm'}</text>
    <line x1="0" x2="${W + 70}" y1="${H - 1}" y2="${H - 1}" stroke="#3a4560"/></svg><span>📏 ${esc(words)} — the biggest measurement given.</span></div>`;
}
// ── the entry (Release 14.2): an animal’s page as an illustrated encyclopedia spread — after the plates of the great illustrated
//    natural histories and museum guides (original design, not a copy of any book). Left: the animal to scale beside a child of the
//    reader’s own height (kept on this device only), on a metre rule. Right: the account, with the evidence in the margin. ──
const ENTRY_H = 'beforeus.height';
function readerCm() { try { const v = +localStorage.getItem(ENTRY_H); if (v >= 50 && v <= 230) return v; } catch (e) {} return 140; }
function entryFigure(c) {
  const wing = /wing/i.test(c.size || '');                          // the length is a wingspan: no free outline shows the wings spread to scale,
  const L = c.len, cm = readerCm(), you = cm / 100, s = !wing && SIL_HTTP && silOf(c);   // so the span is drawn as a measured line
  if (!(L > 0)) return `<div class="en-fig en-none">No length of ${esc(c.name)} is known well enough to draw it to scale.</div>`;
  const AW = 560, AH = 250;                                          // the drawing’s room, in its own units
  const kidW = you * 0.32, gap = Math.max(0.25, you * 0.2);
  let aw = L, ah = s ? L * s.h / s.w : Math.max(0.05, L * 0.18);     // a silhouette keeps its own shape; a bar stands in without one
  if (c.hom) { ah = L; aw = L * 0.32; }
  if (wing) ah = Math.max(you * 1.2, L * 0.12);                              // the human family: the measurement is a height
  const small = L < 0.3;                                             // too small beside a child: drawn alone, enlarged, and says so
  const mW = small ? aw : kidW + gap + aw, mH = small ? ah : Math.max(you, ah);
  const k = Math.min(AW / mW, AH / mH), X = small ? 0 : (kidW + gap) * k, SH = Math.max(110, Math.ceil(mH * k) + 48), hp = v => (v * k / SH * 100).toFixed(2) + '%';
  const step = [0.01, 0.05, 0.1, 0.5, 1, 2, 5, 10, 20, 50].find(st => mW / st <= 12) || 50, ticks = [];
  for (let m = 0, i = 0; m <= mW + 1e-9; m += step, i++) ticks.push(`<i style="left:${(m * k / AW * 100).toFixed(2)}%"></i>${i % 2 === 0 ? `<b style="left:${(m * k / AW * 100).toFixed(2)}%">${m >= 1 || m === 0 ? +m.toFixed(2) + (m === 0 ? '' : ' m') : Math.round(m * 100) + ' cm'}</b>` : ''}`);
  const animal = s ? `<span class="en-animal sil-pic" role="img" aria-label="${esc(c.name)}" style="left:${(X / AW * 100).toFixed(2)}%;width:${(aw * k / AW * 100).toFixed(2)}%;height:${hp(ah)};-webkit-mask-image:url(tiles/sil/p/${s.k}.png);mask-image:url(tiles/sil/p/${s.k}.png)"></span>`
    : wing ? `<span class="en-animal en-wing" role="img" aria-label="${esc(c.name)}: wingspan ${+L.toFixed(1)} m" style="left:${(X / AW * 100).toFixed(2)}%;width:${(aw * k / AW * 100).toFixed(2)}%;bottom:calc(22px + ${hp(you * 0.9)})"><em>wingspan ${+L.toFixed(1)} m</em></span>`
    : `<span class="en-animal en-bar" role="img" aria-label="${esc(c.name)}, ${esc(c.size || '')}" style="left:${(X / AW * 100).toFixed(2)}%;width:${(aw * k / AW * 100).toFixed(2)}%;height:max(4px,${hp(ah)})"></span>`;
  const kid = small ? '' : `<svg class="en-kid" viewBox="-4 0 48 140" style="height:${hp(you)}" aria-label="You, ${cm} cm tall"><circle cx="20" cy="14" r="13"/><rect x="8" y="30" width="24" height="52" rx="10"/><rect x="9" y="76" width="9" height="62" rx="4.5"/><rect x="22" y="76" width="9" height="62" rx="4.5"/><rect x="-3" y="34" width="8" height="44" rx="4"/><rect x="35" y="34" width="8" height="44" rx="4"/></svg>`;
  const ratio = L / you, words = small ? `${esc(c.name)} was about ${L >= 0.1 ? Math.round(L * 100) + ' cm' : Math.round(L * 1000) + ' mm'} — drawn here ${k / 3780 >= 1.6 ? 'about ' + Math.round(k / 3780) + ' times larger than life' : 'larger than life'} on a big screen.`
    : c.hom ? `${esc(c.name)} stood about ${(+L.toFixed(2))} m tall; you are ${(you).toFixed(2)} m.` : `${esc(c.name)} was about ${L >= 1 ? +L.toFixed(1) + ' m' : Math.round(L * 100) + ' cm'} ${wing ? 'across the wings' : 'long'} — ${ratio >= 1.3 ? (ratio >= 10 ? Math.round(ratio) : ratio.toFixed(1)) + ' times your height' : ratio >= 0.75 ? 'about your height' : 'shorter than you are tall'}.`;
  return `<figure class="en-fig"><div class="en-stage" data-m="${(AW / k).toFixed(4)}" style="aspect-ratio:${AW} / ${SH}">${kid}${animal}<div class="en-ground"></div><div class="en-rule">${ticks.join('')}</div></div>
    <figcaption><span class="en-figno">Fig. 1.</span> ${words} ${s && s.lv === 2 ? `The outline is a relative’s, <i>${esc(s.of)}</i>.` : ''}${wing ? 'The line is the wingspan; no free drawing shows its wings spread, so no outline is stretched to fit.' : ''}
    <label class="en-you">${small ? '' : `Your height: <input type="number" id="entryCm" min="50" max="230" step="1" value="${cm}" aria-label="Your height in centimetres"> cm <small>(kept only on this device)</small>`}</label></figcaption></figure>`;
}
function entryHTML(c) {
  const note = (h, body) => body ? `<aside class="en-note"><h6>${h}</h6>${body}</aside>` : '';
  const found = [c.discovery ? esc(c.discovery) : '', c.keyResearchers ? '<b>Key researchers:</b> ' + esc(c.keyResearchers) : ''].filter(Boolean).join(' ');
  return `<div class="en-book"><button class="en-close" id="entryClose" aria-label="Close the page">✕</button>
    <section class="en-page en-left"><div class="en-run">${esc(c.home ? c.home.name : '')} · ${esc(c.lived || '')}</div>
      <h2 class="en-name">${esc(c.name)}</h2>${c.means ? `<div class="en-means">“${esc(c.means)}”</div>` : ''}
      ${entryFigure(c)}${/wing/i.test(c.size || '') ? '' : picCredit(c)}</section>
    <section class="en-page en-right"><div class="en-run">${esc(c.path.join(' › '))}</div>
      <p class="en-lead">${esc(c.fact || '')}</p>
      <dl class="en-facts">${c.size ? `<dt>Size</dt><dd>${esc(c.size)}</dd>` : ''}${c.lived ? `<dt>Lived</dt><dd>${esc(c.lived)}</dd>` : ''}${c.habitat ? `<dt>Home</dt><dd>${esc(c.habitat)}</dd>` : ''}${c.sites && c.sites.length ? `<dt>Found at</dt><dd>${c.sites.map(x => esc(x[2])).join(' · ')}</dd>` : ''}</dl>
      ${note('How do we know?', [c.know ? esc(c.know) : '', recLine(c)].filter(Boolean).join(' '))}
      ${note('Found by', found)}
      ${note('Still debated', esc(c.debate || ''))}
      ${srcHTML(c.hom ? 'h:' + c.key : 'a:' + c.name)}</section></div>`;
}
function openEntry(key) {
  const c = BY_KEY[key]; if (!c) return;
  const el = $('entry'); el.innerHTML = entryHTML(c); el.hidden = false; el.dataset.key = key; document.body.classList.add('entry-on');
  $('entryClose').focus();
}
function closeEntry() { const el = $('entry'); if (el.hidden) return; el.hidden = true; el.innerHTML = ''; document.body.classList.remove('entry-on'); }
// ── “The making of this atlas” (Evan, 2 Dec 2026: “a consolidated area of how we build our art, how we construct the data”): the
//    book’s colophon — how the land, the life, the sources, the pictures and the checks are made, and what is not known — gathered
//    from what the page itself holds (its counts are counted live, never typed in), opened from the header ──
function makingHTML() {
  const animals = ALL.filter(c => !c.hom), n = x => x.toLocaleString('en'), has = t => !!SRCMAP[t];
  const sourced = animals.filter(c => has('a:' + c.name)).length, recs = animals.filter(c => c.rec).length, written = animals.filter(c => c.know).length;
  const toCheck = animals.filter(c => c.ageNote).length, refs = Object.keys(REFS).length;
  const sil = typeof SILI !== 'undefined' ? Object.values(SILI) : [], artists = new Set(sil.map(i => i[2] || '')).size, drawn = animals.filter(c => typeof SILA !== 'undefined' && SILA[c.name]).length;
  const ch = (id, h, body) => `<section class="mk-ch" id="mk-${id}"><h3>${h}</h3>${body}</section>`;
  const toc = [['care', 'What we care about'], ['land', 'The land'], ['life', 'The life'], ['sources', 'The sources'], ['pictures', 'The pictures'], ['checks', 'The checks'], ['teachers', 'Whom we learn from'], ['unknown', 'What we do not know']];
  return `<div class="en-book mk-book"><button class="en-close" id="entryClose" aria-label="Close">✕</button>
    <section class="en-page en-left"><div class="en-run">Before Us · colophon</div>
      <h2 class="en-name">The making of this atlas</h2><div class="en-means">How every plate, entry and picture is made — so you can check it yourself</div>
      <p class="en-lead">Nobody has seen the Earth of a hundred million years ago. Everything here was worked out by people — geologists, palaeontologists, archaeologists, mapmakers — with instruments that measure the magnetism frozen in rocks, the decay of atoms and the shapes of bones. This atlas puts their work on one page, says whose it is, and marks where it runs out.</p>
      <ol class="mk-toc">${toc.map(([id, t], i) => `<li><a href="#mk-${id}" data-mk="${id}"><span>${roman(i + 1)}</span>${t}</a></li>`).join('')}</ol>
      ${ch('care', 'I. What we care about', `<p>This atlas is about connection: to stand where you stand and see what was here before us — the seas that covered it, the animals that walked it, the people who made their homes on it — and to feel how long, and how much, came before.</p>
        <ul class="mk-insp"><li><b>The truth, as far as the evidence goes</b> — and saying plainly where it stops.</li>
        <li><b>The people who found it out</b>: the diggers, mapmakers and measurers, and the instruments they built, named wherever we can. Knowing any of this is one of the great things people have done together.</li>
        <li><b>The people who lived here first</b>, described in their own terms, their knowledge treated as knowledge.</li>
        <li><b>Wonder, not spectacle</b>: a giant drawn to scale beside you, not made bigger to frighten.</li>
        <li><b>Your own judgement</b>: every claim comes with the means to check it.</li></ul>
        <p>We hope you leave with a sense of your place in a very long story — and with appreciation, and something like love, for the Earth, for everything that lived before us, and for all the care it took to know it.</p>`)}
      ${ch('land', 'II. The land', `<p>Each moment is a numbered plate, and the line at its foot names whose evidence drew it. The continents ride their tectonic plates in published models (Cao and others, 2024, before a billion years ago; Merdith and others, 2021, since). Coasts and shallow seas from 540 to 4 million years ago come from the maps of Scotese and Wright (2018), kept to today’s coast wherever those maps agree with it. Sea level and the ice sheets of the last 3.6 million years come from dated records. Rocks that only form in one climate colour the land. Before 1.8 billion years ago nobody knows where the land was, and the map says so.</p><button class="linkbtn" data-mk-open="map">Read how the map is made, layer by layer →</button>`)}
      ${ch('life', 'III. The life', `<p>${n(animals.length)} animals and ${n(ALL.length - animals.length)} members of the human family, each placed at its real fossil sites. When the page is built, every card is checked against the Paleobiology Database, where scientists record fossil finds: its dates and its family must agree, or a person must write down why not. ${n(recs)} cards say how many fossils the database lists and who named the animal; ${n(written)} more have a written “How do we know?”. ${toCheck ? n(toCheck) + ' cards still say their dates are being checked.' : ''} Every card opens as a page, drawn to scale beside you.</p>`)}
      ${ch('sources', 'IV. The sources', `<p>${n(refs)} published papers. A reference appears only after the Crossref registry has matched its title, year and first author to a published work — not a preprint, not a talk — and never from memory. ${n(sourced)} of ${n(animals.length)} animal cards have one so far; the rest say nothing they cannot back, and are being sourced one by one.</p><button class="linkbtn" data-mk-open="sources">See every source →</button>`)}
    </section>
    <section class="en-page en-right"><div class="en-run">How it is made</div>
      ${ch('pictures', 'V. The pictures', `<p><b>Silhouettes.</b> ${n(sil.length)} outlines by ${n(artists)} artists from PhyloPic, all free to share (CC0, public domain or CC BY), each credited where it is shown, on ${n(drawn)} cards. Where the outline is a relative’s, the card says whose; a group whose members look too different gets no stand-in at all; and a wingspan is drawn as a measured line, never by stretching an animal drawn standing.</p>
        <p><b>The map’s own drawing.</b> Waterlines, town marks, reed tufts for marshes and stipple for salt pans follow the conventions of printed atlases and sea charts. Moving water, waves and drifting light are decoration: they run off the clock, stop for readers who ask for less motion, and never claim anything.</p>
        <p><b>The paintings of dig sites.</b> Each begins with a reconstruction brief: every decision about the land, the plants and the animals carries its papers and is marked <i>documented</i>, <i>inferred</i> or <i>imagined</i> — and the third is never passed off as the first. An image model paints from the brief; a second model checks the picture item by item against the evidence; a person signs it off; anything that fails is painted again or left out. In “How sure are we?” a slider turns each part to pencil as it passes how sure we are of it.</p>`)}
      ${ch('checks', 'VI. The checks', `<p>${$('benchNote') ? $('benchNote').innerHTML.replace(/^<b>How we check this map\.<\/b>\s*/, '') : ''}</p><p>Before any change is published, hundreds of automatic checks run the page on a computer and a phone-sized screen; the change waits until every one passes, and a person looks at the result.</p>`)}
      ${ch('teachers', 'VII. Whom we learn from', `<ul class="mk-insp">${INSPIRATIONS.map(x => `<li><b>${esc(x.who)}</b>, ${esc(x.when)} — ${esc(x.borrowed)}.</li>`).join('')}</ul><button class="linkbtn" data-mk-open="teachers">Their stories and sources →</button>`)}
      ${ch('unknown', 'VIII. What we do not know', `<ul class="mk-insp"><li>Where the land was before 1.8 billion years ago.</li><li>The exact height of ancient coasts and mountains: the maps are about 100 km to a pixel, and the lakes of the past are drawn only as far as their shorelines are dated.</li><li>Empire borders, drawn as hand sketches at dated moments — never as moving lines, because nothing here knows where they were in between.</li><li>The plants drawn on the close-up map: a sketch by era and climate, and the map says so.</li><li>For most animals, the colour of their skin, the sounds they made and how they behaved: those are the imagined parts of every painting.</li></ul><p class="mk-end">Made with care for curious readers of every age — and for anyone, person or machine, who reads it next. If something here is wrong, the sources are one tap away: check them.</p>`)}
    </section></div>`;
}
function openMaking(at) {
  const el = $('entry'); el.innerHTML = makingHTML(); el.hidden = false; el.dataset.key = ''; document.body.classList.add('entry-on');
  if (at) { const h = el.querySelector('#mk-' + at); if (h) h.scrollIntoView({ block: 'start' }); } else $('entryClose').focus();
}
// ── peer-reviewed sources ──
const cite = k => { const r = REFS[k]; return `<li>${esc(r.a)} (${r.y}). ${esc(r.t)}. <i>${esc(r.j)}</i>. <a href="https://doi.org/${esc(r.d)}" target="_blank" rel="noopener">doi.org/${esc(r.d)}</a></li>`; };
/* go to a timeline event and tell it, with its papers */
function showEvent(ev) { goTo(ev[0]); const src = evSources(ev); showFact(ev[2], '<b>' + esc(ev[3]) + '</b> — ' + esc(ev[4]) + src, src ? 15000 : 9000); }
/* a timeline event's papers, short enough for the little popup: “Som et al. 2012 · …”, each a link */
function evSources(ev) {
  const ks = ev[5] && SRCMAP['n:' + ev[5]]; if (!ks || !ks.length) return '';
  return '<div class="fp-src">📚 ' + ks.map(k => { const r = REFS[k], who = (r.a.split(',')[0] || '').replace(/ et al\.$/, '') + (r.a.includes(',') || / et al\.$/.test(r.a) ? ' et al.' : ''); return `<a href="https://doi.org/${esc(r.d)}" target="_blank" rel="noopener">${esc(who)} ${r.y}</a>`; }).join(' · ') + '</div>';
}
function srcHTML(target, title) {
  const ks = SRCMAP[target]; if (!ks || !ks.length) return '';
  return `<div class="label-sec sources"><h5>📚 ${title || 'Peer-reviewed sources'}</h5><ul>${ks.map(cite).join('')}</ul></div>`;
}
function allSourcesHTML() {
  const n = Object.keys(REFS).length, has = t => !!SRCMAP[t];
  const rate = (list, f) => { const k = list.filter(f).length; return `${k} of ${list.length}`; };
  const cov = [['animal entries', rate(ALL.filter(c => !c.hom), c => has('a:' + c.name))], ['human species', rate(HOMININS, h => has('h:' + h.id))], ['cultures', rate(CULTURES, c => has('c:' + c.id))],
    ['drowned sites', rate(DROWNED, d => has('d:' + d.id))], ['periods', rate(PERIODS, p => has('p:' + p.id))], ['food webs', rate(Object.keys(FOODWEBS), id => has('f:' + id))], ['discovery stories', rate(FINDS, f => has('x:' + f.id))], ['helps and threats', rate(SURVIVAL, v => has('v:' + v.id))], ['timeline events', rate(EVENTS, e => e[5] && has('n:' + e[5]))]];
  const keys = Object.keys(REFS).sort((x, y) => REFS[x].a.localeCompare(REFS[y].a) || REFS[x].y - REFS[y].y);
  return `<details class="fw-how all-src"><summary>📚 All ${n} peer-reviewed sources on this site</summary>
    <div class="src-note">Every reference is checked against the Crossref DOI registry — title, year and first author must match a registered paper before it can appear here. Coverage so far: ${cov.map(c => `${c[1]} ${c[0]}`).join(' · ')}. Entries without a listed source draw on standard references and museum summaries, and are being sourced one by one.</div>
    <ul>${keys.map(cite).join('')}</ul></details>`;
}
/* What the fossil record holds for a card (c.rec, from the Paleobiology Database at build time: tools/build_record.py): how many
   fossils of its genus the database lists and from how many dig sites, the age of those rocks, and who named it and when. These are
   counts of what scientists have entered, not of every fossil in every museum, and the line says whose they are. */
const maWords = x => x >= 10 ? Math.round(x).toLocaleString('en') : String(+x.toFixed(1));
const rockAge = (fa, la) => la <= 0.0117 ? `in rocks from ${fa >= 1 ? maWords(fa) + ' million' : Math.round(fa * 1000).toLocaleString('en') + ' thousand'} years old up to today`
  : fa < 1 ? `in rocks ${Math.round(fa * 1000).toLocaleString('en')}–${Math.round(la * 1000).toLocaleString('en')} thousand years old`
  : la < 1 ? `in rocks ${maWords(fa)} million to ${Math.round(la * 1000).toLocaleString('en')} thousand years old`
  : `in rocks ${maWords(fa)}–${maWords(la)} million years old`;
function recLine(c) {
  const r = c.rec; if (!r) return '';
  const [n, sites, attr, fa, la, g] = r, m = /^(.*?)\s+(\d{4})$/.exec(attr || '');
  const what = n === 1 ? `<b>one fossil</b> of <i>${esc(g)}</i>, from <b>one dig site</b>` : `<b>${n.toLocaleString('en')} fossils</b> of <i>${esc(g)}</i> from <b>${sites === 1 ? 'a single dig site' : sites.toLocaleString('en') + ' dig sites'}</b>`;
  const named = m ? ` It was named by ${esc(m[1].replace(/ et al\.$/, ' and colleagues'))} in ${m[2]}.` : '';
  return `<p class="rec">The Paleobiology Database, where scientists record fossil finds, lists ${what}, ${n >= 5 ? 'most of them ' : ''}${rockAge(fa, la)}.${named} <a class="pc-src" href="https://paleobiodb.org/data1.2/taxa/single.txt?name=${encodeURIComponent(g)}&show=attr,app,class" target="_blank" rel="noopener">Its record ↗</a></p>`;
}
function cardHTML(c, open) {
  const h = c.hom, L = [];
  const sec = (title, body) => body ? `<div class="label-sec"><h5>${title}</h5>${body}</div>` : '';
  if (open) {
    L.push(sizeHTML(c));
    L.push(`<div class="label-sec"><button class="linkbtn entry-open" data-entry="${c.key}">📖 Open its page in the atlas — to scale beside you</button></div>`);
    L.push(findLinks(c));
    L.push(treeLink(c));
    L.push(kinLink(c));
    L.push(siteLink(c));
    L.push(srcHTML(c.hom ? 'h:' + c.key : 'a:' + c.name));
    L.push(sec('🔎 How do we know?', [c.know ? esc(c.know) : '', recLine(c)].filter(Boolean).join('')));
    L.push(sec('❓ Still debated', esc(c.debate || '')));
    L.push(sec('📅 Dates still to check', esc(c.ageNote || '')));   // the card and the fossil database disagree (content/ages_reviewed.json)
    if (h) L.push(`<div class="label-sec"><button class="linkbtn" data-open-hom="${c.key}">Full profile in the Humans tab →</button></div>`);
    L.push(sec('📜 Discovery', esc(c.discovery || '')));
    L.push(sec('🧬 Classification', c.taxonomy ? `<span class="tax">${esc(c.taxonomy)}</span>` : ''));
    L.push(sec('👩‍🔬 Key researchers', esc(c.keyResearchers || '')));
    L.push(sec('📚 Reference', esc(c.citation || '')));
    L.push(picCredit(c));
    if (c.sites && c.sites.length) L.push(`<div class="found">📍 <b>Fossils found at:</b> ${c.sites.map(s => `<button class="linkbtn ps-site" data-lat="${s[0]}" data-lon="${s[1]}" title="This place through time">${esc(s[2])}</button>`).join(' · ')} <span style="opacity:.7">— shown on the map where those places were at the time. Tap a place to see it through 540 million years.</span></div>`);
  }
  return `<div class="creature-card${open ? ' active' : ''}" data-key="${c.key}">
    <div class="creature-top"><div class="creature-emoji">${picHTML(c, 'big') || monoHTML(c, 'big')}${SIL_HTTP && silOf(c) && silOf(c).lv === 2 ? '<small class="sil-rel">a relative</small>' : ''}</div><div class="creature-title">
      <div class="creature-name">${esc(c.name)}${c.nick ? `<i>${esc(c.nick)}</i>` : ''}</div>
      ${c.means ? `<div class="creature-means">“${esc(c.means)}”</div>` : ''}
      <div class="creature-size">${esc(c.size || '')}</div><div class="creature-lived">${esc(c.lived || '')}</div>
    </div></div>
    ${c.habitat ? `<div class="creature-habitat">🏠 ${esc(c.habitat)}</div>` : ''}
    <div class="creature-fact">${esc(c.fact)}</div>
    <div class="creature-chips"><span class="diet-chip diet-${c.g === 'plant' ? 'sun' : c.diet}">${DIET[c.g === 'plant' ? 'sun' : c.diet] || esc(c.diet)}</span><span class="habitat-badge">${TYPES[c.g][0]} ${TYPES[c.g][1]}</span>${c.weird ? '<span class="habitat-badge">🤪 Weird & wonderful</span>' : ''}${!open && SRCMAP[(c.hom ? 'h:' + c.key : 'a:' + c.name)] ? `<span class="habitat-badge" title="Peer-reviewed sources">📚 ${SRCMAP[(c.hom ? 'h:' + c.key : 'a:' + c.name)].length}</span>` : ''}${!open && (c.know || c.debate || c.ageNote) ? '<span class="habitat-badge">🔎 How do we know?</span>' : ''}</div>
    <div class="lineage">🧬 <b>${esc(c.path[0])}</b>${c.path.slice(1).map(s => ' › ' + esc(s)).join('')}</div>
    ${L.join('')}</div>`;
}
const rowHTML = (c, isAlive, tree) => `<div class="crow${isAlive ? ' alive' : ''}" data-key="${c.key}"><span class="e">${picHTML(c, 'row') || monoHTML(c, 'row')}</span><span class="n">${esc(c.name)}<small>${esc(tree ? c.size || '' : c.path.slice(1).join(' › ') || c.path[0])}</small></span><span class="w">${esc(c.lived || '')}</span></div>`;
// ── when each group lived: a range chart, oldest group at the top ──
const EXT_LINES = [[445, 'End-Ordovician'], [372, 'Late Devonian'], [252, 'The Great Dying'], [201, 'End-Triassic'], [66, 'The asteroid']];
function chartHTML() {
  const pool = ALL.filter(c => !S.weird || c.weird), x = t => (storyPos(t) / 10).toFixed(2);
  const spanOf = list => [Math.max(...list.map(c => c.t[0])), Math.min(...list.map(c => c.t[1]))];
  const row = (label, list, cls, attrs, color) => {
    const [a, b] = spanOf(list), alive = list.some(c => alive_(c));
    return `<div class="rc-row ${cls}${alive ? ' now' : ''}" ${attrs} title="${esc(label)}: ${esc(fmtLong(a))} → ${esc(fmtLong(b))} · ${list.length} on this site">
      <div class="rc-lab">${label}<small>${list.length}</small></div>
      <div class="rc-track"><div class="rc-bar" style="left:${x(a)}%;width:${Math.max(0.8, x(b) - x(a))}%;background:${color}"></div></div></div>`;
  };
  const alive_ = c => alive(c, S.t);
  const kinds = TYPE_ORDER.map(g => [g, pool.filter(c => c.g === g)]).filter(([, l]) => l.length).sort((p, q) => spanOf(q[1])[0] - spanOf(p[1])[0]);
  const COL = { micro: '#7fb3a8', plant: '#5fae62', invert: '#c98d4b', fish: '#4f9fd6', amphib: '#7bc47f', synapsid: '#c97a5b', reptile: '#9dbb5a', croc: '#6f9a5d', marine: '#3fb3c4', ptero: '#b78ad6', dino: '#e2a33a', bird: '#e2d05a', mammal: '#d2765c', hominin: '#f0c040' };
  let rows = '';
  for (const [g, list] of kinds) {
    rows += row(`${TYPES[g][0]} ${TYPES[g][1]}`, list, 'kind' + (S.type === g ? ' open' : ''), `data-chart-type="${g}"`, COL[g]);
    if (S.type === g) {
      const br = {}; list.forEach(c => (br[c.path[1] || c.path[0]] = br[c.path[1] || c.path[0]] || []).push(c));
      Object.entries(br).sort((p, q) => spanOf(q[1])[0] - spanOf(p[1])[0]).forEach(([b, l]) => { rows += row(esc(b), l, 'branch', `data-chart-branch="${esc(b)}" data-chart-of="${g}"`, COL[g]); });
    }
  }
  const ticks = [[539, '539 M'], [252, '252'], [66, '66'], [2.58, '2.6'], [0, 'now']];
  return `<div class="list-h">When each group lived<small>Oldest at the top. Tap a group to see its branches, a branch to list its animals.</small></div>
    <div class="rc"><div class="rc-axis"><div></div><div class="rc-track">${ticks.map(([t, l]) => `<span style="left:${x(t)}%">${l}</span>`).join('')}</div></div>
      <div class="rc-body">${EXT_LINES.map(([t, n]) => `<div class="rc-ext" style="left:calc(var(--lab) + (100% - var(--lab)) * ${x(t)} / 100)" title="${esc(n)} — ${t} million years ago"></div>`).join('')}
      <div class="rc-cur" style="left:calc(var(--lab) + (100% - var(--lab)) * ${x(S.t)} / 100)"></div>${rows}</div></div>
    <div class="hf-note">Bars span the animals on this site, so they show when each group appears here — not always its full history. Red lines are the five great mass extinctions; the white line is now on the timeline. Bars for groups alive at that moment are bright. Time is stretched toward the present so recent groups are visible.</div>`;
}
let lastKinView = false;
function renderLife() {
  if ((S.view === 'kin') !== lastKinView) { lastKinView = S.view === 'kin'; setTimeout(updateMarkers, 0); }   // the family's pins come and go with the view
  const scope = scopeItems().filter(c => !S.weird || c.weird);
  // chips: kinds present in this scope, then the branches of the chosen kind
  const counts = {}; scope.forEach(c => counts[c.g] = (counts[c.g] || 0) + 1);
  if (S.type !== 'all' && !counts[S.type]) counts[S.type] = 0;
  $('typeChips').innerHTML = `<button class="chip${S.type === 'all' ? ' on' : ''}" data-type="all">All<small>${scope.length}</small></button>` +
    TYPE_ORDER.filter(g => g in counts).map(g => `<button class="chip${S.type === g ? ' on' : ''}" data-type="${g}">${TYPES[g][0]} ${TYPES[g][1]}<small>${counts[g]}</small></button>`).join('');
  let items = scope.filter(c => S.type === 'all' || c.g === S.type);
  const bc = {}; if (S.type !== 'all') items.forEach(c => { if (c.path[1]) bc[c.path[1]] = (bc[c.path[1]] || 0) + 1; });
  if (S.branch !== 'all' && !bc[S.branch]) S.branch = 'all';
  const bks = Object.keys(bc).sort();
  $('dtypeChips').innerHTML = bks.length > 1 ? `<button class="chip${S.branch === 'all' ? ' on' : ''}" data-branch="all">All ${esc(TYPES[S.type][1].toLowerCase())}</button>` + bks.map(b => `<button class="chip${S.branch === b ? ' on' : ''}" data-branch="${esc(b)}">${esc(b)}<small>${bc[b]}</small></button>`).join('') : '';
  if (S.view === 'chart') { $('lifeList').innerHTML = chartHTML(); $('lifeCount').textContent = ''; return; }
  if (S.view === 'tree') { $('lifeList').innerHTML = treeHTML(); $('lifeCount').textContent = ''; return; }
  if (S.view === 'kin') { $('lifeList').innerHTML = kinHTML(); $('lifeCount').textContent = ''; return; }
  if (S.branch !== 'all') items = items.filter(c => c.path[1] === S.branch);
  const gi = c => TYPE_ORDER.indexOf(c.g);
  // 'known': best known first — the most fossils in the Paleobiology Database per million years of its life (c.pn, from the build's
  // date check), so 150 MYA leads with Apatosaurus, Allosaurus and Stegosaurus and 68 MYA with Triceratops and Tyrannosaurus, not
  // the ammonites of 340 million years; cards the database cannot score follow, shortest-lived first
  const known = c => (c.pn || 0) / Math.max(1, c.t[0] - c.t[1]);
  const cmp = { known: (a, b) => known(b) - known(a) || (a.t[0] - a.t[1]) - (b.t[0] - b.t[1]) || a.name.localeCompare(b.name), old: (a, b) => b.t[0] - a.t[0] || a.name.localeCompare(b.name), young: (a, b) => a.t[1] - b.t[1] || a.t[0] - b.t[0],
    name: (a, b) => a.name.localeCompare(b.name), size: (a, b) => (isNaN(b.len) ? -1 : b.len) - (isNaN(a.len) ? -1 : a.len),
    tree: (a, b) => gi(a) - gi(b) || a.c.localeCompare(b.c) || b.t[0] - a.t[0] }[S.sort];
  items = items.slice().sort(cmp);
  $('lifeCount').textContent = items.length + (items.length === 1 ? ' animal' : ' animals');
  const p = S.period, pad = slack(S.t);
  const title = S.q ? 'Search results' : S.scope === 'now' ? 'Alive ' + (S.t < 0.00005 ? 'today' : fmtAgo(S.t))
    : S.scope === 'view' ? (isFull() ? 'All of time in view' : 'Lived in the part of the timeline in view') : S.scope === 'period' ? 'Life of the ' + p.name : 'Every animal on the site';
  let html = `<div class="list-h">${esc(title)}${S.scope === 'now' && !S.q ? `<small>${esc(divAt(S.t, 1) || p.name)}</small>` : ''}</div>`;
  if (!items.length) {
    // nothing at this instant: offer the nearest in time, either side
    const pool = ALL.filter(typeOK);
    const before = pool.filter(c => c.t[1] > S.t).sort((a, b) => a.t[1] - b.t[1])[0], after = pool.filter(c => c.t[0] < S.t).sort((a, b) => b.t[0] - a.t[0])[0];
    html += `<div class="empty">${S.q ? 'No animal matches “' + esc(S.q) + '”.' : S.scope !== 'all' && S.period && S.period.lifeNote ? esc(S.period.lifeNote) : S.scope === 'now' ? 'No animal on this site is recorded at exactly this moment' + (S.type !== 'all' ? ' in this group' : '') + '.' : 'Nothing here' + (S.type !== 'all' ? ' in this group' : '') + '.'}<br>` +
      (S.scope === 'now' && !S.q ? [before && `<button class="linkbtn" data-jump="${before.key}">← earlier: ${esc(before.name)}</button>`, after && `<button class="linkbtn" data-jump="${after.key}">later: ${esc(after.name)} →</button>`].filter(Boolean).join(' ') : '') + '</div>';
  } else {
    const rich = S.scope === 'now' && !S.q && items.length <= 40 && S.sort !== 'tree';
    let last = [];
    for (const c of items) {
      if (S.sort === 'tree') {
        for (let d = 0; d < Math.min(3, c.path.length); d++) {
          if (c.path.slice(0, d + 1).join('›') !== last.slice(0, d + 1).join('›')) {
            const pre = c.path.slice(0, d + 1).join(' › '), n = items.filter(x => x.c === pre || x.c.startsWith(pre + ' › ')).length;
            html += `<div class="tree-h${d ? ' l' + (d + 1) : ''}">${d === 0 ? TYPES[c.g][0] + ' ' : ''}${esc(c.path[d])}<small>${n}</small></div>`;
          }
        }
        last = c.path;
      }
      html += (rich || c.key === S.sel) ? cardHTML(c, c.key === S.sel) : rowHTML(c, S.scope !== 'now' && alive(c, S.t, pad), S.sort === 'tree');
    }
  }
  $('lifeList').innerHTML = html;
}
function bindLife() {
  $('q').placeholder = 'Search ' + ALL.length + ' animals…';
  $('q').addEventListener('input', e => { S.q = e.target.value.trim().toLowerCase(); schedulePanel(120); });
  $('scopeSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; S.scope = b.dataset.scope; S.q = ''; $('q').value = ''; document.querySelectorAll('#scopeSeg button').forEach(x => x.classList.toggle('on', x === b)); if ((S.sort === 'old' || S.sort === 'known') && S.scope === 'all') { S.sort = 'tree'; $('sortSel').value = 'tree'; } renderLife(); });
  $('typeChips').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; S.type = b.dataset.type; S.branch = 'all'; updateMarkers(); renderLife(); });
  $('dtypeChips').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; S.branch = b.dataset.branch; updateMarkers(); renderLife(); });
  $('sortSel').addEventListener('change', e => { S.sort = e.target.value; renderLife(); });
  $('weirdBtn').addEventListener('click', () => { S.weird = !S.weird; $('weirdBtn').classList.toggle('on', S.weird); $('weirdBtn').setAttribute('aria-pressed', String(S.weird)); updateMarkers(); renderLife(); });
  $('treeBtn').addEventListener('click', () => setView(S.view === 'tree' ? 'list' : 'tree'));
  $('chartBtn').addEventListener('click', () => { S.view = S.view === 'chart' ? 'list' : 'chart'; $('treeBtn').classList.remove('on'); $('treeBtn').setAttribute('aria-pressed', 'false'); $('chartBtn').classList.toggle('on', S.view === 'chart'); $('chartBtn').setAttribute('aria-pressed', String(S.view === 'chart')); renderLife(); });
  $('lifeList').addEventListener('click', e => {
    const kt = e.target.closest('[data-chart-type]'); if (kt) { S.type = S.type === kt.dataset.chartType ? 'all' : kt.dataset.chartType; S.branch = 'all'; updateMarkers(); renderLife(); e.stopPropagation(); return; }
    const kb = e.target.closest('[data-chart-branch]'); if (kb) { S.type = kb.dataset.chartOf; S.branch = kb.dataset.chartBranch; S.view = 'list'; S.scope = 'all'; S.sort = 'old'; $('sortSel').value = 'old'; $('chartBtn').classList.remove('on'); document.querySelectorAll('#scopeSeg button').forEach(x => x.classList.toggle('on', x.dataset.scope === 'all')); updateMarkers(); renderLife(); e.stopPropagation(); }
  }, true);
  $('rollBtn').addEventListener('click', () => {
    const pool = ALL.filter(c => typeOK(c) && c.key !== S.sel && c.sites && c.sites.length);
    const c = pool[Math.floor(Math.random() * pool.length)]; if (!c) return;
    S.scope = 'now'; S.q = ''; $('q').value = ''; document.querySelectorAll('#scopeSeg button').forEach(x => x.classList.toggle('on', x.dataset.scope === 'now'));
    if (!isFull() && (c.t[0] < S.win[1] || c.t[1] > S.win[0])) setWindow(T_MAX, 0, true);
    select(c.key, { keep: true });
    showFact(mini(c), '<b>' + esc(c.name) + '</b> — ' + esc(c.fact));
  });
  $('lifeList').addEventListener('click', e => {
    const hom = e.target.closest('[data-open-hom]'); if (hom) { switchTab('humans'); return; }
    const kn = e.target.closest('[data-kin]'); if (kn) { e.stopPropagation(); S.kin = kn.dataset.kin; setView('kin'); updateMarkers(); return; }
    const kb = e.target.closest('[data-kin-back]'); if (kb) { e.stopPropagation(); setView('list'); updateMarkers(); return; }
    const j = e.target.closest('[data-jump]'); if (j) { select(j.dataset.jump, { keep: true }); return; }
    const ps = e.target.closest('.ps-site'); if (ps) { e.stopPropagation(); if (placeStoryAt) placeStoryAt(+ps.dataset.lat, +ps.dataset.lon, ps.textContent); return; }
    const el = e.target.closest('[data-key]'); if (el) select(el.dataset.key);
  });
}

// --- Human family ---
const hx = t => (1 - Math.sqrt(clamp(t, 0, 7) / 7)) * 100;
const shortName = n => n.replace(/^Australopithecus /, 'Au. ').replace(/^Paranthropus /, 'P. ').replace(/^Homo /, 'H. ').replace(/^Ardipithecus /, 'Ar. ').replace(/ (tchadensis|tugenensis|platyops)$/, '');
const GROUPS = { early: 'Earliest hominins', austral: 'Australopiths', paran: 'Robust australopiths', homo: 'Humans (Homo)' };
function profileHTML(h) {
  const li = a => '<ul>' + a.map(x => '<li>' + x + '</li>').join('') + '</ul>';
  const sec = (t, b) => `<div class="label-sec"><h5>${t}</h5>${b}</div>`;
  return `<div class="profile" data-key="${h.id}"><h3>${esc(h.name)}${h.nick ? `<span>${esc(h.nick)}</span>` : ''}</h3>
    <dl class="facts"><dt>When</dt><dd>${esc(h.lived)}</dd><dt>Where</dt><dd>${esc(h.where)}</dd><dt>Height</dt><dd>${esc(h.height)}</dd><dt>Weight</dt><dd>${esc(h.weight)}</dd>
    <dt>Brain</dt><dd>${h.brain ? 'about ' + years(h.brain) + ' cm³ <span style="color:var(--muted)">(ours: about 1,350)</span><div class="brain"><i style="width:${Math.min(100, h.brain / 14.5)}%"></i></div>' : 'Unknown'}</dd></dl>
    <div class="creature-fact">${esc(h.fact)}</div>
    ${sec('🔎 How do we know?', esc(h.know))}${sec('🏕 How they lived', esc(h.survive))}${sec('🌳 Where they fit in the family', esc(h.tree))}${sec('📜 Discovery', esc(h.discovery))}
    ${sec('🦴 Key fossils', li(h.fossils.map(f => '<b>' + esc(f[0]) + '</b> — ' + esc(f[1]))))}${sec('❓ Still unanswered', li(h.questions.map(esc)))}
    <div class="found">📍 <b>Found at:</b> ${h.sites.map(s => esc(s[2])).join(' · ')}</div>${srcHTML('h:' + h.id)}</div>`;
}
function renderHumans() {
  const hs = HOMININS.slice().sort((a, b) => b.t[0] - a.t[0]), pad = slack(S.t), sel = S.sel && BY_KEY[S.sel] && BY_KEY[S.sel].hom;
  const ticks = [[7, '7 M'], [6, '6'], [5, '5'], [4, '4'], [3, '3'], [2, '2'], [1, '1 M'], [0.5, '500k'], [0.1, '100k']];
  const rows = hs.map(h => {
    const x0 = hx(h.t[0]), x1 = hx(h.t[1]), right = (x0 + x1) / 2 > 52;
    return `<div class="hf-row${alive(h, S.t, pad) ? ' alive' : ''}${sel === h ? ' sel' : ''}" data-key="${h.id}" title="${esc(h.name)} — ${esc(h.lived)}">
      <div class="hf-bar g-${h.group}" style="left:${x0.toFixed(2)}%;width:${Math.max(0.6, x1 - x0).toFixed(2)}%"></div>
      <div class="hf-lab" style="${right ? `right:${(100 - x0 + 1.2).toFixed(2)}%` : `left:${(x1 + 1.2).toFixed(2)}%`}">${esc(shortName(h.name))}</div></div>`;
  }).join('');
  const ms = MILESTONES.slice().sort((a, b) => b[0] - a[0]).map(m => `<div class="ms-item${S.t > m[0] + pad ? ' future' : ''}" data-t="${m[0]}"><span class="when">${m[0] >= 1 ? m[0] + ' MYA' : years(Math.round(m[0] * 1e6)) + ' yrs'}</span><span>${m[1]}</span><div><b>${esc(m[2])}</b><span>${esc(m[3])}</span></div></div>`).join('');
  const nowList = hs.filter(h => alive(h, S.t, pad));
  $('pane-humans').innerHTML = `<div class="hf">
    <div class="hf-intro">The human family: every known branch of the last 7 million years. For most of that time several kinds of human lived at once — being the only one is new.</div>
    <div class="hf-chart" id="hfChart"><div style="position:relative;margin:0 8px">
      <div class="hf-axis">${ticks.map(([t, l]) => `<span style="left:${hx(t)}%">${l}</span>`).join('')}</div>${rows}
      <div class="hf-cursor" id="hfCursor"></div></div></div>
    <div class="hf-legend">${Object.keys(GROUPS).map(g => `<span><i class="g-${g}"></i>${GROUPS[g]}</span>`).join('')}</div>
    <div class="hf-note" id="hfNote"></div>
    <div class="sv" id="hfSurv">${survHTML()}</div>
    ${S.sel && S.sel.startsWith('old:') && OLDP[S.sel.slice(4)] ? oldHTML(OLDP[S.sel.slice(4)]) : S.sel && S.sel.startsWith('rt:') && TRD[S.sel.slice(3)] ? routeHTML(TRD[S.sel.slice(3)]) : S.sel && S.sel.startsWith('wk:') && WRK[S.sel.slice(3)] ? workHTML(WRK[S.sel.slice(3)]) : S.sel && S.sel.startsWith('emp:') && EMP[S.sel.slice(4)] ? empireHTML(EMP[S.sel.slice(4)]) : S.sel && S.sel.startsWith('bel:') && BEL[S.sel.slice(4)] ? beliefHTML(BEL[S.sel.slice(4)]) : S.sel && S.sel.startsWith('drw:') && DRW[S.sel.slice(4)] ? drownedHTML(DRW[S.sel.slice(4)]) : S.sel && S.sel.startsWith('cul:') && CUL[S.sel.slice(4)] ? cultureHTML(CUL[S.sel.slice(4)]) : sel ? profileHTML(sel) : `<div class="empty">${S.t > 7.05 ? '' : nowList.length ? 'Tap a bar — or a marker on the map — to meet them.' : ''}</div>`}
    <div class="ms"><div class="list-h" style="padding-left:2px">Ways of life <small>homes, settlements and cultures — tap one, or a pin on the map</small></div>${CULTURES.map(c => `<div class="ms-item cul-item${culActive(c) ? ' now' : ''}${S.sel === 'cul:' + c.id ? ' sel' : ''}" data-cul="${c.id}"><span class="when">${c.t[0] >= 1 ? c.t[0] + ' MYA' : years(Math.round(c.t[0] * 1e6 / 100) * 100) + ' yrs'}</span><span>${c.icon}</span><div><b>${esc(c.name)}</b><span>${esc(c.where)}</span></div></div>`).join('')}</div>
    ${histListsHTML()}
    <div class="ms"><div class="list-h" style="padding-left:2px">Drowned worlds <small>places people lived that are now under water — 🌊 on the map once flooded</small></div>${DROWNED.map(d => `<div class="ms-item cul-item drw-item${drwShown(d) ? ' now' : ''}${S.sel === 'drw:' + d.id ? ' sel' : ''}" data-drw="${d.id}"><span class="when">${d.drowned >= 0.001 ? years(Math.round(d.drowned * 1e6 / 100) * 100) + ' yrs' : Math.round(d.drowned * 1e6) + ' yrs'}</span><span>${d.icon}</span><div><b>${esc(d.name)}</b><span>${esc(d.where)} · ${esc(d.depth)}</span></div></div>`).join('')}</div>
    <div class="ms"><div class="list-h" style="padding-left:2px">Turning points</div>${ms}</div></div>`;
  lastSvKey = svKey();
  updateHumansCursor();
}
function updateHumansCursor() {
  const cur = $('hfCursor'); if (!cur) return;
  const pad = slack(S.t), on = S.t <= 7.05;
  cur.style.display = on ? '' : 'none'; cur.style.left = hx(S.t) + '%';
  const nowList = []; document.querySelectorAll('.hf-row').forEach(el => { const a = alive(BY_KEY[el.dataset.key], S.t, pad); el.classList.toggle('alive', a); if (a) nowList.push(BY_KEY[el.dataset.key].name); });
  document.querySelectorAll('.ms-item').forEach(el => el.classList.toggle('future', S.t > +el.dataset.t + pad));
  $('hfNote').innerHTML = on ? (nowList.length ? `<b style="color:#e6ebf5">${fmtAgo(S.t)}:</b> ${nowList.length} kind${nowList.length > 1 ? 's' : ''} of human relative alive — ${nowList.map(n => esc(shortName(n))).join(', ')}.` : `<b style="color:#e6ebf5">${fmtAgo(S.t)}:</b> no fossils of the human family are known from this moment.`)
    : `You are at ${fmtAgo(S.t)} — long before the human family. <button class="linkbtn" data-goto="7" style="margin-left:6px">Go to 7 million years ago</button>`;
}
function cultureHTML(c) {
  const sec = (t, b) => b ? `<div class="label-sec"><h5>${t}</h5>${esc(b)}</div>` : '';
  return `<div class="profile culture" data-key="cul:${c.id}"><h3 style="font-style:normal">${c.icon} ${esc(c.name)}</h3>
    <dl class="facts"><dt>When</dt><dd>${esc(c.when)}</dd><dt>Where</dt><dd>${esc(c.where)}</dd><dt>Who</dt><dd>${esc(c.who)}</dd></dl>
    ${sec('🏠 Homes and settlements', c.home)}${sec('🍖 Food', c.food)}${sec('🛠 Tools and inventions', c.tools)}${sec('🎨 Art and beliefs', c.beliefs)}
    ${sec('🔎 How do we know?', c.know)}${sec('❓ Still debated', c.debate)}
    <div class="found">📍 <b>On the map:</b> ${c.sites.map(s => esc(s[2])).join(' · ')}</div>${srcHTML('c:' + c.id)}</div>`;
}
function drownedHTML(d) {
  const sec = (t, b) => b ? `<div class="label-sec"><h5>${t}</h5>${esc(b)}</div>` : '';
  const now = S.t > d.lived[0] ? 'People had not arrived yet at this moment on the timeline.' : S.t > d.drowned ? 'At this moment on the timeline it is dry land — people are living here.' : 'At this moment on the timeline it is under water.';
  return `<div class="profile culture drowned" data-key="drw:${d.id}"><h3 style="font-style:normal">${d.icon} ${esc(d.name)}</h3>
    <dl class="facts"><dt>Where</dt><dd>${esc(d.where)}</dd><dt>People</dt><dd>${esc(fmtLong(d.lived[0]).replace(' ago', ''))} → ${esc(fmtLong(d.lived[1]))}</dd><dt>Drowned</dt><dd>${esc(fmtLong(d.drowned))}</dd><dt>Today</dt><dd>${esc(d.depth)}</dd><dt>Why</dt><dd>${CAUSE[d.cause]}</dd></dl>
    <div class="drw-now">${now}</div>
    <div class="creature-fact">${esc(d.story)}</div>${sec('🔎 How do we know?', d.know)}${sec('❓ Still debated', d.debate)}
    <div class="found">📍 <b>On the map:</b> ${esc(d.site[2])}</div>${srcHTML('d:' + d.id)}</div>`;
}
function selectDrowned(id, fromMap) {
  const d = DRW[id]; if (!d) return;
  S.sel = 'drw:' + id; WorldMap.select(S.sel);
  if (S.tab !== 'humans') switchTab('humans');
  const target = tidy((d.lived[0] + d.lived[1]) / 2);
  const look = () => { const pl = placeCache['d' + id]; if (pl) lookAt(pl.at); };
  if (!fromMap && Math.abs(S.t - target) > Math.max(0.0005, target * 0.15)) {
    const sp = Math.max(0.02, d.lived[0] * 1.6);
    if (isFull() || span() > sp * 3 || target > S.win[0] || target < S.win[1]) setWindow(Math.min(T_MAX, sp), 0, true);
    goTo(target, () => { updatePlaces(); look(); renderHumans(); });
  } else { updatePlaces(); look(); }
  renderHumans();
  if (fromMap && window.innerWidth < 768) showFact(d.icon, '<b>' + esc(d.name) + '</b> — ' + esc(d.story));
  setTimeout(() => { const el = document.querySelector('#pane-humans .profile'); if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 80);
}
function selectCulture(id, fromMap) {
  const c = CUL[id]; if (!c) return;
  const key = 'cul:' + id;
  S.sel = key; WorldMap.select(key);
  const look = () => { const pl = placeCache['c' + id + '0']; if (pl) lookAt(pl.at); };
  if (S.tab !== 'humans') switchTab('humans');
  if (!culActive(c)) {
    const mid = tidy((c.t[0] + c.t[1]) / 2);
    // zoom the timeline so a short-lived culture is wide enough to see
    const sp = Math.max(0.02, (c.t[0] - c.t[1]) * 4, mid * 0.5);
    if (isFull() || span() > sp * 3 || mid > S.win[0] || mid < S.win[1]) { const a = Math.min(T_MAX, mid + sp / 2); setWindow(a, Math.max(0, a - sp), true); }
    goTo(mid, () => { updatePlaces(); look(); renderHumans(); });
  } else { updatePlaces(); look(); }
  renderHumans();
  if (fromMap && window.innerWidth < 768) showFact(c.icon, '<b>' + esc(c.name) + '</b> — ' + esc(c.home));
  setTimeout(() => { const el = document.querySelector('#pane-humans .profile'); if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 80);
}
function bindHumans() {
  $('pane-humans').addEventListener('click', e => {
    const g = e.target.closest('[data-goto]'); if (g) { if (!isFull() && S.win[0] < 7) setWindow(10, 0, true); goTo(+g.dataset.goto); return; }
    const hl = e.target.closest('[data-hl]'); if (hl) { S.histOff = S.histOff || {}; S.histOff[hl.dataset.hl] = !S.histOff[hl.dataset.hl]; updatePlaces(); renderHumans(); return; }
    const hg = e.target.closest('[data-hist-go]'); if (hg) { travel(tOfYear(1), () => { updatePlaces(); renderHumans(); }); return; }
    const yr = e.target.closest('[data-year]'); if (yr) { travel(tOfYear(+yr.dataset.year + 1), () => { updatePlaces(); renderHumans(); }); return; }
    const od = e.target.closest('[data-old]'); if (od) { selectHist('old', od.dataset.old); return; }
    const rt = e.target.closest('[data-rt]'); if (rt) { selectHist('rt', rt.dataset.rt); return; }
    const wk = e.target.closest('[data-wk]'); if (wk) { selectHist('wk', wk.dataset.wk); return; }
    const em = e.target.closest('[data-emp]'); if (em) { selectEmpire(em.dataset.emp); return; }
    const be = e.target.closest('[data-bel]'); if (be) { selectBelief(be.dataset.bel); return; }
    const dw = e.target.closest('.drw-item'); if (dw) { selectDrowned(dw.dataset.drw); return; }
    const cu = e.target.closest('.cul-item'); if (cu) { selectCulture(cu.dataset.cul); return; }
    const m = e.target.closest('.ms-item'); if (m) { goTo(+m.dataset.t); return; }
    const r = e.target.closest('.hf-row'); if (r) select(r.dataset.key);
  });
}

// --- Family trees: who branched from whom ---
// Hang every animal on the branch with the longest matching lineage path, once per tree.
const TREE_BUILT = {};
function buildTree(T) {
  if (TREE_BUILT[T.id]) return TREE_BUILT[T.id];
  const nodes = []; let seq = 0;
  const prep = (n, parent, depth) => {
    n.id = T.id + seq++; n.parent = parent; n.depth = depth; n.own = []; nodes.push(n);
    if (n.auto) {     // one folded-away twig per group under this path
      const claimed = nodes.concat(allPaths(T.root)).flatMap(x => x.paths || []);
      const groups = [...new Set(ALL.filter(c => c.path[0] === n.paths[0] && c.path[1]).map(c => c.path[0] + ' › ' + c.path[1]))].filter(p => !claimed.includes(p));
      n.kids = groups.map(p => ({ n: p.split(' › ')[1], paths: [p], twig: true }));
    }
    (n.kids || []).forEach(k => prep(k, n, k.trunk ? depth : depth + 1));
  };
  const allPaths = n => [n].concat((n.kids || []).flatMap(allPaths));
  prep(T.root, null, 0);
  for (const c of ALL) {
    const ps = c.path.join(' › '); let best = null, len = -1;
    for (const n of nodes) for (const p of n.paths || []) if ((ps === p || ps.startsWith(p + ' › ')) && p.length > len) { best = n; len = p.length; }
    if (best) best.own.push(c);
  }
  const total = n => { n.all = n.own.concat((n.kids || []).flatMap(total)); n.t0 = Math.max(0, ...n.all.map(c => c.t[0])); n.t1 = n.all.length ? Math.min(...n.all.map(c => c.t[1])) : 0; return n.all; };
  total(T.root);
  for (const n of nodes) if (n.auto) n.kids.sort((a, b) => b.t0 - a.t0);
  return TREE_BUILT[T.id] = { nodes, max: T.root.t0, byId: Object.fromEntries(nodes.map(n => [n.id, n])) };
}
function treeHTML() {
  const T = TREES.find(t => t.id === S.tree) || TREES[0], B = buildTree(T), open = S.treeOpen || (S.treeOpen = {});
  const x = t => (100 * (1 - t / B.max)).toFixed(2), pad = slack(S.t);
  const sel = S.sel && BY_KEY[S.sel];
  if (sel) for (const n of B.nodes) if (n.own.includes(sel)) { open[n.id] = true; for (let p = n.parent; p; p = p.parent) if (p.auto) open[p.id] = true; }   // show where the chosen animal hangs
  const row = n => {
    if (n.twig && !open[n.parent.id]) return '';
    const live = n.all.length && S.t <= n.t0 + pad && S.t >= n.t1 - pad, isOpen = !!open[n.id], kids = n.kids || [];
    const members = isOpen ? n.own.slice().sort((a, b) => b.t[0] - a.t[0]) : [];
    return `<div class="tn${n.trunk || !n.parent ? ' trunk' : ''}${n.twig ? ' twig' : ''}${live ? ' live' : ''}${isOpen ? ' open' : ''}" style="--d:${n.depth + (n.twig ? 1 : 0)}">
      <button class="tn-head" data-node="${n.id}" aria-expanded="${isOpen}">
        <span class="tn-name">${n.trunk ? '<i class="tn-arrow">↓</i>' : ''}${esc(n.n)}${n.sci ? ` <em>${esc(n.sci)}</em>` : ''}</span>${n.link ? '' : `<span class="tn-n">${n.all.length}</span>`}
        <span class="tn-bar">${n.all.length ? `<i style="left:${x(n.t0)}%;width:${Math.max(1.2, x(n.t1) - x(n.t0)).toFixed(2)}%"></i>` : ''}${S.t <= B.max ? `<b style="left:${x(S.t)}%"></b>` : ''}</span>
      </button>
      ${n.step ? `<div class="tn-step"><b>＋</b> ${esc(n.step)}</div>` : ''}${n.link ? `<div class="tn-link">${n.note ? esc(n.note) + ' ' : ''}<button class="linkbtn" data-tree="${n.link}">🌳 Open ${esc((TREES.find(t => t.id === n.link) || {}).title || '')} →</button></div>` : ''}
      ${isOpen ? `<div class="tn-body">${n.note ? `<p>${esc(n.note)}</p>` : ''}${n.debate ? `<p class="tn-deb">❓ ${esc(n.debate)}</p>` : ''}
        ${n.all.length ? `<p class="tn-when">${esc(fmtLong(n.t0).replace(' ago', ''))} → ${esc(fmtLong(n.t1))} · from the ${n.all.length} in this app</p>` : ''}
        ${members.length ? `<div class="tn-mem">${members.map(c => `<button class="chip${c.key === S.sel ? ' on' : ''}${alive(c, S.t, pad) ? ' now' : ''}" data-key="${c.key}">${mini(c)} ${esc(c.name)}</button>`).join('')}</div>` : ''}
        ${n.auto ? `<p class="tn-when">${kids.length} groups branch from here — listed below.</p>` : !members.length && kids.length ? `<p class="tn-when">Its members are on the branches below.</p>` : ''}
        ${sel && n.own.includes(sel) ? cardHTML(sel, true) : ''}</div>` : ''}
    </div>${kids.filter(k => !k.trunk).map(row).join('')}${kids.filter(k => k.trunk).map(row).join('')}`;
  };
  const ticks = []; for (let t = Math.ceil(B.max / 50) * 50; t >= 0; t -= 50) if (t <= B.max) ticks.push(t);
  return `<div class="tree">
    <div class="chips" id="treeChips">${TREES.map(t => `<button class="chip${t === T ? ' on' : ''}" data-tree="${t.id}">${t.icon} ${esc(t.title)}</button>`).join('')}<button class="chip" data-tree="humans">🧍 The human family →</button></div>
    <div class="hf-intro">${esc(T.intro)}</div>
    <div class="tn-key"><span><i class="k-trunk"></i>the main trunk</span><span><b>＋</b> a new feature, inherited by everything below</span><span><i class="k-bar"></i>when its members lived (${ticks.map(t => t || 'today').join(' · ')} million years ago)</span><span>number = animals in this app · tap a branch to open it</span></div>
    ${row(T.root)}
    <div class="ins-sec tn-debate"><h4>❓ Where the experts disagree</h4>${esc(T.debate)}</div>
    ${srcHTML('t:' + T.id, 'Sources for this tree')}</div>`;
}
// which tree, and which branch, an animal hangs on (the first tree that has it)
function treeOf(c) { for (const T of TREES) { const n = buildTree(T).nodes.find(n => n.own.includes(c)); if (n) return [T, n]; } return null; }
const treeLink = c => { if (c.hom) return ''; const h = treeOf(c); return h ? `<div class="found">🌳 <b>Family tree:</b> <button class="linkbtn" data-tree-go="${h[0].id}" data-tk="${c.key}">${esc(h[1].n)} · ${esc(h[0].title)}</button></div>` : ''; };
// ── kin through time: every member of an animal's family branch, on one time axis and on the map ──
// The branch is the deepest part of the card's lineage with at least three animals on this site.
const KIN = (() => { const g = {}; ALL.forEach(c => { if (c.hom) return; for (let i = 2; i <= c.path.length; i++) { const k = c.path.slice(0, i).join(' › '); (g[k] = g[k] || []).push(c); } }); return g; })();
const kinOf = c => { if (c.hom) return null; for (let i = c.path.length; i >= 2; i--) { const k = c.path.slice(0, i).join(' › '); if (KIN[k] && KIN[k].length >= 3) return { key: k, label: c.path[i - 1], list: KIN[k] }; } return null; };
const kinLink = c => { const k = kinOf(c); return k ? `<div class="found">🕰 <b>Through time:</b> <button class="linkbtn" data-kin="${esc(k.key)}">All ${k.list.length} ${esc(k.label.toLowerCase())} through time →</button></div>` : ''; };
// ── life at the site (data_sites.js): one fossil site at its own time, drawn from what was found there ──
const SITE = Object.fromEntries(SITE_SCENES.map(s => [s.id, s]));
const siteLink = c => { const s = SITE_SCENES.find(x => x.open.includes(c.name)); return s ? `<div class="found">🏞 <b>At the site:</b> <button class="linkbtn" data-site="${s.id}">See life at ${esc(s.name.replace(/^The /, 'the '))} →</button></div>` : ''; };
function openSite(id) {
  sheetDown();                                     // on a phone the scene needs the whole map
  const s = SITE[id]; if (!s) return;
  if (S.story) stopStory(); if (S.scene) stopScene(); stopPlay();
  S.site = id;
  const el = $('siteScene'), name = s.name.replace(/^The /, 'the ');
  el.innerHTML = `<div class="ss-top"><b>🏞 Life at ${esc(name)}</b><span>${esc(s.where)} · ${esc(s.when)}</span><button data-site-close aria-label="Close">✕</button></div>
    <div class="ss-blurb">${esc(s.blurb)}</div><canvas id="ssCv" aria-label="A picture of the animals found at this site"></canvas>
    <div class="ss-cap">A picture built from the finds at this site. Every animal is drawn to scale, and the bars below compare them with a person; where a size is an estimate, the list says where it comes from. Poses and plants are guesses.</div>
    <div class="ss-more"><div class="label-sec"><h5>🏞 The place</h5>${esc(s.setting)}</div><div class="label-sec"><h5>🪨 The rock</h5>${esc(s.rock)}</div><div class="label-sec"><h5>🌿 Plants</h5>${esc(s.plants)}</div>
      <div class="label-sec"><h5>🦴 Who was found here</h5><ol class="ss-cast">${s.cast.map(c => `<li>${SIL_HTTP && c.sil && SIL[c.sil] ? `<span class="ico ico-sil" aria-hidden="true" style="-webkit-mask-image:url(${SIL[c.sil].f});mask-image:url(${SIL[c.sil].f})"></span>` : c.emoji} <b>${esc(c.name)}</b> — ${esc(c.note)} <i>(${esc(c.size)}${c.basis ? ': ' + esc(c.basis.text) : ''})</i>${c.sil && SIL[c.sil] && SIL[c.sil].level !== 'own' ? ` <span class="ss-rel">· drawn with the outline of ${SIL[c.sil].level === 'member' ? 'one member of the group' : 'a relative'}, <i>${esc(SIL[c.sil].of)}</i></span>` : ''}</li>`).join('')}</ol></div>
      <div class="label-sec ss-credits"><h5>✒️ Silhouettes</h5>From <a href="https://www.phylopic.org" target="_blank" rel="noopener">PhyloPic</a>, free to use: ${s.cast.filter(c => c.sil && SIL[c.sil]).map(c => { const k = SIL[c.sil]; return `${esc(c.name)} by <a href="https://www.phylopic.org/images/${esc(k.img)}" target="_blank" rel="noopener">${esc(k.by)}</a> (<a href="${esc(k.licUrl)}" target="_blank" rel="noopener">${esc(k.lic)}</a>)`; }).join('; ')}.</div>
      <div class="label-sec"><h5>🔎 How do we know?</h5>${esc(s.know)}</div><div class="label-sec"><h5>❓ Still debated</h5>${esc(s.debate)}</div>${srcHTML('z:' + id)}</div>`;
  el.classList.add('show'); el.scrollTop = 0;
  requestAnimationFrame(() => drawSite(s));
}
function closeSite() { S.site = null; $('siteScene').classList.remove('show'); }
/* the picture: sky, far bank, river, sandbank, near bank, each animal in its place, then a strip of bars showing how long
   the animals were, to scale, beside a grown-up person. The pictures themselves are not to scale (an emoji is as tall as
   it is wide); an animal with no known length gets no bar. On a narrow screen numbers stand in for the names. */
/* PhyloPic silhouettes (silhouettes-data.js, files in tiles/sil): loaded once, then tinted to the ink they are drawn in */
const silImgs = {}, silTint = {};
function silImg(key, onload) {
  const s = SIL[key]; if (!s) return null;
  let im = silImgs[key];
  if (!im) { im = silImgs[key] = new Image(); im.onload = () => onload && onload(); im.src = s.f; }
  return im.complete && im.naturalWidth ? im : null;
}
function silInk(key, ink) {
  const id = key + ink; if (silTint[id]) return silTint[id];
  const im = silImgs[key], cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight;
  const x = cv.getContext('2d'); x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = ink; x.fillRect(0, 0, cv.width, cv.height);
  return (silTint[id] = cv);
}
function drawSite(s) {
  const cv = $('ssCv'); if (!cv) return;
  const W = cv.clientWidth || 600, narrow = W < 560, known = s.cast.filter(a => a.len), strip = 26 + (known.length + 1) * (narrow ? 17 : 19);
  const Hs = Math.round(Math.min(W * (narrow ? 0.62 : 0.5), 400)), H = Hs + strip, dpr = window.devicePixelRatio || 1;
  cv.width = W * dpr; cv.height = H * dpr; cv.style.height = H + 'px';
  const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const sky = c.createLinearGradient(0, 0, 0, Hs * 0.45); sky.addColorStop(0, '#f6dfae'); sky.addColorStop(1, '#ecc98d'); c.fillStyle = sky; c.fillRect(0, 0, W, Hs);
  c.fillStyle = '#b79a63'; c.beginPath(); c.moveTo(0, Hs * 0.44); for (let x = 0; x <= W; x += W / 12) c.lineTo(x, Hs * (0.43 + 0.012 * Math.sin(x / W * 9))); c.lineTo(W, Hs * 0.5); c.lineTo(0, Hs * 0.5); c.fill();
  for (const fx of [0.04, 0.1, 0.72, 0.95]) { const x = W * fx, y = Hs * 0.44, h = Hs * 0.14; c.fillStyle = '#4f6b3a'; c.beginPath(); c.moveTo(x, y - h); c.lineTo(x - h * 0.22, y); c.lineTo(x + h * 0.22, y); c.fill(); }
  const wat = c.createLinearGradient(0, Hs * 0.48, 0, Hs * 0.86); wat.addColorStop(0, '#7aa6b3'); wat.addColorStop(1, '#3f6d82'); c.fillStyle = wat; c.fillRect(0, Hs * 0.48, W, Hs * 0.38);
  c.strokeStyle = 'rgba(255,255,255,0.28)'; c.lineWidth = 1; for (let i = 0; i < 9; i++) { const y = Hs * (0.5 + i * 0.038), x0 = W * ((i * 0.37) % 1); c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + W * 0.12, y); c.stroke(); }
  c.fillStyle = '#e5cd96'; c.beginPath(); c.ellipse(W * 0.7, Hs * 0.62, W * 0.13, Hs * 0.035, 0, 0, 7); c.fill();
  c.fillStyle = '#c7a568'; c.beginPath(); c.moveTo(0, Hs * 0.86); for (let x = 0; x <= W; x += W / 10) c.lineTo(x, Hs * (0.86 - 0.01 * Math.cos(x / W * 7))); c.lineTo(W, Hs); c.lineTo(0, Hs); c.fill();
  const SIZE = { bank: 0.07, edge: 0.085, air: 0.05, sand: 0.045, water: 0.048 }, picUnit = W * 0.26 / Math.max(...s.cast.map(a => a.len || 0));
  const PLACE = { air: [[0.6, 0.2], [0.84, 0.13]], bank: [[0.2, 0.455], [0.4, 0.455], [0.52, 0.455], [0.63, 0.455]], edge: [[0.2, 0.93]], sand: [[0.7, 0.625]], water: [[0.46, 0.6], [0.58, 0.75], [0.84, 0.78], [0.33, 0.78], [0.94, 0.66]] };
  const used = {}, drawn = {}, labels = [], later = [];
  const tint = () => { c.fillStyle = 'rgba(120,170,190,0.16)'; c.fillRect(0, Hs * 0.5, W, Hs * 0.36); };
  s.cast.forEach((a, n) => {
    const i = used[a.zone] = (used[a.zone] || 0) + 1, p = PLACE[a.zone][i - 1] || PLACE[a.zone][0];
    const x = W * p[0], y = Hs * p[1], px = Math.max(18, W * SIZE[a.zone]);
    const im = a.sil && silImg(a.sil, () => { if (S.site === s.id) drawSite(s); });
    if (im) {                                                    // a silhouette: its width is the animal’s length, to scale, when the length is known
      const sl = SIL[a.sil], w = a.len ? a.len * picUnit : Math.max(26, W * (a.zone === 'bank' || a.zone === 'edge' ? 0.085 : 0.06)), h = w * sl.h / sl.w;
      const paint = () => { c.save(); c.globalAlpha = a.len ? 0.95 : 0.55; c.drawImage(silInk(a.sil, a.zone === 'water' ? '#17384a' : '#3a2410'), x - w / 2, y - h, w, h); c.restore(); };
      if (a.zone === 'water') paint(); else later.push(paint);   // swimmers go under the water’s tint; everything else stands in front of it
      drawn[a.name] = { x, y, w, h, sil: true };
    } else {
      c.save(); c.font = `${px}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'bottom';
      if (a.zone === 'water') c.globalAlpha = 0.8;
      c.fillText(a.emoji, x, y); c.restore();
      drawn[a.name] = { x, y, px, sil: false };
    }
    labels.push([x, y + 2, a.name, a.size, n + 1, drawn[a.name].w || 18]);
  });
  tint(); later.forEach(f => f());
  const boxes = [];
  for (const [x, y, nm, sz, num, pw] of labels) {
    if (narrow) { const bx = Math.min(W - 10, x + Math.min(pw / 2, 30) + 6); c.beginPath(); c.arc(bx, y - 4, 8, 0, 7); c.fillStyle = 'rgba(46,26,8,0.85)'; c.fill(); c.fillStyle = '#fff'; c.font = '700 10px Inter,system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(num, bx, y - 4); continue; }
    c.font = '700 11px Inter,system-ui,sans-serif'; const w1 = c.measureText(nm).width; c.font = 'italic 10px Inter,system-ui,sans-serif'; const w = Math.max(w1, c.measureText(sz).width) + 8;
    let ty = y; for (let k = 0; k < 6 && boxes.some(b => x - w / 2 < b[0] + b[2] && x + w / 2 > b[0] && ty < b[1] + b[3] && ty + 26 > b[1]); k++) ty += 13;
    boxes.push([x - w / 2, ty, w, 26]);
    c.fillStyle = 'rgba(250,240,215,0.9)'; c.fillRect(x - w / 2, ty, w, 26);
    c.textAlign = 'center'; c.textBaseline = 'top'; c.fillStyle = '#2e1a08'; c.font = '700 11px Inter,system-ui,sans-serif'; c.fillText(nm, x, ty + 1);
    c.fillStyle = '#6a4a26'; c.font = 'italic 10px Inter,system-ui,sans-serif'; c.fillText(sz, x, ty + 14);
  }
  if (!narrow) { c.fillStyle = '#4f6b3a'; c.font = 'italic 10px Inter,system-ui,sans-serif'; c.textAlign = 'left'; c.textBaseline = 'top'; c.fillText('conifers (from petrified wood)', W * 0.02, Hs * 0.235); }
  // how long were they? bars to scale, longest first, with a grown-up person (about 1.7 m) for comparison
  c.fillStyle = '#1b2230'; c.fillRect(0, Hs, W, strip);
  c.fillStyle = '#e8b75a'; c.font = `700 ${narrow ? 11 : 12}px Inter,system-ui,sans-serif`; c.textAlign = 'left'; c.textBaseline = 'top';
  c.fillText('How long were they? Bars to scale', 10, Hs + 7);
  const rows = known.slice().sort((p, q) => q.len - p.len).map(a => [a.name, a.len, a.size]).concat([['a grown-up person', 1.7, 'about 1.7 m tall']]);
  c.font = `${narrow ? 10 : 11}px Inter,system-ui,sans-serif`;
  const nameW = Math.max(narrow ? 100 : 150, 18 + Math.max(...rows.map(r => c.measureText(r[0]).width))), unit = (W - nameW - 90) / Math.max(...rows.map(r => r[1])), bars = {};
  rows.forEach(([nm, len, sz], i) => {
    const y = Hs + 26 + i * (narrow ? 17 : 19);
    c.fillStyle = '#d8e1ee'; c.font = `${narrow ? 10 : 11}px Inter,system-ui,sans-serif`; c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillText(nm, 10, y + 6);
    c.fillStyle = nm === 'a grown-up person' ? '#9fb3d1' : '#e07a4c'; c.fillRect(nameW, y + 1, len * unit, 10);
    c.fillStyle = '#9fb3d1'; c.font = `italic ${narrow ? 9.5 : 10}px Inter,system-ui,sans-serif`; c.fillText(sz, nameW + len * unit + 6, y + 6);
    bars[nm] = len * unit;
  });
  S.siteDrawn = drawn; S.siteBars = bars;
}
/* Silhouettes for every animal card (SILA/SILI in silhouettes-data.js, pictures in tiles/sil/p): on the map pins, the
   cards and the lists. Only over http(s), as on the live site: a picture opened from a file would stop the map reading
   its own pixels. Until a picture loads, and for the cards without one, the emoji stays. */
const SIL_HTTP = /^https?:$/.test(location.protocol);
const LIC_NAME = ['CC0 1.0', 'public domain', 'CC BY 3.0', 'CC BY 4.0'];
const LIC_URL = ['https://creativecommons.org/publicdomain/zero/1.0/', 'https://creativecommons.org/publicdomain/mark/1.0/', 'https://creativecommons.org/licenses/by/3.0/', 'https://creativecommons.org/licenses/by/4.0/'];
function silOf(c) {
  const a = !c.hom && typeof SILA !== 'undefined' && SILA[c.name]; if (!a) return null;
  const i = SILI[a[0]]; return { k: a[0], lv: a[1], w: i[0], h: i[1], by: i[2], lic: i[3], of: i[4], img: i[5] };
}
const pinPics = {};
let picTimer = 0;
function pinPic(k) {
  let e = pinPics[k];
  if (!e) {
    e = pinPics[k] = { cv: null }; const im = new Image();
    im.onload = () => {
      const sc = Math.min(112 / im.naturalWidth, 112 / im.naturalHeight), w = Math.max(1, Math.round(im.naturalWidth * sc)), h = Math.max(1, Math.round(im.naturalHeight * sc));
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d');
      x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, w, h); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#3a2410'; x.fillRect(0, 0, w, h);
      e.cv = cv; clearTimeout(picTimer); picTimer = setTimeout(() => WorldMap.redraw(), 60);
    };
    im.src = 'tiles/sil/p/' + k + '.png';
  }
  return e.cv;
}
const picFn = c => { const s = SIL_HTTP && silOf(c); return s ? () => pinPic(s.k) : undefined; };
const picHTML = (c, cls) => { const s = SIL_HTTP && silOf(c); if (!s) return ''; const u = `url(tiles/sil/p/${s.k}.png)`;
  return `<span class="sil-pic ${cls}" role="img" aria-label="${esc(c.name)}" style="-webkit-mask-image:${u};mask-image:${u}"></span>`; };
function picCredit(c) {
  const s = SIL_HTTP && silOf(c); if (!s) return '';
  return `<div class="label-sec sil-credit"><h5>✒️ The picture</h5>${s.lv === 2 ? `This is the outline of a relative, <i>${esc(s.of)}</i>: there is no free drawing of ${esc(c.name)} itself yet. ` : s.lv === 1 ? `This is one member of the group, <i>${esc(s.of)}</i>. ` : ''}Silhouette by <a href="https://www.phylopic.org/images/${esc(s.img)}" target="_blank" rel="noopener">${esc(s.by || 'an unnamed artist')}</a> (<a href="${LIC_URL[s.lic]}" target="_blank" rel="noopener">${LIC_NAME[s.lic]}</a>), from <a href="https://www.phylopic.org" target="_blank" rel="noopener">PhyloPic</a>.</div>`;
}
function picCreditsHTML() {
  if (!SIL_HTTP || typeof SILI === 'undefined') return '';
  const by = {}; for (const [k, i] of Object.entries(SILI)) { const n = i[2] || 'unnamed artists'; (by[n] = by[n] || { n: 0, lic: new Set() }).n++; by[n].lic.add(i[3]); }
  const rows = Object.entries(by).sort((a, b) => b[1].n - a[1].n || a[0].localeCompare(b[0]));
  return `<div class="sil-credits"><div class="insp-h"><b>The animal silhouettes</b> · PhyloPic</div><div class="insp-w">${Object.keys(SILI).length} drawings by ${rows.length} scientists and artists, used under CC0, public domain or CC BY. Each card names its artist and whether the outline is of the animal itself, one member of its group, or a relative.</div><div class="insp-b">${rows.map(([n, v]) => `${esc(n)} (${v.n}; ${[...v.lic].sort().map(l => `<a href="${LIC_URL[l]}" target="_blank" rel="noopener">${LIC_NAME[l]}</a>`).join(', ')})`).join(' · ')}</div></div>`;
}
/* Icons instead of emoji (icon_map.js → icons-data.js). ico(name) is an inline line icon; emo(e) is the icon, or the
   silhouette of a real animal, standing for an emoji; iconize(root) swaps them into rendered text, and an observer does
   it for everything the page draws later. An emoji not in the table stays as it is. Animals with no silhouette get a
   lettered roundel (monogram), as on a printed map: no invented shape. */
const ICON_ATTR = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
const ico = (n, cls) => ICONS[n] ? `<svg class="ico${cls ? ' ' + cls : ''}" ${ICON_ATTR}>${ICONS[n].map(([t, a]) => `<${t} ${Object.entries(a).map(([k, v]) => `${k}="${v}"`).join(' ')}/>`).join('')}</svg>` : '';
const EMO_BASE = e => e.replace(/️/g, '');
const EMO_I = {}, EMO_S = {};
for (const [e, n] of Object.entries(EMOJI_ICON)) if (ICONS[n]) EMO_I[EMO_BASE(e)] = n;
for (const [e, n] of Object.entries(EMOJI_SIL)) if (typeof SILA !== 'undefined' && SILA[n]) EMO_S[EMO_BASE(e)] = SILA[n][0];
// every emoji matched here is really replaced (or the observer would chase its own tail): an animal stand-in falls back
// to a line icon where its silhouette cannot load (a page opened from a file)
const EMO_FALL = e => /^(🐟|🦈|🐋|🐬)$/u.test(e) ? 'fish' : /^(🐧|🦤|🦅|🦆)$/u.test(e) ? 'bird' : 'paw-print';
const EMO_RE = new RegExp('(?:' + [...new Set([...Object.keys(EMO_I), ...Object.keys(EMO_S)])].sort((a, b) => b.length - a.length)
  .map(e => e.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\uFE0F?').join('|') + ')', 'gu');
function emo(e) {
  const b = EMO_BASE(e), k = SIL_HTTP && EMO_S[b];
  if (k) return `<span class="ico ico-sil" aria-hidden="true" style="-webkit-mask-image:url(tiles/sil/p/${k}.png);mask-image:url(tiles/sil/p/${k}.png)"></span>`;
  return EMO_I[b] ? ico(EMO_I[b]) : EMO_S[b] ? ico(EMO_FALL(b)) : e;
}
function iconize(root) {
  if (!root) return;
  if (root.nodeType === 3) root = root.parentNode;
  if (!root || !root.nodeType || (root.closest && root.closest('script,style,textarea,option,select,svg,[data-noicon]'))) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => {
    EMO_RE.lastIndex = 0; if (!EMO_RE.test(n.data)) return NodeFilter.FILTER_REJECT;
    const p = n.parentElement; return p && !p.closest('script,style,textarea,option,select,svg,[data-noicon]') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT; } });
  const hits = []; while (w.nextNode()) hits.push(w.currentNode);
  for (const n of hits) { const t = document.createElement('template'); EMO_RE.lastIndex = 0; t.innerHTML = esc(n.data).replace(EMO_RE, m => emo(m)); n.replaceWith(t.content); }
}
const HOM_MARK = { Homo: 'H', Australopithecus: 'Au', Paranthropus: 'P', Ardipithecus: 'Ar', Sahelanthropus: 'S', Orrorin: 'O', Kenyanthropus: 'K', Humans: 'H' };
function monogram(c) {
  const g = String(c.name || '').replace(/^[^A-Za-z]+/, '').split(/[\s(]/)[0] || '?';
  return (c.hom || (c.path && c.path[0] === 'Human family')) ? (HOM_MARK[g] || g.charAt(0)) : g.charAt(0).toUpperCase();
}
const monoHTML = (c, cls) => `<span class="mono${cls ? ' ' + cls : ''}" aria-hidden="true">${esc(monogram(c))}</span>`;
const mini = c => picHTML(c, 'mini') || monoHTML(c, 'mini');
// the same icons on the map's canvas: Lucide shapes as paths, ink over a pale halo
const icoPaths = {};
function icoPath(n) {
  if (icoPaths[n]) return icoPaths[n];
  const p = new Path2D();
  for (const [t, a] of ICONS[n]) {
    if (t === 'path') p.addPath(new Path2D(a.d));
    else if (t === 'circle') { p.moveTo(+a.cx + +a.r, +a.cy); p.arc(+a.cx, +a.cy, +a.r, 0, Math.PI * 2); }
    else if (t === 'ellipse') { p.moveTo(+a.cx + +a.rx, +a.cy); p.ellipse(+a.cx, +a.cy, +a.rx, +a.ry, 0, 0, Math.PI * 2); }
    else if (t === 'line') { p.moveTo(+a.x1, +a.y1); p.lineTo(+a.x2, +a.y2); }
    else if (t === 'rect') { const x = +(a.x || 0), y = +(a.y || 0), wd = +a.width, ht = +a.height, r = +(a.rx || a.ry || 0); if (p.roundRect) p.roundRect(x, y, wd, ht, r); else p.rect(x, y, wd, ht); }
    else if (t === 'polyline' || t === 'polygon') { const q = String(a.points).trim().split(/[\s,]+/).map(Number); for (let i = 0; i + 1 < q.length; i += 2) i ? p.lineTo(q[i], q[i + 1]) : p.moveTo(q[i], q[i + 1]); if (t === 'polygon') p.closePath(); }
  }
  return (icoPaths[n] = p);
}
function paintIcon(c, e, x, y, px) {
  const n = EMO_I[EMO_BASE(e)]; if (!n) return false;
  const p = icoPath(n), s = px * 1.05 / 24;
  c.save(); c.translate(x - 12 * s, y - 12 * s); c.scale(s, s); c.lineCap = 'round'; c.lineJoin = 'round';
  c.strokeStyle = 'rgba(250,240,215,0.92)'; c.lineWidth = 5.5; c.stroke(p); c.strokeStyle = '#3a2410'; c.lineWidth = 2; c.stroke(p);
  c.restore(); return true;
}
const ageTag = t => t >= 1 ? (t >= 10 ? Math.round(t) : +t.toFixed(1)) + ' M' : t >= 0.0117 ? Math.round(t * 1000) + 'k' : 'today';
function kinHTML() {
  const list = (KIN[S.kin] || []).slice().sort((a, b) => b.t[0] - a.t[0] || b.t[1] - a.t[1]); if (!list.length) return '';
  const t0 = Math.max(...list.map(c => c.t[0])), x = t => (100 * (1 - Math.sqrt(clamp(t, 0, t0) / t0))).toFixed(2);
  const ticks = [];   // the oldest, a few round numbers between, and now — never two labels on top of each other
  for (const v of [t0, 500, 300, 200, 100, 66, 50, 30, 20, 10, 5, 2, 1, 0.5, 0.1, 0.01, 0]) if (v <= t0 && (!ticks.length || +x(v) - +x(ticks[ticks.length - 1][0]) >= (v ? 14 : 8))) ticks.push([v, v ? ageTag(v) : 'now']);
  const name = S.kin.split(' › ').pop(), now = list.filter(c => alive(c, S.t));
  const rows = list.map(c => `<div class="kin-row${alive(c, S.t) ? ' now' : ''}${S.sel === c.key ? ' sel' : ''}" data-key="${c.key}" title="${esc(c.name)} — ${esc(c.lived || '')}">
    <span class="e">${mini(c)}</span><span class="kn">${esc(c.name)}<small>${esc(c.lived || '')}</small></span>
    <div class="kin-track"><div class="kin-bar" style="left:${x(c.t[0])}%;width:${Math.max(1, x(c.t[1]) - x(c.t[0]))}%"></div></div></div>`).join('');
  return `<div class="kin"><div class="kin-head"><button class="linkbtn" data-kin-back>← Back to the list</button>
    <div class="list-h">${esc(name)} through time<small>${list.length} on this site, from ${esc(ageTag(t0))} to ${esc(ageTag(Math.min(...list.map(c => c.t[1]))))} ago · ${now.length ? now.length + ' alive at this moment' : 'none alive at this moment'}</small></div></div>
    <div class="kin-axis"><span></span><div class="kin-track">${ticks.map(([t, l]) => `<i style="left:${x(t)}%">${l}</i>`).join('')}</div></div>
    <div class="kin-body">${S.t <= t0 ? `<div class="kin-cur" style="left:calc(var(--kl) + (100% - var(--kl)) * ${x(S.t)} / 100)"></div>` : ''}${rows}</div>
    <div class="hf-note">Oldest at the top. Tap one to go to its time. On the map, every relative’s fossil site is shown with its age; the faded ones were not alive at this moment.</div></div>`;
}
function openTreeAt(treeId, key) {
  if (S.tab !== 'life') switchTab('life');
  S.tree = treeId; S.treeOpen = {}; if (key && BY_KEY[key]) { S.sel = key; WorldMap.select(key); }
  setView('tree');
  setTimeout(() => { const el = document.querySelector('#lifeList .tn.open .creature-card.active') || document.querySelector('#lifeList .tn.open'); if (el) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 80);
}
function setView(v) {
  S.view = v;
  $('treeBtn').classList.toggle('on', v === 'tree'); $('treeBtn').setAttribute('aria-pressed', String(v === 'tree'));
  $('chartBtn').classList.toggle('on', v === 'chart'); $('chartBtn').setAttribute('aria-pressed', String(v === 'chart'));
  renderLife(); $('panelContent').scrollTop = 0;
}
function bindTree() {
  $('lifeList').addEventListener('click', e => {
    if (S.view !== 'tree') return;
    const tc = e.target.closest('[data-tree]');
    if (tc) { e.stopPropagation(); if (tc.dataset.tree === 'humans') { switchTab('humans'); return; } S.tree = tc.dataset.tree; S.treeOpen = {}; renderLife(); return; }
    const nh = e.target.closest('[data-node]');
    if (nh) { e.stopPropagation(); const o = S.treeOpen || (S.treeOpen = {}); o[nh.dataset.node] = !o[nh.dataset.node]; if (!o[nh.dataset.node] && S.sel && BY_KEY[S.sel]) { const n = buildTree(TREES.find(t => t.id === S.tree) || TREES[0]).byId[nh.dataset.node]; if (n && n.own.includes(BY_KEY[S.sel])) { S.sel = null; WorldMap.select(null); } } renderLife(); }
  }, true);
}

// --- Finds: how people found out ---
const FIND = Object.fromEntries(FINDS.map(f => [f.id, f]));
const findLinks = c => { const fs = FINDS.filter(f => c.hom ? f.hom === c.key : f.animal === c.name); return fs.length ? `<div class="found find-links">⛏️ <b>How it was found:</b> ${fs.map(f => `<button class="linkbtn" data-find="${f.id}">${esc(f.title)} · ${esc(f.when)}</button>`).join(' ')}</div>` : ''; };
// years on the strip: ancient times squeezed on the left, the last two centuries given most of the room
const findX = y => y < 1600 ? 1 + 9 * clamp((y + 700) / 2300, 0, 1) : y < 1800 ? 10 + 12 * (y - 1600) / 200 : 22 + 77 * (y - 1800) / 230;
function findHTML(f) {
  const sec = (t, b) => b ? `<div class="label-sec"><h5>${t}</h5>${esc(b)}</div>` : '';
  const c = f.animal && ALL.find(x => x.name === f.animal), h = f.hom && BY_KEY[f.hom];
  return `<div class="profile culture find" data-key="find:${f.id}"><h3 style="font-style:normal">${f.icon} ${esc(f.title)}</h3>
    <dl class="facts"><dt>When</dt><dd>${esc(f.when)}</dd><dt>Who</dt><dd>${esc(f.who)}</dd><dt>Where</dt><dd>${esc(f.where)}</dd>${f.age != null ? `<dt>${f.theme === 'land' ? 'Formed' : 'Fossil age'}</dt><dd>${esc(fmtLong(f.age))}</dd>` : ''}</dl>
    <div class="creature-fact">${esc(f.story)}</div>
    ${sec('🙃 What they got wrong', f.wrong)}${sec('🙋 Who gets left out', f.left)}${sec('❓ Still debated', f.debate)}${sec('💡 Why it mattered', f.mattered)}
    ${c || h ? `<div class="found">${c ? `<button class="linkbtn" data-meet="${c.key}">${mini(c)} Meet ${esc(c.name)}</button> ` : ''}${h ? `<button class="linkbtn" data-meet="${h.key}" data-hom="1">🧍 Meet ${esc(shortName(h.name))}</button>` : ''}</div>` : ''}
    ${f.at ? `<div class="found">📍 <b>On the map:</b> ${f.age != null ? (f.theme === 'land' ? 'the pin marks the spot — carried back to where it lay on Earth when it formed.' : 'the pin marks the spot — carried back to where it was on Earth when this fossil was alive.') : 'the pin marks the place today.'}</div>` : ''}${srcHTML('x:' + f.id)}</div>`;
}
function renderFinds() {
  const th = S.findTheme || 'all', show = f => th === 'all' || f.theme === th, sel = S.sel && S.sel.startsWith('find:') && FIND[S.sel.slice(5)];
  const lanes = Object.keys(FIND_THEMES), ticks = [[-700, 'ancient'], [1600, '1600'], [1800, '1800'], [1850, '1850'], [1900, '1900'], [1950, '1950'], [2000, '2000']];
  const dots = FINDS.map(f => `<button class="fd th-${f.theme}${show(f) ? '' : ' off'}${sel === f ? ' sel' : ''}" data-find="${f.id}" style="left:${findX(f.year).toFixed(2)}%;top:${lanes.indexOf(f.theme) * 16 + 4}px" title="${esc(f.when + ' — ' + f.title)}" aria-label="${esc(f.when + ', ' + f.title)}"></button>`).join('');
  const n1800 = FINDS.filter(f => f.year < 1800).length;
  $('pane-finds').innerHTML = `<div class="hf finds">
    <div class="hf-intro">Nobody has ever seen a living dinosaur. Everything on this site was worked out from finds like these — ${FINDS.length} of them, from ancient guesses to last year’s laboratories. People got a lot wrong on the way, and the cards say what.</div>
    <div class="chips" id="findChips"><button class="chip${th === 'all' ? ' on' : ''}" data-theme="all">All <small>${FINDS.length}</small></button>${lanes.map(k => `<button class="chip${th === k ? ' on' : ''}" data-theme="${k}">${FIND_THEMES[k]} <small>${FINDS.filter(f => f.theme === k).length}</small></button>`).join('')}</div>
    <div class="fstrip" aria-label="Finds by year"><div class="fs-in" style="height:${lanes.length * 16 + 6}px">${ticks.map(([y]) => `<i style="left:${findX(y)}%"></i>`).join('')}${dots}</div>
      <div class="hf-axis fs-axis">${ticks.map(([y, l]) => `<span style="left:${findX(y)}%">${l}</span>`).join('')}</div></div>
    <div class="hf-legend">${lanes.map(k => `<span><i class="th-${k}"></i>${FIND_THEMES[k].replace(/^\S+ /, '')}</span>`).join('')}</div>
    <div class="hf-note">Each dot is a find. ${n1800} come from before 1800 — what people knew before fossil science began.</div>
    ${sel ? findHTML(sel) : '<div class="empty">Tap a dot or a row — the map jumps to the world that fossil lived in.</div>'}
    ${FIND_ERAS.map(([id, name, sub]) => { const fs = FINDS.filter(f => f.era === id && show(f)).sort((a, b) => a.year - b.year); return fs.length ? `<div class="ms"><div class="list-h" style="padding-left:2px">${esc(name)} <small>${esc(sub)}</small></div>${fs.map(f => `<div class="ms-item cul-item find-item now${sel === f ? ' sel' : ''}" data-find="${f.id}"><span class="when">${esc(f.when)}</span><span>${f.icon}</span><div><b>${esc(f.title)}</b><span>${esc(f.who.split(/;|, with| \(/)[0])} · ${esc(f.where.split(/,| \(/)[0])}</span></div></div>`).join('')}</div>` : ''; }).join('')}
    <div class="ms insp"><div class="list-h" style="padding-left:2px">What this atlas borrows <small>the drawings, maps and pictures it follows</small></div>
      ${INSPIRATIONS.map(x => `<div class="insp-row"${x.find ? ` data-find="${x.find}"` : ''}><div class="insp-h"><b>${esc(x.who)}</b> · ${esc(x.when)}${x.find ? ' <span class="insp-go">›</span>' : ''}</div><div class="insp-w">${esc(x.what)}</div><div class="insp-b">We borrowed: ${esc(x.borrowed)}</div>${x.find ? '' : srcHTML('i:' + x.id, 'Source')}</div>`).join('')}${picCreditsHTML()}</div>
    <div class="src">Dates are when a fossil was found or first described. Where a story is a later legend or still argued over, the card says so.</div></div>`;
}
function selectFind(id, fromMap) {
  const f = FIND[id]; if (!f) return;
  S.sel = 'find:' + id; WorldMap.select(S.sel);
  updateMarkers();
  if (S.tab !== 'finds') switchTab('finds');
  const look = () => { updatePlaces(); const pl = placeCache['f' + id]; if (pl) lookAt(pl.at); };
  if (f.at) {
    if (fromMap) look(); else travel(f.age == null ? 0 : f.age, () => { look(); renderFinds(); }) || look();
  } else updatePlaces();
  renderFinds();
  if (fromMap && window.innerWidth < 768) showFact(f.icon, '<b>' + esc(f.title) + '</b> (' + esc(f.when) + ') — ' + esc(f.story));
  setTimeout(() => { const el = document.querySelector('#pane-finds .profile'); if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 80);
}
function bindFinds() {
  $('pane-finds').addEventListener('click', e => {
    const ch = e.target.closest('[data-theme]'); if (ch) { S.findTheme = ch.dataset.theme; renderFinds(); return; }
    const m = e.target.closest('[data-meet]'); if (m) { switchTab(m.dataset.hom ? 'humans' : 'life'); select(m.dataset.meet, { keep: true }); return; }
    const f = e.target.closest('[data-find]'); if (f) selectFind(f.dataset.find);
  });
  // "How it was found" buttons on animal and human cards, anywhere else on the page
  document.addEventListener('click', e => { const tg = e.target.closest('[data-tree-go]'); if (tg) { e.stopPropagation(); e.preventDefault(); openTreeAt(tg.dataset.treeGo, tg.dataset.tk); } }, true);
  document.addEventListener('click', e => { const f = e.target.closest('[data-find]'); if (f && !f.closest('#pane-finds')) { e.stopPropagation(); e.preventDefault(); selectFind(f.dataset.find); } }, true);
}

// --- Extinctions: the great dyings, each with a scene on the map ---
const EXT = Object.fromEntries(EXTINCTIONS.map(e => [e.id, e]));
const extInfo = e => PERIODS.find(p => p.id === e.id).insight.ext;
const extLost = e => ALL.filter(c => !c.hom && c.t[1] <= e.lost[0] && c.t[1] >= e.lost[1] && c.t[1] > 0).sort((a, b) => b.t[1] - a.t[1]);
const extThrough = e => ALL.filter(c => !c.hom && c.t[0] > e.lost[0] && c.t[1] < e.lost[1] - (e.lost[0] - e.lost[1]) * 0.5).sort((a, b) => (b.t[0] - b.t[1]) - (a.t[0] - a.t[1]));
function renderExt() {
  const sel = S.sel && S.sel.startsWith('ext:') && EXT[S.sel.slice(4)], five = EXTINCTIONS.filter(e => e.pct);
  const chip = c => `<button class="chip" data-meet="${c.key}">${mini(c)} ${esc(c.name)}</button>`;
  const detail = e => {
    const x = extInfo(e), lost = extLost(e), thr = extThrough(e), playing = S.scene && S.scene.id === e.id;
    return `<div class="profile culture ext" data-key="ext:${e.id}"><h3 style="font-style:normal">${e.icon} ${esc(x.name)}</h3>
      <dl class="facts"><dt>When</dt><dd>${esc(x.when)}</dd><dt>Lost</dt><dd>${esc(x.toll)}</dd><dt>Cause</dt><dd>${esc(x.cause)}</dd><dt>Recovery</dt><dd>${esc(e.recovery)}</dd></dl>
      <button class="watch" data-play="${e.id}">${playing ? '■ Stop' : '▶ Watch it happen on the map'}</button>
      <div class="label-sec"><h5>🎬 What happened, step by step</h5><ol class="ext-steps">${e.steps.map((st, i) => `<li${playing && S.scene.step === i ? ' class="on"' : ''}>${esc(st[1])}</li>`).join('')}</ol></div>
      ${lost.length ? `<div class="label-sec"><h5>🕯 Last seen about now — ${lost.length} in this app</h5><div class="tn-mem">${lost.slice(0, 36).map(chip).join('')}${lost.length > 36 ? `<span class="more">+ ${lost.length - 36} more</span>` : ''}</div></div>` : ''}
      ${thr.length ? `<div class="label-sec"><h5>🌱 Came through — ${thr.length} in this app</h5><div class="tn-mem">${thr.slice(0, 18).map(chip).join('')}${thr.length > 18 ? `<span class="more">+ ${thr.length - 18} more</span>` : ''}</div></div>` : ''}
      <div class="label-sec"><h5>🌅 Who inherited the world</h5>${esc(e.winners)}</div>
      <div class="label-sec"><h5>🔎 How do we know?</h5>${esc(e.know)}</div><div class="label-sec"><h5>❓ Still debated</h5>${esc(e.debate)}</div>
      ${srcHTML('e:' + e.id)}</div>`;
  };
  $('pane-ext').innerHTML = `<div class="hf exts">
    <div class="hf-intro">At least five times, most of the living things on Earth have died within a short time. Each time life came back — but different. You are here because of who came through. Pick one, then watch it happen on the map.</div>
    <div class="ext-chart" aria-label="Share of species lost in each of the five great dyings">${five.map(e => `<button class="ext-bar${sel === e ? ' sel' : ''}" data-ext="${e.id}"><span class="eb-n">${e.icon} ${esc(e.short)}</span>
      <span class="eb-t"><i style="width:${e.pct[0]}%"></i>${e.pct[1] > e.pct[0] ? `<i class="hi" style="left:${e.pct[0]}%;width:${e.pct[1] - e.pct[0]}%"></i>` : ''}</span><span class="eb-v">${e.pct[0] === e.pct[1] ? e.pct[0] : e.pct[0] + '–' + e.pct[1]}%</span></button>`).join('')}
      <div class="hf-note">Share of species lost — best estimates, worked out mostly from sea-life fossils. Paler bar = the range of estimates.</div></div>
    ${sel ? detail(sel) : ''}
    <div class="ms"><div class="list-h" style="padding-left:2px">The great dyings <small>oldest first</small></div>${EXTINCTIONS.map(e => { const x = extInfo(e); return `<div class="ms-item cul-item now ext-item${sel === e ? ' sel' : ''}" data-ext="${e.id}"><span class="when">${e.t >= 1 ? tidy(e.t) + ' MYA' : e.t > 0 ? years(Math.round(e.t * 1e6 / 100) * 100) + ' yrs' : 'now'}</span><span>${e.icon}</span><div><b>${esc(e.short)}</b><span>${esc(x.name)} · ${esc(x.toll.split(/[;:]/)[0])}</span></div></div>`; }).join('')}</div>
    <div class="ms crises"><div class="list-h" style="padding-left:2px">Smaller crises <small>oldest first · real losses, smaller than the great dyings</small></div>${SMALL_CRISES.map(id => { const ev = EVENTS.find(e => e[5] === id); return `<button class="crisis" data-crisis="${id}"><span class="cr-i">${ev[2]}</span><span class="cr-b"><b>${esc(ev[3])}</b> <small>${esc(fmtLong(ev[0]))}</small><span>${esc(ev[4])}</span></span></button>`; }).join('')}</div>
    <div class="src">The map scenes are illustrations of what the evidence says happened, in order — not pictures of what it looked like. Colours, speeds and sizes are chosen to be read, and each card says what is still argued over.</div></div>`;
}
function selectExt(id, o = {}) {
  const e = EXT[id]; if (!e) return;
  if (S.scene && S.scene.id !== id) stopScene();
  S.sel = 'ext:' + id; WorldMap.select(null);
  if (S.tab !== 'ext') switchTab('ext');
  if (!o.stay) { setWindow(e.win[0], e.win[1], true); goTo(e.from, () => renderExt()); }
  renderExt();
  if (!o.stay) setTimeout(() => { const el = document.querySelector('#pane-ext .profile'); if (el && window.innerWidth >= 768) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 80);
}

// ── scenes: what each extinction did, drawn over the map ──
// Every scene is a function of k (0 → 1 through the scene) and the clock; nothing is left to chance.
const ramp = (k, a, b) => clamp((k - a) / (b - a), 0, 1), bump = (k, a, b, c, d) => Math.min(ramp(k, a, b), 1 - ramp(k, c, d));
const fillAll = (g, color) => c => { c.fillStyle = color; c.fillRect(0, 0, g.W, g.H); };
const glow = (c, p, R, stops) => { const gr = c.createRadialGradient(p[0], p[1], 0, p[0], p[1], R); stops.forEach(([o, col]) => gr.addColorStop(o, col)); c.fillStyle = gr; c.beginPath(); c.arc(p[0], p[1], R, 0, 7); c.fill(); };
const LAVA = [[0, 'rgba(255,224,130,0.95)'], [0.3, 'rgba(244,104,30,0.7)'], [0.7, 'rgba(150,30,14,0.3)'], [1, 'rgba(90,20,10,0)']];
const SCENES = {
  // Ordovician: ice grows over the polar land, the seas chill and drain, then stagnate as it melts
  ice(g, k, sc) {
    const ice = bump(k, 0.1, 0.44, 0.6, 0.8), out = 1 - ramp(k, 0.94, 1);
    g.layer('sea', fillAll(g, `rgba(170,205,240,${0.3 * ice * out})`));
    g.layer('sea', c => g.halo(c, 7 * ice, `rgba(226,210,160,${0.75 * ice})`));                       // sea floor left dry
    g.layer('all', c => { for (const [d, a] of [[0, 0.9], [5, 0.45], [10, 0.2]]) { c.fillStyle = `rgba(244,249,252,${a * Math.min(1, ice * 1.4)})`; c.fill(g.cap(true, 4 + 36 * ice - d + (d ? 0 : 0))); } });
    g.layer('sea', fillAll(g, `rgba(72,40,92,${0.42 * bump(k, 0.6, 0.8, 0.94, 1)})`));                 // oxygen-poor water
  },
  // Devonian: land greens, nutrients wash off the coasts, the seas go stagnant
  anoxia(g, k, sc, now) {
    const out = 1 - ramp(k, 0.94, 1), pulse = 0.85 + 0.15 * Math.sin(now / 900);
    g.layer('land', fillAll(g, `rgba(46,128,58,${0.42 * ramp(k, 0.03, 0.3) * out})`));
    g.layer('sea', c => g.halo(c, 4 + 12 * ramp(k, 0.26, 0.55), `rgba(132,158,62,${0.6 * bump(k, 0.26, 0.45, 0.8, 0.95)})`));
    g.layer('sea', fillAll(g, `rgba(66,34,86,${0.46 * ramp(k, 0.48, 0.72) * pulse * out})`));
  },
  // End-Permian: lava in Siberia, gas round the planet, heat on land, acid and airless seas
  traps(g, k, sc, now) {
    const out = 1 - ramp(k, 0.94, 1), p = sc.at && g.pt(sc.at);
    g.layer('all', c => { const path = sc.at && g.circle(sc.at, 6 + 174 * ramp(k, 0.14, 0.5)); if (path) { c.fillStyle = `rgba(176,84,34,${0.2 * ramp(k, 0.14, 0.24) * out})`; c.fill(path); } });
    g.layer('land', fillAll(g, `rgba(206,84,22,${0.3 * ramp(k, 0.34, 0.58) * out})`));
    g.layer('sea', fillAll(g, `rgba(84,30,92,${0.46 * ramp(k, 0.52, 0.76) * out})`));
    if (p) g.layer('all', c => glow(c, p, (26 + 70 * ramp(k, 0.02, 0.3)) * (0.92 + 0.08 * Math.sin(now / 420)) * out, LAVA));
  },
  // End-Triassic: a line of eruptions where Pangaea tears, then the same gases and acid seas
  rift(g, k, sc, now) {
    const out = 1 - ramp(k, 0.94, 1), pts = (sc.ats || []).map(a => g.pt(a)).filter(Boolean), on = ramp(k, 0.02, 0.28);
    g.layer('all', c => { const path = sc.ats[2] && g.circle(sc.ats[2], 6 + 174 * ramp(k, 0.2, 0.55)); if (path) { c.fillStyle = `rgba(176,84,34,${0.18 * ramp(k, 0.2, 0.3) * out})`; c.fill(path); } });
    g.layer('land', fillAll(g, `rgba(206,84,22,${0.24 * ramp(k, 0.4, 0.6) * out})`));
    g.layer('sea', fillAll(g, `rgba(84,30,92,${0.36 * ramp(k, 0.44, 0.68) * out})`));
    g.layer('all', c => {
      if (pts.length > 1) { c.lineCap = c.lineJoin = 'round'; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); for (const [w, col] of [[14, `rgba(240,96,30,${0.28 * on * out})`], [5, `rgba(255,214,120,${0.8 * on * out})`]]) { c.lineWidth = w; c.strokeStyle = col; c.stroke(); } }
      pts.forEach((p, i) => glow(c, p, 22 * on * out * (0.85 + 0.15 * Math.sin(now / 380 + i * 1.7)) + 0.01, LAVA));
    });
  },
  // End-Cretaceous: the fall, the flash, the shock wave, fire, then darkness — and the sky clearing
  impact(g, k, sc, now) {
    const p = sc.at && g.pt(sc.at), hit = 0.2;
    if (k < hit && p) g.layer('all', c => {                                                           // the rock coming in
      const u = Math.pow(k / hit, 1.6), x = p[0] + (1 - u) * g.W * 0.42, y = p[1] - (1 - u) * g.H * 0.62;
      const gr = c.createLinearGradient(x, y, x + g.W * 0.07, y - g.H * 0.1); gr.addColorStop(0, 'rgba(255,236,190,0.95)'); gr.addColorStop(1, 'rgba(255,170,80,0)');
      c.strokeStyle = gr; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + g.W * 0.07, y - g.H * 0.1); c.stroke();
      glow(c, [x, y], 7, [[0, 'rgba(255,255,240,1)'], [1, 'rgba(255,200,120,0)']]);
    });
    if (k >= hit) {
      g.layer('land', fillAll(g, `rgba(226,74,20,${0.4 * bump(k, hit, 0.3, 0.42, 0.58)})`));           // fires
      g.layer('all', fillAll(g, `rgba(10,9,13,${0.66 * bump(k, 0.3, 0.48, 0.8, 0.96)})`));             // soot and dust
      g.layer('all', c => {
        const w = ramp(k, hit, 0.5), path = sc.at && g.circle(sc.at, 2 + 176 * w);
        if (path && w < 1) { c.strokeStyle = `rgba(255,232,186,${0.9 * (1 - w)})`; c.lineWidth = 2 + 3 * (1 - w); c.stroke(path); }
        if (p) glow(c, p, 30 * (1 - 0.5 * ramp(k, 0.3, 0.9)), [[0, 'rgba(255,250,225,0.95)'], [0.35, 'rgba(255,170,70,0.6)'], [1, 'rgba(255,110,40,0)']]);
        c.fillStyle = `rgba(255,252,240,${0.92 * (1 - ramp(k, hit, hit + 0.07))})`; c.fillRect(0, 0, g.W, g.H);   // the flash
      });
    }
  },
  // Ice Age giants: people arriving, land by land, as the timeline runs
  people(g, k, sc, now) {
    const ka = S.t * 1000, out = 1 - ramp(k, 0.95, 1);
    g.layer('all', c => {
      for (const [, , when, name, at] of sc.arrive) {
        if (ka > when) continue;
        const u = clamp((when - ka) / (when * 0.3 + 1.5), 0, 1), path = g.circle(at, 2 + 20 * u), p = g.pt(at);
        if (path) { c.fillStyle = `rgba(240,170,60,${0.2 * (1 - u * 0.6) * out})`; c.fill(path); c.strokeStyle = `rgba(250,196,90,${0.85 * (1 - u * 0.7) * out})`; c.lineWidth = 1.6; c.stroke(path); }
        if (p) { c.font = '600 11px Inter,system-ui,sans-serif'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = `rgba(20,14,6,${0.75 * out})`; c.fillStyle = `rgba(255,236,190,${out})`; const tx = '🚶 ' + name + ' · about ' + when + ',000 yrs ago'; c.strokeText(tx, p[0], p[1] - 9); c.fillText(tx, p[0], p[1] - 9); }
      }
    });
  },
  // Now: nothing but the last sightings, which the player draws for every scene
  now() {},
};
// time through a scene: mostly a steady run, with two exceptions
const sceneTime = (e, k) => e.scene === 'impact' ? (k < 0.2 ? e.from - (e.from - 66.03) * (k / 0.2) : 66.03 - (66.03 - e.to) * ramp(k, 0.3, 0.9))
  : e.scene === 'people' ? e.from * Math.pow(e.to / e.from, k) : e.from + (e.to - e.from) * ramp(k, 0.04, 0.96);
let sceneRaf = 0;
function stopScene(done) {
  cancelAnimationFrame(sceneRaf); WorldMap.setFx(null); S.ambient = null;
  $('sceneCap').classList.remove('show'); document.body.classList.remove('scening');
  const was = S.scene; S.scene = null; ambientFx();
  if (was && S.tab === 'ext') renderExt();
  if (was && done) { const e = EXT[was.id]; showFact(e.icon, '<b>' + esc(extInfo(e).name) + '.</b> ' + esc(e.winners) + '<br><small><button class="linkbtn" data-play="' + e.id + '">↻ Watch again</button></small>', 14000); }
}
function playScene(id) {
  sheetDown();
  const e = EXT[id]; if (!e) return;
  if (S.scene) { const same = S.scene.id === id; stopScene(); if (same) return; }
  stopPlay(); cancelTween(); closeFact();
  if (S.sel !== 'ext:' + id) selectExt(id, { stay: true });
  setWindow(e.win[0], e.win[1], true); setTime(e.from);
  const lost = extLost(e).filter(c => c.sites && c.sites.length).map(c => ({ c, at: sitesOf(c)[0].at, end: c.t[1] }));
  if (!WorldMap.motion) {     // reduced motion: no scene, just the before and after — the steps are listed on the card
    setTime(e.to); showFact(e.icon, '<b>' + esc(extInfo(e).name) + '.</b> ' + e.steps.map(s => esc(s[1])).join(' '), 20000); return;
  }
  const dur = e.scene === 'now' ? 16000 : 21000;
  S.scene = { id, step: -1, t0: performance.now(), gone: {},
    at: e.at && !Array.isArray(e.at[0]) ? WorldMap.attach(e.at[0], e.at[1], e.t) : null, ats: e.at && Array.isArray(e.at[0]) ? e.at.map(a => WorldMap.attach(a[0], a[1], e.t)) : [],
    arrive: PEOPLE_ARRIVE.map(a => a.concat([WorldMap.attach(a[0], a[1], 0.05)])) };
  document.body.classList.add('scening');
  if (window.innerWidth < 768) $('mapArea').scrollIntoView({ block: 'center', behavior: 'smooth' });
  WorldMap.setFx((c, g, now) => {
    const sc = S.scene; if (!sc) return;
    const k = clamp((now - sc.t0) / dur, 0, 1);
    SCENES[e.scene](g, k, sc, now);
    // last sightings: every animal in the app whose record ends inside this scene goes out where its fossils lie
    g.layer('all', cx => {
      for (const v of lost) {
        if (S.t > v.end) continue;
        const t1 = sc.gone[v.c.key] || (sc.gone[v.c.key] = now), u = (now - t1) / 2200; if (u >= 1) continue;
        const p = g.pt(v.at); if (!p) continue;
        cx.beginPath(); cx.arc(p[0], p[1], 9 + 20 * u, 0, 7); cx.strokeStyle = `rgba(255,96,64,${0.85 * (1 - u)})`; cx.lineWidth = 2.4 * (1 - u) + 0.4; cx.stroke();
        cx.globalAlpha = Math.max(0, 1 - u * 1.3); { const sl = SIL_HTTP && silOf(v.c), pc = sl && pinPic(sl.k), y0 = p[1] - 14 * u;
          if (pc) { const a = pc.width / pc.height, h = 26 / Math.sqrt(a * a + 1); cx.drawImage(pc, p[0] - a * h / 2, y0 - h / 2, a * h, h); }
          else { cx.font = "700 13px Cinzel,Georgia,serif"; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillStyle = '#3a2410'; cx.fillText(monogram(v.c), p[0], y0); } }
        cx.globalAlpha = 1;
      }
    });
  });
  const tick = now => {
    const sc = S.scene; if (!sc || sc.id !== id) return;
    const k = clamp((now - sc.t0) / dur, 0, 1);
    setTime(sceneTime(e, k), { fast: true });
    let i = 0; while (i + 1 < e.steps.length && e.steps[i + 1][0] <= k) i++;
    if (i !== sc.step) {
      sc.step = i;
      $('sceneCap').innerHTML = `<div class="sc-top"><span>${e.icon} ${esc(e.short)}</span><span class="sc-n">${i + 1} / ${e.steps.length}</span><button data-play="${id}" aria-label="Stop">■</button></div><div class="sc-text">${esc(e.steps[i][1])}</div><div class="jr-bar"><i id="scBar"></i></div>`;
      $('sceneCap').classList.add('show');
      document.querySelectorAll('#pane-ext .ext-steps li').forEach((li, n) => li.classList.toggle('on', n === i));
    }
    const bar = $('scBar'); if (bar) bar.style.width = (k * 100).toFixed(1) + '%';
    if (k >= 1) { setTime(e.to); setTimeout(() => { if (S.scene === sc) stopScene(true); }, 1600); return; }
    sceneRaf = requestAnimationFrame(tick);
  };
  renderExt(); sceneRaf = requestAnimationFrame(tick);
}
function bindExt() {
  $('pane-ext').addEventListener('click', e => { const cr = e.target.closest('[data-crisis]'); if (cr) { showEvent(EVENTS.find(x => x[5] === cr.dataset.crisis)); } });
  $('pane-ext').addEventListener('click', e => {
    const m = e.target.closest('[data-meet]'); if (m) { stopScene(); switchTab('life'); if (S.view !== 'list') setView('list'); select(m.dataset.meet, { keep: true }); return; }
    if (e.target.closest('[data-play]')) return;       // handled below, wherever the button is
    const x = e.target.closest('[data-ext]'); if (x) selectExt(x.dataset.ext);
  });
  document.addEventListener('click', e => { const b = e.target.closest('[data-play]'); if (b) playScene(b.dataset.play); });
  document.addEventListener('click', e => { const b = e.target.closest('[data-story]'); if (b) { S.storyOpen = b.dataset.story; playStory(b.dataset.story); } });
  document.addEventListener('click', e => { if (e.target.closest('[data-geoid]')) toggleGeoid(); });
  document.addEventListener('click', e => { const st = e.target.closest('[data-site]'); if (st) { e.stopPropagation(); openSite(st.dataset.site); return; } if (e.target.closest('[data-site-close]')) closeSite(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && S.site) closeSite(); });
  document.addEventListener('click', e => { const b = e.target.closest('[data-entry]'); if (b) { e.stopPropagation(); e.preventDefault(); openEntry(b.dataset.entry); } }, true);
  document.addEventListener('click', e => { const b = e.target.closest('[data-making]'); if (b) { e.stopPropagation(); $('mapAbout').classList.remove('show'); openMaking(b.dataset.making); } }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeEntry(); });
  $('entry').addEventListener('click', e => { if (e.target.id === 'entry' || e.target.closest('#entryClose')) closeEntry(); });
  $('entry').addEventListener('click', e => {
    const t = e.target.closest('[data-mk]'); if (t) { e.preventDefault(); const h = $('entry').querySelector('#mk-' + t.dataset.mk); if (h) h.scrollIntoView({ block: 'start', behavior: 'smooth' }); return; }
    const o = e.target.closest('[data-mk-open]'); if (!o) return; closeEntry(); const w = o.dataset.mkOpen;
    if (w === 'map') $('mapAbout').classList.add('show');
    else if (w === 'sources') { switchTab('insights'); setTimeout(() => { const d = document.querySelector('.all-src'); if (d) { d.open = true; d.scrollIntoView({ block: 'start' }); } }, 80); }
    else if (w === 'teachers') { switchTab('finds'); setTimeout(() => { const d = document.querySelector('#pane-finds .insp'); if (d) d.scrollIntoView({ block: 'start' }); }, 80); }
  });
  $('makingBtn').onclick = () => openMaking();
  $('entry').addEventListener('change', e => { if (e.target.id !== 'entryCm') return; const v = Math.round(+e.target.value); if (!(v >= 50 && v <= 230)) return;
    try { localStorage.setItem(ENTRY_H, String(v)); } catch (er) {} const fig = document.querySelector('#entry .en-fig'), c = BY_KEY[$('entry').dataset.key]; if (fig && c) { fig.outerHTML = entryFigure(c); } });
  window.addEventListener('resize', () => { if (S.site) drawSite(SITE[S.site]); });
  document.addEventListener('input', e => { if (e.target.id !== 'geoidScale') return; const x = geoidScaleOf(+e.target.value); WorldMap.setGeoidScale(x); const v = $('geoidScaleV'); if (v) v.textContent = geoidScaleText(x); });
}

// --- Stories: the Earth being made, played out on the map (Geology tab) ---
const STORY_BY = Object.fromEntries(STORIES.map(st => [st.id, st]));
const clockOf = st => st.ka || st.ma.map(([k, m]) => [k, m * 1000]);
const kaAt = (st, k) => { const a = clockOf(st); let i = 0; while (i < a.length - 2 && a[i + 1][0] <= k) i++; const [k0, y0] = a[i], [k1, y1] = a[i + 1]; return y0 + (y1 - y0) * clamp((k - k0) / (k1 - k0), 0, 1); };
// the sketched ice edge at a moment: one latitude per longitude, blended between the dated edges
function iceEdge(m, ka) {
  const E = m.edges; let i = 0; while (i < E.length - 2 && E[i + 1][0] >= ka) i++;
  const [a0, l0] = E[i], [a1, l1] = E[i + 1], f = clamp((a0 - ka) / (a0 - a1), 0, 1);
  return m.lons.map((lo, j) => [lo, l0[j] + (l1[j] - l0[j]) * f]);
}
const STORY_SCENES = {
  greatlakes(g, k, st, now) {
    const ka = S.t * 1000, edge = iceEdge(st.margin, ka), pts = []; let ok = true;
    // the ice edge, densified so it bends with the map
    for (let j = 0; j < edge.length - 1; j++) for (let q = 0; q < 6; q++) { const u = q / 6, lo = edge[j][0] + (edge[j + 1][0] - edge[j][0]) * u, la = edge[j][1] + (edge[j + 1][1] - edge[j][1]) * u; const p = g.ll(lo, la); if (p) pts.push(p); }
    { const p = g.ll(edge[edge.length - 1][0], edge[edge.length - 1][1]); if (p) pts.push(p); }
    const top = []; for (let lo = -55; lo >= -150; lo -= 5) { const p = g.ll(lo, 82); if (p) top.push(p); }
    const edgeLat = lo => { const L = st.margin.lons; let j = 0; while (j < L.length - 2 && L[j + 1] <= lo) j++; const u = clamp((lo - L[j]) / (L[j + 1] - L[j]), 0, 1); return edge[j][1] + (edge[j + 1][1] - edge[j][1]) * u; };
    const poly = (c, ring, fill, stroke, w) => { const P = ring.map(([la, lo]) => g.ll(lo, la)); if (P.some(x => !x)) return; c.beginPath(); P.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = w || 1.5; c.stroke(); } };
    const want = [], label = (c, txt, lo, la, size, col, italic, pri = 5) => want.push([pri, txt, lo, la, size, col, italic]);
    const drawLabel = (c, placed, [, txt, lo, la, size, col, italic]) => { const p = g.ll(lo, la); if (!p) return; c.font = `${italic ? 'italic ' : ''}700 ${size}px Inter,system-ui,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 3.5; c.strokeStyle = 'rgba(255,255,255,0.85)'; const w = c.measureText(txt).width + 8, h = size + 6, box = [p[0] - w / 2, p[1] - h / 2, w, h]; if (placed.some(b => box[0] < b[0] + b[2] && box[0] + box[2] > b[0] && box[1] < b[1] + b[3] && box[1] + box[3] > b[1])) return; placed.push(box); c.strokeText(txt, p[0], p[1]); c.fillStyle = col; c.fillText(txt, p[0], p[1]); };
    // meltwater pooled along the ice front over the lake basins (16,000–9,000 years ago)
    const melt = clamp((16 - ka) / 1.5, 0, 1) * clamp((ka - 8.6) / 1.2, 0, 1);
    if (melt > 0) g.layer('land', c => {
      const band = []; for (let lo = -93; lo <= -75; lo += 1.5) band.push([edgeLat(lo) - 0.05, lo]);
      for (let lo = -75; lo >= -93; lo -= 1.5) band.push([edgeLat(lo) - 1.9 - 0.5 * Math.sin((lo + 93) / 3), lo]);
      poly(c, band, `rgba(88,140,186,${0.75 * melt})`);
    });
    // Lake Agassiz, against the ice to its north
    const A = st.agassiz, ag = clamp((A.from - ka) / 0.8, 0, 1) * (ka > A.to ? 1 : clamp(1 - (A.to - ka) / 0.25, 0, 1));
    if (ag > 0) g.layer('land', c => { poly(c, A.poly, `rgba(78,132,180,${0.8 * ag})`, `rgba(40,80,120,${0.8 * ag})`, 1.2); });
    // the flood: Agassiz pours into Hudson Bay
    const fl = clamp(1 - Math.abs(ka - 8.2) / 0.35, 0, 1);
    if (fl > 0) g.layer('all', c => { const a = g.ll(-92, 54.5), b = g.ll(-84, 58.5); if (!a || !b) return; c.lineCap = 'round'; c.setLineDash([10, 7]); c.lineDashOffset = -now / 25; c.strokeStyle = `rgba(60,120,190,${fl})`; c.lineWidth = 5; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); c.setLineDash([]); label(c, 'the flood', -86, 57.2, 12, '#1f4f80', true, 1); });
    // the ice sheet: white over the land north of the edge, following the coasts — and over Hudson Bay while the bay is under it
    const north = c => { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); top.forEach(p => c.lineTo(p[0], p[1])); c.closePath(); };
    if (pts.length > 1 && top.length > 1) {
      g.layer('land', c => { north(c); c.fillStyle = 'rgba(244,249,252,0.95)'; c.fill(); c.save(); c.clip(); c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.strokeStyle = 'rgba(110,150,185,0.95)'; c.lineWidth = 4; c.stroke(); c.restore(); });
      g.layer('sea', c => { const H = st.hudson.map(([la, lo]) => g.ll(lo, la)); if (H.some(x => !x)) return; c.beginPath(); H.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.clip(); north(c); c.fillStyle = 'rgba(240,247,251,0.93)'; c.fill(); });
    }
    g.layer('all', c => {
      if (pts.length < 2 || top.length < 2) return;
      // the ice flowing out from its centre, scraping as it goes (strongest early on)
      const sc = clamp(1 - (k - 0.08) / 0.3, 0, 1) * (k > 0.02 ? 1 : k / 0.02);
      if (sc > 0) { c.setLineDash([3, 9]); c.lineDashOffset = -now / 40; c.lineCap = 'round'; c.strokeStyle = `rgba(90,130,170,${0.75 * sc})`; c.lineWidth = 2;
        for (const [la, lo] of [[41, -88], [42, -84], [41.5, -80.5], [42, -76], [46, -92], [44, -96]]) { const a = g.ll(-85, 60), b = g.ll(lo, Math.min(la + 1, edgeLat(lo) + 0.3)); if (a && b) { c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); } }
        c.setLineDash([]); }
      if (ka > 7) label(c, 'Laurentide Ice Sheet', -88, Math.min(62, edgeLat(-88) + 5), 13, '#3d6f94', false, 4);
      label(c, 'ice edge (sketch)', -104, edgeLat(-104) + 0.9, 10, '#5b85a6', true, 6);
    });
    g.layer('all', c => {
      if (melt > 0.3) label(c, 'meltwater lakes', -84, edgeLat(-84) - 2.8, 11, '#2b5d86', true, 3);
      if (ag > 0.3) label(c, 'Lake Agassiz', -97, 51.6, 12, '#1f4f80', true, 2);
      // Niagara Falls begins
      const ng = clamp((12.7 - ka) / 0.4, 0, 1);
      if (ng > 0) { const p = g.ll(st.niagara[1], st.niagara[0]); if (p) { const u = (now / 1600) % 1; c.beginPath(); c.arc(p[0], p[1], 4 + u * 14, 0, 7); c.strokeStyle = `rgba(40,110,180,${0.8 * (1 - u) * ng})`; c.lineWidth = 2; c.stroke(); c.beginPath(); c.arc(p[0], p[1], 3.5, 0, 7); c.fillStyle = `rgba(40,110,180,${ng})`; c.fill(); label(c, 'Niagara Falls', st.niagara[1] + 2.6, st.niagara[0] - 0.9, 11, '#1f4f80', false, ka > 11.5 ? 1 : 5); } }
      // the land rising back, freed of the ice
      const rb = clamp((k - 0.86) / 0.06, 0, 1);
      if (rb > 0) { c.globalAlpha = rb; for (const [la, lo] of [[56, -82], [59, -90], [53, -78], [62, -84]]) { const p = g.ll(lo, la), b = Math.sin(now / 400 + lo) * 3; if (!p) continue; c.fillStyle = '#7a4a1a'; c.beginPath(); c.moveTo(p[0], p[1] - 12 + b); c.lineTo(p[0] - 6, p[1] - 2 + b); c.lineTo(p[0] + 6, p[1] - 2 + b); c.closePath(); c.fill(); } label(c, 'the land is still rising', -84, 64, 11, '#7a4a1a', true, 1); c.globalAlpha = 1; }
    });
    // all the names, most important first, none on top of another
    g.layer('all', c => { const placed = []; want.sort((a, b) => a[0] - b[0]).forEach(L => drawLabel(c, placed, L)); });
  },
};

// labels placed most-important first, none on top of another: [priority, text, x, y, size, colour, italic]
function placeLabels(c, items) {
  const placed = [];
  items.sort((a, b) => a[0] - b[0]).forEach(([, txt, x, y, size, col, italic, halo]) => {
    c.font = `${italic ? 'italic ' : ''}700 ${size}px Inter,system-ui,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    const w = c.measureText(txt).width + 8, h = size + 6, box = [x - w / 2, y - h / 2, w, h];
    if (placed.some(b => box[0] < b[0] + b[2] && box[0] + box[2] > b[0] && box[1] < b[1] + b[3] && box[1] + box[3] > b[1])) return;
    placed.push(box); c.lineWidth = 3.5; c.strokeStyle = halo || 'rgba(255,255,255,0.88)'; c.strokeText(txt, x, y); c.fillStyle = col; c.fillText(txt, x, y);
  });
}
// How far the Snowball Earth ice reaches toward the equator at time t (Ma): 0 none, 1 to the tropics. After Rooney et al.
// 2015 (Sturtian 717–660, Marinoan ending 635); the Marinoan’s start is argued over, so it grows from 645 here.
const snowIce = t => t > 717 ? 0 : t > 714 ? (717 - t) / 3 : t > 661 ? 1 : t > 659 ? (t - 659) / 2 : t > 645 ? 0 : t > 642 ? (645 - t) / 3 : t > 636 ? 1 : t > 635 ? t - 635 : 0;
Object.assign(STORY_SCENES, {
  snowball(g, k, st, now) {
    const ice = snowIce(S.t); if (ice <= 0) return;
    const r = 84 * ice, L = [], lab = (txt, p, size, col, italic, pri) => { if (p) L.push([pri, txt, p[0], p[1], size, col, italic]); };
    g.layer('all', c => {
      for (const south of [false, true]) { const P = g.cap(south, r); if (!P) continue; c.fillStyle = 'rgba(238,246,251,0.74)'; c.fill(P); c.setLineDash([4, 4]); c.strokeStyle = 'rgba(110,150,185,0.75)'; c.lineWidth = 1.2; c.stroke(P); c.setLineDash([]); }
      lab('ice (a sketch)', g.ll(0, 52), 13, '#3d6f94', false, 1);
      if (ice > 0.95) lab(g.W < 600 ? 'open water? (argued over)' : 'open water here? (argued over)', g.ll(0, 1.5), 11, '#2b5d86', true, 2);
      placeLabels(c, L);
    });
  },
  // The Moon-forming impact as the computer models tell it: a window into space inside the map's frame, not to scale.
  // Everything moves with the story's progress k and the clock; nothing is left to chance (the stars come from a hash).
  moon(g, k, st, now) {
    const W = g.W, H = g.H, R = Math.min(W, H) * 0.13, E = [W * 0.42, H * 0.5], L = [];
    const lab = (txt, p, size, col, italic, pri, dx = 0, dy = 0) => { if (p) L.push([pri, txt, p[0] + dx, p[1] + dy, size, col, italic, 'rgba(5,8,18,0.92)']); };
    const hash = i => { const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s); };
    const mixc = (a, b, u) => 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * u)).join(',') + ')';
    const cool = ramp(k, 0.8, 0.95), rE = R * (0.78 + 0.22 * ramp(k, 0, 0.27));
    const tilt = -0.2, orbit = (rx, a) => { const x = Math.cos(a) * rx, y = Math.sin(a) * rx * 0.3; return [E[0] + x * Math.cos(tilt) - y * Math.sin(tilt), E[1] + x * Math.sin(tilt) + y * Math.cos(tilt)]; };
    const ring = ramp(k, 0.34, 0.42) * (1 - ramp(k, 0.5, 0.62)), mo = ramp(k, 0.48, 0.62), out = ramp(k, 0.64, 0.86);
    const th = -0.7, P = [E[0] + Math.cos(th) * rE, E[1] + Math.sin(th) * rE];                       // where Theia strikes
    const rT = R * 0.53, C = [E[0] + Math.cos(th) * (R + rT * 0.9), E[1] + Math.sin(th) * (R + rT * 0.9)], v = [-0.94, 0.34];
    const ut = ramp(k, 0.17, 0.3), T = [C[0] - v[0] * R * 4.2 * (1 - ut * ut), C[1] - v[1] * R * 4.2 * (1 - ut * ut)], tA = ramp(k, 0.17, 0.2) * (1 - ramp(k, 0.3, 0.335));
    const flash = ramp(k, 0.29, 0.305) * (1 - ramp(k, 0.31, 0.4));
    const mr = R * 0.27 * mo, ma = now / (1500 * (1 + 2.2 * out)), mrx = R * (2.3 + 2.3 * out), M = orbit(mrx, ma), front = Math.sin(ma) > 0;
    g.layer('all', c => {
      // the sky, and stars that twinkle with the clock
      c.fillStyle = '#04060e'; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 150; i++) { const x = hash(i) * W, y = hash(i + 400) * H, tw = 0.55 + 0.45 * Math.sin(now / (700 + hash(i + 800) * 900) + i); c.fillStyle = `rgba(230,235,255,${(0.25 + 0.5 * hash(i + 1200)) * tw})`; c.fillRect(x, y, 1.2 + hash(i + 1600), 1.2 + hash(i + 1600)); }
      const band = (back, r0, a0) => {   // the ring of molten rock: its far half behind the Earth, its near half in front
        if (ring <= 0) return;
        c.lineCap = 'round';
        for (let j = 0; j < 3; j++) { c.beginPath(); for (let q = 0; q <= 48; q++) { const a = (back ? Math.PI : 0) + q / 48 * Math.PI, p = orbit(R * (r0 + j * 0.32), a); q ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); } c.strokeStyle = `rgba(255,${150 + 35 * j},${70 + 45 * j},${(0.42 - j * 0.08) * ring * a0})`; c.lineWidth = R * 0.2; c.stroke(); }
        for (let i = 0; i < 46; i++) { const a = hash(i + 2000) * 6.283 + now / (700 + hash(i + 2100) * 800), sn = Math.sin(a); if ((sn < 0) !== back) continue; const p = orbit(R * (2 + hash(i + 2200) * 0.95), a); c.beginPath(); c.arc(p[0], p[1], 1 + hash(i + 2300) * R * 0.05, 0, 7); c.fillStyle = `rgba(255,${200 + 40 * hash(i)},150,${0.85 * ring * a0})`; c.fill(); }
      };
      const moon = () => { if (mr < 0.5) return; const gr = c.createRadialGradient(M[0] - mr * 0.35, M[1] - mr * 0.35, mr * 0.1, M[0], M[1], mr); gr.addColorStop(0, mixc([255, 214, 160], [236, 232, 222], ramp(k, 0.6, 0.8))); gr.addColorStop(1, mixc([170, 70, 30], [96, 94, 92], ramp(k, 0.6, 0.8))); c.fillStyle = gr; c.beginPath(); c.arc(M[0], M[1], mr, 0, 7); c.fill(); };
      // the Moon's widening orbit, dashed
      if (out > 0) { c.setLineDash([3, 6]); c.strokeStyle = `rgba(200,210,235,${0.45 * out})`; c.lineWidth = 1.2; c.beginPath(); for (let q = 0; q <= 64; q++) { const p = orbit(mrx, q / 64 * 6.283); q ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]); } c.stroke(); c.setLineDash([]); }
      band(true, 2.05, 1);
      if (!front) moon();
      // rocks and small planets falling in, each ending in a small flash on the surface
      const rk = 1 - ramp(k, 0.24, 0.3);
      if (rk > 0) for (let i = 0; i < 14; i++) { const u = (now / 2600 + i / 14) % 1, a = i * 2.39 + u * 1.2, d = rE * (1 + 2.6 * (1 - u)), p = [E[0] + Math.cos(a) * d, E[1] + Math.sin(a) * d * 0.8];
        if (u > 0.94) glow(c, [E[0] + Math.cos(a) * rE, E[1] + Math.sin(a) * rE * 0.8], R * 0.22 * rk, [[0, 'rgba(255,230,170,0.9)'], [1, 'rgba(255,120,40,0)']]);
        else { c.beginPath(); c.arc(p[0], p[1], R * (0.03 + 0.04 * hash(i + 3000)), 0, 7); c.fillStyle = `rgba(150,120,100,${rk})`; c.fill(); } }
      // the Earth: molten, then cooling to oceans; a soft glow while it is molten
      if (cool < 1) glow(c, E, rE * 1.35, [[0.6, `rgba(255,110,40,${0.35 * (1 - cool)})`], [1, 'rgba(255,80,20,0)']]);
      const gr = c.createRadialGradient(E[0] - rE * 0.35, E[1] - rE * 0.35, rE * 0.1, E[0], E[1], rE);
      gr.addColorStop(0, mixc([255, 196, 100], [130, 188, 230], cool)); gr.addColorStop(0.55, mixc([210, 70, 22], [40, 104, 162], cool)); gr.addColorStop(1, mixc([88, 20, 10], [12, 36, 70], cool));
      c.fillStyle = gr; c.beginPath(); c.arc(E[0], E[1], rE, 0, 7); c.fill();
      c.save(); c.beginPath(); c.arc(E[0], E[1], rE, 0, 7); c.clip();
      for (let i = 0; i < 10; i++) { const y = E[1] + (hash(i + 3100) * 1.7 - 0.85) * rE, x = E[0] - rE + ((hash(i + 3200) + now / 9000) % 1) * 2.4 * rE - 0.2 * rE, w = rE * (0.25 + 0.35 * hash(i + 3300));
        c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + w / 2, y - rE * 0.06, x + w, y + rE * 0.02);
        c.strokeStyle = cool < 0.5 ? `rgba(255,214,120,${0.8 * (1 - cool * 2)})` : `rgba(255,255,255,${0.55 * (cool - 0.5) * 2})`; c.lineWidth = cool < 0.5 ? 1.6 : rE * 0.07; c.lineCap = 'round'; c.stroke(); }
      c.restore();
      // Theia, coming in, then gone into the Earth
      if (tA > 0) { const sq = 1 - 0.4 * ramp(k, 0.3, 0.335), gt = c.createRadialGradient(T[0] - rT * 0.3, T[1] - rT * 0.3, rT * 0.1, T[0], T[1], rT); gt.addColorStop(0, `rgba(230,170,120,${tA})`); gt.addColorStop(1, `rgba(120,60,40,${tA})`); c.fillStyle = gt; c.beginPath(); c.ellipse(T[0], T[1], rT * sq, rT, 0, 0, 7); c.fill(); }
      // the impact flash, and the spray of rock that becomes the ring
      if (flash > 0) glow(c, P, R * (0.5 + 1.8 * ramp(k, 0.3, 0.36)), [[0, `rgba(255,252,235,${flash})`], [0.35, `rgba(255,200,110,${0.7 * flash})`], [1, 'rgba(255,120,40,0)']]);
      const spray = ramp(k, 0.3, 0.32) * (1 - ramp(k, 0.38, 0.44));
      if (spray > 0) for (let i = 0; i < 36; i++) { const s = ramp(k, 0.3 + hash(i + 4000) * 0.02, 0.42), q = orbit(R * (2 + hash(i + 4100) * 0.9), -0.9 + s * (1.4 + hash(i + 4200) * 2.4)), e = 1 - (1 - s) * (1 - s), p = [P[0] + (q[0] - P[0]) * e, P[1] + (q[1] - P[1]) * e]; c.beginPath(); c.arc(p[0], p[1], 1.2 + hash(i + 4300) * 2, 0, 7); c.fillStyle = `rgba(255,${190 + 50 * hash(i)},120,${spray})`; c.fill(); }
      band(false, 2.05, 1);
      if (front) moon();
      // names for everything that glows or moves
      const top = [E[0], E[1] - rE], below = [E[0], E[1] + rE], eAt = k < 0.33 ? below : top, eDy = k < 0.33 ? 16 : -14;   // above the Earth once the Moon circles it
      if (k < 0.3) lab('young Earth — its surface molten', eAt, 12, '#ffcf9a', false, 1, 0, eDy);
      else if (cool < 0.3) lab('the Earth, molten after the impact', eAt, 12, '#ffcf9a', false, 1, 0, eDy);
      else lab('the Earth cools: a hard crust, and oceans', eAt, 12, '#bfe0ff', false, 1, 0, eDy);
      if (rk > 0.3 && k < 0.26) lab('rocks and small planets crashing in', [E[0], E[1] - rE * 3], 11, '#e6d6c8', true, 3);
      if (tA > 0.4 && k < 0.31) lab('Theia — about the size of Mars', T, 12, '#ffd9b8', false, 1, 0, -rT - 12);
      if (flash > 0.15) lab('the impact', P, 13, '#fff1d6', false, 0, R * 0.9, -R * 0.55);
      if (ring > 0.3) lab('a ring of molten rock and vapour', orbit(R * 2.6, Math.PI / 2), 11, '#ffc58a', true, 2, 0, R * 0.35);
      if (mo > 0.5) lab(out > 0.15 ? 'the Moon, moving away' : 'the Moon', M, 12, '#e8e6e0', false, 2, 0, -mr - 11);
      if (out > 0.3) lab('still moving away today: about 3.8 cm a year', orbit(mrx, Math.PI / 2), 10.5, '#c9d3ea', true, 4, 0, 14);
      lab(W < 560 ? 'computer models · not to scale' : 'a picture of the computer models · not to scale', [W / 2, H * 0.83], 10, '#9aa6c4', true, 0);
      placeLabels(c, L);
    });
  },
  // India's journey north and the mountains it pushes up
  himalaya(g, k, st, now) {
    const sc = S.story, t = S.t, L = [], lab = (txt, p, size, col, italic, pri, dx = 0, dy = 0) => { if (p) L.push([pri, txt, p[0] + dx, p[1] + dy, size, col, italic]); };
    if (!sc.india) { sc.india = WorldMap.attach(20, 78, 0); sc.front = st.front.map(([la, lo]) => WorldMap.attach(la, lo, 0)); sc.deccan = WorldMap.attach(19, 74, 66); }
    g.layer('all', c => {
      const tr = []; for (let a = 80; a > t; a -= 1) { const p = g.ptAt(sc.india, a); if (p) tr.push(p); }
      const pn = g.pt(sc.india); if (pn) tr.push(pn);
      c.setLineDash([2, 6]); c.lineCap = 'round'; c.strokeStyle = 'rgba(140,60,20,0.85)'; c.lineWidth = 2.6; c.beginPath(); tr.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); c.setLineDash([]);
      for (let a = 80; a > t + 4; a -= 10) { const p = g.ptAt(sc.india, a); if (!p) continue; c.beginPath(); c.arc(p[0], p[1], 3, 0, 7); c.fillStyle = 'rgba(140,60,20,0.9)'; c.fill(); lab(a + ' million years ago', p, 10, '#7a3a14', true, 6, 0, 12); }
      if (pn) { c.beginPath(); c.arc(pn[0], pn[1], 6.5, 0, 7); c.fillStyle = '#c0501d'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#fff3e0'; c.stroke(); lab('India', pn, 15, '#7a2a08', false, 1, 34, -14); }
      const dk = clamp(1 - Math.abs(t - 66) / 2, 0, 1), pd = dk > 0 && g.pt(sc.deccan);
      if (pd) { glow(c, pd, 30 * dk * (0.9 + 0.1 * Math.sin(now / 300)) + 0.1, LAVA); lab('Deccan eruptions', pd, 11, '#7a1e08', true, 2, 0, 28); }
      const col = ramp(k, 0.42, 0.5), up = ramp(k, 0.45, 0.92);
      if (col > 0) {
        const P = sc.front.map(a => g.pt(a)).filter(Boolean);
        if (P.length > 1) {
          c.lineCap = c.lineJoin = 'round'; c.strokeStyle = `rgba(200,90,40,${0.35 * col})`; c.lineWidth = 16; c.beginPath(); P.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke();
          for (let i = 0; i < P.length - 1; i++) for (let q = 0; q < 4; q++) {
            const u = (q + 0.5) / 4, x = P[i][0] + (P[i + 1][0] - P[i][0]) * u, y = P[i][1] + (P[i + 1][1] - P[i][1]) * u, h = (7 + 11 * Math.sin((i * 4 + q) * 1.7) ** 2) * up;
            if (h < 0.6) continue;
            c.beginPath(); c.moveTo(x - h * 0.7, y + 2); c.lineTo(x, y + 2 - h); c.lineTo(x + h * 0.7, y + 2); c.closePath(); c.fillStyle = '#8a5a2e'; c.fill(); c.lineWidth = 0.8; c.strokeStyle = '#4a2a0e'; c.stroke();
            c.beginPath(); c.moveTo(x - h * 0.24, y + 2 - h * 0.66); c.lineTo(x, y + 2 - h); c.lineTo(x + h * 0.24, y + 2 - h * 0.66); c.closePath(); c.fillStyle = '#f4f6f8'; c.fill();
          }
          const mid = P[Math.floor(P.length / 2)];
          if (up > 0.15) lab('Himalayas', mid, 13, '#5a2e0a', false, 1, 0, -30);
          if (up > 0.45) lab('Tibetan Plateau', mid, 11, '#5a2e0a', true, 3, 0, -52);
          if (col > 0.5 && up < 0.3) lab('India meets Asia', mid, 12, '#7a2a08', true, 1, 0, 26);
        }
      }
      placeLabels(c, L);
    });
  },
  // the Messinian salinity crisis and the Zanclean flood
  mediterranean(g, k, st, now) {
    const t = S.t, dry = clamp((5.97 - t) / 0.45, 0, 1), flood = ramp(k, 0.7, 0.9), out = 1 - ramp(k, 0.93, 1), L = [];
    const ring = c => { const P = st.sea.map(([la, lo]) => g.ll(lo, la)); if (P.some(x => !x)) return false; c.beginPath(); P.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); return true; };
    const dpx = (la, lo, d) => { const a = g.ll(lo, la), b = g.ll(lo + d, la); return a && b ? Math.abs(b[0] - a[0]) : 0; };
    if (dry > 0) g.layer('sea', c => {
      if (!ring(c)) return; c.save(); c.clip(); c.lineWidth = 22;
      c.fillStyle = `rgba(247,245,238,${0.96 * dry})`; c.fillRect(0, 0, g.W, g.H);
      c.fillStyle = `rgba(200,190,170,${0.35 * dry})`; for (let y = 0; y < g.H; y += 7) for (let x = (y % 14) ? 0 : 3.5; x < g.W; x += 7) c.fillRect(x, y, 1.2, 1.2);   // a crust of salt crystals
      for (const [la, lo, r] of st.pools) { const p = g.ll(lo, la); if (!p) continue; const rx = dpx(la, lo, r * (1 - 0.65 * dry)); c.beginPath(); c.ellipse(p[0], p[1], rx, rx * 0.6, 0, 0, 7); c.fillStyle = `rgba(110,170,175,${0.9 * dry})`; c.fill(); }
      c.restore();
      if (ring(c)) { c.strokeStyle = `rgba(247,245,238,${0.96 * dry})`; c.lineWidth = 10; c.stroke(); }
    });
    if (flood > 0) g.layer('sea', c => {
      const gb = g.ll(st.gibraltar[1], st.gibraltar[0]); if (!gb) return;
      const R = flood * dpx(36, 0, 44);
      c.save(); c.beginPath(); c.arc(gb[0], gb[1], R, 0, 7); c.clip();
      if (ring(c)) { c.fillStyle = `rgba(62,120,170,${0.92 * out})`; c.fill(); c.lineWidth = 10; c.strokeStyle = `rgba(62,120,170,${0.92 * out})`; c.stroke(); }
      c.restore();
    });
    g.layer('all', c => {
      const gb = g.ll(st.gibraltar[1], st.gibraltar[0]);
      const pour = clamp(1 - Math.abs(k - 0.78) / 0.12, 0, 1);
      if (gb && pour > 0) { c.save(); c.setLineDash([9, 6]); c.lineDashOffset = -now / 18; c.lineCap = 'round'; for (let i = -2; i <= 2; i++) { c.strokeStyle = `rgba(40,100,170,${0.85 * pour})`; c.lineWidth = 3; c.beginPath(); c.moveTo(gb[0] - 40, gb[1] + i * 5); c.lineTo(gb[0] + 30, gb[1] + i * 7); c.stroke(); } c.restore(); L.push([1, 'the Atlantic breaks in', gb[0], gb[1] - 22, 12, '#1f4f80', true]); }
      if (gb && dry > 0.15 && flood < 0.5) { const p = g.ll(-4.5, 36.9); if (p) L.push([2, 'channels closing', p[0], p[1] - 16, 11, '#7a3a14', true]); }
      if (dry > 0.4 && flood < 0.6) { const p = g.ll(18, 36.2); if (p) L.push([1, 'salt flats and salty lakes', p[0], p[1], 13, '#7a5a1a', false]); }
      if (flood > 0.2 && flood < 1) { const p = g.ll(13, 35.5); if (p) L.push([3, 'the flood', p[0], p[1] + 20, 12, '#1f4f80', true]); }
      placeLabels(c, L);
    });
  },
  // The Missoula floods: the lake fills behind the ice dam, the dam breaks, the water crosses Washington; again and again
  missoula(g, k, st, now) {
    const L = [], P = ring => ring.map(([la, lo]) => g.ll(lo, la));
    const path = (c, ps, close) => { if (ps.some(x => !x)) return false; c.beginPath(); ps.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); if (close) c.closePath(); return true; };
    // how full the lake is: fills, empties fast, fills again, then gone with the ice
    const full = k < 0.1 ? ramp(k, 0.02, 0.1) * 0.6 : k < 0.38 ? 0.6 + 0.4 * ramp(k, 0.1, 0.3) : k < 0.44 ? 1 - ramp(k, 0.38, 0.44) : k < 0.85 ? ramp(k, 0.6, 0.72) * (1 - ramp(k, 0.8, 0.84)) : 0;
    const surge = Math.max(Math.min(ramp(k, 0.38, 0.42), 1 - ramp(k, 0.6, 0.66)), 0.6 * clamp(1 - Math.abs(k - 0.79) / 0.04, 0, 1));
    g.layer('land', c => {
      if (full > 0 && path(c, P(st.lake), true)) { c.fillStyle = `rgba(70,128,178,${0.85 * full})`; c.fill(); c.strokeStyle = `rgba(35,80,125,${0.7 * full})`; c.lineWidth = 1.2; c.stroke(); }
      if (surge > 0 && path(c, P(st.scab), true)) { c.fillStyle = `rgba(150,110,70,${0.55 * surge})`; c.fill(); c.strokeStyle = `rgba(110,75,40,${0.6 * surge})`; c.lineWidth = 1; c.stroke(); }
    });
    g.layer('all', c => {
      if (surge > 0 && path(c, P(st.route), false)) { c.setLineDash([10, 7]); c.lineDashOffset = -now / 14; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = `rgba(40,100,170,${0.9 * surge})`; c.lineWidth = 4; c.stroke(); c.setLineDash([]); }
      const d = g.ll(st.dam[1], st.dam[0]);
      if (d && k < 0.85) { c.beginPath(); c.arc(d[0], d[1], 4, 0, 7); c.fillStyle = '#eef6fb'; c.fill(); c.lineWidth = 1.6; c.strokeStyle = '#3d6f94'; c.stroke(); L.push([1, k > 0.38 && k < 0.6 ? 'the ice dam breaks' : 'the ice dam', d[0], d[1] - 14, 12, '#3d6f94', false]); }
      if (full > 0.3) { const p = g.ll(-114.6, 47.2); if (p) L.push([1, 'Glacial Lake Missoula (sketch)', p[0], p[1], 12, '#1f4f80', false]); }
      if (surge > 0.3) { const p = g.ll(-118.6, 47.1); if (p) L.push([2, 'the Channeled Scablands', p[0], p[1], 12, '#6b4a22', true]); const q = g.ll(-121.6, 45.45); if (q) L.push([3, 'Columbia River gorge', q[0], q[1] + 12, 11, '#1f4f80', true]); }
      const pt = g.ll(-122.68, 45.52); if (pt) { L.push([4, 'Portland today', pt[0] + 6, pt[1] + 14, 10, '#5a4630', true]); }
      placeLabels(c, L);
    });
  },
  // Hawaii: islands born over the hot spot, carried away north-west
  hawaii(g, k, st, now) {
    const t = S.t, hs = st.hotspot, L = [], out = 1 - ramp(k, 0.95, 1);
    const px = (la, lo, km) => { const a = g.ll(lo, la), b = g.ll(lo, la + km / 111); return a && b ? Math.abs(b[1] - a[1]) : 0; };
    g.layer('all', c => {
      // the conveyor: the plate's direction
      const a0 = g.ll(-154.6, 18.6), a1 = g.ll(-160.6, 22.6);
      if (a0 && a1) { c.save(); c.globalAlpha = 0.5 * out; c.setLineDash([12, 10]); c.lineDashOffset = -now / 40; c.strokeStyle = '#2b5d86'; c.lineWidth = 2; c.beginPath(); c.moveTo(a0[0], a0[1]); c.lineTo(a1[0], a1[1]); c.stroke(); c.restore();
        L.push([4, '← the Pacific plate carries the islands this way', a1[0] + 120, a1[1] - 26, 11, '#2b5d86', true]); }
      const [sn, sla, slo, sage, skm] = st.seamount;
      for (const [name, la, lo, age, km] of st.islands.concat([st.seamount])) {
        if (t > age) continue;
        const u = clamp((age - t) / age, 0, 1), la2 = hs[0] + (la - hs[0]) * u, lo2 = hs[1] + (lo - hs[1]) * u, p = g.ll(lo2, la2); if (!p) continue;
        const grow = clamp((age - t) / Math.min(0.35, age * 0.3), 0, 1), r = Math.max(2, px(la2, lo2, km)) * (0.3 + 0.7 * grow) * (1 - 0.12 * u * (age / 5.1));
        const under = name === sn;
        c.save(); c.globalAlpha = out;
        c.beginPath(); c.ellipse(p[0], p[1], r * 1.15, r * 0.85, -0.55, 0, 7);
        if (under) { c.setLineDash([3, 3]); c.strokeStyle = 'rgba(40,90,140,0.9)'; c.lineWidth = 1.5; c.stroke(); c.setLineDash([]); }
        else { c.fillStyle = age - t < 0.4 ? '#9a8a6a' : '#c9b27c'; c.fill(); c.lineWidth = 1.8; c.strokeStyle = '#4a2a0e'; c.stroke(); }
        c.restore();
        if (age - t < 0.5 && !under) glow(c, p, r * 0.7 * out + 0.1, LAVA);
        const yrs = age >= 1 ? 'about ' + age + ' million years' : 'about ' + Math.round(age * 1000) + ',000 years';
        L.push([under ? 3 : (km > 20 ? 1 : 4), under ? sn + ' — under the sea, still growing' : name, p[0], p[1] - r - 9, under ? 10 : 12, under ? '#2b5d86' : '#4a2a0e', under]);
        if (!under && km > 15) L.push([5, yrs, p[0], p[1] + r + 9, 10, '#6a4a2a', true]);
      }
      const hp = g.ll(hs[1], hs[0]);
      if (hp) { glow(c, hp, (18 + 4 * Math.sin(now / 350)) * out + 0.1, LAVA); L.push([2, 'hot spot', hp[0] + 34, hp[1] + 20, 11, '#7a1e08', true]); }
      const k1 = g.ll(-160.7, 22.3); if (k1) L.push([6, '← older islands, worn down and sunk: Midway is about 28 million years old', k1[0] + 10, k1[1] - 40, 10, '#2b5d86', true]);
      placeLabels(c, L);
    });
  },
});
let storyRaf = 0;
// The map's own record of what a story tells: while the clock is inside it, and no story or scene has the map,
// the story's picture is drawn for that moment — so the Mediterranean is dry 5.6 million years ago whether or not
// the story plays. The flood itself (5.33 Ma) belongs to the story: it lasted months, too short to land on.
const AMBIENT = [{ id: 'mediterranean', from: 5.97, to: 5.335, k: 0.5 }, { id: 'snowball', from: 717, to: 635, k: 0.5 }];
function ambientFx() {
  if (S.story || S.scene) return;
  const a = AMBIENT.find(x => S.t <= x.from && S.t >= x.to) || null, id = a ? a.id : null;
  if (id === S.ambient) return;
  S.ambient = id;
  WorldMap.setFx(a ? (c, g, now) => STORY_SCENES[a.id](g, a.k, STORY_BY[a.id], now) : null, { still: true });
}
function stopStory(done) {
  cancelAnimationFrame(storyRaf); const was = S.story; S.story = null;
  if (!was) return;
  WorldMap.setFx(null); WorldMap.setIceOff(false); WorldMap.setHideBox(null); updateMarkers(); S.ambient = null; ambientFx();
  $('sceneCap').classList.remove('show'); document.body.classList.remove('scening');
  if (S.tab === 'geo') renderGeo();
  if (done) { const st = STORY_BY[was.id]; showFact(st.icon, '<b>' + esc(st.title) + '.</b> ' + esc(st.steps[st.steps.length - 1][1]) + '<br><small><button class="linkbtn" data-story="' + st.id + '">↻ Watch again</button></small>', 14000); }
}
function playStory(id) {
  sheetDown();
  const st = STORY_BY[id]; if (!st) return;
  if (S.story) { const same = S.story.id === id; stopStory(); if (same) return; }
  if (S.scene) stopScene();
  stopPlay(); cancelTween(); closeFact(); if (S.jr) endJourney();
  const ck = clockOf(st), t0 = ck[0][1] / 1000, t1 = ck[ck.length - 1][1] / 1000;
  if (st.win) setWindow(st.win[0], st.win[1], true); else setWindow(t0 * 1.15, 0, true);
  setTime(t0);
  WorldMap.resetView(); if (WorldMap.mode === 'flat') WorldMap.zoomBy(st.view[2]);
  if (st.view[3] === 'abs') WorldMap.lookAtLL(st.view[1], st.view[0]); else WorldMap.lookAt(WorldMap.attach(st.view[0], st.view[1], t0));
  if (!WorldMap.motion) { setTime(t1); showFact(st.icon, '<b>' + esc(st.title) + '.</b> ' + st.steps.map(x => esc(x[1])).join(' '), 24000); return; }
  const dur = 26000;
  S.story = { id, step: -1, t0: performance.now() }; updateMarkers();
  if (st.hideIce) WorldMap.setIceOff(true); if (st.hide) WorldMap.setHideBox(st.hide); document.body.classList.add('scening');
  if (window.innerWidth < 768) $('mapArea').scrollIntoView({ block: 'center', behavior: 'smooth' });
  WorldMap.setFx((c, g, now) => { const sc = S.story; if (!sc) return; STORY_SCENES[id](g, clamp((now - sc.t0) / dur, 0, 1), st, now); });
  const tick = now => {
    const sc = S.story; if (!sc || sc.id !== id) return;
    const k = clamp((now - sc.t0) / dur, 0, 1);
    setTime(kaAt(st, k) / 1000, { fast: true });
    let i = 0; while (i + 1 < st.steps.length && st.steps[i + 1][0] <= k) i++;
    if (i !== sc.step) {
      sc.step = i;
      $('sceneCap').innerHTML = `<div class="sc-top"><span>${st.icon} ${esc(st.short)}</span><span class="sc-n">${i + 1} / ${st.steps.length}</span><button data-story="${id}" aria-label="Stop">■</button></div><div class="sc-text">${esc(st.steps[i][1])}</div><div class="jr-bar"><i id="scBar"></i></div>`;
      $('sceneCap').classList.add('show');
      document.querySelectorAll('#pane-geo .story-steps li').forEach((li, n) => li.classList.toggle('on', n === i));
    }
    const bar = $('scBar'); if (bar) bar.style.width = (k * 100).toFixed(1) + '%';
    if (k > 0.95 && st.hide && !sc.unhid) { sc.unhid = true; WorldMap.setHideBox(null); }   // today's real coasts come back for the ending
    if (k >= 1) { setTime(t1); setTimeout(() => { if (S.story === sc) stopStory(true); }, 1600); return; }
    storyRaf = requestAnimationFrame(tick);
  };
  if (S.tab === 'geo') renderGeo();
  storyRaf = requestAnimationFrame(tick);
}
// The real shape of the Earth: today's gravity shape on the globe (WorldMap.setGeoid), with what it is and how we know.
const GEOID_CARD = {
  blurb: 'Gravity is a little stronger in some places than others, so the level of the sea has hills and hollows up to about 100 m high. Make them 10,000 times taller and the Earth looks lumpy.',
  what: 'The Earth is not a perfect ball. Its spin makes it bulge at the equator: it is 43 km wider across the equator than from pole to pole. And the rock inside is heavier in some places than others, so gravity pulls a little harder there. If the sea could flow everywhere, even under the land, and lay perfectly still, its surface would not be smooth: about 107 m lower than the smooth shape south of Sri Lanka, and 86 m higher over New Guinea. That lumpy surface is called the geoid. When a map gives a mountain’s height above sea level, it means above the geoid.',
  small: 'On a classroom globe 30 cm across, the bulge at the equator would be about 1 mm, and the biggest gravity bumps about two and a half thousandths of a millimetre — far thinner than a hair. So the globe here makes every bump taller: 10,000 times, unless you change it with the slider. At 1× — real size — it looks like a perfect ball. It leaves out the bulge at the equator: made 10,000 times bigger, that would squash the Earth flat.',
  know: 'From satellites. Two satellites called GRACE, launched in 2002, chased each other around the Earth about 220 km apart. As each one passed over heavier rock it was tugged a little, and the gap between them changed. Measuring that gap — together with gravity measured on land, from ships and planes, and the height of the sea measured from space — gives the gravity map used here, EGM2008.',
  debate: 'Why the deepest low lies south of India. One study points to hot, light rock rising from deep in the mantle beneath it; another asks whether old sea floor that sank deep into the mantle adds to it.',
  when: 'Today only. Nobody has a gravity map of the ancient Earth, so the lumps are not drawn for the past.',
};
function geoidHTML() {
  const on = WorldMap.geoid, open = on || S.geoidOpen;
  return `<div class="stories"><div class="list-h" style="padding:2px 4px 6px">🥔 The real shape of the Earth</div><div class="story${open ? ' open' : ''}"><div class="story-top"><span class="story-i">🥔</span><div><b>Not quite a ball</b><span>${esc(GEOID_CARD.blurb)}</span></div></div>
    <button class="watch" data-geoid="1">${on ? '■ Back to the round globe' : '▶ Show its gravity shape on the globe'}</button>
    ${on ? `<div class="geo-scale"><label for="geoidScale">Bumps drawn <b id="geoidScaleV">${geoidScaleText(WorldMap.geoidScale)}</b></label><input type="range" id="geoidScale" min="0" max="1000" step="1" value="${Math.round(Math.log(WorldMap.geoidScale) / Math.log(20000) * 1000)}" aria-label="How many times taller the gravity bumps are drawn"><div class="gs-ends"><span>real size</span><span>20,000× taller</span></div></div>` : ''}
    ${open ? `<div class="label-sec"><h5>🌍 What is it?</h5>${esc(GEOID_CARD.what)}</div><div class="label-sec"><h5>🔬 Too small to see</h5>${esc(GEOID_CARD.small)}</div>
    <div class="label-sec"><h5>🔎 How do we know?</h5>${esc(GEOID_CARD.know)}</div><div class="label-sec"><h5>❓ Still worked out</h5>${esc(GEOID_CARD.debate)}</div>
    <div class="found">🕰 <b>When:</b> ${esc(GEOID_CARD.when)}</div>${srcHTML('m:geoid')}` : '<button class="linkbtn" data-geoid-open="1">Read what it is and how we know</button>'}</div></div>`;
}
const gravityShown = () => WorldMap.geoid && WorldMap.mode === 'globe' && S.t <= 0.0001;
/* the slider runs on a log scale, so 1×, 10×, 100× … each get room; values snap to two significant figures */
const geoidScaleOf = v => { const x = Math.pow(20000, v / 1000); if (x < 1.5) return 1; const p = Math.pow(10, Math.floor(Math.log10(x)) - 1); return Math.round(x / p) * p; };
const geoidScaleText = x => x <= 1 ? 'at real size (1×) — it looks like a perfect ball' : Math.round(x).toLocaleString('en') + '× taller than they are';
function toggleGeoid(on = !WorldMap.geoid) {
  if (on) {
    if (S.story) stopStory(); if (S.scene) stopScene(); stopPlay(); cancelTween(); if (S.jr) endJourney();
    if (WorldMap.mode !== 'globe') WorldMap.setMode('globe');
    if (S.win[1] > 0) setWindow(T_MAX, 0, true);
    setTime(0);
  }
  WorldMap.setGeoid(on);
  if (on) WorldMap.lookAtLL(100, 0);   // the deepest low and the highest high, side by side
  updateMarkers();
  if (S.tab === 'geo') renderGeo();
}
function storiesHTML() {
  return `<div class="stories"><div class="list-h" style="padding:2px 4px 6px">🎬 Watch the Earth being made</div>${STORIES.map(st => { const on = S.story && S.story.id === st.id, open = S.storyOpen === st.id || on;
    return `<div class="story${open ? ' open' : ''}"><div class="story-top"><span class="story-i">${st.icon}</span><div><b>${esc(st.title)}</b><span>${esc(st.blurb)}</span></div></div>
      <button class="watch" data-story="${st.id}">${on ? '■ Stop' : '▶ Watch it happen on the map'}</button>
      ${open ? `<div class="label-sec"><h5>🎬 Step by step</h5><ol class="ext-steps story-steps">${st.steps.map((x, i) => `<li${on && S.story.step === i ? ' class="on"' : ''}>${esc(x[1])}</li>`).join('')}</ol></div>
        <div class="label-sec"><h5>🔎 How do we know?</h5>${esc(st.know)}</div><div class="label-sec"><h5>❓ Still debated</h5>${esc(st.debate)}</div>
        <div class="found">📍 <b>On the map:</b> ${esc(st.onmap)}</div>${srcHTML('s:' + st.id)}` : `<button class="linkbtn" data-story-open="${st.id}">Read the steps and the evidence</button>`}</div>`; }).join('')}</div>`;
}

// --- History: empires, kingdoms and beliefs of the last 5,500 years ---
const EMP = Object.fromEntries(EMPIRES.map(e => [e.id, e])), BEL = Object.fromEntries(BELIEFS.map(b => [b.id, b]));
const empNow = (e, y = yearAt(S.t)) => y >= e.from && y <= e.to;
const belNow = (b, y = yearAt(S.t)) => y >= b.year && (b.end == null || y <= b.end);
const inHistory = () => S.t <= HIST_T * 1.04;
// each sketch as a shape the map can draw (d3 wants the outline to run clockwise)
const sketch = polys => ({ type: 'MultiPolygon', coordinates: polys.map(poly => { const ring = poly.map(q => [q[1], q[0]]); ring.push(ring[0]); if (d3.geoArea({ type: 'Polygon', coordinates: [ring] }) > 2 * Math.PI) ring.reverse(); return [ring]; }) });
// where an empire has several sketches, each is on the map from its year until the next one's
const empStages = e => e.stages ? e.stages.map((st, i) => ({ year: st[0], until: i + 1 < e.stages.length ? e.stages[i + 1][0] : e.to, polys: st[1] || [e.poly], note: st[2] })) : e.poly ? [{ year: e.from, until: e.to, polys: [e.poly], note: '' }] : [];
const OLD_REGIONS = OLD.filter(o => o.kind === 'fields').map(o => ({ key: 'old:' + o.id, color: '#5f8f3a', geo: sketch([o.poly]), from: tOfYear(o.from), to: tOfYear(o.to) }));
const HIST_REGIONS = EMPIRES.flatMap(e => empStages(e).map((st, i, all) => ({ key: 'emp:' + e.id, color: e.color, geo: sketch(st.polys), from: tOfYear(st.year), to: tOfYear(st.until) + (i + 1 < all.length ? 5e-7 : 0) })));   // a sketch ends half a year before the next begins
const TRD = Object.fromEntries(TRADE.map(r => [r.id, r])), WRK = Object.fromEntries(WORKS.map(w => [w.id, w]));
const trdNow = (r, y = yearAt(S.t)) => y >= r.from && y <= r.to;
const wrkNow = (w, y = yearAt(S.t)) => y >= w.year && (w.end == null || y <= w.end);
const HIST_LAYERS = [['emp', '🏛 Empires'], ['old', '🌾 First cities'], ['cty', '🏙 Great cities'], ['ppl', '🗣 Indigenous nations'], ['bel', '🕊 Beliefs'], ['rt', '🐪 Trade routes'], ['wk', '🏗 Works, walls and roads']];
// the great cities of the moment (tools/build_cities.py; Reba, Reitsma & Seto 2016): handed to the map once; it works out each one's
// people for the moment on the timeline, frame by frame
let CITY_LAYER = null;
const cityLayer = () => CITY_LAYER || (CITY_LAYER = CITIES_PAST.map(([name, lat, lon, sure, c, m, then]) => ({ name, sure, c, m, then, at: WorldMap.attach(lat, lon, 0) })));
const peopleWords = n => n >= 1e6 ? (Math.round(n / 1e5) / 10).toLocaleString('en') + ' million' : (n >= 1e5 ? Math.round(n / 1e4) * 1e4 : Math.round(n / 1e3) * 1e3).toLocaleString('en');
function cityHTML(k) {
  const peak = (() => { let best = [0, 0]; for (const s of [k.C.c, k.C.m]) for (let i = 0; i < s.length; i += 2) if (s[i + 1] > best[1]) best = [s[i], s[i + 1]]; return best; })();
  const differ = k.hi > k.lo * 1.15;
  return `<b>${esc(k.name)}</b>${k.today ? ' (today ' + esc(k.today) + ')' : ''} — about ${differ ? peopleWords(k.lo) + ' to ' + peopleWords(k.hi) : peopleWords(k.pop)} people ${k.at != null && k.at !== k.year ? 'in the count for ' + fmtYear(k.at) : 'in ' + fmtYear(k.year)}${differ ? ' (the two estimates differ)' : ''}, the ${k.rank === 1 ? 'biggest city' : k.rank + (['th', 'st', 'nd', 'rd'][k.rank % 10 > 3 || [11, 12, 13].includes(k.rank % 100) ? 0 : k.rank % 10]) + ' biggest'} in these records then. At its biggest in them: about ${peopleWords(peak[1] * 1000)} in ${fmtYear(peak[0])}.`
    + ` <small>${k.sure === 1 ? '' : k.sure === 2 ? 'Its place is fairly sure. ' : 'Its place is not sure. '}Counts by the historians Tertius Chandler and George Modelski, gathered from old records of many kinds; many are rough. These records hold far fewer cities in the Americas and Africa than in Europe and Asia: where few numbers were written down, many great places are missing. Gathered and put on the map by Reba, Reitsma and Seto (2016).</small>` + srcHTML('m:cities');
}
// the nations of the first peoples of the Americas and Australia (tools/build_peoples.py; Glottolog): handed to the map once
let PEOPLE_LAYER = null;
const peopleLayer = () => PEOPLE_LAYER || (PEOPLE_LAYER = PEOPLES.list.map(([name, lat, lon, f, first, code, lang]) => ({ name, lat, lon, fam: f < 0 ? null : PEOPLES.fams[f], first: !!first, code, lang })));
function peopleHTML(P) {
  const fam = P.fam ? 'belongs to the ' + esc(P.fam) + ' family of languages' : 'is related to no other known language';
  return `<b>${esc(P.name)}</b> — ${P.first ? (P.lang ? 'their language, ' + esc(P.lang) + ', ' : 'their language ') + fam : 'a language that ' + fam}.`
    + ` <small>Placed where Glottolog, the linguists’ catalogue of the world’s languages, puts the language: usually the heart of where it was spoken when it was written down, mostly in the 1700s to 1900s, and for some nations driven from their lands by force, where they live now. Nations moved, joined and parted over the centuries; a language is not the whole of a nation, a name on the map is not a border, and many more nations lived than any map can name.</small>`
    + ` <a href="https://glottolog.org/resource/languoid/id/${encodeURIComponent(P.code)}" target="_blank" rel="noopener">This language in Glottolog ↗</a>` + srcHTML('m:peoples');
}
const OLDP = Object.fromEntries(OLD.map(o => [o.id, o]));
const OLD_AREAS = [['sumer', 'Sumer — between the Tigris and Euphrates', 'today’s Iraq'], ['nile', 'Egypt — the Nile and its lost branches', 'today’s Egypt'], ['indus', 'The Indus cities and the river that dried up', 'today’s Pakistan and north-west India']];
const oldNow = (o, y = yearAt(S.t)) => y >= o.from && y <= o.to;
const histOn = k => !S.histOff || !S.histOff[k];
const selBelief = () => S.sel && S.sel.startsWith('bel:') ? BEL[S.sel.slice(4)] : null;
function histPlaces() {
  if (!inHistory()) return [];
  const out = [], sb = selBelief(), y = yearAt(S.t);
  if (histOn('emp') || (S.sel || '').startsWith('emp:')) for (const e of EMPIRES) if ((histOn('emp') && empNow(e)) || S.sel === 'emp:' + e.id) out.push(placeCache['e' + e.id] || (placeCache['e' + e.id] = { key: 'emp:' + e.id, name: e.name, note: e.kind + ' · ' + e.where, icon: e.icon, at: WorldMap.attach(e.cap[0], e.cap[1], 0) }));
  for (const b of BELIEFS) if (b.origin && (b === sb || (histOn('bel') && belNow(b)))) out.push(placeCache['b' + b.id] || (placeCache['b' + b.id] = { key: 'bel:' + b.id, name: b.name, note: b.where, icon: b.icon, at: WorldMap.attach(b.origin[0], b.origin[1], 0) }));
  for (const r of TRADE) if ((histOn('rt') && trdNow(r, y)) || S.sel === 'rt:' + r.id) out.push(placeCache['r' + r.id] || (placeCache['r' + r.id] = { key: 'rt:' + r.id, name: r.name, note: r.goods, icon: r.icon, at: WorldMap.attach(r.label[0], r.label[1], 0) }));
  for (const o of OLD) if ((histOn('old') && oldNow(o, y)) || S.sel === 'old:' + o.id) out.push(placeCache['o' + o.id] || (placeCache['o' + o.id] = { key: 'old:' + o.id, name: o.name, note: o.kind, icon: o.icon, label: o.kind !== 'city' || zoomNear(), at: WorldMap.attach(o.at[0], o.at[1], 0) }));
  for (const w of WORKS) if ((histOn('wk') && wrkNow(w, y)) || S.sel === 'wk:' + w.id) out.push(placeCache['w' + w.id] || (placeCache['w' + w.id] = { key: 'wk:' + w.id, name: w.name, note: w.where, icon: w.icon, at: WorldMap.attach(w.at[0], w.at[1], 0) }));
  if (sb) sb.spread.forEach((sp, i) => { if (sp[0] <= y) out.push(placeCache['b' + sb.id + i] || (placeCache['b' + sb.id + i] = { key: 'bel:' + sb.id, name: sp[3] + ' · ' + fmtYear(sp[0]), note: sb.name, icon: sb.icon, at: WorldMap.attach(sp[1], sp[2], 0) })); });
  return out;
}
const zoomNear = () => false;
let TRADE_LINES = null, WORK_LINES = null;          // (walls and roads: works with a course, drawn along it)
function histRoutes() {
  if (!inHistory()) return [];
  if (!TRADE_LINES) TRADE_LINES = TRADE.flatMap(r => r.paths.flatMap(pa => pa.slice(1).map((q, i) => ({ id: r.id, key: 'rt:' + r.id, a: WorldMap.attach(pa[i][0], pa[i][1], 0), b: WorldMap.attach(q[0], q[1], 0), from: tOfYear(r.from), to: tOfYear(r.to), color: r.color, width: 2.3, dash: [9, 3] }))));
  if (!WORK_LINES) WORK_LINES = WORKS.filter(w => w.paths).flatMap(w => w.paths.flatMap(pa => pa.slice(1).map((q, i) => ({ key: 'wk:' + w.id, style: w.line, a: WorldMap.attach(pa[i][0], pa[i][1], 0), b: WorldMap.attach(q[0], q[1], 0), from: tOfYear(w.year), to: w.end != null ? tOfYear(w.end) : null }))));
  const out = TRADE_LINES.filter(l => histOn('rt') || S.sel === l.key).concat(WORK_LINES.filter(l => histOn('wk') || S.sel === l.key)), sb = selBelief();
  for (const o of OLD) if (o.kind === 'river' && (histOn('old') || S.sel === 'old:' + o.id)) o.path.slice(1).forEach((q, i) => out.push({ key: 'old:' + o.id, a: WorldMap.attach(o.path[i][0], o.path[i][1], 0), b: WorldMap.attach(q[0], q[1], 0), from: tOfYear(o.from), to: tOfYear(o.to), color: 'rgba(52,108,158,0.95)', width: 2.6, dash: [10, 3] }));
  if (sb && sb.origin) { const a = WorldMap.attach(sb.origin[0], sb.origin[1], 0); sb.spread.forEach(sp => out.push({ a, b: WorldMap.attach(sp[1], sp[2], 0), from: tOfYear(sp[0]), color: 'rgba(110,40,120,0.85)' })); }
  return out;
}
// what is on the map right now — when this changes, the pins and the list highlights are refreshed
const histKey = () => { if (!inHistory()) return ''; const y = yearAt(S.t), sb = selBelief(); return EMPIRES.filter(e => empNow(e, y)).map(e => e.id + (e.stages ? e.stages.filter(st => st[0] <= y).length : '')).join(',') + ';' + BELIEFS.filter(b => belNow(b, y)).map(b => b.id).join(',') + ';' + (sb ? sb.spread.filter(sp => sp[0] <= y).length : '') + ';' + TRADE.filter(r => trdNow(r, y)).map(r => r.id).join(',') + ';' + OLD.filter(o => oldNow(o, y)).length + ';' + WORKS.filter(w => wrkNow(w, y)).length; };
function histMark() {
  const y = yearAt(S.t);
  document.querySelectorAll('#pane-humans [data-emp].hist-item').forEach(el => el.classList.toggle('now', inHistory() && empNow(EMP[el.dataset.emp], y)));
  document.querySelectorAll('#pane-humans [data-bel].hist-item').forEach(el => el.classList.toggle('now', inHistory() && belNow(BEL[el.dataset.bel], y)));
  document.querySelectorAll('#pane-humans [data-rt].hist-item').forEach(el => el.classList.toggle('now', inHistory() && trdNow(TRD[el.dataset.rt], y)));
  document.querySelectorAll('#pane-humans [data-wk].hist-item').forEach(el => el.classList.toggle('now', inHistory() && wrkNow(WRK[el.dataset.wk], y)));
  if (S.sel && S.sel.startsWith('emp:') && EMP[S.sel.slice(4)] && EMP[S.sel.slice(4)].stages) { const el = document.querySelector('#pane-humans .emp-stages'); if (el) el.outerHTML = stagesHTML(EMP[S.sel.slice(4)]); }
}
function histListsHTML() {
  const y = yearAt(S.t), hist = inHistory();
  const emp = EMPIRES.slice().sort((a, b) => a.from - b.from).map(e => `<div class="ms-item hist-item${hist && empNow(e, y) ? ' now' : ''}${S.sel === 'emp:' + e.id ? ' sel' : ''}" data-emp="${e.id}"><span class="when">${fmtYear(e.from).replace(' CE', '')}</span><span>${e.icon}</span><div><b>${esc(e.name)}</b><span>${esc(e.kind)} · ${esc(e.where)}</span></div></div>`).join('');
  const bel = BELIEF_FAMILIES.map(([id, name, sub]) => `<div class="fam-h"><b>${esc(name)}</b><span>${esc(sub)}</span></div>` + BELIEFS.filter(b => b.fam === id).sort((a, b) => a.year - b.year).map(b => `<div class="ms-item hist-item${hist && belNow(b, y) ? ' now' : ''}${S.sel === 'bel:' + b.id ? ' sel' : ''}" data-bel="${b.id}"><span class="when">${b.year <= -5000 ? 'earliest' : fmtYear(b.year).replace(' CE', '')}</span><span>${b.icon}</span><div><b>${esc(b.name)}</b><span>${esc(b.where)}${b.end != null ? ' · no longer practised as it was' : ''}</span></div></div>`).join('')).join('');
  const rts = TRADE.slice().sort((a, b) => a.from - b.from).map(r => `<div class="ms-item hist-item${hist && trdNow(r, y) ? ' now' : ''}${S.sel === 'rt:' + r.id ? ' sel' : ''}" data-rt="${r.id}"><span class="when">${fmtYear(r.from).replace(' CE', '')}</span><span>${r.icon}</span><div><b>${esc(r.name)}</b><span>${esc(r.goods.split(/[;—.]/)[0])}</span></div></div>`).join('');
  const wks = WORKS.slice().sort((a, b) => a.year - b.year).map(w => `<div class="ms-item hist-item${hist && wrkNow(w, y) ? ' now' : ''}${S.sel === 'wk:' + w.id ? ' sel' : ''}" data-wk="${w.id}"><span class="when">${fmtYear(w.year).replace(' CE', '')}</span><span>${w.icon}</span><div><b>${esc(w.name)}</b><span>${esc(w.where)}</span></div></div>`).join('');
  return `<div class="ms hist-top"><div class="list-h" style="padding-left:2px">Recorded history <small>the last 5,500 years</small></div>
      <div class="hist-layers"><span>On the map:</span>${HIST_LAYERS.map(([k, l]) => `<button class="chip${histOn(k) ? ' on' : ''}" data-hl="${k}" aria-pressed="${histOn(k)}">${l}</button>`).join('')}</div>
      ${hist ? '' : `<div class="hf-note" style="margin:2px 2px 0">You are at ${esc(fmtAgo(S.t))} — before any of this. <button class="linkbtn" data-hist-go="1">Go to recorded history</button></div>`}</div>
    <div class="ms"><div class="list-h" style="padding-left:2px">Empires and kingdoms <small>tap one to go to its height; its lands are sketched on the map, and for the biggest the border shifts as time moves</small></div>${emp}</div>
    <div class="ms"><div class="list-h" style="padding-left:2px">The first cities <small>where cities and watered fields began — with the rivers where they ran then</small></div>${OLD_AREAS.map(([ar, an]) => `<div class="fam-h area-h"><b>${esc(an)}</b></div>` + OLD.filter(o => o.area === ar).map(o => `<div class="ms-item hist-item${hist && oldNow(o, y) ? ' now' : ''}${S.sel === 'old:' + o.id ? ' sel' : ''}" data-old="${o.id}"><span class="when">${fmtYear(o.from).replace(' CE', '')}</span><span>${o.icon}</span><div><b>${esc(o.name)}</b><span>${o.kind === 'city' ? 'city' : o.kind === 'river' ? 'the river then (sketch)' : 'farmland (sketch)'}</span></div></div>`).join('')).join('')}</div>
    <div class="ms"><div class="list-h" style="padding-left:2px">Trade routes <small>the roads and sea lanes that tied the world together</small></div>${rts}</div>
    <div class="ms"><div class="list-h" style="padding-left:2px">Great works <small>things people built, or did, together</small></div>${wks}</div>
    <div class="ms"><div class="list-h" style="padding-left:2px">Beliefs <small>where each began and how far it travelled</small></div>
      <div class="hf-note" style="margin:0 2px 6px">Each is described the way its own followers would put it, as fairly as we can. This site does not say which, if any, is true — that is for you and your family.</div>${bel}</div>`;
}
function empireHTML(e) {
  const sec = (t, b) => b ? `<div class="label-sec"><h5>${t}</h5>${esc(b)}</div>` : '';
  return `<div class="profile culture hist" data-key="emp:${e.id}" style="border-color:${e.color}"><h3 style="font-style:normal">${e.icon} ${esc(e.name)}</h3>
    <dl class="facts"><dt>What</dt><dd>${esc(e.kind)}</dd><dt>When</dt><dd>${fmtYear(e.from)} → ${e.to >= NOW_YEAR ? 'today' : fmtYear(e.to)}</dd><dt>At its height</dt><dd>about ${fmtYear(e.peak)}${e.area ? ` · about ${e.area} million km²` : ''}</dd><dt>Chief city</dt><dd>${esc(e.cap[2])}</dd><dt>Where</dt><dd>${esc(e.where)}</dd></dl>
    <div class="creature-fact">${esc(e.story)}</div>${e.stages ? stagesHTML(e) : ''}${sec('🎁 What it left us', e.legacy)}${sec('❓ Still debated', e.debate)}
    <div class="found">📍 <b>On the map:</b> ${e.stages ? 'the shaded land is a rough sketch of what it held at each of the dates above. The border jumps from one sketch to the next — nobody surveyed it, and it is not drawn moving in between.' : e.poly ? 'the shaded land is a rough sketch of its greatest reach, about ' + fmtYear(e.peak) + '. Real borders were fuzzy and kept moving; it was smaller before and after.' : 'its lands were scattered across the oceans, so only its capital is marked.'}</div>${srcHTML('k:' + e.id)}</div>`;
}
function stagesHTML(e) {
  const y = yearAt(S.t), sts = empStages(e), cur = inHistory() ? sts.filter(st => st.year <= y + 0.5 && y <= st.until).pop() : null;
  return `<div class="label-sec emp-stages"><h5>🗺 How its borders moved</h5><ul>${sts.map(st => `<li class="${st === cur ? 'on' : ''}"><button class="linkbtn" data-year="${st.year}">${fmtYear(st.year)}</button> ${esc(st.note)}</li>`).join('')}</ul></div>`;
}
function routeHTML(r) {
  const sec = (t, x) => x ? `<div class="label-sec"><h5>${t}</h5>${esc(x)}</div>` : '';
  return `<div class="profile culture hist" data-key="rt:${r.id}" style="border-color:${r.color}"><h3 style="font-style:normal">${r.icon} ${esc(r.name)}</h3>
    <dl class="facts"><dt>When</dt><dd>${fmtYear(r.from)} → ${r.to >= NOW_YEAR ? 'today' : fmtYear(r.to)}</dd><dt>Carried</dt><dd>${esc(r.goods)}</dd></dl>
    <div class="creature-fact">${esc(r.story)}</div>${sec('🎁 What it changed', r.legacy)}${sec('🔎 How do we know?', r.know)}${sec('❓ Still debated', r.debate)}
    <div class="found">📍 <b>On the map:</b> the line joins its main stops with straight hops. Real caravans and ships wandered, and there were many side routes.</div>${srcHTML('r:' + r.id)}</div>`;
}
function workHTML(w) {
  const sec = (t, x) => x ? `<div class="label-sec"><h5>${t}</h5>${esc(x)}</div>` : '';
  return `<div class="profile culture hist" data-key="wk:${w.id}"><h3 style="font-style:normal">${w.icon} ${esc(w.name)}</h3>
    <dl class="facts"><dt>Built</dt><dd>${fmtYear(w.year)}${w.done > w.year ? ' → ' + (w.done >= NOW_YEAR ? 'still growing' : fmtYear(w.done)) : ''}${w.done - w.year >= 2 && w.done < NOW_YEAR ? ' · about ' + years(w.done - w.year) + ' years' : ''}</dd>${w.end != null ? `<dt>Lost</dt><dd>by about ${fmtYear(w.end)}</dd>` : ''}<dt>Where</dt><dd>${esc(w.where)}</dd><dt>Who</dt><dd>${esc(w.who)}</dd></dl>
    <div class="creature-fact">${esc(w.story)}</div>${sec('🙃 What people get wrong', w.wrong)}${sec('🙋 Who gets left out', w.left)}${sec('🎁 What it left us', w.legacy)}${sec('🔎 How do we know?', w.know)}${sec('❓ Still debated', w.debate)}${w.paths ? `<div class="found">📍 <b>On the map:</b> ${w.line === 'wall' ? 'the wall' : 'the road'} is sketched through its main points; its real course bends with the land.</div>` : ''}${srcHTML('w:' + w.id)}</div>`;
}
function oldHTML(o) {
  return `<div class="profile culture hist" data-key="old:${o.id}" style="border-color:${o.kind === 'fields' ? '#5f8f3a' : o.kind === 'river' ? '#346c9e' : '#c9824a'}"><h3 style="font-style:normal">${o.icon} ${esc(o.name)}</h3>
    <dl class="facts"><dt>When</dt><dd>${fmtYear(o.from)} → ${o.to >= NOW_YEAR ? 'today' : fmtYear(o.to)}</dd><dt>Where</dt><dd>${esc((OLD_AREAS.find(a => a[0] === o.area) || [])[2] || '')}</dd></dl>
    <div class="creature-fact">${esc(o.note)}</div>
    <div class="found">📍 <b>On the map:</b> ${o.kind === 'city' ? 'the excavated site.' : o.kind === 'river' ? 'a simplified sketch of the main course, drawn from studies of old river channels. Today’s rivers are drawn too, so you can see how far they have moved.' : 'a rough sketch of the irrigated plain between the rivers, not a survey of fields.'}${o.area === 'sumer' ? ' The marshes and the sea also came closer to Ur and Eridu than they do now; how much closer is still argued over.' : ''}</div>${srcHTML('o:' + o.id)}${srcHTML('o:' + o.area, 'Sources for this region’s rivers and fields')}</div>`;
}
function selectHist(kind, id, fromMap) {
  if (kind === 'old') {
    const o = OLDP[id]; if (!o) return;
    S.sel = 'old:' + id; WorldMap.select(S.sel); if (S.tab !== 'humans') switchTab('humans');
    const look = () => { updatePlaces(); const pl = placeCache['o' + id]; if (pl) lookAt(pl.at); renderHumans(); };
    if (!(inHistory() && oldNow(o) && fromMap)) travel(tOfYear(o.kind === 'city' ? Math.max(o.from, -2500) + 100 : -2500), look) || look(); else look();
    renderHumans(); if (fromMap && window.innerWidth < 768) showFact(o.icon, '<b>' + esc(o.name) + '</b> — ' + esc(o.note));
    setTimeout(() => { const el = document.querySelector('#pane-humans .profile'); if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 80);
    return;
  }
  const x = kind === 'rt' ? TRD[id] : WRK[id]; if (!x) return;
  S.sel = kind + ':' + id; WorldMap.select(S.sel);
  if (S.tab !== 'humans') switchTab('humans');
  const look = () => { updatePlaces(); const pl = placeCache[(kind === 'rt' ? 'r' : 'w') + id]; if (pl) lookAt(pl.at); renderHumans(); };
  const on = kind === 'rt' ? trdNow(x) : wrkNow(x), target = kind === 'rt' ? x.from + Math.min(400, (Math.min(x.to, NOW_YEAR) - x.from) * 0.5) : Math.min(x.done, NOW_YEAR - 1);
  if (!(inHistory() && on && fromMap)) travel(tOfYear(target), look) || look(); else look();
  renderHumans();
  if (fromMap && window.innerWidth < 768) showFact(x.icon, '<b>' + esc(x.name) + '</b> — ' + esc(x.story));
  setTimeout(() => { const el = document.querySelector('#pane-humans .profile'); if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 80);
}
function beliefHTML(b) {
  const sec = (t, x) => x ? `<div class="label-sec"><h5>${t}</h5>${esc(x)}</div>` : '';
  const fam = BELIEF_FAMILIES.find(f => f[0] === b.fam), kin = BELIEFS.filter(x => x !== b && x.fam === b.fam), kids = BELIEFS.filter(x => (x.grew || []).includes(b.id));
  const link = x => `<button class="linkbtn" data-bel="${x.id}">${x.icon} ${esc(x.name)}</button>`;
  return `<div class="profile culture hist belief" data-key="bel:${b.id}"><h3 style="font-style:normal">${b.icon} ${esc(b.name)}</h3>
    <dl class="facts"><dt>Began</dt><dd>${esc(b.when)}</dd><dt>Where</dt><dd>${esc(b.origin ? b.origin[2] : b.where)}</dd><dt>Who</dt><dd>${esc(b.who)}</dd><dt>Family</dt><dd>${esc(fam[1])}</dd></dl>
    <div class="label-sec" style="border-top:0;padding-top:0"><h5>💭 What its followers hold</h5>${esc(b.idea)}</div>
    ${(b.grew || []).length ? `<div class="label-sec"><h5>🌱 Grew out of</h5>${b.grew.map(g => link(BEL[g])).join(' ')}</div>` : ''}
    ${kids.length ? `<div class="label-sec"><h5>🌿 Later traditions that drew on it</h5>${kids.map(link).join(' ')}</div>` : ''}
    ${b.spread.length ? `<div class="label-sec"><h5>🧭 How it travelled</h5><ul>${b.spread.map(sp => `<li>${fmtYear(sp[0])} — ${esc(sp[3])}</li>`).join('')}</ul></div>` : ''}
    ${sec('🌍 Today', b.today)}${sec('🔎 How do we know?', b.know)}${sec('❓ Still debated', b.debate)}
    ${kin.length ? `<div class="label-sec"><h5>👪 Same family</h5>${kin.map(link).join(' ')}</div>` : ''}
    ${b.origin ? `<div class="found">📍 <b>On the map:</b> its place of origin, and a dashed line to each place it had reached by the year on the timeline. Dates are when it arrived, roughly.</div>` : ''}${srcHTML('b:' + b.id)}</div>`;
}
function selectEmpire(id, fromMap) {
  const e = EMP[id]; if (!e) return;
  S.sel = 'emp:' + id; WorldMap.select(S.sel);
  if (S.tab !== 'humans') switchTab('humans');
  const look = () => { updatePlaces(); const pl = placeCache['e' + id]; if (pl) lookAt(pl.at); renderHumans(); };
  if (!(fromMap && empNow(e))) travel(tOfYear(e.peak), look) || look(); else look();
  renderHumans();
  if (fromMap && window.innerWidth < 768) showFact(e.icon, '<b>' + esc(e.name) + '</b> — ' + esc(e.story));
  setTimeout(() => { const el = document.querySelector('#pane-humans .profile'); if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 80);
}
function selectBelief(id, fromMap) {
  const b = BEL[id]; if (!b) return;
  S.sel = 'bel:' + id; WorldMap.select(S.sel);
  if (S.tab !== 'humans') switchTab('humans');
  const look = () => { updatePlaces(); const pl = placeCache['b' + id]; if (pl) lookAt(pl.at); renderHumans(); };
  // go to its beginning unless we are already somewhere in its lifetime
  const start = Math.max(b.year, -5400) + (b.spread.length ? Math.min(400, (b.spread[b.spread.length - 1][0] - b.year) * 0.5) : 0);
  if (!(inHistory() && belNow(b) && yearAt(S.t) >= b.year)) travel(tOfYear(start), look) || look(); else look();
  renderHumans();
  if (fromMap && window.innerWidth < 768) showFact(b.icon, '<b>' + esc(b.name) + '</b> — ' + esc(b.idea));
  setTimeout(() => { const el = document.querySelector('#pane-humans .profile'); if (el) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 80);
}

// --- Insights ---
function renderInsights() {
  const p = S.period, I = p.insight, sites = SITES.filter(s => s[3].includes(p.id)), ch = S.chapter;
  const chHTML = ch ? `<div class="list-h" style="padding:2px 0 0">${esc(ch.name)}: ${esc(ch.title)} · ${ch.start}–${ch.end} million years ago</div>
    <div class="ins-big">${esc(ch.big)}</div>
    <div class="signs">${ch.signs.map(s => `<div class="sign"><div class="i">${s[0]}</div><div><b>${esc(s[1])}</b><span>${esc(s[2])}</span></div></div>`).join('')}</div>
    <div class="ins-sec"><h4>🔎 How do we know?</h4>${esc(ch.know)}</div>
    <div class="ins-sec"><h4>🌍 Why it matters today</h4>${esc(ch.today)}</div>
    ${srcHTML('p:' + ch.id, 'Sources for the ' + ch.name)}
    <div class="list-h ch-whole" style="padding:14px 0 0">The whole ${esc(p.name)}, ${p.start}–${p.end} million years ago</div>` : '';
  $('pane-insights').innerHTML = `<div class="ins">${chHTML}
    <div class="list-h" style="padding:2px 0 0">${esc(p.title || p.name)} · the big picture</div>
    <div class="ins-big">${esc(I.big)}</div>
    <div class="signs">${I.signs.map(s => `<div class="sign"><div class="i">${s[0]}</div><div><b>${esc(s[1])}</b><span>${esc(s[2])}</span></div></div>`).join('')}</div>
    <div class="ins-sec"><h4>🔎 How do we know?</h4>${esc(I.know)}</div>
    <div class="ins-sec"><h4>🌍 Why it matters today</h4>${esc(I.today)}</div>
    ${I.ext ? `<div class="ext"><h4>☠️ ${esc(I.ext.name)}</h4><dl><dt>When</dt><dd>${esc(I.ext.when)}</dd><dt>Lost</dt><dd>${esc(I.ext.toll)}</dd><dt>Cause</dt><dd>${esc(I.ext.cause)}</dd></dl></div>` : ''}
    ${srcHTML('p:' + p.id, 'Sources for this period')}
    ${foodWebHTML(p)}${srcHTML('f:' + p.id, 'Sources for this food web')}
    ${p.funFact ? `<div class="ins-sec"><h4>💡 Did you know?</h4>${esc(p.funFact)}</div>` : ''}
    ${sites.length ? `<div class="ins-sec"><h4>📍 Famous fossil sites — shown on the map</h4>${sites.map(s => `<div class="site${S.sel === 'site:' + slug(s[0]) ? ' sel' : ''}" data-key="site:${slug(s[0])}"><span class="d">◆</span><div><b>${esc(s[0])}</b>${esc(s[4])}</div></div>`).join('')}</div>` : ''}
    ${allSourcesHTML()}
    <div class="src">Dates follow the International Chronostratigraphic Chart (2024 edition), rounded — older books give slightly different numbers. Temperature, CO₂ and sea-level figures are published estimates with real uncertainty; where specialists disagree, the text says so. Continents: plate model of Merdith et al. (2021), <i>Earth-Science Reviews</i> 214. Coastlines: Natural Earth.</div></div>`;
}
// ── food web: one real ecosystem per period, drawn as tiers ──
const BY_NAME = Object.fromEntries(ALL.map(c => [c.name, c]));
function foodWebHTML(p) {
  const w = FOODWEBS[p.id]; if (!w) return '';
  const W = 380, TH = 74, H = TH * 4 + 6, ids = Object.keys(w.nodes), pos = {};
  for (let tier = 0; tier < 4; tier++) {
    const row = ids.filter(id => w.nodes[id][2] === tier), n = row.length, bw = Math.min(88, (W - 8) / Math.max(1, n) - 6);
    row.forEach((id, i) => { pos[id] = { x: 4 + (W - 8) * (i + 0.5) / n, y: H - 6 - TH * tier - TH / 2, w: bw }; });
  }
  const NH = 40;
  const links = w.links.map(([a, b, kind, note], i) => {
    const A = pos[a], B = pos[b]; if (!A || !B) return '';
    const x1 = A.x, y1 = A.y - NH / 2, x2 = B.x, y2 = B.y + NH / 2 + 3;
    const mx = (x1 + x2) / 2 + (x1 === x2 ? 14 : 0), my = (y1 + y2) / 2;
    return `<path class="fw-link ${kind}" data-i="${i}" d="M${x1.toFixed(1)} ${y1} Q${mx.toFixed(1)} ${my} ${x2.toFixed(1)} ${y2}" marker-end="url(#fwArrow${kind === 'proof' ? 'P' : 'L'})"><title>${esc(w.nodes[a][0])} → eaten by ${esc(w.nodes[b][0])}${note ? ' — ' + esc(note) : ''}</title></path>`;
  }).join('');
  const split = s => { if (s.length <= 13) return [s]; const k = s.lastIndexOf(' ', 13); return k > 3 ? [s.slice(0, k), s.slice(k + 1)] : [s]; };
  const nodes = ids.map(id => {
    const [label, emoji, tier, site] = w.nodes[id], P = pos[id], c = site && BY_NAME[site], lines = split(label);
    return `<g class="fw-node${c ? ' link' : ''}" ${c ? `data-key="${c.key}"` : ''} transform="translate(${(P.x - P.w / 2).toFixed(1)},${P.y - NH / 2})">
      <rect width="${P.w.toFixed(1)}" height="${NH}" rx="7" class="t${tier}"/>
      <text x="${(P.w / 2).toFixed(1)}" y="15" text-anchor="middle" font-size="14">${emoji}</text>
      ${lines.map((l, j) => `<text x="${(P.w / 2).toFixed(1)}" y="${lines.length > 1 ? 26 + j * 9.5 : 31}" text-anchor="middle" font-size="${Math.min(lines.length > 1 ? 8 : 8.8, (P.w - 4) / (l.length * 0.56)).toFixed(1)}" class="fw-lab">${esc(l)}</text>`).join('')}
      ${c ? `<title>${esc(c.name)} — tap to open its card</title>` : ''}</g>`;
  }).join('');
  const tiers = ['Makes its own food', 'Plant-eaters & filter-feeders', 'Hunters', 'Top predators'];
  const proofs = w.links.filter(l => l[3]);
  return `<div class="ins-sec"><h4>🍖 Who ate whom — ${esc(w.title)}</h4><div style="color:var(--muted);font-size:.7rem;margin-bottom:5px">${esc(w.where)}. ${esc(w.note)}</div>
    <div class="fw"><svg viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Food web: ${esc(w.title)}">
      <defs><marker id="fwArrowP" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" fill="#ff9a5a"/></marker>
      <marker id="fwArrowL" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" fill="#7f9cc6"/></marker></defs>
      ${[3, 2, 1, 0].map(t => `<rect x="0" y="${H - 6 - TH * (t + 1)}" width="${W}" height="${TH}" class="fw-band b${t}"/><text x="4" y="${H - 6 - TH * (t + 1) + 9}" class="fw-tier">${tiers[t]}</text>`).join('')}
      ${links}${nodes}</svg></div>
    <div class="fw-key"><span><i class="proof"></i>Fossil proof of the meal</span><span><i class="likely"></i>Likely, from teeth, size and who lived together</span><span>Arrows point to the eater · tap an animal to open it</span></div>
    <div class="fw-note" id="fwNote"></div>
    ${proofs.length ? `<details class="fw-how"><summary>How do we know who ate whom? (${proofs.length})</summary>${proofs.map(l => `<div><b>${esc(w.nodes[l[0]][0])} → ${esc(w.nodes[l[1]][0])}</b> <span class="${l[2]}">${l[2] === 'proof' ? 'fossil proof' : 'likely'}</span><br>${esc(l[3])}</div>`).join('')}</details>` : ''}</div>`;
}
function bindInsights() {
  $('pane-insights').addEventListener('click', e => {
    const fn = e.target.closest('.fw-node.link'); if (fn) { const k = fn.dataset.key; switchTab('life'); select(k, { keep: true }); return; }
    const fl = e.target.closest('.fw-link'); if (fl) { const w = FOODWEBS[S.period.id], l = w.links[+fl.dataset.i]; $('fwNote').innerHTML = `<b>${esc(w.nodes[l[0]][0])}</b> eaten by <b>${esc(w.nodes[l[1]][0])}</b> — ${l[2] === 'proof' ? 'fossil proof' : 'likely'}${l[3] ? ': ' + esc(l[3]) : '.'}`; return; }
    const el = e.target.closest('.site'); if (!el) return;
    const s = SITES.find(x => 'site:' + slug(x[0]) === el.dataset.key), pl = placeCache['s' + s[0] + S.period.id];
    if (pl) selectPlace(pl.key, pl.at);
  });
}

// --- Geology ---
function renderGeo() {
  const p = S.period, fs = GEO_FEATURES.filter(f => f.periods && f.periods.includes(p.id));
  $('pane-geo').innerHTML = storiesHTML() + geoidHTML() + seasHTML() + `<div class="geo-list"><div class="list-h" style="padding:2px 4px 8px">Geology of the ${esc(p.name)}</div>` + (fs.length ? fs.map(f => `
    <div class="geo-card${S.sel === 'geo:' + f.id ? ' sel expanded' : ''}" data-key="geo:${f.id}">
      <div class="geo-card-top"><div class="geo-icon">${f.icon}</div><div class="geo-info"><div class="geo-name">${esc(f.name)}</div><div class="geo-short">${esc(f.shortDesc || '')}</div></div></div>
      <div class="geo-full">${f.fullDesc ? `<div style="margin-bottom:5px">${esc(f.fullDesc)}</div>` : ''}${f.funFact ? `<div class="geo-fun">💡 ${esc(f.funFact)}</div>` : ''}</div>
      ${f.type ? `<div><span class="geo-type-badge">${esc(f.type)}</span>${f.at ? '<span class="geo-type-badge" style="margin-left:4px">📍 on the map</span>' : ''}</div>` : ''}</div>`).join('')
    : '<div class="empty">No geological features recorded for this period yet.</div>') + '</div>';
  seasMark();
}
// How much of the continents lay under the sea, map by map (Kocsis & Scotese 2021, measured on their maps).
const SEA_W = 300, SEA_H = 74, seaX = ma => (1 - ma / 540) * SEA_W, seaY = pct => SEA_H - 6 - pct / 55 * (SEA_H - 14);
function seasHTML() {
  if (typeof SEAS_PACKED === 'undefined') return '';
  const P = SEAS_PACKED, pts = P.share.map((v, i) => [seaX(i * P.step), seaY(v / 10)]);
  const line = pts.map(([x, y]) => x.toFixed(1) + ',' + y.toFixed(1)).join(' ');
  const hiLine = P.high.map((v, i) => seaX(i * P.step).toFixed(1) + ',' + seaY(v / 10).toFixed(1)).join(' ');
  const today = seaY(P.share[0] / 10), ticks = [[485, 'Ord'], [419, 'Dev'], [299, 'Perm'], [201, 'Jur'], [145, 'Cret']];
  return `<div class="seas" id="seasCard"><h4>🌊 How much of the continents was under the sea</h4>
    <div class="seas-now" id="seasNow"></div>
    <svg viewBox="0 0 ${SEA_W} ${SEA_H}" id="seasSvg" role="img" aria-label="Chart: share of the continents under the sea, from 540 million years ago to today. Tap to go to a time.">
      <polygon points="${SEA_W},${SEA_H} ${line} 0,${SEA_H}" fill="rgba(143,216,232,.35)"/>
      <polyline points="${hiLine}" fill="none" stroke="#8fd8e8" stroke-width="1" stroke-dasharray="2.5 2" stroke-linejoin="round" opacity=".85"/>
      <polyline points="${line}" fill="none" stroke="#8fd8e8" stroke-width="1.4" stroke-linejoin="round"/>
      <line x1="0" x2="${SEA_W}" y1="${today.toFixed(1)}" y2="${today.toFixed(1)}" stroke="#f0d9a0" stroke-width=".7" stroke-dasharray="3 3"/>
      <text x="${SEA_W - 3}" y="${(today - 3).toFixed(1)}" text-anchor="end" font-size="7" fill="#f0d9a0">today</text>
      ${ticks.map(([ma, l]) => `<text x="${(seaX(ma) + 2).toFixed(1)}" y="${SEA_H - 2}" font-size="6.5" fill="#9aa3b8">${l}</text><line x1="${seaX(ma).toFixed(1)}" x2="${seaX(ma).toFixed(1)}" y1="${SEA_H - 9}" y2="${SEA_H}" stroke="#9aa3b8" stroke-width=".5"/>`).join('')}
      <text x="3" y="9" font-size="6.5" fill="#9aa3b8">half</text><line x1="0" x2="6" y1="${seaY(50).toFixed(1)}" y2="${seaY(50).toFixed(1)}" stroke="#9aa3b8" stroke-width=".6"/>
      <line id="seasCur" x1="0" x2="0" y1="0" y2="${SEA_H}" stroke="#f0c060" stroke-width="1.4"/>
    </svg>
    <p>Pale blue on the map is sea lying over the continents. When the ocean stood high it spread far inland: through the Ordovician, Silurian and Devonian about <b>two-fifths</b> of the continents’ area was under water, and in the Late Cretaceous a seaway split North America in two. When Pangaea stood together in the Triassic, hardly any was — though when the sea rose highest it still reached a quarter of the land. Today about a quarter is — the drowned edges of the continents around every coast.</p>
    <p class="seas-key">Solid line: on the elevation maps. Dashed line: with the sea at its highest, which the map shows as blue ripples over the land.</p>
    <details><summary>How do we know? How high was the sea?</summary>
      <p>Rocks laid down in the sea, and the fossils of sea creatures in them, show where the sea reached at each time; geologists have mapped them across every continent. Two kinds of map are drawn here. The elevation maps (Scotese and Wright, 2018) give the coast and the height of the land. The coast maps (Kocsis and Scotese, 2021) push the coast out to every sea creature’s fossil of each age, so they show the sea at its <i>highest</i> — the blue ripples are land the first calls dry and the second puts under water. Checked against the fossil sites in this atlas, about 84% of sea creatures sit in the sea or the ripples, and about 93% of dinosaurs on land or the ripples; the rest are mostly within a pixel (about 100 km) of the coast.</p>
      <p>Some seas the coast maps still leave dry. Where both call the land dry but a dig of that age holds an animal that lives only in the sea — a sea urchin, a lamp shell, an ammonite, a coral, a trilobite — the map adds a soft blue spot around it, with a little shell when you come close: about 1,500 places in 540 million years, from the finds scientists record in the Paleobiology Database. That is how the Trans-Saharan Seaway shows up, a shallow sea that reached across the Sahara, over Mali and Niger, in the Late Cretaceous and early Paleogene (O’Leary and others, 2019). The spot’s edge is soft because a dig shows the sea was there, not how far it reached.</p>
      <p>How high the sea stood in metres is still argued over. For the Cretaceous, one study of rock layers worldwide puts the highest sea about 250 m above today’s (Haq, 2014); another, built from cores drilled near New Jersey, about 100 m, give or take 50 (Miller and others, 2005). In the Paleozoic the sea rose through the Cambrian and stood highest in the Late Ordovician, then fell sharply, for a short while, as ice grew at the South Pole (Haq and Schutter, 2008) — the time of the first great extinction.</p>
      ${srcHTML('m:seas', 'Sources')}
    </details></div>`;
}
function seasMark() {
  const c = $('seasCur'); if (!c) return;
  const on = S.t <= 540, x = seaX(Math.min(540, S.t)).toFixed(1), sea = WorldMap.seaShare(S.t);
  c.setAttribute('x1', x); c.setAttribute('x2', x); c.style.display = on ? '' : 'none';
  $('seasNow').innerHTML = sea ? `${esc(fmtAgo(S.t))}: <b>${Math.round(sea.pct)}%</b> of the continents under the sea, ${Math.round(sea.high)}% when it rose highest (today ${Math.round(sea.today)}%).` : S.t > 540 ? 'The maps of ancient seas start 540 million years ago.' : 'In the last 3 million years the map shows today’s coasts and the Ice Age shorelines instead.';
}
function bindGeo() {
  $('pane-geo').addEventListener('click', e => {
    const sv = e.target.closest('#seasSvg');
    if (sv) { const r = sv.getBoundingClientRect(), ma = Math.round((1 - (e.clientX - r.left) / r.width) * 540); travel(clamp(ma, 3, 540)); return; }
    const so = e.target.closest('[data-story-open]'); if (so) { S.storyOpen = so.dataset.storyOpen; renderGeo(); return; }
    if (e.target.closest('[data-geoid-open]')) { S.geoidOpen = true; renderGeo(); return; }
    const el = e.target.closest('.geo-card'); if (!el) return;
    el.classList.toggle('expanded');
    const f = GEO_FEATURES.find(x => 'geo:' + x.id === el.dataset.key), pl = placeCache['g' + f.id + S.period.id];
    if (pl && el.classList.contains('expanded')) { if (S.sel !== pl.key) selectPlace(pl.key, pl.at); } else if (pl && S.sel === pl.key) selectPlace(pl.key, pl.at);
  });
}

// ── "Where was my town?" ────────────────────────────────────────────
const CITIES = ('Toronto,43.65,-79.38;Montréal,45.5,-73.57;Vancouver,49.28,-123.12;Calgary,51.05,-114.07;Edmonton,53.55,-113.49;Ottawa,45.42,-75.7;Winnipeg,49.9,-97.14;' +
  'Halifax,44.65,-63.57;Québec City,46.81,-71.21;Saskatoon,52.13,-106.67;Regina,50.45,-104.6;Victoria,48.43,-123.37;St. John\'s,47.56,-52.71;Whitehorse,60.72,-135.06;Yellowknife,62.45,-114.37;Iqaluit,63.75,-68.52;Drumheller,51.46,-112.71;' +
  'New York,40.71,-74.01;Los Angeles,34.05,-118.24;Chicago,41.88,-87.63;Houston,29.76,-95.37;Phoenix,33.45,-112.07;Denver,39.74,-104.99;Seattle,47.61,-122.33;San Francisco,37.77,-122.42;Miami,25.76,-80.19;Atlanta,33.75,-84.39;Boston,42.36,-71.06;Washington DC,38.9,-77.04;Dallas,32.78,-96.8;Salt Lake City,40.76,-111.89;Anchorage,61.22,-149.9;Honolulu,21.31,-157.86;' +
  'Mexico City,19.43,-99.13;Havana,23.11,-82.37;Bogotá,4.71,-74.07;Lima,-12.05,-77.04;Santiago,-33.45,-70.67;Buenos Aires,-34.6,-58.38;São Paulo,-23.55,-46.63;Rio de Janeiro,-22.91,-43.17;Manaus,-3.12,-60.02;Caracas,10.48,-66.9;Quito,-0.18,-78.47;La Paz,-16.5,-68.15;' +
  'London,51.51,-0.13;Edinburgh,55.95,-3.19;Dublin,53.35,-6.26;Paris,48.86,2.35;Madrid,40.42,-3.7;Lisbon,38.72,-9.14;Rome,41.9,12.5;Berlin,52.52,13.4;Amsterdam,52.37,4.9;Brussels,50.85,4.35;Zürich,47.38,8.54;Vienna,48.21,16.37;Prague,50.08,14.44;Warsaw,52.23,21.01;Stockholm,59.33,18.07;Oslo,59.91,10.75;Copenhagen,55.68,12.57;Helsinki,60.17,24.94;Reykjavík,64.15,-21.94;Athens,37.98,23.73;Istanbul,41.01,28.98;Kyiv,50.45,30.52;Moscow,55.76,37.62;' +
  'Cairo,30.04,31.24;Casablanca,33.57,-7.59;Lagos,6.52,3.38;Accra,5.6,-0.19;Nairobi,-1.29,36.82;Addis Ababa,9.03,38.74;Johannesburg,-26.2,28.05;Cape Town,-33.92,18.42;Kinshasa,-4.44,15.27;Dar es Salaam,-6.79,39.21;Antananarivo,-18.88,47.51;' +
  'Dubai,25.2,55.27;Riyadh,24.71,46.68;Tehran,35.69,51.39;Jerusalem,31.77,35.21;Mumbai,19.08,72.88;Delhi,28.61,77.21;Kolkata,22.57,88.36;Karachi,24.86,67.0;Kathmandu,27.72,85.32;Dhaka,23.81,90.41;Bangkok,13.76,100.5;Singapore,1.35,103.82;Jakarta,-6.21,106.85;Manila,14.6,120.98;' +
  'Beijing,39.9,116.41;Shanghai,31.23,121.47;Hong Kong,22.32,114.17;Seoul,37.57,126.98;Tokyo,35.68,139.69;Osaka,34.69,135.5;Ulaanbaatar,47.89,106.91;' +
  'Sydney,-33.87,151.21;Melbourne,-37.81,144.96;Brisbane,-27.47,153.03;Perth,-31.95,115.86;Adelaide,-34.93,138.6;Darwin,-12.46,130.84;Hobart,-42.88,147.33;Auckland,-36.85,174.76;Wellington,-41.29,174.78;Christchurch,-43.53,172.64')
  .split(';').map(s => { const [n, a, b] = s.split(','); return [n, +a, +b]; });
const KM = (la1, lo1, la2, lo2) => { const r = Math.PI / 180, a = Math.sin((la2 - la1) * r / 2) ** 2 + Math.cos(la1 * r) * Math.cos(la2 * r) * Math.sin((lo2 - lo1) * r / 2) ** 2; return 12742 * Math.asin(Math.min(1, Math.sqrt(a))); };
function setPin(lat, lon, name, quiet) {
  if (lat == null) { S.pin = null; WorldMap.setLayers({ pin: null }); $('pinCard').classList.remove('show'); writeHash(); return; }
  const at = WorldMap.attach(lat, lon, T_MAX), trail = [];
  for (let t = 0; t <= T_MAX; t += 1.5) { const p = WorldMap.locate(at, t); if (p) trail.push([t, p[0], p[1]]); }
  S.pin = { lat, lon, name: name || (Math.abs(lat).toFixed(1) + '°' + (lat >= 0 ? 'N' : 'S') + ' ' + Math.abs(lon).toFixed(1) + '°' + (lon >= 0 ? 'E' : 'W')), at };
  WorldMap.setLayers({ pin: { at, name: S.pin.name, trail } });
  updatePinCard(); writeHash();
  if (!quiet) { $('pinPanel').classList.remove('show'); lookAt(at); }
}
/* What the rocks of this moment near the pin say about its climate (the climate rocks, ROCKS; Boucot et al. 2013, m:rocks).
   Distance is measured where both lay at the time, so an ocean that opened since does not bring far rocks close. */
const ROCK_SAYS = [['coal from swampy forests', 'wet'], ['salt and desert crusts', 'dry'], ['tropical clays', 'hot and wet'], ['rubble left by glaciers', 'icy']];
const ROCK_KM = 600, rockAt = new Map();
function rocksNear(P, t, here) {
  const out = [];
  for (let i = 0; i < ROCKS.length; i += 5) {
    const from = ROCKS[i + 3], to = ROCKS[i + 4]; if (!(from >= t && to <= t)) continue;
    const la = ROCKS[i + 1] * ROCK_CELL, lo = ROCKS[i + 2] * ROCK_CELL;
    if (KM(P.lat, P.lon, la, lo) > ROCK_KM * 3) continue;          // a cheap first cut on today's map
    let at = rockAt.get(i); if (at === undefined) { at = WorldMap.attach(la, lo, (from + to) / 2); rockAt.set(i, at); }
    const q = at && WorldMap.locate(at, t); if (!q) continue;
    const d = KM(here[1], here[0], q[1], q[0]); if (d <= ROCK_KM) out.push([d, ROCKS[i]]);
  }
  return out;
}
/* The latitude the magnetism of rocks gives, as a range (Vaes et al. 2023, m:plates; APWP from tools/build_apwp.py, 0–320 Ma).
   The path gives a pole every 10 Myr in the coordinates of southern Africa as it is today. Two ways to read a place's latitude
   off it:
   - **The authors' own way**, for a place on one of the plates their circuit carries (APWP.c, the same data record): the place is
     turned to its spot beside southern Africa at that time by the authors' own rotation for its plate, and its latitude is 90° less
     its distance from their pole. Nothing of this map's plates goes into it, so the map is tested on how its plates moved against
     each other as well as against the spin axis. Which plate: the one this map puts the place on, named by an anchor city on the
     same block of this map (APWP_ANCHORS; each anchor's plate is the one the authors' website, paleolatitude.org, gives that city,
     asked 1 Dec 2026, Eurasia's 315 there being 301 in the circuit; a check in tools/test.js proves each anchor moves with its
     plate). Between two 10-Myr steps the latitude is taken in between.
   - **Otherwise** (Siberia, the Mediterranean, most of Asia's small blocks, the mountain belts of the Americas): the pole is carried
     to the time with this map's own motion of Africa (Merdith et al. 2021), so the place and the pole are on the same map; between
     two steps, the pole is taken along the great circle.
   The range is the pole's 95% circle (V95) seen along the place's meridian: for a Fisher spread, ±1.96 standard deviations of one
   coordinate, 0.80 × V95 (the circle's own radius would overstate it: the place moves north or south only by the part of the error
   that points at it). */
const APWP_ANCHORS = [['101', 39.74, -104.99], ['101', 49.9, -97.1], ['102', 64.18, -51.69], ['201', -3.1, -60.0], ['201', -23.55, -46.63],
  ['202', -34.6, -58.4], ['301', 51.5, -0.13], ['301', 55.75, 37.62], ['301', 48.86, 2.35], ['301', 55.95, -3.19], ['501', 28.6, 77.2],
  ['503', 24.7, 46.7], ['601', 39.9, 116.4], ['701', -26.2, 28.05], ['701', 0.35, 32.58], ['701', -33.92, 18.42], ['702', -18.9, 47.5],
  ['709', -1.29, 36.82], ['714', 6.5, 3.4], ['714', 14.72, -17.47], ['715', 30.04, 31.24], ['715', 9.03, 38.74], ['801', -33.87, 151.2],
  ['801', -12.46, 130.84]];   // Denver, Winnipeg, Nuuk, Manaus, São Paulo, Buenos Aires, London, Moscow, Paris, Edinburgh, Delhi, Riyadh,
                              // Beijing, Johannesburg, Kampala, Cape Town, Antananarivo, Nairobi, Lagos, Dakar, Cairo, Addis Ababa, Sydney, Darwin
let APWP_AFR = null, APWP_FAM = null; const DEG = Math.PI / 180;
const unitV = (la, lo) => [Math.cos(la * DEG) * Math.cos(lo * DEG), Math.cos(la * DEG) * Math.sin(lo * DEG), Math.sin(la * DEG)];
function circuitPlate(at) {
  if (!APWP.c || !at) return null;
  if (!APWP_FAM) { APWP_FAM = new Map(); for (const [pid, la, lo] of APWP_ANCHORS) for (const age of [0, 320]) { const f = WorldMap.attach(la, lo, age).f; if (f >= 0 && !APWP_FAM.has(f)) APWP_FAM.set(f, pid); } }
  return APWP_FAM.get(at.f) || null;
}
function ownLat(pid, j, v) {   // the authors' way at step j: turn the place with its plate's rotation, measure from the pole
  const e = APWP.c[pid] && APWP.c[pid][j], A = APWP.p[j]; if (!e || !A) return null;
  const k = unitV(e[0], e[1]), a = e[2] * DEG, c = Math.cos(a), s = Math.sin(a), kv = k[0] * v[0] + k[1] * v[1] + k[2] * v[2];
  const w = [0, 1, 2].map(i => v[i] * c + (k[(i + 1) % 3] * v[(i + 2) % 3] - k[(i + 2) % 3] * v[(i + 1) % 3]) * s + k[i] * kv * (1 - c));
  const N = unitV(-A[1], A[2] + 180);
  return 90 - Math.acos(Math.max(-1, Math.min(1, w[0] * N[0] + w[1] * N[1] + w[2] * N[2]))) / DEG;
}
function paleomagLat(at, t) {
  if (typeof APWP === 'undefined' || !at || t < 0 || t > APWP.p[APWP.p.length - 1][0]) return null;
  const P = APWP.p, i = Math.min(P.length - 2, Math.floor(t / APWP.step)), a = P[i], b = P[i + 1], k = (t - a[0]) / APWP.step;
  const half = 0.8 * (a[3] + (b[3] - a[3]) * k), pid = circuitPlate(at);
  if (pid) {
    const v = unitV(at.lat, at.lon), x = ownLat(pid, i, v), y = k > 0 ? ownLat(pid, i + 1, v) : x;
    if (x != null && y != null) { const lat = x + (y - x) * k; return { lat, lo: lat - half, hi: lat + half, own: pid }; }
  }
  const A = unitV(-a[1], a[2] + 180), B = unitV(-b[1], b[2] + 180), M = A.map((x, j) => x + (B[j] - x) * k), n = Math.hypot(...M);   // the north pole
  APWP_AFR = APWP_AFR || WorldMap.attach(-26.2, 28.0, 320);                                                                     // Johannesburg rides Africa
  const pole = WorldMap.carry(APWP_AFR, Math.asin(M[2] / n) / DEG, Math.atan2(M[1], M[0]) / DEG, t), here = WorldMap.locate(at, t);
  if (!pole || !here) return null;
  const lat = 90 - KM(here[1], here[0], pole[1], pole[0]) / 111.195;
  return { lat, lo: lat - half, hi: lat + half, own: null };
}
const latWords = x => Math.abs(x).toFixed(0) + '°' + (x >= 0 ? 'N' : 'S');
function magLine(P, t, la) {
  const m = paleomagLat(P.at, t); if (!m) return '';
  const R = REFS.vaes2023, src = R ? ` <a class="pc-src" href="https://doi.org/${R.d}" target="_blank" rel="noopener">${esc(R.a.split(',')[0])} et al. ${R.y}</a>` : '';
  const range = Math.round(m.lo) === Math.round(m.hi) ? latWords(m.lo) : (m.lo < 0) === (m.hi < 0) ? `${Math.abs(Math.round(m.lo < 0 ? m.hi : m.lo))}–${latWords(m.lo < 0 ? m.lo : m.hi)}` : `${latWords(m.lo)} to ${latWords(m.hi)}`;
  const off = la < m.lo ? m.lo - la : la > m.hi ? la - m.hi : 0, dir = la < m.lo ? 'south' : 'north';
  return `<div class="pc-mag">🧭 Magnetic grains in rocks of this age, lined up like tiny compass needles, put it at <b>${range}</b> (95% sure; ${m.own ? 'worked out with the scientists’ own map of how the plates moved' : 'carried here with this map’s plates'}).` +
    (off >= 0.5 ? ` This map has it about ${Math.round(off)}° further ${dir} than that: its plates and the rocks do not quite agree here.` : ' This map agrees.') + `${src}</div>`;
}
function climateLine(P, t, here, belt) {
  const rk = rocksNear(P, t, here), R = REFS.boucot2013, src = R ? ` <a class="pc-src" href="https://doi.org/${R.d}" target="_blank" rel="noopener">${esc(R.a.split(',')[0])} et al. ${R.y}</a>` : '';
  if (!rk.length) return `<div class="pc-clim">No climate rocks from this time are mapped near here, so this is only a guess from the latitude: <i>${belt}</i>.</div>`;
  const n = [0, 0, 0, 0]; rk.forEach(r => n[r[1]]++);
  const ks = [0, 1, 2, 3].filter(k => n[k]).sort((a, b) => n[b] - n[a]), main = ks[0], also = ks.slice(1).filter(k => n[k] * 3 >= rk.length);
  const spots = k => `${ROCK_SAYS[k][0]} at ${n[k]} spot${n[k] > 1 ? 's' : ''}`, grp = k => k === 2 ? 0 : k;   // coal and tropical clays both say wet
  const agree = also.filter(k => grp(k) === grp(main)), differ = also.filter(k => grp(k) !== grp(main));
  const why = differ.some(k => k === 3) || main === 3 ? 'the climate changed over this long stretch of time' : 'maybe wet and dry seasons, or a climate that changed over this long stretch of time';
  return `<div class="pc-clim">🪨 Rocks from this time say it was <b>${ROCK_SAYS[main][1]}</b>: ${[main, ...agree].map((k, i) => spots(k) + (i ? ' (' + ROCK_SAYS[k][1] + ')' : '')).join(' and ')} within ${ROCK_KM} km` +
    (differ.length ? `, but also ${differ.map(k => spots(k) + ' (' + ROCK_SAYS[k][1] + ')').join(' and ')} — ${why}` : '') + `.${src}</div>`;
}
/* The nearest real dig of this moment: one collection of the Paleobiology Database (tiles/finds from tools/build_finds.py,
   CC BY 4.0), with what was found there and the setting its rock records. Squares of today's map load when a pin needs them
   (not over file:, where the line is left out). Its full record is asked of the database only when the reader taps for it. */
const FIND_KM = 500, findSq = new Map();
function findSquares(lat, lon) {
  if (typeof FINDS_HAVE === 'undefined' || location.protocol === 'file:') return null;
  const H = FINDS_HAVE, have = findSquares.have || (findSquares.have = new Set(H.tiles)), out = [], r0 = Math.floor((lat + 90) / H.sq), c0 = Math.floor((lon + 180) / H.sq);
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    const r = r0 + dr, c = ((c0 + dc) % 36 + 36) % 36, i = r * 36 + c; if (r < 0 || r > 17 || !have.has(i)) continue;
    const la0 = r * H.sq - 90, lo0 = c * H.sq - 180, nla = Math.max(la0, Math.min(la0 + H.sq, lat));
    let dl = lon - lo0; dl = ((dl % 360) + 360) % 360; const nlo = dl <= H.sq ? lon : (dl - H.sq < 360 - dl ? lo0 + H.sq : lo0);   // the square's nearest point to the pin
    if (KM(lat, lon, nla, nlo) <= FIND_KM) out.push(i);
  }
  for (const i of out) if (!findSq.has(i)) {
    findSq.set(i, 'busy');
    fetch('tiles/finds/t' + String(i).padStart(3, '0') + '.bin').then(r => r.ok ? r.arrayBuffer() : Promise.reject())
      .then(b => new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text()).then(JSON.parse)
      .then(d => findSq.set(i, d), () => findSq.set(i, null)).then(() => { if (S.pin) updatePinCard(); });
  }
  return out;
}
function nearestFind(P, t) {
  const sq = findSquares(P.lat, P.lon); if (!sq) return undefined;
  if (sq.some(i => findSq.get(i) === 'busy')) return 'busy';
  let best = null;
  for (const i of sq) { const d = findSq.get(i); if (!d) continue;
    for (const x of d.c) { if (x[4] > t || x[3] < t) continue; const k = KM(P.lat, P.lon, x[1], x[2]); if (k <= FIND_KM && (!best || k < best.k)) best = { k, x, g: d.g }; } }
  return best;
}
function findLine(P, t) {
  const f = nearestFind(P, t);
  if (f === undefined) return '';
  if (f === 'busy') return '<div class="pc-find">🦴 Looking for the nearest real dig…</div>';
  if (!f) return `<div class="pc-find">🦴 No dug-up fossils from this time are recorded within ${FIND_KM} km.</div>`;
  const x = f.x, names = x[8].map(k => f.g[k]), more = x[7] - names.length, km = f.k < 10 ? 'less than 10 km' : years(Math.round(f.k / 10) * 10) + ' km';
  const what = names.length ? names.map(esc).join(', ') + (more > 0 ? ` and ${more} more kind${more > 1 ? 's' : ''}` : '') : `${x[6]} fossil${x[6] > 1 ? 's' : ''} not yet named to a kind`;
  return `<div class="pc-find">🦴 Nearest real dig from this time: <b>${km}</b> away — ${what}${x[5] >= 0 ? ', in rock from ' + esc(FINDS_HAVE.words[x[5]]) : ''}. <button class="pc-more" data-coll="${x[0]}">More about this dig</button><div class="pc-dig"></div></div>`;
}
/* A dig's people and story, asked of the database only on a tap (two requests, each carrying the collection number alone):
   who dug it and when, where its fossils are kept, every kind found there (the atlas's own cards one tap away), the rock,
   the paper that first described it, the atlas's own story of it (Finds), and who entered the record. */
const MUSEUMS = {   // the codes the database uses for the museums that hold the most fossils; any other code is shown as it is
  AMNH: 'the American Museum of Natural History, New York', YPM: 'the Yale Peabody Museum, New Haven', USNM: 'the Smithsonian’s National Museum of Natural History, Washington',
  CM: 'the Carnegie Museum of Natural History, Pittsburgh', FMNH: 'the Field Museum, Chicago', MCZ: 'Harvard’s Museum of Comparative Zoology',
  UCMP: 'the University of California Museum of Paleontology, Berkeley', ROM: 'the Royal Ontario Museum, Toronto', TMP: 'the Royal Tyrrell Museum, Alberta',
  NHMUK: 'the Natural History Museum, London', BMNH: 'the Natural History Museum, London', MNHN: 'the National Museum of Natural History, Paris',
  DMNH: 'the Denver Museum of Nature & Science', DMNS: 'the Denver Museum of Nature & Science', MOR: 'the Museum of the Rockies, Montana',
  LACM: 'the Natural History Museum of Los Angeles County', UMNH: 'the Natural History Museum of Utah', IVPP: 'the Institute of Vertebrate Paleontology and Paleoanthropology, Beijing',
  PIN: 'the Paleontological Institute, Moscow', ZPAL: 'the Institute of Paleobiology, Warsaw', SMNS: 'the State Museum of Natural History, Stuttgart',
  MACN: 'the Argentine Museum of Natural Sciences, Buenos Aires', MLP: 'the La Plata Museum, Argentina', CMN: 'the Canadian Museum of Nature, Ottawa', NMC: 'the Canadian Museum of Nature, Ottawa',
};
function museumWords(m) {
  const codes = String(m || '').split(/[,;/&]| and /).map(s => s.trim()).filter(Boolean); if (!codes.length) return '';
  return codes.map(k => MUSEUMS[k.toUpperCase()] ? `${esc(MUSEUMS[k.toUpperCase()])} (${esc(k)})` : k.length <= 14 ? `a collection the database calls “${esc(k)}”` : esc(k)).join(' and ');
}
let GENUS_CARD = null;   // a genus as the database names it → the atlas's card about it (c.pg, from the build's date check)
function cardOfGenus(g) { if (!GENUS_CARD) { GENUS_CARD = new Map(); for (const c of ALL) for (const x of c.pg || []) if (!GENUS_CARD.has(x)) GENUS_CARD.set(x, c); } return GENUS_CARD.get(g); }
function digStory(c, genera) {   // a story in Finds about this dig: one of its kinds, found within 800 km, of about its age
  return FINDS.find(f => {
    if (!f.at || f.age == null || !f.animal || f.age > +c.max_ma + 5 || f.age < +c.min_ma - 5 || KM(+c.lat, +c.lng, f.at[0], f.at[1]) > 800) return false;
    const card = ALL.find(x => x.name === f.animal); return !!card && (card.pg || []).some(g => genera.has(g));
  });
}
function digHTML(c, occs, id) {
  const genera = new Map(); let group = 0;
  for (const o of occs) { const n = (o.accepted_name || '').split(' ')[0];
    if (/^(genus|subgenus|species|subspecies)$/.test(o.accepted_rank || '') && n) genera.set(n, (genera.get(n) || 0) + 1); else group++; }
  const kinds = [...genera.keys()].sort((a, b) => (cardOfGenus(b) ? 1 : 0) - (cardOfGenus(a) ? 1 : 0) || genera.get(b) - genera.get(a) || a.localeCompare(b));
  const shown = kinds.slice(0, 12), more = kinds.length - shown.length;
  const kindHTML = shown.map(g => { const k = cardOfGenus(g); return k ? `<span data-key="${k.key}">${mini(k)} ${esc(g)}</span>` : `<i>${esc(g)}</i>`; }).join(', ') +
    (more > 0 ? ` and ${more} more kind${more > 1 ? 's' : ''}` : '') + (group ? `${kinds.length ? ', and ' : ''}${group} fossil${group > 1 ? 's' : ''} named only to a bigger group` : '');
  const aka = (c.collection_aka || '').trim(), who = (c.collectors || '').trim(), when = (c.collection_dates || '').trim();
  const rock = [c.formation ? c.formation + ' Formation' + (c.member ? ' (' + c.member + ' Member)' : '') : '', c.lithology1 || ''].filter(Boolean).join(', ');
  const story = digStory(c, genera), year = String(c.created || '').slice(0, 4);
  const rows = [
    who || when ? `<div class="pd-row">⛏️ <b>${who ? 'Dug by ' + esc(who) : 'Dug'}</b>${when ? ' in ' + esc(when) : ''}.</div>` : '',
    occs.length ? `<div class="pd-row">🦴 <b>Found here:</b> ${kindHTML}.</div>` : '',
    c.museum ? `<div class="pd-row">🏛️ <b>Kept at</b> ${museumWords(c.museum)}.</div>` : '',
    rock || c.max_ma ? `<div class="pd-row">🪨 <b>The rock:</b> ${esc(rock)}${c.max_ma ? `${rock ? ', ' : ''}${Math.round(+c.max_ma)}–${Math.round(+c.min_ma)} million years old` : ''}.</div>` : '',
    c.primary_reference ? `<div class="pd-row pc-ref">📜 <b>First described in:</b> ${esc(c.primary_reference)}</div>` : '',
    story ? `<div class="pd-row">📚 <b>Its story in this atlas:</b> <button class="linkbtn" data-find="${story.id}">${esc(story.title)} · ${esc(story.when)}</button></div>` : '',
  ].join('');
  return `<div class="pd-name"><b>${esc(c.collection_name || 'Collection ' + id)}</b>${aka ? ` <span class="pd-aka">— also called ${esc(aka)}</span>` : ''}</div>${rows}` +
    `<div class="pd-src">${c.enterer ? `Entered into the Paleobiology Database by ${esc(c.enterer)}${year ? ' in ' + year : ''}. ` : ''}<a class="pc-src" href="https://paleobiodb.org/data1.2/colls/single.txt?id=${encodeURIComponent(id)}&show=loc,strat,stratext,lith,env,ref,methods&vocab=pbdb" target="_blank" rel="noopener">Its full record ↗</a></div>`;
}
function digDetails(btn) {
  const box = btn.parentElement.querySelector('.pc-dig'), id = encodeURIComponent(btn.dataset.coll), api = 'https://paleobiodb.org/data1.2/';
  btn.disabled = true; box.textContent = 'Asking the Paleobiology Database…';
  const get = u => fetch(api + u).then(r => r.ok ? r.json() : Promise.reject()).then(j => j.records || []);
  Promise.all([get(`colls/single.json?id=${id}&show=loc,strat,lith,env,ref,methods,entname,crmod&vocab=pbdb`), get(`occs/list.json?coll_id=${id}&show=class&vocab=pbdb`).catch(() => [])])
    .then(([cs, occs]) => { const c = cs[0]; if (!c) throw new Error('none'); box.innerHTML = digHTML(c, occs, btn.dataset.coll); box.classList.add('open'); btn.remove(); })
    .catch(() => { box.textContent = 'Could not reach the Paleobiology Database just now.'; btn.disabled = false; });
}
function updatePinCard() {
  const P = S.pin, card = $('pinCard'); if (!P) { card.classList.remove('show'); return; }
  const now = WorldMap.locate(P.at, S.t);
  let html = `<button class="pc-x" aria-label="Remove pin">✕</button><div class="pc-h">📍 ${esc(P.name)} · ${esc(fmtAgo(S.t))}</div>`;
  if (!now) html += 'This piece of land has no reconstructed position this far back.';
  else {
    const la = now[1], A = Math.abs(la), moved = KM(P.lat, P.lon, la, now[0]);
    // today's climate belts: used only as a labelled guess where no rocks of the time are mapped nearby
    const belt = S.period.id === 'cryogenian' ? 'probably buried under the ice of Snowball Earth' : A < 10 ? 'right by the equator — hot and wet' : A < 30 ? 'in the tropics\' dry belt — think savanna or desert' : A < 55 ? 'in the mid-latitudes — warm to temperate' : A < 70 ? 'far ' + (la > 0 ? 'north' : 'south') + ' — cool, with long dark winters' : 'near the ' + (la > 0 ? 'North' : 'South') + ' Pole';
    html += S.t < 0.05 ? `Here today, at ${A.toFixed(0)}°${la >= 0 ? 'N' : 'S'}.` : `It was at <b>${A.toFixed(0)}°${la >= 0 ? 'N' : 'S'}</b>, about <b>${years(Math.round(moved / 100) * 100)} km</b> from where it is now.` + magLine(P, S.t, la) + climateLine(P, S.t, now, belt);
    const near = [];
    for (const c of ALL) { if (!c.sites || !alive(c, S.t)) continue; let best = 1e9, lab = ''; for (const s of c.sites) { if (!stands(s[3])) continue; const d = KM(P.lat, P.lon, s[0], s[1]); if (d < best) { best = d; lab = s[2]; } } if (lab) near.push([best, c, lab]); }
    near.sort((a, b) => a[0] - b[0]);
    const top = near.slice(0, 3);
    if (top.length) html += `<div class="pc-near">${top[0][0] < 2000 ? 'Lived nearby' : 'Nearest fossils from this moment'}: ${top.map(([d, c]) => `<span data-key="${c.key}">${mini(c)} ${esc(c.name)}</span> (${years(Math.round(d / 10) * 10)} km)`).join(', ')}</div>`;
    if (S.t >= 0.05) html += findLine(P, S.t);
    const veg = WorldMap.iceVegAt(P.lat, P.lon, S.t);
    if (veg) html += `<div class="pc-sea">🌿 <b>What grew here then:</b> ${esc(veg.toLowerCase())}, on a preliminary map of the world at the peak of the last ice age (Ray and Adams, 2001).</div>`;
    const lk = WorldMap.lakeAt(P.lat, P.lon, S.t);
    if (lk) html += `<div class="pc-sea">🌊 <b>Then it lay under ${esc(lk.name)}</b> — ${esc(lk.say)}${lk.id === 'megachad' ? ' People of the Green Sahara lived beside lakes like it, fishing and later herding.' : ''}</div>`;
    const w = WorldMap.seaAt(P.lat, P.lon, S.t);
    if (w === 'sea') html += '<div class="pc-sea">🌊 <b>Then it lay under the sea</b> — over the drowned edge of a continent, where sea creatures lived.</div>';
    else if (w === 'land') html += '<div class="pc-sea">🏝 <b>Then it was dry land</b>, on the maps of ancient seas.</div>';
    else if (w === 'reached') { const fo = WorldMap.seaFossils(P.lat, P.lon, S.t);
      html += fo ? `<div class="pc-sea">🌊🐚 <b>Then the sea came here at times.</b> The maps of ancient coasts keep this place dry, but ${fo.digs === 1 ? 'a dig' : fo.digs + ' digs'} in the same square of the map, about 100 km across, in rocks of this age, held animals that live only in the sea: ${esc(fo.kinds.join('; '))}.</div>`
        : '<div class="pc-sea">🌊🏝 <b>Then it was near the shore</b> — dry land most of the time, but when the sea rose highest it came over this place.</div>'; }
    else if (w === 'none') html += '<div class="pc-sea">🌊 The maps of ancient seas have no continent here at this time — it may have been deep ocean, or ground that had not formed yet.</div>';
    html += '<div class="pc-note">The dotted line is its whole journey.' + (w ? '' : ' Coastlines here are today\'s.') + '</div>';
  }
  card.innerHTML = html; card.classList.add('show');
}
function bindPin() {
  $('cityList').innerHTML = CITIES.map(c => `<option value="${esc(c[0])}">`).join('');
  $('mapPin').onclick = () => { $('pinPanel').classList.toggle('show'); $('mapAbout').classList.remove('show'); if ($('pinPanel').classList.contains('show')) setTimeout(() => $('pinSearch').focus(), 50); };
  $('pinPanelX').onclick = () => $('pinPanel').classList.remove('show');
  const go = () => { const q = $('pinSearch').value.trim().toLowerCase(); if (!q) return; const c = CITIES.find(c => c[0].toLowerCase() === q) || CITIES.find(c => c[0].toLowerCase().startsWith(q)); if (c) { setPin(c[1], c[2], c[0]); $('pinSearch').value = ''; } else $('pinHint').textContent = 'Not in the list — tap the map instead, or use your location.'; };
  $('pinSearch').addEventListener('change', go); $('pinSearch').addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
  $('pinGeo').onclick = () => {
    if (!navigator.geolocation) { $('pinHint').textContent = 'Location is not available in this browser.'; return; }
    $('pinHint').textContent = 'Finding you…';
    navigator.geolocation.getCurrentPosition(p => { $('pinHint').textContent = '…or tap any land on the map.'; setPin(+p.coords.latitude.toFixed(2), +p.coords.longitude.toFixed(2), 'My place'); },
      () => { $('pinHint').textContent = 'Could not get your location — type a city or tap the map.'; }, { timeout: 10000 });
  };
  $('pinClear').onclick = () => { setPin(null); $('pinPanel').classList.remove('show'); };
  $('pinCard').addEventListener('click', e => {
    if (e.target.closest('.pc-x')) { setPin(null); return; }
    const mb = e.target.closest('.pc-more'); if (mb) { digDetails(mb); return; }
    const k = e.target.closest('[data-key]'); if (!k) return;
    if (S.tab !== 'life') switchTab('life');
    if (isPhone() && S.sheet === 'peek') sheet('half');   // on a phone the card would open under the lowered sheet
    select(k.dataset.key, { keep: true });
    if (isPhone()) setTimeout(() => { const el = document.querySelector('#lifeList [data-key="' + k.dataset.key + '"].active'), pc = $('panelContent'); if (el) pc.scrollTop += el.getBoundingClientRect().top - pc.getBoundingClientRect().top - 8; }, 120);
  });
}

// ── climate ─────────────────────────────────────────────────────────
// Earth's average temperature at a moment, °C (null before 540 Ma, where the curve stops).
// The source curve has one value per million years, which hides the Ice Age swings, so inside
// the Ice Age the cooling is scaled from sea level: about 6 °C colder than today when the sea was 125 m down.
function globalTemp(t) {
  if (t > TEMP_MA.length - 1) return null;
  if (t < 2.58) return TEMP_TODAY + 6.1 * WorldMap.seaLevel(t) / 125;
  const i = Math.floor(t), k = t - i;
  return (TEMP_MA[i] * (1 - k) + TEMP_MA[Math.min(TEMP_MA.length - 1, i + 1)] * k) / 10;
}
const tempColor = T => { const st = [[9, [58, 110, 200]], [14.5, [150, 200, 235]], [19, [240, 226, 150]], [24, [240, 160, 70]], [33, [200, 40, 30]]];
  let j = 0; while (j < st.length - 2 && T > st[j + 1][0]) j++; const [a, ca] = st[j], [b, cb] = st[j + 1], k = clamp((T - a) / (b - a), 0, 1);
  return 'rgb(' + ca.map((v, n) => Math.round(v + (cb[n] - v) * k)).join(',') + ')'; };
function renderClimateStrip() {
  const stops = []; for (let t = TEMP_MA.length - 1; t >= 0; t -= 2) stops.push(tempColor(TEMP_MA[t] / 10) + ' ' + (storyPos(t) / 10).toFixed(2) + '%');
  stops.push(tempColor(TEMP_TODAY) + ' 100%');
  const x0 = storyPos(TEMP_MA.length - 1) / 10;
  $('ovTemp').style.cssText = 'left:' + x0 + '%;background:linear-gradient(90deg,' + stops.map(s => { const [c, p] = s.split(/ (?=[\d.]+%$)/); return c + ' ' + ((parseFloat(p) - x0) / (100 - x0) * 100).toFixed(2) + '%'; }).join(',') + ')';
}

// Go to a moment, zooming the timeline in or out so that moment is wide enough to stand on.
// Returns false (and does nothing) when we are already there.
function travel(target, done) {
  if (Math.abs(S.t - target) <= (target < HIST_T ? 0.000004 : Math.max(0.00002, target * 0.02))) return false;
  const sp = target < HIST_T ? HIST_T * 1.1 : Math.max(0.03, target * 4);
  if (!isFull() && (target > S.win[0] || target < S.win[1] || span() > sp * 40)) setWindow(T_MAX, 0, true);
  if (isFull() && target < 5) setWindow(Math.min(T_MAX, sp), 0, true);
  goTo(target, done); return true;
}

// ── you: the reader's own line through deep time ────────────────────
const youAt = t => YOU_LINE.find(y => t <= y.from && t >= y.to) || YOU_LINE[0];
const youLike = y => y.hom ? BY_KEY[y.hom] : y.like ? ALL.find(c => c.name === y.like) : null;
const YOU_NOTE = 'We show a close cousin from the fossil record. The real ancestor has almost certainly never been found — and could not be told apart if it were.';
let lastYou = null;
function updateYou() {
  const y = youAt(S.t); if (y === lastYou) return; lastYou = y;
  const c = youLike(y);
  $('youBar').innerHTML = `<span class="yb-k">🧬 Your ancestor at this moment</span><span class="yb-v"><b>${esc(y.what)}</b>${c ? ` — like ${esc(shortName(c.name))} ${mini(c)}` : ''}</span><span class="yb-go">›</span>`;
}
function openYou() {
  const y = youAt(S.t), c = youLike(y);
  showFact('🧬', `<b>Your ancestor, ${esc(fmtLong(S.t))}:</b> ${esc(y.text)}<br><small>${c ? esc(YOU_NOTE) + ' ' : ''}<button class="linkbtn" data-journey="you">▶ Follow your whole story</button></small>`, 20000);
  if (c) { if (c.hom) { switchTab('humans'); select(c.key, { keep: true }); } else { if (S.tab !== 'life') switchTab('life'); if (S.view !== 'list') setView('list'); select(c.key, { keep: true }); } }
}

// ── journeys: guided trips through time ─────────────────────────────
const EXT_T = { ordovician: 444, devonian: 372, permian: 251.9, triassic: 201.4, cretaceous: 66.02, quaternary: 0.02, holocene: 0 };
const JOURNEYS = [
  { id: 'you', icon: '🧬', title: 'Your story', blurb: 'From a speck in a frozen sea to you: your own ancestors, stop by stop.',
    stops: () => YOU_LINE.map(y => { const c = youLike(y); return { t: y.at, head: y.what.charAt(0).toUpperCase() + y.what.slice(1), text: y.text, key: c && c.key, hom: !!y.hom, note: c ? 'Shown: ' + shortName(c.name) + ', a close cousin of your real ancestor.' : '' }; }) },
  { id: 'drift', icon: '🌍', title: 'The drifting continents', blurb: 'Watch one supercontinent form and break into the world you know.', stops: () => DRIFT_STOPS },
  { id: 'extinctions', icon: '☠️', title: 'The great dyings', blurb: 'Five times most of life was wiped out — and what came through.',
    stops: () => EXTINCTIONS.map(e => { const x = extInfo(e); return { ext: e.id, t: e.t, head: x.name, text: 'Lost: ' + x.toll + '. ' + x.cause, note: 'Press “Watch it happen” in the panel to see it play out on the map.' }; }) },
  { id: 'finds', icon: '⛏️', title: 'How we found out', blurb: 'Ten discoveries that changed what people thought the past was.',
    stops: () => ['plot', 'anning', 'buckland', 'archaeopteryx', 'gobi', 'wegener', 'lucy', 'asteroid', 'sinosauropteryx', 'tiktaalik'].map(id => FIND[id]).filter(Boolean).map(f => ({ find: f.id, head: f.title + ' · ' + f.when, text: f.story })) },
];
let jTimer = 0;
function journeyStops() { const j = S.jr && JOURNEYS.find(x => x.id === S.jr.id); return j ? (j._s || (j._s = j.stops())) : []; }
function startJourney(id) {
  sheetDown();
  if (!JOURNEYS.some(j => j.id === id)) return;
  closeFact(); $('journeyMenu').classList.remove('show'); $('journeyBtn').setAttribute('aria-expanded', 'false');
  S.jr = { id, i: 0, auto: false }; showStop();
}
function endJourney() { clearTimeout(jTimer); S.jr = null; document.body.classList.remove('journeying'); $('journey').classList.remove('show'); $('journey').innerHTML = ''; }
function stepJourney(d) { const n = journeyStops().length; if (!S.jr) return; const i = S.jr.i + d; if (i < 0 || i >= n) { if (i >= n) S.jr.auto = false; renderStop(); return; } S.jr.i = i; showStop(); }
function renderStop() {
  const j = JOURNEYS.find(x => x.id === S.jr.id), st = journeyStops(), s = st[S.jr.i], last = S.jr.i === st.length - 1;
  $('journey').innerHTML = `<div class="jr-top"><span class="jr-t">${j.icon} ${esc(j.title)}</span><span class="jr-n">${S.jr.i + 1} / ${st.length}</span><button class="jr-x" data-jr="end" aria-label="End journey">✕</button></div>
    <div class="jr-bar"><i style="width:${((S.jr.i + 1) / st.length * 100).toFixed(1)}%"></i></div>
    <div class="jr-head">${esc(s.head)}${s.t != null ? ` <small>${esc(fmtLong(s.t))}</small>` : ''}</div>
    <div class="jr-text">${esc(s.text)}</div>${s.note ? `<div class="jr-note">${esc(s.note)}</div>` : ''}
    <div class="jr-ctl"><button class="linkbtn" data-jr="prev"${S.jr.i ? '' : ' disabled'}>◀ Back</button><button class="linkbtn" data-jr="auto" aria-pressed="${S.jr.auto}">${S.jr.auto ? '⏸ Pause' : '▶ Play it for me'}</button><button class="linkbtn jr-next" data-jr="${last ? 'end' : 'next'}">${last ? 'Finish ✓' : 'Next ▶'}</button></div>`;
  $('journey').classList.add('show'); document.body.classList.add('journeying');
}
function showStop() {
  clearTimeout(jTimer);
  const s = journeyStops()[S.jr.i]; renderStop();
  const arrived = () => {
    if (!S.jr) return;
    if (s.key && BY_KEY[s.key] && alive(BY_KEY[s.key], S.t, slack(S.t))) { if (s.hom) { switchTab('humans'); select(s.key, { keep: true }); } else { if (S.tab !== 'life') switchTab('life'); if (S.view !== 'list') setView('list'); select(s.key, { keep: true }); } }
    else if (s.tab && S.tab !== s.tab) switchTab(s.tab);
    if (S.jr.auto) jTimer = setTimeout(() => stepJourney(1), 9000 + s.text.length * 28);
  };
  if (s.find) { selectFind(s.find); setTimeout(arrived, 2200); }
  else if (s.ext) { selectExt(s.ext); setTimeout(arrived, 2200); }
  else { if (S.sel) { S.sel = null; WorldMap.select(null); } travel(s.t, arrived) || arrived(); }
}
function bindJourneys() {
  $('journeyMenu').innerHTML = JOURNEYS.map(j => `<button role="menuitem" data-journey="${j.id}"><b>${j.icon} ${esc(j.title)}</b><span>${esc(j.blurb)}</span></button>`).join('');
  $('journeyBtn').onclick = e => { e.stopPropagation(); const on = $('journeyMenu').classList.toggle('show'); $('journeyBtn').setAttribute('aria-expanded', String(on)); };
  document.addEventListener('click', e => {
    const j = e.target.closest('[data-journey]'); if (j) { startJourney(j.dataset.journey); return; }
    if (!e.target.closest('#journeyMenu')) { $('journeyMenu').classList.remove('show'); $('journeyBtn').setAttribute('aria-expanded', 'false'); }
  });
  $('journey').addEventListener('click', e => {
    const b = e.target.closest('[data-jr]'); if (!b || !S.jr) return;
    const a = b.dataset.jr;
    if (a === 'end') endJourney(); else if (a === 'next') { S.jr.auto = false; stepJourney(1); } else if (a === 'prev') { S.jr.auto = false; stepJourney(-1); }
    else if (a === 'auto') { S.jr.auto = !S.jr.auto; clearTimeout(jTimer); renderStop(); if (S.jr.auto) jTimer = setTimeout(() => stepJourney(1), 6000); }
  });
  $('youBar').onclick = openYou;
  // on a phone the map is too small to carry the caption, so it sits just under the map instead
  const place = () => { const small = window.innerWidth < 768; for (const j of [$('journey'), $('sceneCap')]) { if (small && j.parentNode.id === 'mapArea') $('mapArea').after(j); else if (!small && j.parentNode.id !== 'mapArea') $('mapArea').appendChild(j); j.classList.toggle('below', small); } };
  place(); window.addEventListener('resize', place);
}

// ── the front door: a few ways in, instead of landing in the Jurassic with a list ──
const DOOR = [
  ['you', '🧬', 'Your story', 'From a speck in a frozen sea to you — your own ancestors, stop by stop.'],
  ['drift', '🌍', 'Watch the continents move', 'One supercontinent comes together and breaks into the world you know.'],
  ['ext', '☠️', 'The great dyings', 'Five times most of life was wiped out. Watch each one happen.'],
  ['animal', '🦖', 'Find an animal', 'Seven hundred of them, from the first animals to the dodo.'],
  ['town', '📍', 'Where was my town?', 'See where your home was when the dinosaurs lived.'],
  ['history', '🏛️', 'Empires, beliefs and trade', 'The last 5,500 years of people on the map.'],
];
function openDoor() {
  closeFact();
  $('door').innerHTML = `<div class="door-card" role="dialog" aria-modal="true" aria-label="Before Us — choose a way in">
    <div class="door-h"><span class="door-globe">🌍</span><div><h2>Before Us</h2><p>4.5 billion years of Earth, life and people — on a map that moves.</p></div></div>
    <div class="door-grid">${DOOR.map(([id, ic, t, d], i) => `<button class="door-b${i ? '' : ' first'}" data-door="${id}"><span class="door-i">${ic}</span><b>${esc(t)}</b><span>${esc(d)}</span></button>`).join('')}</div>
    <button class="door-skip" data-door="explore">Just let me explore →</button>
    <p class="door-note">Every fact comes with its evidence, and where scientists disagree, the page says so.</p></div>`;
  $('door').classList.add('show'); document.body.classList.add('door-open');
  WorldMap.setHold(true);   // the welcome covers the map: it keeps its first picture until the door closes (a phone was busy 2.5 s repainting under it)
  setTimeout(() => { const b = document.querySelector('#door .door-b'); if (b) b.focus({ preventScroll: true }); }, 50);
}
function closeDoor() { $('door').classList.remove('show'); document.body.classList.remove('door-open'); WorldMap.setHold(false); }
function bindDoor() {
  $('door').addEventListener('click', e => {
    if (e.target === $('door')) { closeDoor(); return; }
    const b = e.target.closest('[data-door]'); if (!b) return;
    const id = b.dataset.door; closeDoor();
    if (id === 'you' || id === 'drift') startJourney(id);
    else if (id === 'ext') { switchTab('ext'); if (window.innerWidth < 768) setTimeout(() => $('rightPanel').scrollIntoView({ block: 'start', behavior: 'smooth' }), 60); }
    else if (id === 'animal') { switchTab('life'); setTimeout(() => { $('q').focus(); $('q').scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 60); }
    else if (id === 'town') { $('pinPanel').classList.add('show'); setTimeout(() => $('pinSearch').focus(), 60); }
    else if (id === 'history') { travel(tOfYear(117), () => { updatePlaces(); renderHumans(); }); switchTab('humans'); }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('door').classList.contains('show')) closeDoor(); });
  document.querySelector('header .logo').addEventListener('click', openDoor);
  document.querySelector('header h1').addEventListener('click', openDoor);
}

// ── popup, hash, map wiring ─────────────────────────────────────────
let factTimer = 0, placeStoryAt = null;     // placeStoryAt(lat, lon, name): this place through time (set up in init)
function showFact(emoji, html, ms) {
  clearTimeout(factTimer);
  $('fpEmoji').innerHTML = emoji; $('fpText').innerHTML = html;      // an icon, a picture or a roundel (never reader text)
  $('factPopup').classList.add('show');
  factTimer = setTimeout(closeFact, ms || 9000);
}
function closeFact() { $('factPopup').classList.remove('show'); clearTimeout(factTimer); }

function writeHash() {
  const parts = [String(S.t) + 'mya']; if (S.sel && BY_KEY[S.sel]) parts.push(S.sel);
  if (S.pin) parts.push('pin=' + S.pin.lat.toFixed(2) + ',' + S.pin.lon.toFixed(2) + ',' + encodeURIComponent(S.pin.name));
  const next = '#' + parts.join('/');
  if (location.hash !== next) { try { history.replaceState(null, '', next); } catch (e) {} }
}
function readHash() {
  const raw = decodeURIComponent((location.hash || '').replace(/^#/, '')); if (!raw) return false;
  const segs = raw.split('/'), pinSeg = segs.find(s => s.startsWith('pin=')), [a, b] = segs.filter(s => !s.startsWith('pin=')); let t;
  if (pinSeg) { const [la, lo, ...nm] = pinSeg.slice(4).split(','); if (isFinite(+la) && isFinite(+lo)) setTimeout(() => setPin(+la, +lo, nm.join(',') || null, true), 0); }
  const m = /^([0-9.]+)mya$/.exec(a);
  if (m) t = parseFloat(m[1]); else { const p = PERIODS.find(p => p.id === a); if (!p) return false; t = (p.start + p.end) / 2; }
  if (!(t >= 0)) return false;
  const c = b && BY_KEY[b];
  setTime(c && !alive(c, t, 0) ? (c.t[0] + c.t[1]) / 2 : t);
  if (c) { S.sel = c.key; WorldMap.select(c.key); updateMarkers(); if (c.hom) switchTab('humans'); else renderPanel(); }
  return true;
}

function init() {
  WorldMap.init($('mapCanvas'), $('mapFx'));
  // a phone held upright opens on the globe: the flat map is a thin strip in a tall frame there, the globe fills it
  // (Dec 2026 review); the reader's own choice of map is remembered on this device
  { let m = null; try { m = localStorage.getItem('beforeus.mapmode'); } catch (e) {}
    if (m === 'globe' || m === 'flat' ? m === 'globe' : isPhone() && innerHeight > innerWidth * 1.2) WorldMap.setMode('globe'); }
  WorldMap.setIconPainter(paintIcon);
  iconize(document.body);
  new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') iconize(m.target); else for (const n of m.addedNodes) if (n.nodeType === 1 || n.nodeType === 3) iconize(n); } })
    .observe(document.body, { childList: true, subtree: true, characterData: true });
  WorldMap.onSeas = () => { updateClock(); updatePinCard(); };
  $('soundBtn').onclick = () => SoundOfTime.toggle();
  // backdrops: remembered on this device only
  const BD_INFO = { atlas: ['🗺', 'Atlas', 'an old atlas page'], fieldbook: ['📒', 'Field book', 'after Edward Lhwyd’s 1699 field guide and the first woodcuts of fossils'], workshop: ['📐', 'Workshop', 'a map spread on the work table'], planetarium: ['🌌', 'Planetarium', 'a dome of stars'], space: ['🛰', 'Space', 'the Earth seen from far away'] };
  try { const b = localStorage.getItem('beforeus.backdrop'); if (b && BD_INFO[b]) WorldMap.setBackdrop(b); } catch (e) {}
  $('mapStyle').onclick = () => {
    const L = WorldMap.BACKDROPS, next = L[(L.indexOf(WorldMap.backdrop) + 1) % L.length], [ic, nm, why] = BD_INFO[next];
    WorldMap.setBackdrop(next); try { localStorage.setItem('beforeus.backdrop', next); } catch (e) {}
    showFact(ic, `<b>${esc(nm)}</b> — ${esc(why)}. Tap 🎨 again for the next.`, 3500);
  };          // the sea maps unpack after the page opens
  WorldMap.setLayers({
    labels: LABELS.map(([text, lat, lon, from, to, size]) => ({ text, from, to, size, at: WorldMap.attach(lat, lon, from) })),
    oceans: OCEANS.map(([text, a, b, from, to, min, k, size]) => ({ text, from, to, min, k, size, a: WorldMap.attach(a[0], a[1], from), b: WorldMap.attach(b[0], b[1], from) })),
    superocean: SUPEROCEAN,
    notes: ICE_AGE_NOTES.map(([name, lat, lon, what, o]) => Object.assign({ text: name + ' · ' + what, lat, lon, from: 2.58, to: 0.0117 }, o || {})),
    rocks: (() => { const o = []; for (let i = 0; i < ROCKS.length; i += 5) o.push({ k: ROCKS[i], lat: ROCKS[i + 1] * ROCK_CELL, lon: ROCKS[i + 2] * ROCK_CELL, from: ROCKS[i + 3], to: ROCKS[i + 4] }); return o; })(),
    sparks: SPARKS.map(([lat, lon, from, to, kind, r, name, note, ev]) => ({ at: WorldMap.attach(lat, lon, (from + to) / 2), from, to, kind, r, name, note, ev })),
  });
  WorldMap.onPick = (h, x, y) => {
    if (h) noLook = performance.now() + 2500;
    if (h && h.more) { WorldMap.zoomAt(x, y, 2.4); return; }
    if (h && h.city) { showFact('🏙', cityHTML(h.city), 16000); return; }
    if (h && h.people) { showFact('🗣', peopleHTML(h.people), 16000); return; }
    if (h && h.spark) { showFact(h.spark.kind === 'impact' ? '☄️' : '🌋', '<b>' + esc(h.spark.name) + '</b> — ' + esc(h.spark.note) + evSources(EVENTS.find(e => e[5] === h.spark.ev) || []), 15000); return; }      // the "+N" badge: come closer to see them all
    if (!h) {
      $('mapAbout').classList.remove('show');
      if ($('pinPanel').classList.contains('show')) { const q = WorldMap.pickPresent(x, y); if (q) setPin(+q.lat.toFixed(2), +q.lon.toFixed(2), null); else $('pinHint').textContent = 'That spot was open ocean then — tap land, or type a city.'; return; }
      if (WorldMap.tiles) { const T = WorldMap.tileAt(x, y); if (T) { showTile(T); return; } WorldMap.selectTile(null); }   // the hex map: what the atlas holds for this tile
      return;
    }
    if (h.marker) select(h.marker.key, { fromMap: true, keep: true });
    else if (h.pin) updatePinCard();
    else if (h.place && h.place.key.startsWith('cul:')) selectCulture(h.place.key.slice(4), true);
    else if (h.place && h.place.key.startsWith('drw:')) selectDrowned(h.place.key.slice(4), true);
    else if (h.place && h.place.key.startsWith('find:')) selectFind(h.place.key.slice(5), true);
    else if (h.place && h.place.key.startsWith('emp:')) selectEmpire(h.place.key.slice(4), true);
    else if (h.place && h.place.key.startsWith('bel:')) selectBelief(h.place.key.slice(4), true);
    else if (h.place && /^(rt|wk):/.test(h.place.key)) selectHist(h.place.key.slice(0, 2), h.place.key.slice(3), true);
    else if (h.place && h.place.key.startsWith('old:')) selectHist('old', h.place.key.slice(4), true);
    else if (h.place) { selectPlace(h.place.key, h.place.at, h.place.icon || '📍', '<b>' + esc(h.place.name) + '</b> — ' + esc(h.place.note || '')); if (S.sel !== h.place.key) closeFact(); }
  };
  const tip = $('mapTip');
  WorldMap.onHover = (h, x, y) => {
    if (!h) { tip.style.display = 'none'; return; }
    tip.innerHTML = h.city ? esc(h.city.name) + '<small>about ' + peopleWords(h.city.pop) + ' people · click for more</small>' : h.people ? esc(h.people.name) + '<small>' + (h.people.fam ? esc(h.people.fam) + ' languages' : 'a language like no other') + ' · click for more</small>' : h.spark ? esc(h.spark.name) + '<small>' + (h.spark.kind === 'impact' ? 'asteroid impact' : 'volcanic eruptions') + ' · click to read</small>' : h.more ? h.more.n + ' more here<small>click to zoom in</small>' : h.marker ? esc(h.marker.name) + '<small>' + (h.fauna && h.fauna.n > 1 ? esc(h.fauna.group) + ' · ' : h.fauna ? 'drawn far larger than life · ' : '') + 'click for its story</small>' : h.pin ? esc(h.pin.name) + '<small>your pin</small>' : esc(h.place.name);
    tip.style.display = 'block'; tip.style.left = x + 'px'; tip.style.top = y + 'px';
  };
  WorldMap.onView = () => { $('mapGlobe').textContent = WorldMap.mode === 'globe' ? '🗺' : '🌐'; plateScale(); };
  addEventListener('resize', () => setTimeout(plateScale, 200)); setTimeout(plateScale, 300);
  $('mapGlobe').onclick = () => { WorldMap.setMode(WorldMap.mode === 'globe' ? 'flat' : 'globe'); if (WorldMap.geoid) updateMarkers(); try { localStorage.setItem('beforeus.mapmode', WorldMap.mode); } catch (e) {} };
  $('mapIn').onclick = () => WorldMap.zoomBy(1.6); $('mapOut').onclick = () => WorldMap.zoomBy(1 / 1.6); $('mapReset').onclick = () => WorldMap.resetView();
  // ── the hex map (29 Nov): the world as tiles, each one cell of the ancient elevation maps riding its plate; a lens colours
  // them by one kind of evidence, and a tap on a tile says what the atlas holds for it (engine: drawTiles, tileAt) ──
  const LENS = {
    land: { name: 'Landscape', sw: [['#4f7639', 'forest'], ['#c2b079', 'dry scrub'], ['#ddc68e', 'desert'], ['#a4a283', 'tundra'], ['#b39d7c', 'bare ground'], ['#a9dcd4', 'shallow sea']],
      note: 'Each tile drawn from its height, where it lay and the plants of the age. Height is an estimate; climate and plants are a sketch.', src: 'Heights: Scotese & Wright 2018 · plates: Merdith et al. 2021' },
    height: { ramp: 'linear-gradient(90deg,#1a3d62,#5d9bc0 35%,#c9ecec 49%,#7fae62 51%,#b9c47a 58%,#b08a5a 74%,#f3f0ea)', ends: ['5 km deep', 'sea level', '5 km high'],
      note: 'How high or deep each tile was. Estimates from rocks and from mountains like them today: read “high ground here”, not exact metres. Grey: the map of heights and the coast maps disagree, so the height is not known.', src: 'Scotese & Wright 2018 (PaleoDEMs)' },
    climate: { sw: [['#2f7d4a', 'hot and wet'], ['#8bb05a', 'wet enough for forest'], ['#d9c88a', 'dryish'], ['#e0b860', 'dry'], ['#5f8fa0', 'cool'], ['#a9c7d6', 'cold'], ['#b8a58a', 'no plants yet']],
      note: 'Wet, dry and cold belts by latitude, following the age’s warmth, dry far from the sea in the age of Pangaea even near the equator (Kutzbach and Gallimore 1989), and leaning towards the climate rocks of the time within about 400 km — a sketch, not a measurement. The Rocks lens shows the rocks themselves.', src: 'Warmth of the age: Scotese et al. 2021' },
    fossils: { sw: [['#f3c27a', '1–9 finds'], ['#e58a3a', '10–99'], ['#c0461f', '100–999'], ['#7d1e10', '1,000 or more'], ['#e6dcc4', 'none recorded']],
      note: 'Fossils recorded from rock of about this age (within 2½ million years), on the tile where they were found. More finds often means more people have looked: Europe and North America have been searched far more than anywhere else.', src: 'The Paleobiology Database (paleobiodb.org, CC BY 4.0)' },
    rocks: { sw: [['#3f8f4a', 'coal: swampy forest'], ['#e3c477', 'salt or desert crust: dry'], ['#1f5a2c', 'hot-climate clays: hot and wet'], ['#f4f8fb', 'glacial rubble: ice']],
      note: 'Rocks that only form in one kind of climate, dated to this time: evidence, not a picture.', src: 'Climate rocks gathered by Boucot et al. 2013' },
    evidence: { sw: [['#d4a01e', 'fossils or climate rocks here'], ['#8a62b8', 'finds disagree with the map'], ['#ecd9a0', 'within about 300 km of them'], ['#d9d6cc', 'the models alone']],
      note: 'Where this map rests on things found in the ground, and where on the models alone (every tile’s place and height come from them). Purple: the rock the fossils came from was laid down in the sea where the map has land, or on land where it has sea — the shore may have moved within these few million years, or the map is off there.', src: 'The Paleobiology Database; climate rocks (Boucot et al. 2013)' },
  };
  const lensKeyHTML = l => { const L = LENS[l];
    return `<b>${esc(L.name || 'Landscape')}</b>${L.ramp ? `<div class="lk-ramp" style="background:${L.ramp}"></div><div class="lk-rl">${L.ends.map(e => `<span>${esc(e)}</span>`).join('')}</div>` : `<div class="lk-sw">${L.sw.map(([c, w]) => `<span><i style="background:${c}"></i>${esc(w)}</span>`).join('')}</div>`}
      <div class="lk-note">${esc(L.note)}</div><div class="lk-src">From: ${esc(L.src)} · <a data-open-about="1">how this map is made</a></div>`; };
  LENS.height.name = 'Height'; LENS.climate.name = 'Climate (a sketch)'; LENS.fossils.name = 'Fossils found'; LENS.rocks.name = 'Rocks that record climate'; LENS.evidence.name = 'How we know';
  function setTilesUI() {
    const on = WorldMap.tiles, b = $('mapTiles'); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
    $('lensBar').hidden = !on; $('lensKey').hidden = !on;
    if (on) { const l = WorldMap.lens; $('lensKey').innerHTML = lensKeyHTML(l); $('lensBar').querySelectorAll('button').forEach(x => { x.classList.toggle('on', x.dataset.lens === l); x.setAttribute('aria-pressed', x.dataset.lens === l); }); }
  }
  $('mapTiles').onclick = () => {
    WorldMap.setTiles(!WorldMap.tiles); setTilesUI(); WorldMap.selectTile(null);
    if (WorldMap.tiles && S.t > WorldMap.tilesFrom) showFact('⬡', `<b>The hex map begins ${WorldMap.tilesFrom} million years ago</b>, where the maps of the ancient Earth’s height and depth begin. Move the timeline later to see the tiles.`, 7000);
    else if (WorldMap.tiles) showFact('⬡', '<b>The hex map.</b> Each tile is about 100 km across and travels with its continent. Pick a lens below; tap a tile to see what the atlas knows about it.', 6000);
  };
  $('lensBar').addEventListener('click', e => { const b = e.target.closest('button[data-lens]'); if (!b) return; WorldMap.setLens(b.dataset.lens); setTilesUI(); });
  $('lensKey').addEventListener('click', e => { if (e.target.closest('[data-open-about]')) $('mapAbout').classList.add('show'); });
  const PLANT_WORDS = { conifer: 'conifers', broad: 'broadleaf trees', cycad: 'cycads', fern: 'ferns', lyco: 'scale trees (giant relatives of club moss)', early: 'the first trees (Archaeopteris)',
    glosso: 'Glossopteris trees', shrub: 'low shrubs', grass: 'grasses', tuft: 'the first low land plants', moss: 'mossy carpets by the water', dune: 'sand dunes, few plants', tundra: 'low tundra plants', rock: 'bare rock and sand' };
  const ROCK_WORDS = ['coal — a swampy forest grew here', 'salt or desert crust — it was dry', 'hot-climate clays (bauxite, kaolin) — hot and wet', 'rubble dropped by glaciers — there was ice'];
  function tileHTML(T) {
    const la = v => Math.abs(Math.round(v)) + '°' + (v >= 0 ? 'N' : 'S'), lo = v => Math.abs(Math.round(v)) + '°' + (v >= 0 ? 'E' : 'W'), h = Math.abs(Math.round(T.height / 100) * 100);
    const ground = T.land ? (T.height < 200 ? 'Low land' : T.height < 900 ? 'Upland' : T.height < 2200 ? 'Hills' : 'Mountains') + `, about ${years(Math.max(h, 50))} m above the sea`
      : (T.cls === 'shallow' ? 'Shallow sea' : T.cls === 'shelf' ? 'Sea over the edge of a continent' : 'Open ocean') + `, about ${years(Math.max(h, 10))} m deep`;
    const ground2 = T.heightKnown ? ground : (T.land ? 'Land' : 'Sea') + ' — the coast maps say so, but the map of heights disagrees here, so how ' + (T.land ? 'high' : 'deep') + ' it was is not known';
    const plants = [...new Set(T.plants.map(p => PLANT_WORDS[p]).filter(Boolean))];
    const finds = T.finds.slice(0, 8).map(f => `<span class="tile-find" data-key="${esc(f.key)}">${esc(f.name)}</span>`).join(', ') + (T.finds.length > 8 ? ` and ${T.finds.length - 8} more` : '');
    return `<div class="tile-card"><b>This tile, ${esc(fmtYearsAgo(T.t))}</b> <small>· about 100 km across</small>
      <div class="tc-row">📍 Then about ${la(T.plat)}; today near ${la(T.lat)}, ${lo(T.lon)}. <i class="tg">plate model</i></div>
      <div class="tc-row">⛰ ${esc(ground2)}. <i class="tg">estimate</i></div>
      ${T.land ? `<div class="tc-row">🌦 Climate: ${esc(T.climate)}. <i class="tg">sketch</i></div>` : ''}
      ${T.land && plants.length ? `<div class="tc-row">🌿 ${esc(plants.join(', ').replace(/^./, c => c.toUpperCase()))}. <i class="tg">sketch</i></div>` : ''}
      ${pbRows(T)}
      ${T.finds.length ? `<div class="tc-row">🦕 In this atlas: ${finds}. <i class="tg ok">fossils</i></div>` : ''}
      ${T.rocks.length ? `<div class="tc-row">🪨 ${T.rocks.map(k => esc(ROCK_WORDS[k])).join('; ')}. <i class="tg ok">rocks</i></div>` : ''}
      ${!T.pb && !T.finds.length && !T.rocks.length ? `<div class="tc-row">${T.pbLoaded ? 'No fossil' : 'No fossil in this atlas'} or climate rock recorded for this tile at this time: what you see is the models’ best picture.</div>` : ''}
      ${T.pb ? '<div class="tc-src">Fossil finds: the Paleobiology Database, CC BY 4.0</div>' : ''}
      <span class="tile-story" role="button" tabindex="0" data-cell="${T.cell}">This place through time ›</span></div>`;
  }
  // ── this place through time (30 Nov, after the city view of a strategy map): one tile from 540 million years ago to today —
  // where it lay (plate model), land or sea (the coast maps) and how many fossils its rocks have given up (the Paleobiology
  // Database), as a chart and in plain sentences made from the same numbers. A tap on the chart moves the timeline there. ──
  const PS_SEA = ['#2f6f9a', '#8fd0d6', '#c9a86a', '#6fb3a8'], PS_ROCK = { sea: '#8fd0d6', shore: '#e6dba8', land: '#c9a86a' }, PS_W = 330, psX = t => 6 + (540 - t) / 540 * (PS_W - 12);
  // what a slice's finds say: the setting most of their sites record
  const rocksSay = o => { if (!o || !(o.sea + o.coast + o.land)) return null; return o.sea >= o.coast && o.sea >= o.land ? 'sea' : o.land >= o.coast ? 'land' : 'shore'; };
  function placeStoryHTML(P, F) {
    const st = P.stages.filter(s => s.plat != null), dx = (PS_W - 12) / 108, ago = t => t === 0 ? 'today' : years(t) + ' million years ago';
    const la = v => Math.abs(Math.round(v)) + '°' + (v >= 0 ? 'N' : 'S'), y1 = v => 14 + (90 - v) / 180 * 50;
    const line = st.map((s, k) => (k ? 'L' : 'M') + psX(s.t).toFixed(1) + ' ' + y1(s.plat).toFixed(1)).join('');
    const cellX = t => (psX(t) - dx / 2).toFixed(1), cw = (dx + 0.4).toFixed(1);
    const band = P.stages.map(s => `<rect x="${cellX(s.t)}" y="80" width="${cw}" height="10" fill="${PS_SEA[s.sea] || PS_SEA[0]}"/>`).join('');
    let agree = 0, differ = 0, rock = '', marks = '';
    if (F) F.forEach((o, k) => { const r = rocksSay(o); if (!r) return; const v = P.stages[k] ? P.stages[k].sea : 0;
      rock += `<rect x="${cellX(k * 5)}" y="104" width="${cw}" height="10" fill="${PS_ROCK[r]}"/>`;
      const ok = v === 3 || r === 'shore' || (r === 'sea') === (v <= 1); if (ok) agree++; else { differ++; marks += `<circle cx="${psX(k * 5).toFixed(1)}" cy="118.5" r="1.6" class="ps-x"/>`; } });
    const mx = F ? Math.max(1, ...F.map(o => o ? o.n : 0)) : 1, lg = v => Math.log10(1 + v) / Math.log10(1 + mx);
    const bars = F ? F.map((o, k) => o ? `<rect x="${(psX(k * 5) - dx / 2 + 0.3).toFixed(1)}" y="${(176 - 44 * lg(o.n)).toFixed(1)}" width="${Math.max(0.8, dx - 0.6).toFixed(1)}" height="${(44 * lg(o.n)).toFixed(1)}" fill="#c0461f"/>` : '').join('') : '';
    const now = psX(Math.max(0, Math.min(540, S.t))), my = n => years(n * 5) + ' million years';
    const nSea = P.stages.filter(s => s.sea <= 1).length, nLand = P.stages.filter(s => s.sea === 2).length, nReach = P.stages.filter(s => s.sea === 3).length;
    const say = [`The coast maps put sea here for about ${my(nSea)} of the last 540${nLand ? `, dry land for ${my(nLand)}` : ''}${nReach ? `, and land the sea flooded at its highest for ${my(nReach)}` : ''}.`];
    if (st.length) {
      const south = st.reduce((a, s) => s.plat < a.plat ? s : a, st[0]), north = st.reduce((a, s) => s.plat > a.plat ? s : a, st[0]);
      let cross = null; for (let k = 1; k < st.length; k++) if ((st[k].plat >= 0) !== (st[k - 1].plat >= 0)) { cross = st[k]; break; }
      say.push(`It moved between ${la(south.plat)} (${ago(south.t)}) and ${la(north.plat)} (${ago(north.t)})${cross ? `, and last crossed the equator about ${ago(cross.t)}` : ''}.`);
    }
    if (F) { const tot = F.reduce((n, o) => n + (o ? o.n : 0), 0), best = F.reduce((a, o, k) => o && (!a || o.n > a.o.n) ? { o, k } : a, null);
      say.push(tot ? `Its rocks have given up fossils from ${F.filter(Boolean).length} of the 109 slices of time; the most finds come from about ${ago(best.k * 5)} (${years(best.o.n)} finds).` : 'No fossil finds are recorded from this tile.');
      if (agree + differ) say.push(differ ? `Where the rocks record where they were laid down, they agree with the coast maps in ${agree} of ${agree + differ} slices; the purple dots mark the others — the shore may have moved within those 5 million years, or the maps are off here.` : `Where the rocks record where they were laid down, they agree with the coast maps every time (${agree} slices).`); }
    return `<div class="tile-card place-story" data-cell="${P.cell}"><b>This place through time</b> <small>· today near ${la(P.lat)}, ${Math.abs(Math.round(P.lon))}°${P.lon >= 0 ? 'E' : 'W'}</small>
      <svg viewBox="0 0 ${PS_W} 190" class="ps-chart" role="img" aria-label="Where this place lay, whether it was land or sea by the maps and by its rocks, and its fossil finds, from 540 million years ago to today. Tap to go to a time.">
        <line x1="6" x2="${PS_W - 6}" y1="${y1(0)}" y2="${y1(0)}" class="ps-eq"/><path d="${line}" class="ps-lat"/>
        <text x="8" y="10" class="ps-l">where it lay — north up</text><text x="${PS_W - 8}" y="${y1(0) - 2}" class="ps-l" text-anchor="end">equator</text>
        <text x="8" y="76" class="ps-l">land or sea: the coast maps</text>${band}
        <text x="8" y="100" class="ps-l">land or sea: what its rocks say${F ? '' : ' (loading…)'}</text>${rock}${marks}
        <text x="8" y="128" class="ps-l">fossil finds${F ? '' : ' (loading…)'}</text>${bars}
        <line x1="${now.toFixed(1)}" x2="${now.toFixed(1)}" y1="4" y2="178" class="ps-now"/>
        <text x="6" y="188" class="ps-l">540 million years ago</text><text x="${PS_W - 6}" y="188" class="ps-l" text-anchor="end">today</text></svg>
      <div class="ps-key"><span><i style="background:${PS_SEA[2]}"></i>land</span><span><i style="background:${PS_SEA[3]}"></i>land the sea reached</span><span><i style="background:${PS_SEA[1]}"></i>sea over a continent</span><span><i style="background:${PS_SEA[0]}"></i>open ocean</span><span><i style="background:${PS_ROCK.shore}"></i>shore</span><span><i style="background:#c0461f"></i>fossil finds</span></div>
      ${say.map(x => `<div class="tc-row">${esc(x)}</div>`).join('')}
      <div class="tc-row ps-how"><i class="tg">plate model</i> where it lay · <i class="tg">estimate</i> the coast maps, every 5 million years · <i class="tg ok">found</i> the rocks and finds, from the Paleobiology Database. Tap the chart to go to that time.</div></div>`;
  }
  let psCell = -1;
  placeStoryAt = (lat, lon, name) => { const cell = WorldMap.cellOf(lat, lon);
    if (cell == null) showFact('⬡', 'The maps of the ancient Earth are still loading — try again in a moment.', 4000);
    else if (cell >= 0) openPlaceStory(cell);
    else showFact('⬡', `<b>${esc(name || 'This place')}</b> lies outside the maps of the ancient Earth this view is drawn from (they cover the continents, not the open ocean floor), so it has no story here yet.`, 8000); };
  function openPlaceStory(cell) {
    const show = (P, F) => { if (psCell === cell) showFact('⬡', placeStoryHTML(P, F), 60000); };
    psCell = cell; const P = WorldMap.tileStory(cell, show); if (!P) return;
    WorldMap.selectTile(cell); if (!$('fpText').querySelector('.place-story[data-cell="' + cell + '"]')) show(P, null);
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('.tile-story'); if (b) { openPlaceStory(+b.dataset.cell); return; }
    const c = e.target.closest && e.target.closest('.ps-chart'); if (!c) return;
    const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * PS_W, t = Math.round(Math.max(0, Math.min(540, 540 - (x - 6) / (PS_W - 12) * 540)));
    const cell = +c.closest('.place-story').dataset.cell; setTime(t); openPlaceStory(cell);
  });
  document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.closest && e.target.closest('.tile-story')) openPlaceStory(+e.target.dataset.cell); });
  // the fossil database's finds on a tile: how many, which groups, and whether their rocks agree with the map on land or sea
  function pbRows(T) {
    const P = T.pb; if (!P) return '';
    const n = v => v.toLocaleString('en-GB'), pl = (v, w) => n(v) + ' ' + w + (v === 1 ? '' : 's');
    const named = P.groups.filter(g => g[0] !== 'other living things').slice(0, 3).map(g => g[0]);
    const list = named.length > 1 ? named.slice(0, -1).join(', ') + ' and ' + named[named.length - 1] : named[0] || 'living things the database has not sorted into a group';
    const where = [P.sea && 'in the sea at ' + pl(P.sea, 'site'), P.coast && 'at the shore at ' + pl(P.coast, 'site'), P.land && 'on land at ' + pl(P.land, 'site')].filter(Boolean);
    const verdict = P.clash ? (T.land ? ' The map draws land here: the sea may have come and gone within these few million years, or the map is off here.' : ' The map draws sea here: the shore may have moved, or the map is off here.')
      : where.length ? (T.land && P.reached && P.sea ? ' The map agrees: the sea reached this land at its highest.' : ' The map agrees.') : '';
    return `<div class="tc-row">🦴 ${pl(P.n, 'fossil find')} from rock of about this age, at ${pl(P.sites, 'site')}${P.kinds > 1 ? `, about ${n(P.kinds)} different kinds` : ''}: ${named.length ? 'mostly ' : ''}${esc(list)}. <i class="tg ok">found</i></div>`
      + (where.length ? `<div class="tc-row">🌊 Their rock was laid down ${esc(where.length > 1 ? where.slice(0, -1).join(', ') + ' and ' + where[where.length - 1] : where[0])}.${esc(verdict)} <i class="tg ${P.clash ? 'warn' : 'ok'}">found</i></div>` : '');
  }
  document.addEventListener('click', e => { const f = e.target.closest && e.target.closest('.tile-find'); if (f) { closeFact(); select(f.dataset.key, { keep: true }); } });
  function showTile(T) { WorldMap.selectTile(T.cell); showFact('⬡', tileHTML(T), 25000); }
  if (typeof BENCH !== 'undefined') { const s = BENCH.scores, pc = v => Math.round(v * 100) + '%';
    $('benchNote').innerHTML = `<b>How we check this map.</b> Every change is tested against evidence the map was not built from, and is not allowed to make any score worse. Today: <b>${pc(s.poles)}</b> of 367 directions of ancient magnetism frozen in rocks (which show where each continent lay) agree with where our plates put it; <b>${pc(s.ice)}</b> of glacial deposits sit in cold high latitudes, <b>${pc(s.salt)}</b> of salt and desert crusts in the dry belts and <b>${pc(s.tropics)}</b> of the clays that form in hot, wet weather within 40° of the equator; <b>${pc(s.seaLife)}</b> of sea creatures’ fossil sites are in the sea and <b>${pc(s.landLife)}</b> of dinosaurs’ on land; and ${BENCH.facts} of ${BENCH.of} known facts hold — from the asteroid falling into a shallow sea to India racing north. The misses are the next things to fix. (Checked ${esc(BENCH.date)}.)`; }
  $('mapAbout').insertAdjacentHTML('beforeend', ['m:plates', 'm:seas', 'm:terrain', 'm:sealevel', 'm:ice', 'm:rivers', 'm:lakes', 'm:wetlands', 'm:climate', 'm:rocks', 'm:landcover', 'm:history', 'm:cities', 'm:peoples', 'm:time', 'm:geoid', 'm:sky', 'm:fossils', 'm:sound', 'm:checks'].map(t => srcHTML(t, { 'm:wetlands': 'Marshes, swamps and floodplains', 'm:cities': 'Great cities', 'm:peoples': 'Indigenous nations', 'm:fossils': 'Fossil finds on the hex map', 'm:sky': 'The sun on the sea', 'm:geoid': 'The real shape (gravity)', 'm:sound': 'Sounds of the time', 'm:checks': 'How we check this map', 'm:plates': 'Plate model', 'm:seas': 'Seas over the continents', 'm:terrain': 'Ancient heights and depths', 'm:sealevel': 'Sea level', 'm:ice': 'Ice sheets', 'm:rivers': 'Rivers on the dry sea floor', 'm:lakes': 'Lakes of the past', 'm:climate': 'Temperature', 'm:rocks': 'Climate from the rocks', 'm:landcover': 'Landscapes of today', 'm:history': 'Sizes and dates of empires', 'm:time': 'Time scale' }[t])).join(''));
  // on a phone the title box is one slim line; a tap opens it in full for a few seconds
  let ctTimer = 0;
  $('cartouche').addEventListener('click', () => { const c = $('cartouche'); c.classList.toggle('open'); clearTimeout(ctTimer); if (c.classList.contains('open')) ctTimer = setTimeout(() => c.classList.remove('open'), 6000); });
  $('plateCredit').onclick = () => $('mapAbout').classList.add('show');
  $('mapNote').onclick = () => $('mapAbout').classList.toggle('show'); $('mapAboutX').onclick = () => $('mapAbout').classList.remove('show');
  $('eventsRibbon').onclick = () => { switchTab('insights'); if (isPhone() && S.sheet === 'peek') sheet('half'); };
  $('fpClose').onclick = closeFact;
  document.querySelector('.tab-bar').addEventListener('click', e => {
    const b = e.target.closest('.tab-btn'); if (!b) return;
    if (isPhone() && b.dataset.tab === S.tab && S.sheet !== 'peek') { sheet('peek'); return; }   // the open tab again lowers the sheet
    if (b.dataset.tab !== S.tab) switchTab(b.dataset.tab);
    if (isPhone() && S.sheet === 'peek') sheet('half');
  });
  { // the grip: a tap opens or lowers the sheet; a drag sets its height and lets go at the nearest of the three
    const g = $('sheetGrip'), rp = $('rightPanel'); let y0 = null, h0 = 0, moved = false, dragged = false;
    g.addEventListener('pointerdown', e => { if (!isPhone()) return; y0 = e.clientY; h0 = rp.offsetHeight; moved = false; try { g.setPointerCapture(e.pointerId); } catch (x) {} rp.classList.add('dragging'); });
    g.addEventListener('pointermove', e => { if (y0 == null) return; const dy = e.clientY - y0; if (Math.abs(dy) > 6) moved = true; if (moved) rp.style.height = clamp(h0 - dy, peekH(), $('main').clientHeight - 6) + 'px'; });
    const end = () => {
      if (y0 == null) return; y0 = null;
      if (!moved) { rp.classList.remove('dragging'); return; }       // a tap: the click below does it (and Enter on the keyboard)
      dragged = true;
      const H = $('main').clientHeight, h = rp.offsetHeight, stops = [['peek', peekH()], ['half', H * 0.52], ['full', H - 6]];
      sheet(stops.reduce((a, b) => Math.abs(b[1] - h) < Math.abs(a[1] - h) ? b : a)[0]);
    };
    g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end);
    g.addEventListener('click', e => { e.preventDefault(); if (dragged) { dragged = false; return; } if (isPhone()) sheet(S.sheet === 'peek' ? 'half' : 'peek'); });
    $('periodInfo').addEventListener('click', () => { if (isPhone()) $('periodInfo').classList.toggle('open'); });
    sheetSetup(); window.addEventListener('resize', sheetSetup);
  }
  document.addEventListener('keydown', e => {
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (e.key === 'ArrowLeft') jumpPeriod(-1); else if (e.key === 'ArrowRight') jumpPeriod(1); else if (e.key === 'Escape') { closeFact(); $('mapAbout').classList.remove('show'); }
  });
  window.addEventListener('hashchange', readHash);
  if (window.innerWidth < 768) S.histOff = { rt: true, wk: true, bel: true, ppl: true };   // on a phone, fewer history layers at a time to start with
  bindDoor(); bindPin(); bindTimeline(); bindLife(); bindHumans(); bindInsights(); bindGeo(); bindQuiz(); bindFinds(); bindTree(); bindJourneys(); bindExt();
  renderTimeline(); renderClimateStrip();
  if (!readHash()) {
    setTime(150);
    openDoor();
  }
  renderPanel();
  warmSites();
}
/* Tie every fossil site to its plate in idle moments after the page opens (sitesOf caches it), so moving through time
   never waits for an animal's first appearance. */
function warmSites() {
  const list = ALL.filter(c => !c._s && c.sites && c.sites.length); let i = 0;
  const later = f => window.requestIdleCallback ? requestIdleCallback(f, { timeout: 3000 }) : setTimeout(() => f(null), 60);
  const step = dl => { do { if (!list[i]._s) sitesOf(list[i]); i++; } while (i < list.length && dl && dl.timeRemaining() > 4); if (i < list.length) later(step); };
  if (list.length) later(step);
}
init();
