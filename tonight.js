/* Samaa — "Tonight" page: sky events for any place on Earth, worked out in the visitor's browser.
   Needs Astronomy Engine (window.Astronomy) and window.SAMAA_CITIES. */
{
const A = window.Astronomy;
const AR = document.documentElement.lang === 'ar';
const LOC = AR ? 'ar-EG-u-nu-latn' : 'en-GB';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const H = 3600e3, D = 24 * H;

const T = AR ? {
  here: 'موقعي', locating: 'جارٍ تحديد موقعك…', denied: 'لم يُسمح بالوصول إلى الموقع. ابحث عن مدينتك بالاسم.',
  none: 'لم نجد مدينة بهذا الاسم.', night: 'ليلة', tonight: 'الليلة', up: 'قادم في السماء',
  sunset: 'الغروب', dark: 'السماء مظلمة من', sunrise: 'الشروق', moon: 'القمر', lit: 'مضاء',
  moonrise: 'يشرق', moonset: 'يغرب', planets: 'الكواكب الظاهرة الليلة', noPlanets: 'لا كواكب لامعة فوق الأفق في الليل.',
  best: (t, alt, dir) => `أفضل وقت ${t} — على ارتفاع ${alt}° جهة ${dir}`, mag: 'القدر',
  today: 'اليوم', tomorrow: 'غدًا', inDays: n => n === 2 ? 'بعد يومين' : n <= 10 ? `بعد ${n} أيام` : `بعد ${n} يومًا`,
  shower: n => `ذروة شهب ${n}`, showerP: (r, t) => `حتى ≈${r} ${r <= 10 ? 'شهب' : 'شهابًا'} في الساعة من مكانك، وأفضل وقت ${t}. ابتعد عن أضواء المدينة.`,
  moonBright: ' ضوء القمر سيكون قويًا تلك الليلة.',
  super: 'القمر العملاق', superP: km => `بدر قريب من الأرض (${km} ألف كم) — أكبر وألمع قليلًا من المعتاد.`,
  full: 'البدر', fullP: 'القمر بدر كامل.',
  near: p => `القمر قرب ${p}`, nearP: (d, t) => `${d}° من القمر — انظر الساعة ${t}.`,
  lunar: { total: 'خسوف كلي للقمر', partial: 'خسوف جزئي للقمر', penumbral: 'خسوف شبه ظل للقمر' },
  lunarP: t => `يُرى من مكانك، وذروته الساعة ${t}.`,
  solar: { total: 'كسوف كلي للشمس', annular: 'كسوف حلقي للشمس', partial: 'كسوف جزئي للشمس' },
  solarP: (p, t) => `يغطي القمر ${p}% من الشمس عندك، والذروة الساعة ${t}. لا تنظر إلى الشمس دون نظارة كسوف.`,
  timesIn: c => `كل الأوقات بتوقيت ${c}.`, noDark: 'الشمس لا تغيب بما يكفي لتظلم السماء الليلة هنا.',
  phases: ['محاق', 'هلال متزايد', 'تربيع أول', 'أحدب متزايد', 'بدر', 'أحدب متناقص', 'تربيع أخير', 'هلال متناقص'],
  dirs: ['الشمال', 'الشمال الشرقي', 'الشرق', 'الجنوب الشرقي', 'الجنوب', 'الجنوب الغربي', 'الغرب', 'الشمال الغربي'],
  P: { Mercury: 'عطارد', Venus: 'الزهرة', Mars: 'المريخ', Jupiter: 'المشتري', Saturn: 'زحل' },
} : {
  here: 'My location', locating: 'Finding where you are…', denied: 'Location was not allowed. Search for your city by name.',
  none: 'No city found with that name.', night: 'Night of', tonight: 'Tonight', up: 'Coming up in the sky',
  sunset: 'Sunset', dark: 'Dark sky from', sunrise: 'Sunrise', moon: 'Moon', lit: 'lit',
  moonrise: 'rises', moonset: 'sets', planets: 'Planets you can see tonight', noPlanets: 'No bright planet is above the horizon after dark.',
  best: (t, alt, dir) => `best at ${t} — ${alt}° high in the ${dir}`, mag: 'mag',
  today: 'today', tomorrow: 'tomorrow', inDays: n => `in ${n} days`,
  shower: n => `${n} peak`, showerP: (r, t) => `Up to ≈${r} meteors an hour where you are, best at ${t}. Get away from city lights.`,
  moonBright: ' The Moon will be bright that night.',
  super: 'Supermoon', superP: km => `Full Moon close to Earth (${km} thousand km) — a little bigger and brighter than usual.`,
  full: 'Full Moon', fullP: 'The Moon is full.',
  near: p => `Moon near ${p}`, nearP: (d, t) => `${d}° from the Moon — look at ${t}.`,
  lunar: { total: 'Total lunar eclipse', partial: 'Partial lunar eclipse', penumbral: 'Penumbral lunar eclipse' },
  lunarP: t => `Visible from where you are; greatest at ${t}.`,
  solar: { total: 'Total solar eclipse', annular: 'Annular solar eclipse', partial: 'Partial solar eclipse' },
  solarP: (p, t) => `The Moon covers ${p}% of the Sun where you are; greatest at ${t}. Never look at the Sun without eclipse glasses.`,
  timesIn: c => `All times are local to ${c}.`, noDark: 'The Sun does not set far enough for a dark sky here tonight.',
  phases: ['New Moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full Moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'],
  dirs: ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'],
  P: { Mercury: 'Mercury', Venus: 'Venus', Mars: 'Mars', Jupiter: 'Jupiter', Saturn: 'Saturn' },
};

// major annual showers: peak solar longitude, ZHR, radiant RA/Dec (degrees)
const SHOWERS = [
  ['Quadrantids', 'التربيعيات', 283.15, 80, 230, 49], ['Lyrids', 'القيثاريات', 32.32, 18, 271, 34],
  ['Eta Aquariids', 'إيتا الدلويات', 45.5, 50, 338, -1], ['Perseids', 'البرشاويات', 140.0, 100, 48, 58],
  ['Orionids', 'الجباريات', 208.0, 20, 95, 16], ['Leonids', 'الأسديات', 235.27, 15, 152, 22],
  ['Geminids', 'التوأميات', 262.2, 150, 112, 33], ['Ursids', 'الدبيات', 270.7, 10, 217, 76],
];
const PLANETS = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];

let place = null, ob = null;

// ---------- time in the chosen place ----------
const fmt = (d, o) => new Intl.DateTimeFormat(LOC, { timeZone: place.tz, ...o }).format(d);
const tm = d => fmt(d, { hour: '2-digit', minute: '2-digit', hour12: false });
const dayName = d => fmt(d, { weekday: 'long', day: 'numeric', month: 'long' });
const key = d => new Intl.DateTimeFormat('en-CA', { timeZone: place.tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
const daysFrom = (a, b) => Math.round((Date.parse(key(b)) - Date.parse(key(a))) / D);
const when = n => n <= 0 ? T.today : n === 1 ? T.tomorrow : T.inDays(n);
const dir = az => T.dirs[Math.round(az / 45) % 8];

// ---------- astronomy helpers ----------
const altOf = (body, d) => { const e = A.Equator(body, d, ob, true, true); return A.Horizon(d, ob, e.ra, e.dec, 'normal'); };
const altRaDec = (d, raDeg, dec) => A.Horizon(d, ob, raDeg / 15, dec, 'normal').altitude;
const sunAlt = d => altOf('Sun', d).altitude;
const topoSep = (a, b) => { const r = Math.PI / 180; return Math.acos(Math.min(1, Math.sin(a.altitude * r) * Math.sin(b.altitude * r) + Math.cos(a.altitude * r) * Math.cos(b.altitude * r) * Math.cos((a.azimuth - b.azimuth) * r))) / r; };
const t2d = t => t ? t.date : null;
// the night that starts after `from` with the Sun below `deg`
function nightAfter(from, deg) {
  const a = t2d(A.SearchAltitude('Sun', ob, -1, from, 1.5, deg));
  if (!a) return null;
  const b = t2d(A.SearchAltitude('Sun', ob, +1, a, 1, deg));
  return b ? [a, b] : null;
}
function samples(n, step) { const out = []; if (!n) return out; for (let t = +n[0]; t <= +n[1]; t += step) out.push(new Date(t)); return out; }

// ---------- tonight ----------
function tonight(now) {
  const start = new Date(+now - 14 * H);
  const set = t2d(A.SearchRiseSet('Sun', ob, -1, start, 1.2));
  const rise = set ? t2d(A.SearchRiseSet('Sun', ob, +1, set, 1.2)) : null;
  const astro = nightAfter(start, -18), civ = nightAfter(start, -6);
  const ph = A.MoonPhase(now), ill = A.Illumination('Moon', now).phase_fraction;
  const mRise = t2d(A.SearchRiseSet('Moon', ob, +1, set || start, 1)), mSet = t2d(A.SearchRiseSet('Moon', ob, -1, set || start, 1));
  const planets = [];
  for (const p of PLANETS) {
    let best = null;
    for (const d of samples(civ, 10 * 60e3)) { const h = altOf(p, d); if (!best || h.altitude > best.alt) best = { d, alt: h.altitude, az: h.azimuth }; }
    if (best && best.alt >= 8) planets.push({ p, ...best, mag: A.Illumination(p, best.d).mag });
  }
  return { set, rise, astro, civ, ph, ill, mRise, mSet, planets, ref: set || now };
}

// ---------- coming up ----------
function showerEvents(now, until) {
  const out = [];
  for (const [en, ar, lon, zhr, ra, dec] of SHOWERS) {
    const pk = t2d(A.SearchSunLongitude(lon, now, 370));
    if (!pk || pk > until) continue;
    let best = null;  // the dark hour that best mixes a high radiant with nearness to the peak
    for (const n of [nightAfter(new Date(+pk - 30 * H), -12), nightAfter(new Date(+pk - 6 * H), -12)])
      for (const d of samples(n, 10 * 60e3)) { const a = altRaDec(d, ra, dec), s = Math.sin(Math.max(a, 0) * Math.PI / 180) * Math.exp(-(((d - pk) / (12 * H)) ** 2)); if (!best || s > best.s) best = { d, alt: a, s }; }
    if (!best || best.alt < 10) continue;
    const rate = Math.round(zhr * Math.sin(best.alt * Math.PI / 180));
    const moonUp = altOf('Moon', best.d).altitude > 5 && A.Illumination('Moon', best.d).phase_fraction > 0.5;
    out.push({ d: best.d, ic: 'met', t: T.shower(AR ? ar : en), p: T.showerP(rate, tm(best.d)) + (moonUp ? T.moonBright : '') });
  }
  return out;
}
function moonEvents(now, until) {
  const out = [];
  let t = A.SearchMoonPhase(180, now, 40);
  while (t && t.date < until) {
    const km = A.GeoMoon(t).Length() * 149597870.7;
    out.push(km < 360000
      ? { d: t.date, ic: 'moon', t: T.super, p: T.superP(Math.round(km / 1000)) }
      : { d: t.date, ic: 'moon', t: T.full, p: T.fullP });
    t = A.SearchMoonPhase(180, new Date(+t.date + 5 * D), 40);
  }
  return out;
}
function conjunctions(now, until) {
  const out = [];
  for (const p of PLANETS) {
    const sep = d => A.AngleBetween(A.GeoVector('Moon', d, true), A.GeoVector(p, d, true));
    let prev = sep(now), cur = sep(new Date(+now + 2 * H));
    for (let t = +now + 4 * H; t < +until; t += 2 * H) {
      const next = sep(new Date(t));
      if (cur < prev && cur <= next && cur < 4.5) {
        const tm0 = new Date(t - 2 * H), n = nightAfter(new Date(+tm0 - 14 * H), -6);
        let best = null;
        for (const d of samples(n, 15 * 60e3)) {
          const m = altOf('Moon', d), q = altOf(p, d);
          if (Math.min(m.altitude, q.altitude) > 5) { const s = topoSep(m, q); if (!best || s < best.s) best = { d, s }; }
        }
        if (best && best.s < 5) out.push({ d: best.d, ic: 'pair', t: T.near(T.P[p]), p: T.nearP(best.s.toFixed(1), tm(best.d)) });
      }
      prev = cur; cur = next;
    }
  }
  return out;
}
function eclipses(now, until) {
  const out = [];
  let e = A.SearchLunarEclipse(now);
  while (e && e.peak.date < until) {
    if (altOf('Moon', e.peak.date).altitude > 0) out.push({ d: e.peak.date, ic: 'moon', t: T.lunar[e.kind], p: T.lunarP(tm(e.peak.date)) });
    e = A.NextLunarEclipse(e.peak);
  }
  let s = A.SearchLocalSolarEclipse(now, ob);
  while (s && s.peak.time.date < until) {
    if (s.peak.altitude > 0) out.push({ d: s.peak.time.date, ic: 'sun', t: T.solar[s.kind], p: T.solarP(Math.round(s.obscuration * 100), tm(s.peak.time.date)) });
    s = A.NextLocalSolarEclipse(s.peak.time, ob);
  }
  return out;
}

// ---------- drawing ----------
const ICON = {
  met: '<svg viewBox="0 0 24 24"><path d="M12 2l1.8 7.2L21 11l-7.2 1.8L12 20l-1.8-7.2L3 11l7.2-1.8z" fill="#f2a46b"/></svg>',
  moon: '<svg viewBox="0 0 24 24"><path d="M15 3a9 9 0 1 0 6 15.5A8 8 0 0 1 15 3z" fill="#c9c6f2"/></svg>',
  pair: '<svg viewBox="0 0 24 24"><circle cx="7" cy="12" r="5" fill="#c9a6ff"/><circle cx="17.5" cy="12" r="3.6" fill="#c9a6ff"/></svg>',
  sun: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="#f6c453"/><circle cx="15" cy="10" r="7" fill="#0b1630"/></svg>',
};
function phaseName(ph) { return T.phases[Math.round(ph / 45) % 8]; }

function render() {
  const out = $('#tn-out');
  if (!place) { out.hidden = true; return; }
  out.hidden = false;
  const now = new Date();
  ob = new A.Observer(place.lat, place.lon, 0);
  const n = tonight(now);
  const until = new Date(+now + 62 * D);
  const evs = [...showerEvents(now, until), ...moonEvents(now, until), ...conjunctions(now, until), ...eclipses(now, new Date(+now + 370 * D))]
    .filter(e => e.d > now - 3 * H).sort((a, b) => a.d - b.d).slice(0, 12);

  const row = (k, v) => v ? `<div><span>${k}</span><b>${v}</b></div>` : '';
  $('#tn-night').innerHTML = `
    <h2>${T.night} ${esc(dayName(n.ref))}</h2>
    <p class="tn-place">${esc(place.name)}</p>
    <div class="tn-facts">
      ${row(T.sunset, n.set && tm(n.set))}
      ${n.astro ? row(T.dark, tm(n.astro[0])) : ''}
      ${row(T.sunrise, n.rise && tm(n.rise))}
    </div>
    ${n.astro ? '' : `<p class="tn-note">${T.noDark}</p>`}
    <div class="tn-moon">${ICON.moon}<div><b>${T.moon}: ${phaseName(n.ph)}</b><span>${Math.round(n.ill * 100)}% ${T.lit}${n.mRise ? ` · ${T.moonrise} ${tm(n.mRise)}` : ''}${n.mSet ? ` · ${T.moonset} ${tm(n.mSet)}` : ''}</span></div></div>
    <h3>${T.planets}</h3>
    ${n.planets.length ? `<ul class="tn-pl">${n.planets.map(q => `<li><i class="pl-${q.p}"></i><b>${T.P[q.p]}</b><span>${T.best(tm(q.d), Math.round(q.alt), dir(q.az))} · ${T.mag} ${q.mag.toFixed(1)}</span></li>`).join('')}</ul>` : `<p class="tn-note">${T.noPlanets}</p>`}`;

  $('#tn-events').innerHTML = `<h2>${T.up}</h2><ul class="tn-ev">${evs.map(e => `
    <li>${ICON[e.ic]}<div><div class="tn-h"><b>${esc(e.t)}</b><em>${when(daysFrom(now, e.d))}</em></div>
    <time>${esc(dayName(e.d))} · ${tm(e.d)}</time><p>${esc(e.p)}</p></div></li>`).join('')}</ul>
    <p class="tn-note">${esc(T.timesIn(place.name))}</p>`;
}

// ---------- choosing a place ----------
const norm = s => s.toLowerCase().normalize('NFKD').replace(/[ً-ٰٟ]/g, '').replace(/[إأآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[̀-ͯ]/g, '').trim();
function setPlace(p, save = true) {
  place = p;
  $('#tn-q').value = p.name;
  $('#tn-list').hidden = true;
  if (save) { try { localStorage.setItem('samaa.place', JSON.stringify(p)); } catch (e) {} }
  try { history.replaceState(null, '', '#' + encodeURIComponent(p.id || 'here')); } catch (e) {}
  requestAnimationFrame(() => setTimeout(render, 0));
}
const cityName = c => AR ? c[1] : c[0];
const fromCity = c => ({ id: c[0].toLowerCase().replace(/[^a-z]+/g, '-'), name: cityName(c), lat: c[2], lon: c[3], tz: c[4] });

let seq = 0;
function suggest() {
  const q = norm($('#tn-q').value), list = $('#tn-list');
  if (q.length < 2) { list.hidden = true; return; }
  const local = window.SAMAA_CITIES.filter(c => norm(c[0]).startsWith(q) || norm(c[1]).startsWith(q) || (q.length > 3 && (norm(c[0]).includes(q) || norm(c[1]).includes(q)))).slice(0, 8).map(fromCity);
  draw(local);
  const my = ++seq;
  clearTimeout(suggest.t);
  suggest.t = setTimeout(async () => {
    try {
      const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?count=8&language=${AR ? 'ar' : 'en'}&name=${encodeURIComponent($('#tn-q').value.trim())}`);
      const j = await r.json(); if (my !== seq) return;
      const more = (j.results || []).filter(x => x.timezone).map(x => ({ id: 'g' + x.id, name: [x.name, x.admin1, x.country].filter(Boolean).join(AR ? '، ' : ', '), lat: x.latitude, lon: x.longitude, tz: x.timezone }));
      const seen = new Set(local.map(p => Math.round(p.lat * 10) + ',' + Math.round(p.lon * 10)));
      draw([...local, ...more.filter(p => !seen.has(Math.round(p.lat * 10) + ',' + Math.round(p.lon * 10)))].slice(0, 10));
    } catch (e) { /* offline or blocked: the built-in list is enough */ }
  }, 350);
  function draw(items) {
    suggest.items = items;
    list.innerHTML = items.length ? items.map((p, i) => `<li><button type="button" data-i="${i}">${esc(p.name)}</button></li>`).join('') : `<li class="tn-none">${T.none}</li>`;
    list.hidden = false;
  }
}

function locate() {
  const msg = $('#tn-msg');
  if (!navigator.geolocation) { msg.textContent = T.denied; return; }
  msg.textContent = T.locating;
  navigator.geolocation.getCurrentPosition(pos => {
    msg.textContent = '';
    setPlace({ id: 'here', name: T.here, lat: +pos.coords.latitude.toFixed(2), lon: +pos.coords.longitude.toFixed(2), tz: Intl.DateTimeFormat().resolvedOptions().timeZone }, false);
  }, () => { msg.textContent = T.denied; }, { timeout: 15000, maximumAge: 600000 });
}

$('#tn-q').addEventListener('input', suggest);
$('#tn-q').addEventListener('focus', e => e.target.select());
$('#tn-list').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setPlace(suggest.items[+b.dataset.i]); });
$('#tn-here').addEventListener('click', locate);
document.querySelectorAll('[data-city]').forEach(b => b.addEventListener('click', () => {
  const c = window.SAMAA_CITIES.find(c => c[0] === b.dataset.city); if (c) setPlace(fromCity(c));
}));
document.addEventListener('click', e => { if (!e.target.closest('.tn-search')) $('#tn-list').hidden = true; });

// first view: the place in the link, the last place used, or Greenwich
{
  const h = decodeURIComponent(location.hash.slice(1));
  const c = h && window.SAMAA_CITIES.find(c => fromCity(c).id === h);
  let saved = null; try { saved = JSON.parse(localStorage.getItem('samaa.place')); } catch (e) {}
  const pre = window.SAMAA_PRESET && window.SAMAA_CITIES.find(c => c[0] === window.SAMAA_PRESET);
  if (pre) setPlace(fromCity(pre), false);
  else if (c) setPlace(fromCity(c), false);
  else if (saved && saved.tz) setPlace(saved, false);
  else setPlace(fromCity(window.SAMAA_CITIES.find(c => c[0] === 'London')), false);
}
}
