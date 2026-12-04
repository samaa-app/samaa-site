// Samaa site: live star field (twinkle, slow drift, shooting stars, a passing satellite),
// a top bar that turns solid on scroll, a hero screenshot that straightens as you scroll,
// and gentle reveal-on-scroll.
(function () {
  var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var c = document.createElement("canvas"); c.id = "sky"; document.body.prepend(c);
  var g = c.getContext("2d"), W, H, dpr = Math.min(2, window.devicePixelRatio || 1);
  var stars = [], shoot = null, sat = null, t0 = performance.now();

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
      var s = stars[i], a = .3 + .5 * (0.5 + 0.5 * Math.sin(s.p + t * s.s));
      var x = (s.x + drift * (s.r / 1.8)) % W, y = (s.y - py * s.r + H) % H;
      g.fillStyle = "rgba(" + s.c + "," + a + ")";
      g.beginPath(); g.arc(x, y, s.r, 0, 6.283); g.fill();
      if (s.r > 1.45) { g.fillStyle = "rgba(" + s.c + "," + a * .12 + ")"; g.beginPath(); g.arc(x, y, s.r * 4, 0, 6.283); g.fill(); }
    }
    // shooting star now and then
    if (!shoot && Math.random() < .0035) shoot = { x: Math.random() * W * .8 + W * .1, y: Math.random() * H * .4, vx: -(6 + Math.random() * 4), vy: 3 + Math.random() * 2, life: 0 };
    if (shoot) {
      shoot.life++; shoot.x += shoot.vx; shoot.y += shoot.vy;
      var gr = g.createLinearGradient(shoot.x, shoot.y, shoot.x - shoot.vx * 14, shoot.y - shoot.vy * 14);
      var al = Math.max(0, 1 - shoot.life / 55);
      gr.addColorStop(0, "rgba(255,240,200," + al + ")"); gr.addColorStop(1, "rgba(255,240,200,0)");
      g.strokeStyle = gr; g.lineWidth = 1.6; g.beginPath(); g.moveTo(shoot.x, shoot.y); g.lineTo(shoot.x - shoot.vx * 14, shoot.y - shoot.vy * 14); g.stroke();
      if (shoot.life > 55) shoot = null;
    }
    // a satellite crossing slowly
    if (!sat && Math.random() < .003) sat = { x: W + 20, y: Math.random() * H * .5 + 30, vx: -(.5 + Math.random() * .4), vy: (Math.random() - .5) * .18 };
    if (sat) {
      sat.x += sat.vx; sat.y += sat.vy;
      var blink = (Math.sin(t * 6) > .6) ? 1 : .55;
      g.fillStyle = "rgba(224,180,76," + blink + ")"; g.beginPath(); g.arc(sat.x, sat.y, 1.7, 0, 6.283); g.fill();
      if (sat.x < -20) sat = null;
    }
    if (!still) requestAnimationFrame(frame);
  }
  addEventListener("resize", size); size(); requestAnimationFrame(frame);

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
