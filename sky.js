// Samaa site: live star field (twinkle, slow drift, shooting stars, a passing satellite),
// a top bar that turns solid on scroll, a hero screenshot that straightens as you scroll,
// and gentle reveal-on-scroll.
(function () {
  var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var c = document.createElement("canvas"); c.id = "sky"; document.body.prepend(c);
  var g = c.getContext("2d"), W, H, dpr = Math.min(2, window.devicePixelRatio || 1);
  var stars = [], shoot = [], sat = [], t0 = performance.now();

  // the sky follows the visitor's own clock: night, dawn, day, sunset, then night again.
  // Try any hour with ?hour=6.5 in the address.
  var bg = document.createElement("div"); bg.id = "skybg"; document.body.prepend(bg);
  var KEYS = [ // hour, top, middle, horizon, star visibility
    [0,    "#040a15", "#0a1a31", "#0d2140", 1],
    [4.6,  "#040a15", "#0a1a31", "#0d2140", 1],
    [5.5,  "#16204a", "#43306a", "#b4606a", .55],
    [6.5,  "#1f4383", "#4d67a6", "#c98b6c", .15],
    [8,    "#0b3d73", "#185a96", "#2f7fb5", .04],
    [16,   "#0b3d73", "#185a96", "#2f7fb5", .04],
    [17.4, "#1a3a76", "#464a8a", "#bd7552", .1],
    [18.4, "#1b1f4a", "#432b66", "#a44c6c", .45],
    [19.5, "#0b1430", "#22264f", "#4a3566", .8],
    [20.6, "#040a15", "#0a1a31", "#0d2140", 1],
    [24,   "#040a15", "#0a1a31", "#0d2140", 1]];
  var starVis = 1, forced = parseFloat((location.search.match(/[?&]hour=([\d.]+)/) || [])[1]);
  function hx(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  function mix(a, b, f) { a = hx(a); b = hx(b); return "rgb(" + a.map(function (v, i) { return Math.round(v + (b[i] - v) * f); }).join(",") + ")"; }
  function paint() {
    var d = new Date(), h = isNaN(forced) ? d.getHours() + d.getMinutes() / 60 : forced % 24, i = 0;
    while (KEYS[i + 1][0] <= h && i < KEYS.length - 2) i++;
    var A = KEYS[i], B = KEYS[i + 1], f = (h - A[0]) / (B[0] - A[0]); f = f * f * (3 - 2 * f);
    var r = document.documentElement.style;
    r.setProperty("--s1", mix(A[1], B[1], f)); r.setProperty("--s2", mix(A[2], B[2], f)); r.setProperty("--s3", mix(A[3], B[3], f));
    starVis = A[4] + (B[4] - A[4]) * f;
  }
  paint(); setInterval(paint, 60000);

  function size() {
    W = innerWidth; H = innerHeight; c.width = W * dpr; c.height = H * dpr;
    c.style.width = W + "px"; c.style.height = H + "px"; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    stars = []; var n = Math.round(W * H / 3600);
    for (var i = 0; i < n; i++) {
      var warm = Math.random() < .12;
      stars.push({ x: Math.random() * W, y: Math.random() * H, r: Math.pow(Math.random(), 2.2) * 1.6 + .25,
        p: Math.random() * 6.3, s: .3 + Math.random() * 1.3, c: warm ? "255,226,170" : "232,240,255" });
    }
  }

  function frame(now) {
    var t = (now - t0) / 1000;
    g.clearRect(0, 0, W, H);
    var drift = (t * 2.2) % W, py = scrollY * .04;
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i], a = (.3 + .5 * (0.5 + 0.5 * Math.sin(s.p + t * s.s))) * starVis;
      var x = (s.x + drift * (s.r / 1.8)) % W, y = (s.y - py * s.r + H) % H;
      g.fillStyle = "rgba(" + s.c + "," + a + ")";
      g.beginPath(); g.arc(x, y, s.r, 0, 6.283); g.fill();
      if (s.r > 1.45) { g.fillStyle = "rgba(" + s.c + "," + a * .12 + ")"; g.beginPath(); g.arc(x, y, s.r * 4, 0, 6.283); g.fill(); }
    }
    // shooting stars now and then (up to 3 at once)
    if (shoot.length < 3 && starVis > .4 && Math.random() < .009) shoot.push({ x: Math.random() * W * .8 + W * .1, y: Math.random() * H * .45, vx: -(6 + Math.random() * 4) * (Math.random() < .3 ? -1 : 1), vy: 3 + Math.random() * 2, life: 0, len: 10 + Math.random() * 8 });
    for (var i = shoot.length - 1; i >= 0; i--) {
      var m = shoot[i]; m.life++; m.x += m.vx; m.y += m.vy;
      var gr = g.createLinearGradient(m.x, m.y, m.x - m.vx * m.len, m.y - m.vy * m.len);
      var al = Math.max(0, 1 - m.life / 55);
      gr.addColorStop(0, "rgba(255,240,200," + al + ")"); gr.addColorStop(1, "rgba(255,240,200,0)");
      g.strokeStyle = gr; g.lineWidth = 1.6; g.beginPath(); g.moveTo(m.x, m.y); g.lineTo(m.x - m.vx * m.len, m.y - m.vy * m.len); g.stroke();
      if (m.life > 55) shoot.splice(i, 1);
    }
    // satellites crossing slowly (up to 3, both directions)
    if (sat.length < 3 && Math.random() < .005) { var dir = Math.random() < .5 ? -1 : 1; sat.push({ x: dir < 0 ? W + 20 : -20, y: Math.random() * H * .55 + 30, vx: dir * (.45 + Math.random() * .5), vy: (Math.random() - .5) * .2, ph: Math.random() * 6 }); }
    for (var j = sat.length - 1; j >= 0; j--) {
      var o = sat[j]; o.x += o.vx; o.y += o.vy;
      var blink = (Math.sin(t * 6 + o.ph) > .6) ? 1 : .55;
      g.fillStyle = "rgba(224,180,76," + blink * Math.max(.25, starVis) + ")"; g.beginPath(); g.arc(o.x, o.y, 1.7, 0, 6.283); g.fill();
      if (o.x < -30 || o.x > W + 30) sat.splice(j, 1);
    }
    if (!still) requestAnimationFrame(frame);
  }
  addEventListener("resize", size); size(); requestAnimationFrame(frame);


  // the living logo: the satellite runs once round its orbit, then rests at home and sends a beam and a ring of light
  // (same orbit and timing as the broadcast logo in the app; artwork space 840 x 924)
  var LG = { cx: 418.29, cy: 273.6, ra: 245.92 / 2, rb: 640.79 / 2, th: 63.085 * Math.PI / 180, home: 4.366, period: 10, lap: 5.5 };
  function lpt(t) { return [LG.cx + LG.ra * Math.cos(t) * Math.cos(LG.th) - LG.rb * Math.sin(t) * Math.sin(LG.th),
                            LG.cy + LG.ra * Math.cos(t) * Math.sin(LG.th) + LG.rb * Math.sin(t) * Math.cos(LG.th)]; }
  document.querySelectorAll(".logo-live").forEach(function (box) {
    var cv = box.querySelector("canvas"), x = cv.getContext("2d"), t0 = performance.now() - 4000;
    function fit() { var r = box.getBoundingClientRect(); cv.width = r.width * dpr; cv.height = r.height * dpr; }
    function circle(px, py, r) { x.beginPath(); x.arc(px, py, r, 0, 6.283); }
    function draw(now) {
      var k = cv.width / 840, ph = ((now - t0) / 1000) % LG.period, moving = ph < LG.lap;
      var e = Math.min(1, ph / LG.lap); e = e * e * (3 - 2 * e);
      var t = still ? LG.home : LG.home - 2 * Math.PI * e, p = lpt(t), px = p[0] * k, py = p[1] * k;
      x.clearRect(0, 0, cv.width, cv.height);
      if (moving && !still) for (var i = 1; i <= 14; i++) {
        var q = lpt(t + i * 0.045); circle(q[0] * k, q[1] * k, (11 - i * 0.6) * k);
        x.fillStyle = "rgba(246,220,149," + (0.4 * (1 - i / 15)) + ")"; x.fill();
      }
      if (!moving && !still) {
        var f = (ph - LG.lap) / (LG.period - LG.lap), dx = px - LG.cx * k, dy = py - LG.cy * k, l = Math.max(1, Math.hypot(dx, dy));
        dx /= l; dy /= l;
        var beam = Math.min(1, f * 4), fade = Math.max(0, 1 - f * 1.6), ex = px + dx * 150 * k * beam, ey = py + dy * 150 * k * beam;
        var g2 = x.createLinearGradient(px, py, ex, ey); g2.addColorStop(0, "rgba(246,220,149," + 0.9 * fade + ")"); g2.addColorStop(1, "rgba(246,220,149,0)");
        x.strokeStyle = g2; x.lineWidth = 9 * k; x.lineCap = "round"; x.beginPath(); x.moveTo(px, py); x.lineTo(ex, ey); x.stroke();
        circle(px, py, (46 + 90 * f) * k); x.strokeStyle = "rgba(224,180,76," + 0.6 * fade + ")"; x.lineWidth = 4 * k; x.stroke();
      }
      var hr = 70 * k, hg = x.createRadialGradient(px, py, 0, px, py, hr);
      hg.addColorStop(0, "rgba(246,220,149,.5)"); hg.addColorStop(1, "rgba(246,220,149,0)");
      x.fillStyle = hg; circle(px, py, hr); x.fill();
      x.fillStyle = "rgba(224,180,76,.55)"; circle(px, py, 46 * k); x.fill();
      x.fillStyle = "#fff4d6"; circle(px, py, 17 * k); x.fill();
      if (!still) requestAnimationFrame(draw);
    }
    addEventListener("resize", fit); fit(); requestAnimationFrame(draw);
  });

  // top bar and hero tilt
  var top = document.querySelector(".top"), stage = document.querySelector(".stage .win");
  function onScroll() {
    if (top && !top.dataset.fixed) top.classList.toggle("solid", scrollY > 40 || top.classList.contains("keep"));
    if (stage && !still) {
      var r = stage.getBoundingClientRect(), k = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight * .9)));
      stage.style.setProperty("--tilt", (22 * (1 - k)).toFixed(2) + "deg");
      stage.style.setProperty("--sc", (.92 + .08 * k).toFixed(3));
    }
  }
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  // language choice: remember it, and send Arabic-language browsers to /ar/ on their first visit
  try {
    document.querySelectorAll("a.lang").forEach(function (a) { a.addEventListener("click", function () { localStorage.setItem("samaa-lang", a.dataset.lang); }); });
    var saved = localStorage.getItem("samaa-lang"), here = document.documentElement.lang;
    if (!saved && here === "en" && location.pathname === "/" && /^ar\b/i.test(navigator.language || "")) location.replace("/ar/");
  } catch (e) {}

  // reveal on scroll
  var els = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !still) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: .14, rootMargin: "0px 0px -6% 0px" });
    els.forEach(function (e) { io.observe(e); });
  } else els.forEach(function (e) { e.classList.add("in"); });
})();
