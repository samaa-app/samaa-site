// Samaa site: a quiet twinkling star field with an occasional satellite, and gentle reveal-on-scroll.
(function () {
  var c = document.createElement("canvas"); c.id = "sky"; document.body.prepend(c);
  var g = c.getContext("2d"), W, H, stars = [], sat = null, dpr = Math.min(2, window.devicePixelRatio || 1);
  var light = window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches;
  var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function size() {
    W = innerWidth; H = innerHeight; c.width = W * dpr; c.height = H * dpr; c.style.width = W + "px"; c.style.height = H + "px";
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    stars = []; var n = Math.round(W * H / (light ? 9000 : 4200));
    for (var i = 0; i < n; i++) stars.push({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 1.3 + .3, p: Math.random() * 6.3, s: .4 + Math.random() * 1.2 });
  }
  function frame(t) {
    g.clearRect(0, 0, W, H);
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i], a = .35 + .45 * Math.sin(s.p + t / 1000 * s.s);
      g.fillStyle = light ? "rgba(168,120,28," + (a * .45) + ")" : "rgba(235,242,255," + a + ")";
      g.beginPath(); g.arc(s.x, s.y, s.r, 0, 6.283); g.fill();
    }
    // a satellite crossing now and then
    if (!sat && Math.random() < .004) sat = { x: -20, y: Math.random() * H * .6 + 20, vx: .6 + Math.random() * .5, vy: (Math.random() - .5) * .25 };
    if (sat) {
      sat.x += sat.vx; sat.y += sat.vy;
      g.fillStyle = light ? "rgba(168,120,28,.9)" : "rgba(224,180,76,.95)";
      g.beginPath(); g.arc(sat.x, sat.y, 1.6, 0, 6.283); g.fill();
      if (sat.x > W + 20) sat = null;
    }
    if (!still) requestAnimationFrame(frame);
  }
  addEventListener("resize", size); size(); requestAnimationFrame(frame);
  // reveal on scroll
  var els = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, { threshold: .12 });
    els.forEach(function (e) { io.observe(e); });
  } else els.forEach(function (e) { e.classList.add("in"); });
})();
