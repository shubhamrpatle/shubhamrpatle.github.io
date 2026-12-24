(function () {
  var root = document.documentElement;
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  // ---- Theme toggle (remembers the choice; defaults to the system setting) ----
  function current() {
    var t = root.getAttribute("data-theme");
    if (t) return t;
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  document.getElementById("themeToggle").addEventListener("click", function () {
    var next = current() === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    store.set("theme", next);
    drawContours();
  });
  document.getElementById("year").textContent = new Date().getFullYear();

  // ---- Topographic contour banner (marching squares on a smooth height field) ----
  var canvas = document.getElementById("contours");
  function drawContours() {
    if (!canvas || !canvas.getContext) return;
    var box = canvas.parentElement.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = Math.max(1, Math.round(box.width)), H = Math.max(1, Math.round(box.height));
    canvas.width = W * dpr; canvas.height = H * dpr;
    var ctx = canvas.getContext("2d"); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    var hills = [[0.18, 0.55, 0.22, 1.0], [0.55, 0.15, 0.18, 0.8], [0.86, 0.7, 0.2, 0.9], [0.4, 1.05, 0.16, 0.55], [0.7, 0.45, 0.12, -0.45]];
    function f(x, y) {
      var u = x / W, v = y / H * (H / W) * 2.2, s = 0;
      for (var i = 0; i < hills.length; i++) {
        var h = hills[i], dx = u - h[0], dy = v - h[1] * (H / W) * 2.2;
        s += h[3] * Math.exp(-(dx * dx + dy * dy) / (2 * h[2] * h[2]));
      }
      return s + 0.08 * Math.sin(u * 9.0) * Math.cos(v * 7.0);
    }
    var step = 5, cols = Math.ceil(W / step) + 1, rows = Math.ceil(H / step) + 1, g = [];
    for (var j = 0; j < rows; j++) { g.push([]); for (var i = 0; i < cols; i++) g[j].push(f(i * step, j * step)); }
    var color = getComputedStyle(root).getPropertyValue("--contour").trim() || "#0B6A8C";
    ctx.strokeStyle = color; ctx.lineCap = "round";
    var levels = 11;
    for (var L = 1; L <= levels; L++) {
      var t = -0.25 + L * 0.11;
      ctx.globalAlpha = L % 4 === 0 ? 0.55 : 0.26; ctx.lineWidth = L % 4 === 0 ? 1.3 : 0.9;
      ctx.beginPath();
      for (var y = 0; y < rows - 1; y++) for (var x = 0; x < cols - 1; x++) {
        var a = g[y][x], b = g[y][x + 1], c = g[y + 1][x + 1], d = g[y + 1][x];
        var k = (a > t ? 8 : 0) | (b > t ? 4 : 0) | (c > t ? 2 : 0) | (d > t ? 1 : 0);
        if (k === 0 || k === 15) continue;
        var X = x * step, Y = y * step;
        var top = [X + step * (t - a) / (b - a), Y], right = [X + step, Y + step * (t - b) / (c - b)];
        var bottom = [X + step * (t - d) / (c - d), Y + step], left = [X, Y + step * (t - a) / (d - a)];
        var segs = { 1: [left, bottom], 2: [bottom, right], 3: [left, right], 4: [top, right], 5: [left, top, bottom, right], 6: [top, bottom], 7: [left, top],
          8: [left, top], 9: [top, bottom], 10: [left, bottom, top, right], 11: [top, right], 12: [left, right], 13: [bottom, right], 14: [left, bottom] }[k];
        for (var s = 0; s < segs.length; s += 2) { ctx.moveTo(segs[s][0], segs[s][1]); ctx.lineTo(segs[s + 1][0], segs[s + 1][1]); }
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  drawContours();
  var rt; window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(drawContours, 120); });
  if (window.matchMedia) {
    var mq = window.matchMedia("(prefers-color-scheme: dark)");
    if (mq.addEventListener) mq.addEventListener("change", drawContours);
  }

  // ---- Publication filters ----
  var pubs = document.querySelectorAll(".pub");
  document.querySelectorAll(".filter").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var f = btn.getAttribute("data-filter");
      document.querySelectorAll(".filter").forEach(function (b) { b.setAttribute("aria-pressed", b === btn ? "true" : "false"); });
      pubs.forEach(function (p) { p.hidden = !(f === "all" || (" " + p.getAttribute("data-tags") + " ").indexOf(" " + f + " ") >= 0); });
    });
  });

  if (!("IntersectionObserver" in window)) return;

  // ---- Gentle entrance for cards below the first screen ----
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var targets = document.querySelectorAll(".pub, .timeline > li, .card, .skills > div, .edu");
    var fold = window.innerHeight;
    root.classList.add("js");
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -30px 0px" });
    targets.forEach(function (el) {
      if (el.getBoundingClientRect().top < fold) return;   // already on screen: leave it visible
      el.classList.add("rise"); io.observe(el);
    });
  }

  // ---- Highlight the current section in the top bar ----
  var links = {};
  document.querySelectorAll(".nav-links a").forEach(function (a) { links[a.getAttribute("href").slice(1)] = a; });
  var spy = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      var a = links[e.target.id];
      if (a && e.isIntersecting) {
        Object.keys(links).forEach(function (k) { links[k].classList.remove("active"); });
        a.classList.add("active");
      }
    });
  }, { rootMargin: "-40% 0px -55% 0px" });
  Object.keys(links).forEach(function (id) { var s = document.getElementById(id); if (s) spy.observe(s); });
})();
