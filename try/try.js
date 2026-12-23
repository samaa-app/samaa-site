/* Samaa — "Try Samaa": a live sky in the browser. Stars, constellations, the Sun, the Moon, the planets
   and the International Space Station for the visitor's place and time. Everything is worked out on the
   visitor's device; the location never leaves it.
   Needs Astronomy Engine (window.Astronomy), satellite.js (window.satellite), window.SAMAA_SKY, window.SAMAA_CITIES. */
{
const A = window.Astronomy, SAT = window.satellite, SKY = window.SAMAA_SKY;
const AR = document.documentElement.lang === 'ar';
const LOC = AR ? 'ar-EG-u-nu-latn' : 'en-US';
const $ = s => document.querySelector(s);
const D2R = Math.PI / 180, R2D = 180 / Math.PI;
const STORE = AR ? 'https://apps.apple.com/app/apple-store/id6842287010?pt=129917279&ct=website-try&mt=8'
                 : 'https://apps.apple.com/app/apple-store/id6842287010?pt=129917279&ct=website-try&mt=8';

const T = AR ? {
  sun: 'الشمس', moon: 'القمر', Mercury: 'عطارد', Venus: 'الزهرة', Mars: 'المريخ', Jupiter: 'المشتري', Saturn: 'زحل',
  iss: 'محطة الفضاء الدولية', dirs: ['ش', 'ش ق', 'ق', 'ج ق', 'ج', 'ج غ', 'غ', 'ش غ'],
  dirsLong: ['الشمال', 'الشمال الشرقي', 'الشرق', 'الجنوب الشرقي', 'الجنوب', 'الجنوب الغربي', 'الغرب', 'الشمال الغربي'],
  alt: 'الارتفاع', az: 'الاتجاه', mag: 'اللمعان (القدر)', rise: 'يشرق', set: 'يغرب', below: 'تحت الأفق الآن',
  day: 'الشمس طالعة دلوقتي، فالنجوم مش باينة.', toNight: 'وريني سما الليلة', twilight: 'وقت الشفق: النجوم اللامعة بس اللي باينة.',
  issUp: 'فوقك دلوقتي!', issBelow: 'تحت أفقك دلوقتي', issNext: 'أقرب مرور تشوفه بعينك', issNone: 'مفيش مرور ظاهر في اليومين الجايين',
  issLoad: 'بنجيب مدار المحطة…', issFail: 'مدار المحطة مش متاح دلوقتي.', issKm: 'كم', issSpeed: 'كم/س', issHeight: 'الارتفاع عن الأرض', min: 'د',
  locating: 'بنحدد موقعك…', denied: 'ما اتسمحش بالموقع. اختار مدينتك من القائمة.', none: 'مفيش مدينة بالاسم ده في القائمة.',
  moonLit: 'مضاء', fast: 'سرعة الزمن', now: 'الآن', lines: 'الأبراج', names: 'الأسماء', phone: 'حرّك التليفون',
  phoneOff: 'وقف الحركة', noSensor: 'الجهاز ده مش بيدي اتجاه البوصلة للمتصفح.',
  phases: ['محاق', 'هلال متزايد', 'تربيع أول', 'أحدب متزايد', 'بدر', 'أحدب متناقص', 'تربيع أخير', 'هلال متناقص'],
  star: 'نجم', planet: 'كوكب', in: 'في', when: (d, t) => `${d} الساعة ${t}`, dur: (m, a) => `${m} دقائق، أعلى ارتفاع ${a}°`,
  today: 'النهارده', tomorrow: 'بكرة'
} : {
  sun: 'Sun', moon: 'Moon', Mercury: 'Mercury', Venus: 'Venus', Mars: 'Mars', Jupiter: 'Jupiter', Saturn: 'Saturn',
  iss: 'Space Station (ISS)', dirs: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
  dirsLong: ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'],
  alt: 'Altitude', az: 'Direction', mag: 'Brightness (mag)', rise: 'Rises', set: 'Sets', below: 'Below the horizon now',
  day: 'The Sun is up, so the stars are hidden.', toNight: 'Show tonight’s sky', twilight: 'Twilight: only the brightest stars show.',
  issUp: 'Above you now!', issBelow: 'Below your horizon now', issNext: 'Next pass you can see', issNone: 'No visible pass in the next 2 days',
  issLoad: 'Getting the station’s orbit…', issFail: 'The station’s orbit is not available right now.', issKm: 'km', issSpeed: 'km/h', issHeight: 'Height', min: 'min',
  locating: 'Finding your location…', denied: 'Location was not allowed. Pick your city from the list.', none: 'No city with that name in the list.',
  moonLit: 'lit', fast: 'Fast time', now: 'Now', lines: 'Constellations', names: 'Names', phone: 'Move with phone',
  phoneOff: 'Stop moving', noSensor: 'This device does not give the browser a compass heading.',
  phases: ['New Moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full Moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'],
  star: 'Star', planet: 'Planet', in: 'in', when: (d, t) => `${d} at ${t}`, dur: (m, a) => `${m} min, up to ${a}° high`,
  today: 'Today', tomorrow: 'Tomorrow'
};
const PLANETS = [['Mercury', '#c9b8a3'], ['Venus', '#fff4d6'], ['Mars', '#ff8a5c'], ['Jupiter', '#ffe3b0'], ['Saturn', '#f1d58e']];

/* ---------- state ---------- */
const S = {
  place: null, tz: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
  offset: 0, fast: false, az: 180, alt: 35, fov: 90, lines: true, names: true, phone: false,
  sel: null, tle: null, issPass: undefined, objs: [], lastCalc: 0
};
const cv = $('#tsky'), cx = cv.getContext('2d');
let W = 0, H = 0, DPR = 1;

const fmtT = (ms, tz) => new Date(ms).toLocaleTimeString(LOC, { hour: 'numeric', minute: '2-digit', timeZone: tz });
const fmtD = (ms, tz) => new Date(ms).toLocaleDateString(LOC, { weekday: 'short', day: 'numeric', month: 'short', timeZone: tz });
const dirName = (az, long) => (long ? T.dirsLong : T.dirs)[Math.round(((az % 360) + 360) % 360 / 45) % 8];
const now = () => Date.now() + S.offset;
const cityName = c => AR ? c[1] : c[0];

/* ---------- place ---------- */
function defaultPlace() {
  const L = window.SAMAA_CITIES;
  const byTz = L.find(c => c[4] === S.tz);
  if (byTz) return byTz;
  const tail = (S.tz.split('/').pop() || '').replace(/_/g, ' ');
  const byName = L.find(c => c[0] === tail);
  if (byName) return byName;
  return AR ? L[0] : (L.find(c => c[0] === 'New York') || L[0]);
}
function setPlace(name, lat, lon, tz) {
  S.place = { name, lat, lon, tz: tz || S.tz, obs: new A.Observer(lat, lon, 0) };
  $('#place-name').textContent = name;
  S.issPass = undefined; S.lastCalc = 0; pickView(); calc(true);
}

/* ---------- sky maths ---------- */
function horVec(az, alt) { // east, north, up
  const ca = Math.cos(alt * D2R);
  return [Math.sin(az * D2R) * ca, Math.cos(az * D2R) * ca, Math.sin(alt * D2R)];
}
function toAzAlt(v) { // Astronomy HOR: x north, y west, z up
  return [(Math.atan2(-v.y, v.x) * R2D + 360) % 360, Math.asin(Math.max(-1, Math.min(1, v.z))) * R2D];
}
let ST = [], LN = {}, NM = [], CN = [], BODIES = [], SUNALT = -90, ISS = null;
function calc(force) {
  const t = now();
  if (!force && Math.abs(t - S.lastCalc) < (S.fast ? 0 : 900)) return;
  S.lastCalc = t;
  const time = A.MakeTime(new Date(t)), obs = S.place.obs;
  const rot = A.Rotation_EQJ_HOR(time, obs);
  const conv = (ra, dec) => {
    const c = Math.cos(dec * D2R);
    const v = A.RotateVector(rot, new A.Vector(c * Math.cos(ra * D2R), c * Math.sin(ra * D2R), Math.sin(dec * D2R), time));
    return toAzAlt(v);
  };
  ST = SKY.s.map(s => { const h = conv(s[0], s[1]); return [h[0], h[1], s[2], s[3]]; });
  LN = {};
  if (S.lines) for (const k in SKY.l) LN[k] = SKY.l[k].map(seg => seg.map(p => conv(p[0], p[1])));
  NM = SKY.n.map(n => { const h = conv(n[2], n[3]); return { name: AR && n[1] ? n[1] : n[0], en: n[0], az: h[0], alt: h[1], mag: n[4], kind: 'star' }; });
  CN = Object.entries(SKY.c).map(([k, c]) => { const h = conv(c[2], c[3]); return { name: AR ? c[1] : c[0], az: h[0], alt: h[1] }; });
  const bod = name => {
    const eq = A.Equator(name, time, obs, true, true), h = A.Horizon(time, obs, eq.ra, eq.dec, 'normal');
    return { az: h.azimuth, alt: h.altitude, dist: eq.dist };
  };
  const sun = bod('Sun'); SUNALT = sun.alt;
  const moon = bod('Moon'), ph = A.MoonPhase(time), il = A.Illumination('Moon', time);
  BODIES = [
    { id: 'Sun', name: T.sun, ...sun, mag: -26.7, r: 9, col: '#ffd76a', kind: 'sun' },
    { id: 'Moon', name: T.moon, ...moon, mag: il.mag, r: 9, col: '#f4efe2', kind: 'moon', phase: ph, lit: il.phase_fraction }
  ];
  for (const [id, col] of PLANETS) {
    const b = bod(id), m = A.Illumination(id, time).mag;
    BODIES.push({ id, name: T[id], ...b, mag: m, r: Math.max(2.6, 4.6 - m * 0.55), col, kind: 'planet' });
  }
  ISS = issAt(t);
  if (S.issPass && t > S.issPass.end) S.issPass = undefined;
  if (S.issPass === false && t - (S.passFrom || 0) > 3600e3) S.issPass = undefined;
  if (S.issPass === undefined && S.tle) { S.issPass = null; setTimeout(() => { S.passFrom = now(); S.issPass = nextPass(now()); info(); }, 30); }
  info();
}

/* ---------- ISS (SGP4) ---------- */
let REC = null;
function setOmm(o) { try { REC = SAT.json2satrec(o); S.tle = o; S.issPass = undefined; } catch (e) { REC = null; } }
function issLook(ms) {
  if (!REC) return null;
  const d = new Date(ms), pv = SAT.propagate(REC, d);
  if (!pv || !pv.position) return null;
  const gmst = SAT.gstime(d), o = S.place;
  const la = SAT.ecfToLookAngles({ longitude: o.lon * D2R, latitude: o.lat * D2R, height: 0 }, SAT.eciToEcf(pv.position, gmst));
  const geo = SAT.eciToGeodetic(pv.position, gmst), v = pv.velocity;
  return { az: la.azimuth * R2D, alt: la.elevation * R2D, eci: pv.position, h: geo.height,
           spd: Math.hypot(v.x, v.y, v.z) * 3600 };
}
function sunlit(eci, ms) { // cylindrical Earth shadow
  const s = A.GeoVector('Sun', A.MakeTime(new Date(ms)), true), n = Math.hypot(s.x, s.y, s.z);
  const u = [s.x / n, s.y / n, s.z / n];
  const dot = eci.x * u[0] + eci.y * u[1] + eci.z * u[2];
  if (dot > 0) return true;
  const px = eci.x - dot * u[0], py = eci.y - dot * u[1], pz = eci.z - dot * u[2];
  return Math.hypot(px, py, pz) > 6371;
}
function issAt(ms) { const l = issLook(ms); return l ? { ...l, lit: sunlit(l.eci, ms) } : null; }
function nextPass(from) {
  if (!REC) return null;
  const obs = S.place.obs;
  for (let t = from, end = from + 2 * 864e5; t < end; t += 30e3) {
    const l = issLook(t);
    if (!l || l.alt < 10) continue;
    const sun = A.Horizon(A.MakeTime(new Date(t)), obs, ...(e => [e.ra, e.dec])(A.Equator('Sun', A.MakeTime(new Date(t)), obs, true, true)));
    if (sun.altitude > -6 || !sunlit(l.eci, t)) continue;
    let a = t, b = t, max = l.alt;
    while (true) { const x = issLook(a - 10e3); if (!x || x.alt < 10) break; a -= 10e3; }
    while (true) { const x = issLook(b + 10e3); if (!x || x.alt < 10) break; b += 10e3; max = Math.max(max, x.alt); }
    return { start: a, end: b, max: Math.round(max), az: l.az };
  }
  return false;
}
async function loadTle() { // CelesTrak GP data (OMM JSON); asked at most once every 2 hours per visitor
  let c = null; try { c = JSON.parse(localStorage.getItem('samaa-iss-omm') || 'null'); } catch (e) {}
  if (c && Date.now() - c.t < 2 * 3600e3) { setOmm(c.o); calc(true); if (ISS && ISS.alt > 8) { S.az = ISS.az; S.alt = Math.min(60, Math.max(15, ISS.alt)); } return; }
  try {
    const r = await fetch('https://celestrak.org/NORAD/elements/gp.php?CATNR=25544&FORMAT=json');
    if (!r.ok) throw new Error(r.status);
    const o = (await r.json())[0];
    if (!o || !o.MEAN_MOTION) throw new Error('shape');
    setOmm(o);
    try { localStorage.setItem('samaa-iss-omm', JSON.stringify({ t: Date.now(), o })); } catch (e) {}
  } catch (e) { if (c && Date.now() - c.t < 5 * 864e5) setOmm(c.o); else S.tleFail = true; }
  calc(true);
  if (!S.touched && ISS && ISS.alt > 8) { S.az = ISS.az; S.alt = Math.min(60, Math.max(15, ISS.alt)); }
}

/* ---------- projection (stereographic, like a camera) ---------- */
let CAM = null;
function camera() {
  const f = horVec(S.az, S.alt);
  let r = [Math.cos(S.az * D2R), -Math.sin(S.az * D2R), 0];
  const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  const k = (Math.min(W, H) / 2) / (2 * Math.tan(S.fov * D2R / 4));
  CAM = { f, r, u, k };
}
function proj(az, alt) {
  const p = horVec(az, alt), c = CAM;
  const d = 1 + p[0] * c.f[0] + p[1] * c.f[1] + p[2] * c.f[2];
  if (d < 0.15) return null;
  const x = (p[0] * c.r[0] + p[1] * c.r[1] + p[2] * c.r[2]) / d * 2, y = (p[0] * c.u[0] + p[1] * c.u[1] + p[2] * c.u[2]) / d * 2;
  return [W / 2 + x * c.k, H / 2 - y * c.k];
}
function unproj(px, py) {
  const c = CAM, x = (px - W / 2) / c.k / 2, y = (H / 2 - py) / c.k / 2, q = x * x + y * y;
  const a = 2 / (1 + q), along = a - 1; // stereographic inverse
  const v = [0, 1, 2].map(i => c.f[i] * along + (c.r[i] * x + c.u[i] * y) * a);
  return [(Math.atan2(v[0], v[1]) * R2D + 360) % 360, Math.asin(Math.max(-1, Math.min(1, v[2]))) * R2D];
}

/* ---------- drawing ---------- */
let BOX = [];
function label(t, ax, y, font, col, off) { // off = gap from the object (beside it, on the reading side); null = centred
  cx.font = font; const w = cx.measureText(t).width;
  const x = off == null ? ax - w / 2 : AR ? ax - off - w : ax + off, b = [x - 2, y - 13, x + w + 2, y + 4];
  for (const o of BOX) if (b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1]) return false;
  BOX.push(b); cx.fillStyle = col; cx.textAlign = 'left'; cx.fillText(t, x, y); return true;
}
function skyColors() {
  const s = SUNALT, mix = (a, b, t) => a.map((x, i) => Math.round(x + (b[i] - x) * t));
  const night = [[3, 7, 18], [9, 18, 38]], dusk = [[22, 34, 70], [84, 74, 92]], day = [[44, 104, 178], [128, 176, 222]];
  let top, bot;
  if (s <= -15) [top, bot] = night;
  else if (s <= -4) { const t = (s + 15) / 11; top = mix(night[0], dusk[0], t); bot = mix(night[1], dusk[1], t); }
  else if (s <= 6) { const t = (s + 4) / 10; top = mix(dusk[0], day[0], t); bot = mix(dusk[1], day[1], t); }
  else [top, bot] = day;
  return [top, bot];
}
function starAlpha() { return SUNALT <= -15 ? 1 : SUNALT >= -2 ? 0 : (-2 - SUNALT) / 13; }
function bvColor(bv) {
  if (bv < 0) return '#c9d8ff'; if (bv < 0.4) return '#eef2ff'; if (bv < 0.8) return '#fff6e0';
  if (bv < 1.2) return '#ffe2b8'; return '#ffc79a';
}
function draw() {
  calc(false); camera();
  const [top, bot] = skyColors(), g = cx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, `rgb(${top})`); g.addColorStop(1, `rgb(${bot})`);
  cx.fillStyle = g; cx.fillRect(0, 0, W, H);
  const sa = starAlpha(), lim = 5 - (1 - sa) * 4.2 - Math.max(0, (S.fov - 90) / 60);
  // constellation lines
  if (S.lines && sa > 0.05) {
    cx.strokeStyle = `rgba(224,180,76,${0.32 * sa})`; cx.lineWidth = 1; cx.beginPath();
    for (const k in LN) for (const seg of LN[k]) {
      let prev = null;
      for (const p of seg) { const q = proj(p[0], p[1]); if (q && prev) { cx.moveTo(prev[0], prev[1]); cx.lineTo(q[0], q[1]); } prev = q; }
    }
    cx.stroke();
  }
  // stars
  const zoom = 90 / S.fov;
  for (const s of ST) {
    if (s[2] > lim) continue;
    const q = proj(s[0], s[1]); if (!q) continue;
    const r = Math.max(0.6, (5.6 - s[2]) * 0.55) * Math.min(1.8, Math.sqrt(zoom));
    cx.globalAlpha = Math.min(1, sa * (s[2] < 1.5 ? 1 : 0.55 + (lim - s[2]) * 0.25));
    cx.fillStyle = bvColor(s[3]); cx.beginPath(); cx.arc(q[0], q[1], r, 0, 7); cx.fill();
  }
  cx.globalAlpha = 1;
  S.objs = []; BOX = [];
  // named stars
  if (S.names && sa > 0.2) {
    const lab = [];
    for (const n of NM) {
      if (n.alt < 0) continue; const q = proj(n.az, n.alt); if (!q) continue;
      S.objs.push({ ...n, x: q[0], y: q[1] });
      if (n.mag < 1.6 || zoom > 1.6) lab.push([n, q]);
    }
    S.starLab = lab;
  }
  // bodies
  for (const b of BODIES) {
    const q = proj(b.az, b.alt); if (!q) continue;
    if (b.kind === 'planet' && sa < 0.05 && b.mag > -3) continue;
    S.objs.push({ ...b, x: q[0], y: q[1] });
    if (b.kind === 'moon') drawMoon(q[0], q[1], 10 * Math.min(3, Math.sqrt(zoom)), b);
    else if (b.kind === 'sun') { const r = 11 * Math.min(3, Math.sqrt(zoom)); cx.fillStyle = 'rgba(255,215,106,.18)'; cx.beginPath(); cx.arc(q[0], q[1], r * 2.6, 0, 7); cx.fill(); cx.fillStyle = b.col; cx.beginPath(); cx.arc(q[0], q[1], r, 0, 7); cx.fill(); }
    else { cx.fillStyle = b.col; cx.shadowColor = b.col; cx.shadowBlur = 10; cx.beginPath(); cx.arc(q[0], q[1], b.r, 0, 7); cx.fill(); cx.shadowBlur = 0; }
    const off = b.kind === 'planet' ? 8 : 14;
    label(b.name, q[0], q[1] + 4, '600 13px "Readex Pro", sans-serif', '#f6dc95', off);
  }
  // ISS and its path for the next 10 minutes
  if (ISS) {
    if (ISS.alt > -5) {
      cx.strokeStyle = 'rgba(95,240,207,.55)'; cx.setLineDash([4, 5]); cx.lineWidth = 1.4; cx.beginPath();
      let first = true;
      for (let m = 0; m <= 10; m += 0.25) { const l = issLook(now() + m * 60e3); const q = l && l.alt > -2 && proj(l.az, l.alt); if (!q) { first = true; continue; } first ? cx.moveTo(q[0], q[1]) : cx.lineTo(q[0], q[1]); first = false; }
      cx.stroke(); cx.setLineDash([]);
    }
    const q = proj(ISS.az, ISS.alt);
    if (q && ISS.alt >= 2) {
      S.objs.push({ id: 'ISS', name: T.iss, kind: 'iss', az: ISS.az, alt: ISS.alt, x: q[0], y: q[1] });
      drawIss(q[0], q[1]);
      label('ISS', q[0], q[1] + 4, '600 13px "Readex Pro", sans-serif', '#5ff0cf', 12);
    }
  }
  if (S.names && sa > 0.2 && S.starLab) for (const [n, q] of S.starLab) label(n.name, q[0], q[1] - 5, '400 12px "Readex Pro", sans-serif', `rgba(235,240,250,${0.75 * sa})`, 6);
  if (S.lines && S.names && sa > 0.3) for (const c of CN) {
    if (c.alt < 3) continue; const q = proj(c.az, c.alt); if (!q) continue;
    const t = AR ? c.name : c.name.toUpperCase(); cx.font = `500 ${AR ? 12 : 11}px "Readex Pro", sans-serif`;
    label(t, q[0], q[1], cx.font, `rgba(224,180,76,${0.6 * sa})`, null);
  }
  drawGround();
  if (S.sel) drawSel();
  setTimeout(() => { $('#hint').style.opacity = 0; }, 6000);
requestAnimationFrame(draw);
}
function drawMoon(x, y, r, b) {
  cx.fillStyle = 'rgba(244,239,226,.12)'; cx.beginPath(); cx.arc(x, y, r * 2.2, 0, 7); cx.fill();
  cx.fillStyle = '#353b48'; cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.fill();
  // lit side faces the Sun on screen
  const s = projRaw(BODIES[0].az, BODIES[0].alt), ang = Math.atan2(s[1] - y, s[0] - x);
  const k = Math.cos(b.phase * D2R); // 1 new … -1 full
  cx.save(); cx.translate(x, y); cx.rotate(ang); cx.fillStyle = '#f4efe2'; cx.beginPath();
  cx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2, false);          // the half towards the Sun
  cx.ellipse(0, 0, Math.abs(k) * r, r, 0, Math.PI / 2, -Math.PI / 2, k > 0); // terminator: crescent cuts in, gibbous bulges out
  cx.fill(); cx.restore();
}
function drawIss(x, y) {
  cx.save(); cx.translate(x, y); cx.fillStyle = '#5ff0cf'; cx.shadowColor = '#5ff0cf'; cx.shadowBlur = 8;
  cx.fillRect(-9, -2, 7, 4); cx.fillRect(2, -2, 7, 4); cx.fillRect(-2, -3, 4, 6); cx.restore();
}
function projRaw(az, alt) {
  const p = horVec(az, alt), c = CAM, d = Math.max(1e-6, 1 + p[0] * c.f[0] + p[1] * c.f[1] + p[2] * c.f[2]);
  return [W / 2 + (p[0] * c.r[0] + p[1] * c.r[1] + p[2] * c.r[2]) / d * 2 * c.k, H / 2 - (p[0] * c.u[0] + p[1] * c.u[1] + p[2] * c.u[2]) / d * 2 * c.k];
}
function drawGround() {
  // the horizon is a great circle, so it projects to a circle (a straight line when looking level)
  const g = cx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(20,28,40,.97)'); g.addColorStop(1, 'rgba(8,12,18,.99)');
  cx.fillStyle = g; cx.beginPath();
  const [x1, y1] = projRaw(S.az, 0), [x2, y2] = projRaw(S.az + 90, 0), [x3, y3] = projRaw(S.az - 90, 0);
  const dd = 2 * (x1 * (y2 - y3) + x2 * (y3 - y1) + x3 * (y1 - y2));
  if (Math.abs(S.alt) < 0.4 || Math.abs(dd) < 1e-3) { cx.rect(-10, y1, W + 20, H + 10); cx.fill(); }
  else {
    const s1 = x1 * x1 + y1 * y1, s2 = x2 * x2 + y2 * y2, s3 = x3 * x3 + y3 * y3;
    const ux = (s1 * (y2 - y3) + s2 * (y3 - y1) + s3 * (y1 - y2)) / dd, uy = (s1 * (x3 - x2) + s2 * (x1 - x3) + s3 * (x2 - x1)) / dd;
    const r = Math.hypot(x1 - ux, y1 - uy), [nx, ny] = projRaw(S.az, -89.5);
    const inside = Math.hypot(nx - ux, ny - uy) < r;
    if (!inside) cx.rect(-10, -10, W + 20, H + 20);
    cx.moveTo(ux + r, uy); cx.arc(ux, uy, r, 0, Math.PI * 2, true);
    cx.fill('evenodd');
  }
  cx.strokeStyle = 'rgba(224,180,76,.6)'; cx.lineWidth = 1.2; cx.beginPath();
  let first = true;
  for (let a = 0; a <= 360; a += 2) { const q = proj(a, 0); if (!q) { first = true; continue; } first ? cx.moveTo(q[0], q[1]) : cx.lineTo(q[0], q[1]); first = false; }
  cx.stroke();
  cx.font = '700 15px "Readex Pro", sans-serif'; cx.textAlign = 'center'; cx.fillStyle = '#e0b44c';
  for (let i = 0; i < 8; i++) { const q = proj(i * 45, 0); if (q && q[0] > -20 && q[0] < W + 20 && q[1] > -20 && q[1] < H + 40) cx.fillText(T.dirs[i], q[0], q[1] + 22); }
}
function drawSel() {
  const o = S.objs.find(o => o.id ? o.id === S.sel.id : o.en === S.sel.en); if (!o) return;
  cx.strokeStyle = '#f6dc95'; cx.lineWidth = 1.5; cx.beginPath(); cx.arc(o.x, o.y, 16, 0, 7); cx.stroke();
}

/* ---------- info panel ---------- */
function riseSet(id) {
  const o = S.place.obs, t = A.MakeTime(new Date(now() - 12 * 3600e3));
  const r = A.SearchRiseSet(id, o, +1, t, 1.5), s = A.SearchRiseSet(id, o, -1, t, 1.5);
  const pick = (ev) => { if (!ev) return '—'; let d = ev.date.getTime(); return fmtT(d, S.place.tz); };
  return [pick(r && r.date.getTime() > now() - 12 * 3600e3 ? r : null), pick(s)];
}
function card(o) {
  const tz = S.place.tz, alt = Math.round(o.alt), az = Math.round(o.az);
  let h = `<b>${o.name}</b>`;
  if (o.kind === 'iss') {
    h += `<span class="k">${T.issUp}</span><span>${T.alt} ${alt}° · ${T.az} ${dirName(az, true)}</span>`;
    if (ISS) h += `<span>${T.issHeight} ${Math.round(ISS.h).toLocaleString(LOC)} ${T.issKm} · ${Math.round(ISS.spd).toLocaleString(LOC)} ${T.issSpeed}</span>`;
  } else {
    h += `<span>${o.alt < 0 ? T.below : `${T.alt} ${alt}° · ${T.az} ${dirName(az, true)}`}</span>`;
    if (o.kind === 'moon') h += `<span>${T.phases[Math.round(o.phase / 45) % 8]} · ${Math.round(o.lit * 100)}% ${T.moonLit}</span>`;
    if (o.kind !== 'star') { const [r, s] = riseSet(o.id); h += `<span>${T.rise} ${r} · ${T.set} ${s}</span>`; }
    if (o.kind === 'star' || o.kind === 'planet') h += `<span>${T.mag} ${o.mag.toFixed(1)}</span>`;
  }
  $('#card').innerHTML = h + '<button type="button" id="card-x" aria-label="Close">×</button>';
  $('#card').hidden = false; $('#card-x').onclick = () => { S.sel = null; $('#card').hidden = true; };
}
function info() {
  if (!S.place) return;
  const t = now(), tz = S.place.tz;
  $('#clock').textContent = `${fmtD(t, tz)} · ${fmtT(t, tz)}`;
  $('#now').classList.toggle('on', Math.abs(S.offset) < 60e3 && !S.fast);
  const msg = $('#daymsg');
  if (SUNALT > -2) { msg.hidden = false; $('#daymsg-t').textContent = T.day; $('#tonight').hidden = false; }
  else if (SUNALT > -10) { msg.hidden = false; $('#daymsg-t').textContent = T.twilight; $('#tonight').hidden = true; }
  else msg.hidden = true;
  const iss = $('#iss-t');
  if (!S.tle) iss.textContent = S.tleFail ? T.issFail : T.issLoad;
  else if (ISS && ISS.alt >= 2) iss.innerHTML = `<b>${T.issUp}</b> ${Math.round(ISS.alt)}° ${dirName(ISS.az, true)}`;
  else if (S.issPass) {
    const p = S.issPass, day = new Date(p.start).toLocaleDateString('en-CA', { timeZone: tz }), today = new Date(t).toLocaleDateString('en-CA', { timeZone: tz });
    const tomorrow = new Date(t + 864e5).toLocaleDateString('en-CA', { timeZone: tz });
    const d = day === today ? T.today : day === tomorrow ? T.tomorrow : fmtD(p.start, tz);
    iss.innerHTML = `${T.issNext}: <b>${T.when(d, fmtT(p.start, tz))}</b> · ${T.dur(Math.max(1, Math.round((p.end - p.start) / 60e3)), p.max)}`;
  } else if (S.issPass === false) iss.textContent = T.issNone;
  else iss.textContent = T.issBelow;
  if (S.sel) { const o = (S.sel.kind === 'iss' ? (ISS && { ...S.sel, ...ISS, name: T.iss }) : null) || S.objs.find(x => x.id ? x.id === S.sel.id : x.en === S.sel.en) || BODIES.find(b => b.id === S.sel.id); if (o) card(o); }
}

/* ---------- view choice ---------- */
function pickView() {
  calc(true);
  const up = BODIES.filter(b => b.kind !== 'sun' && b.alt > 12).sort((a, b) => a.mag - b.mag);
  // horizon at about 72% of the height, facing the brightest thing in the sky
  const k = (Math.min(W, H) / 2) / (2 * Math.tan(S.fov * D2R / 4));
  S.alt = Math.max(15, Math.min(55, 2 * Math.atan(0.22 * H / (2 * k)) * R2D));
  S.az = ISS && ISS.alt > 8 ? ISS.az : up.length && SUNALT < -4 ? up[0].az : S.place.lat >= 0 ? 180 : 0;
}

/* ---------- input ---------- */
const ptrs = new Map(); let drag = null, pinch = null, moved = false;
cv.addEventListener('pointerdown', e => {
  cv.setPointerCapture(e.pointerId); $('#hint').style.opacity = 0; S.touched = true; ptrs.set(e.pointerId, [e.clientX, e.clientY]); moved = false;
  if (ptrs.size === 1) drag = { x: e.clientX, y: e.clientY, az: S.az, alt: S.alt };
  if (ptrs.size === 2) { const p = [...ptrs.values()]; pinch = { d: Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]), fov: S.fov }; drag = null; }
});
cv.addEventListener('pointermove', e => {
  if (!ptrs.has(e.pointerId)) return; ptrs.set(e.pointerId, [e.clientX, e.clientY]);
  if (pinch && ptrs.size === 2) { const p = [...ptrs.values()]; const d = Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]); S.fov = Math.max(20, Math.min(130, pinch.fov * pinch.d / d)); moved = true; return; }
  if (!drag || S.phone) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (Math.abs(dx) + Math.abs(dy) > 4) moved = true;
  const deg = S.fov / Math.min(W, H);
  S.az = (drag.az - dx * deg * (AR ? 1 : 1) + 360) % 360; S.alt = Math.max(-30, Math.min(90, drag.alt + dy * deg));
});
const up = e => {
  ptrs.delete(e.pointerId);
  if (ptrs.size < 2) pinch = null;
  if (ptrs.size === 0) { if (!moved) tap(e.clientX, e.clientY); drag = null; }
};
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('wheel', e => { e.preventDefault(); S.fov = Math.max(20, Math.min(130, S.fov * Math.exp(e.deltaY * 0.0012))); }, { passive: false });
function tap(x, y) {
  const r = cv.getBoundingClientRect(); x -= r.left; y -= r.top;
  let best = null, bd = 28;
  for (const o of S.objs) { const d = Math.hypot(o.x - x, o.y - y) - (o.kind === 'star' ? 0 : 6); if (d < bd) { bd = d; best = o; } }
  if (best) { S.sel = { id: best.id, en: best.en, kind: best.kind }; card(best); }
  else { S.sel = null; $('#card').hidden = true; }
}
window.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  const st = S.fov / 18;
  if (e.key === 'ArrowLeft') S.az = (S.az - st + 360) % 360; else if (e.key === 'ArrowRight') S.az = (S.az + st) % 360;
  else if (e.key === 'ArrowUp') S.alt = Math.min(90, S.alt + st); else if (e.key === 'ArrowDown') S.alt = Math.max(-30, S.alt - st);
  else if (e.key === '+' || e.key === '=') S.fov = Math.max(20, S.fov / 1.2); else if (e.key === '-') S.fov = Math.min(130, S.fov * 1.2);
});

/* ---------- phone motion ---------- */
let orientHandler = null;
async function togglePhone() {
  const b = $('#phone');
  if (S.phone) { S.phone = false; window.removeEventListener('deviceorientation', orientHandler); window.removeEventListener('deviceorientationabsolute', orientHandler); b.classList.remove('on'); b.lastChild.textContent = T.phone; return; }
  try { if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) { if (await DeviceOrientationEvent.requestPermission() !== 'granted') return; } } catch (e) { return; }
  let got = false;
  orientHandler = e => {
    let head = e.webkitCompassHeading;
    if (head == null && e.absolute && e.alpha != null) head = (360 - e.alpha) % 360;
    if (head == null || e.beta == null) return;
    got = true;
    // back camera direction for a phone held upright in portrait
    const sc = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
    S.az = (head + sc + 360) % 360; S.alt = Math.max(-30, Math.min(90, e.beta - 90));
  };
  window.addEventListener('deviceorientationabsolute', orientHandler); window.addEventListener('deviceorientation', orientHandler);
  S.phone = true; b.classList.add('on'); b.lastChild.textContent = T.phoneOff;
  setTimeout(() => { if (!got && S.phone) { togglePhone(); flash(T.noSensor); } }, 2500);
}
function flash(t) { const m = $('#msg'); m.textContent = t; m.hidden = false; clearTimeout(flash.h); flash.h = setTimeout(() => m.hidden = true, 4000); }

/* ---------- controls ---------- */
function controls() {
  $('#store').href = STORE;
  $('#now').onclick = () => { S.offset = 0; S.fast = false; $('#fast').classList.remove('on'); calc(true); };
  $('#back').onclick = () => { S.offset -= 3600e3; calc(true); };
  $('#fwd').onclick = () => { S.offset += 3600e3; calc(true); };
  $('#fast').onclick = () => { S.fast = !S.fast; $('#fast').classList.toggle('on', S.fast); };
  $('#lines').onclick = () => { S.lines = !S.lines; $('#lines').classList.toggle('on', S.lines); calc(true); };
  $('#names').onclick = () => { S.names = !S.names; $('#names').classList.toggle('on', S.names); };
  $('#phone').onclick = togglePhone;
  $('#iss').onclick = () => { // look towards the station (now, or where the next pass starts)
    if (ISS && ISS.alt >= 2) { S.az = ISS.az; S.alt = Math.min(60, Math.max(15, ISS.alt)); }
    else if (S.issPass) { S.az = S.issPass.az; S.alt = 20; }
  };
  $('#tonight').onclick = () => {
    const o = S.place.obs, set = A.SearchAltitude('Sun', o, -1, A.MakeTime(new Date(now())), 1.2, -18);
    if (set) { S.offset = set.date.getTime() + 30 * 60e3 - Date.now(); pickView(); calc(true); }
  };
  if (!('ontouchstart' in window) && !navigator.maxTouchPoints) $('#phone').hidden = true;
  // place picker
  const q = $('#city-q'), list = $('#city-list');
  $('#place').onclick = () => { $('#picker').hidden = !$('#picker').hidden; if (!$('#picker').hidden) { q.value = ''; q.focus(); fill(''); } };
  const fill = v => {
    v = v.trim().toLowerCase();
    const L = window.SAMAA_CITIES.filter(c => !v || c[0].toLowerCase().includes(v) || c[1].includes(v)).slice(0, 40);
    list.innerHTML = L.length ? L.map(c => `<li><button type="button" data-c="${c[0]}">${cityName(c)}</button></li>`).join('') : `<li class="none">${T.none}</li>`;
  };
  q.oninput = () => fill(q.value);
  list.onclick = e => { const b = e.target.closest('button'); if (!b) return; const c = window.SAMAA_CITIES.find(c => c[0] === b.dataset.c); $('#picker').hidden = true; setPlace(cityName(c), c[2], c[3], c[4]); };
  $('#here').onclick = () => {
    if (!navigator.geolocation) return flash(T.denied);
    flash(T.locating);
    navigator.geolocation.getCurrentPosition(p => {
      $('#picker').hidden = true; $('#msg').hidden = true;
      const lat = p.coords.latitude, lon = p.coords.longitude;
      setPlace(AR ? 'موقعي' : 'My location', lat, lon, S.tz);
    }, () => flash(T.denied), { enableHighAccuracy: false, timeout: 12000, maximumAge: 600000 });
  };
}

/* ---------- sizing + start ---------- */
function size() {
  DPR = Math.min(2, window.devicePixelRatio || 1);
  W = cv.clientWidth; H = cv.clientHeight;
  cv.width = W * DPR; cv.height = H * DPR; cx.setTransform(DPR, 0, 0, DPR, 0, 0);
  S.fov = W < 600 ? 95 : 100;
}
window.addEventListener('resize', size);
size(); controls();
{ const t = Date.parse(new URLSearchParams(location.search).get('t') || ''); if (t) S.offset = t - Date.now(); } // ?t=2026-12-24T20:00 to preview another time
const c0 = defaultPlace(); setPlace(cityName(c0), c0[2], c0[3], c0[4]);
setInterval(() => { if (S.fast) S.offset += 10 * 60e3 / 30; }, 1000 / 30);
setInterval(info, 1000);
loadTle();
setTimeout(() => { $('#hint').style.opacity = 0; }, 6000);
requestAnimationFrame(draw);
}
