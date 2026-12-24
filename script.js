(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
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
    drawContours(lastT);
  });
  document.getElementById("year").textContent = new Date().getFullYear();

  // ---- Topographic contour banner: marching squares on a slowly drifting height field ----
  var canvas = document.getElementById("contours"), lastT = 0, ctx = null, W = 0, H = 0;
  function size() {
    if (!canvas || !canvas.getContext) return false;
    var box = canvas.parentElement.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(1, Math.round(box.width)); H = Math.max(1, Math.round(box.height));
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx = canvas.getContext("2d"); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return true;
  }
  var HILLS = [[0.18, 0.5, 0.22, 1.0, 0.9], [0.55, 0.15, 0.18, 0.8, 1.3], [0.86, 0.7, 0.2, 0.9, 0.7], [0.4, 1.05, 0.16, 0.55, 1.1], [0.7, 0.45, 0.12, -0.45, 1.6]];
  var SEG = { 1: [3, 2], 2: [2, 1], 3: [3, 1], 4: [0, 1], 5: [3, 0, 2, 1], 6: [0, 2], 7: [3, 0], 8: [3, 0], 9: [0, 2], 10: [3, 2, 0, 1], 11: [0, 1], 12: [3, 1], 13: [2, 1], 14: [3, 2] };
  function drawContours(t) {
    if (!ctx && !size()) return;
    lastT = t || 0;
    ctx.clearRect(0, 0, W, H);
    var aspect = H / W * 2.2, hills = HILLS.map(function (h) {
      return [h[0] + 0.05 * Math.sin(lastT * 0.00025 * h[4] + h[1] * 6), h[1] + 0.06 * Math.cos(lastT * 0.0002 * h[4] + h[0] * 5), h[2], h[3]];
    });
    function f(x, y) {
      var u = x / W, v = y / W * 2.2, s = 0;
      for (var i = 0; i < hills.length; i++) {
        var h = hills[i], dx = u - h[0], dy = v - h[1] * aspect;
        s += h[3] * Math.exp(-(dx * dx + dy * dy) / (2 * h[2] * h[2]));
      }
      return s + 0.08 * Math.sin(u * 9.0 + lastT * 0.0003) * Math.cos(v * 7.0);
    }
    var step = 5, cols = Math.ceil(W / step) + 1, rows = Math.ceil(H / step) + 1, g = [];
    for (var j = 0; j < rows; j++) { g.push([]); for (var i = 0; i < cols; i++) g[j].push(f(i * step, j * step)); }
    ctx.strokeStyle = getComputedStyle(root).getPropertyValue("--contour").trim() || "#0B6A8C";
    for (var L = 1; L <= 11; L++) {
      var lv = -0.25 + L * 0.11;
      ctx.globalAlpha = L % 4 === 0 ? 0.55 : 0.26; ctx.lineWidth = L % 4 === 0 ? 1.3 : 0.9;
      ctx.beginPath();
      for (var y = 0; y < rows - 1; y++) for (var x = 0; x < cols - 1; x++) {
        var a = g[y][x], b = g[y][x + 1], c = g[y + 1][x + 1], d = g[y + 1][x];
        var k = (a > lv ? 8 : 0) | (b > lv ? 4 : 0) | (c > lv ? 2 : 0) | (d > lv ? 1 : 0);
        if (k === 0 || k === 15) continue;
        var X = x * step, Y = y * step;
        var P = [[X + step * (lv - a) / (b - a), Y], [X + step, Y + step * (lv - b) / (c - b)], [X + step * (lv - d) / (c - d), Y + step], [X, Y + step * (lv - a) / (d - a)]];
        var s = SEG[k];
        for (var q = 0; q < s.length; q += 2) { ctx.moveTo(P[s[q]][0], P[s[q]][1]); ctx.lineTo(P[s[q + 1]][0], P[s[q + 1]][1]); }
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  var bannerVisible = true, lastFrame = 0;
  function loop(now) {
    if (bannerVisible && !document.hidden && now - lastFrame > 50) { lastFrame = now; drawContours(now); }
    requestAnimationFrame(loop);
  }
  if (size()) {
    drawContours(0);
    if (!reduce) requestAnimationFrame(loop);
  }
  var rt; window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { size(); drawContours(lastT); }, 120); });
  if (window.matchMedia) {
    var mq = window.matchMedia("(prefers-color-scheme: dark)");
    if (mq.addEventListener) mq.addEventListener("change", function () { drawContours(lastT); });
  }

  // ---- Rotating research focus (typed, then erased) ----
  var words = ["visual grounding", "vision-language models", "multimodal benchmarks", "cross-modal retrieval", "self-improving agents", "multimodal RAG", "AI products"];
  var rot = document.getElementById("rotWord");
  if (rot && !reduce) {
    var wi = 0, ci = words[0].length, deleting = true;
    (function tick() {
      var w = words[wi], delay;
      if (deleting) { ci--; delay = 35; if (ci <= 0) { deleting = false; wi = (wi + 1) % words.length; delay = 250; } }
      else { ci++; delay = 70; if (ci >= words[wi].length) { deleting = true; delay = 1900; } }
      rot.textContent = words[wi].slice(0, Math.max(0, ci)) || "\u00a0";
      setTimeout(tick, delay);
    })();
  }

  // ---- Real videos: play only while on screen (never for reduced motion) ----
  var vids = document.querySelectorAll("video.autovid");
  if (reduce) vids.forEach(function (v) { v.setAttribute("controls", ""); });
  else if ("IntersectionObserver" in window) {
    var vio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        var v = e.target;
        if (e.isIntersecting) { if (v.getAttribute("preload") === "none") v.setAttribute("preload", "auto"); var p = v.play(); if (p && p.catch) p.catch(function () { v.setAttribute("controls", ""); }); }
        else v.pause();
      });
    }, { threshold: 0.25 });
    vids.forEach(function (v) { vio.observe(v); });
  }

  // ---- HierGeo slideshow: real satellite patches with the captions HierGeo gives them ----
  document.querySelectorAll(".thumb-slides").forEach(function (box) {
    var slides = box.querySelectorAll(".slide"), k = 0;
    if (reduce || slides.length < 2) return;
    setInterval(function () {
      if (document.hidden) return;
      slides[k].classList.remove("on"); k = (k + 1) % slides.length; slides[k].classList.add("on");
    }, 4200);
  });

  // ---- Living background: faint contour lines that drift slowly behind the whole page ----
  var bg = document.getElementById("bgField");
  if (bg && bg.getContext) {
    var bctx = bg.getContext("2d"), BW = 0, BH = 0, bt = 0, blast = 0;
    function bsize() { var dpr = Math.min(window.devicePixelRatio || 1, 1.5); BW = innerWidth; BH = innerHeight; bg.width = BW * dpr; bg.height = BH * dpr; bctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    var BH_HILLS = [[0.12, 0.25, 0.16, 1, 1.0], [0.42, 0.7, 0.2, 0.9, 0.8], [0.78, 0.3, 0.18, 1.1, 1.2], [0.92, 0.85, 0.14, 0.7, 0.9], [0.6, 0.05, 0.12, -0.5, 1.4]];
    function bdraw(t) {
      bctx.clearRect(0, 0, BW, BH);
      var hs = BH_HILLS.map(function (h) { return [h[0] + 0.06 * Math.sin(t * 0.00012 * h[4] + h[1] * 7), h[1] + 0.07 * Math.cos(t * 0.0001 * h[4] + h[0] * 5), h[2], h[3]]; });
      var step = 16, cols = Math.ceil(BW / step) + 1, rows = Math.ceil(BH / step) + 1, g = [], asp = BH / BW;
      for (var j = 0; j < rows; j++) { var r = []; for (var i = 0; i < cols; i++) {
        var u = i * step / BW, v = j * step / BH, s = 0;
        for (var q = 0; q < hs.length; q++) { var h = hs[q], dx = u - h[0], dy = (v - h[1]) * asp; s += h[3] * Math.exp(-(dx * dx + dy * dy) / (2 * h[2] * h[2])); }
        r.push(s + 0.06 * Math.sin(u * 11 + t * 0.00015) * Math.cos(v * 8)); } g.push(r); }
      bctx.strokeStyle = getComputedStyle(root).getPropertyValue("--contour").trim() || "#0B6A8C";
      for (var L = 1; L <= 9; L++) {
        var lv = -0.15 + L * 0.13;
        bctx.globalAlpha = L % 3 === 0 ? 0.13 : 0.07; bctx.lineWidth = 1;
        bctx.beginPath();
        for (var y = 0; y < rows - 1; y++) for (var x = 0; x < cols - 1; x++) {
          var a = g[y][x], b = g[y][x + 1], c = g[y + 1][x + 1], d = g[y + 1][x];
          var k = (a > lv ? 8 : 0) | (b > lv ? 4 : 0) | (c > lv ? 2 : 0) | (d > lv ? 1 : 0);
          if (k === 0 || k === 15) continue;
          var X = x * step, Y = y * step;
          var P = [[X + step * (lv - a) / (b - a), Y], [X + step, Y + step * (lv - b) / (c - b)], [X + step * (lv - d) / (c - d), Y + step], [X, Y + step * (lv - a) / (d - a)]];
          var sg = SEG[k];
          for (var m = 0; m < sg.length; m += 2) { bctx.moveTo(P[sg[m]][0], P[sg[m]][1]); bctx.lineTo(P[sg[m + 1]][0], P[sg[m + 1]][1]); }
        }
        bctx.stroke();
      }
      bctx.globalAlpha = 1;
    }
    bsize(); bdraw(0);
    window.addEventListener("resize", function () { bsize(); bdraw(bt); });
    if (!reduce) (function bloop(now) { if (!document.hidden && now - blast > 70) { blast = now; bt = now; bdraw(now); } requestAnimationFrame(bloop); })(0);
    document.getElementById("themeToggle").addEventListener("click", function () { bdraw(bt); });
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

  // pause the banner when it is off screen
  if (canvas) new IntersectionObserver(function (e) { bannerVisible = e[0].isIntersecting; }).observe(canvas);

  // ---- Count-up numbers in the stats row ----
  if (!reduce) {
    var counters = document.querySelectorAll("[data-count]");
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return; cio.unobserve(e.target);
        var el = e.target, end = parseInt(el.getAttribute("data-count"), 10), t0 = performance.now();
        (function step(now) { var p = Math.min(1, (now - t0) / 900); el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); })(t0);
      });
    });
    counters.forEach(function (c) { cio.observe(c); });
  }

  // ---- Gentle entrance for cards below the first screen ----
  if (!reduce) {
    var targets = document.querySelectorAll(".pub, .timeline > li, .card, .theme, .venture, .skills > div, .edu");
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
