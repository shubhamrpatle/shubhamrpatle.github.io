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

  // ---- PID demo: an aerial parking lot; points appear one per step, then every box at once ----
  var svg = document.getElementById("demoSvg"), phase = document.getElementById("demoPhase");
  if (svg) {
    var NS = "http://www.w3.org/2000/svg";
    function el(tag, a, parent) { var e = document.createElementNS(NS, tag); for (var k in a) e.setAttribute(k, a[k]); (parent || svg).appendChild(e); return e; }
    // scene: grass, roads, two parking rows, a few roofs and trees
    el("rect", { x: 0, y: 0, width: 300, height: 200, fill: "#4a5a44" });
    el("rect", { x: 0, y: 84, width: 300, height: 34, fill: "#5d6164" });
    el("rect", { x: 190, y: 0, width: 26, height: 200, fill: "#5d6164" });
    for (var m = 0; m < 300; m += 18) el("rect", { x: m, y: 100, width: 9, height: 2, fill: "#d9d4c4", opacity: .7 });
    el("rect", { x: 14, y: 16, width: 166, height: 62, fill: "#6b6f72", rx: 2 });
    el("rect", { x: 14, y: 124, width: 166, height: 62, fill: "#6b6f72", rx: 2 });
    el("rect", { x: 226, y: 14, width: 60, height: 54, fill: "#b9a58a", rx: 2 });
    el("rect", { x: 232, y: 128, width: 52, height: 58, fill: "#a39c95", rx: 2 });
    [[205, 40], [292, 100], [228, 108], [10, 104]].forEach(function (p) { el("circle", { cx: p[0], cy: p[1], r: 7, fill: "#2f4a2c" }); });
    var colors = ["#e8e6e1", "#2b2f36", "#b23b3b", "#3a5f9e", "#c9c4b8", "#7d858f"], cars = [];
    function lot(y0, flip) {
      for (var i = 0; i < 11; i++) {
        var x = 20 + i * 15;
        el("rect", { x: x - 3, y: y0, width: 1, height: 26, fill: "#d9d4c4", opacity: .55 });
        if ((i * 7 + y0) % 5 === 1) continue;            // a few empty bays
        var cy = y0 + (flip ? 16 : 4), c = colors[(i * 3 + y0) % colors.length];
        el("rect", { x: x, y: cy, width: 9, height: 15, rx: 2.5, fill: c });
        el("rect", { x: x + 1.5, y: cy + (flip ? 8 : 3), width: 6, height: 4, rx: 1, fill: "#1d2329", opacity: .55 });
        cars.push([x + 4.5, cy + 7.5]);
      }
    }
    lot(18, false); lot(50, true); lot(126, false); lot(158, true);
    var marks = el("g", {});
    function run() {
      while (marks.firstChild) marks.removeChild(marks.firstChild);
      if (reduce) {
        cars.forEach(function (c) { el("rect", { x: c[0] - 6.5, y: c[1] - 9.5, width: 13, height: 19, rx: 1.5, class: "bx" }, marks); el("circle", { cx: c[0], cy: c[1], r: 2.4, class: "pt" }, marks); });
        phase.textContent = cars.length + " boxes, 1 pass"; phase.classList.add("boxes"); return;
      }
      phase.textContent = "pointing 0/" + cars.length; phase.classList.remove("boxes");
      var i = 0;
      (function point() {
        if (i < cars.length) {
          el("circle", { cx: cars[i][0], cy: cars[i][1], r: 2.4, class: "pt" }, marks);
          i++; phase.textContent = "pointing " + i + "/" + cars.length;
          setTimeout(point, 95);
        } else {
          setTimeout(function () {
            cars.forEach(function (c) { marks.insertBefore(el("rect", { x: c[0] - 6.5, y: c[1] - 9.5, width: 13, height: 19, rx: 1.5, class: "bx" }, marks), marks.firstChild); });
            phase.textContent = cars.length + " boxes, 1 pass"; phase.classList.add("boxes");
            setTimeout(run, 3200);
          }, 450);
        }
      })();
    }
    run();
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
