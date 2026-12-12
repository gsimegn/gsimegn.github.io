// Hero animation: a brain MR spectrum emerges from noise as transients are
// averaged (noise falls as 1/sqrt(NEX)), then the edited difference spectrum
// appears with metabolite labels. Respects prefers-reduced-motion.
(function () {
  var canvas = document.querySelector('[data-spectrum]');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  var nexEl = document.querySelector('[data-nex]');
  var hero = document.querySelector('[data-hero]');
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var PPM_LEFT = 4.3, PPM_RIGHT = 0.5, N = 760, NEX_MAX = 256;
  var T_AVG = 7000, T_HOLD = 6000, T_FADE = 1200;

  // [ppm, amplitude, half-width (ppm)]
  var OFF_PEAKS = [
    [2.008, 1.00, 0.022], [2.49, 0.07, 0.03], [2.67, 0.06, 0.03],
    [2.10, 0.17, 0.05], [2.35, 0.21, 0.05], [3.75, 0.22, 0.04],
    [3.027, 0.62, 0.022], [3.92, 0.42, 0.025], [3.21, 0.52, 0.022],
    [3.52, 0.20, 0.03], [3.61, 0.26, 0.03], [4.06, 0.10, 0.03],
    [1.31, 0.05, 0.03], [0.92, 0.12, 0.06], [1.25, 0.10, 0.09],
    [1.70, 0.06, 0.08], [2.00, 0.08, 0.16], [3.00, 0.04, 0.22]
  ];
  var DIFF_PEAKS = [
    [3.035, 0.05, 0.022], [2.985, 0.05, 0.022],
    [3.75, 0.06, 0.03], [2.30, 0.03, 0.04],
    [2.008, -0.36, 0.024], [1.90, 0.02, 0.05]
  ];
  var OFF_LABELS = [['NAA', 2.008], ['Cr', 3.027], ['Cho', 3.21], ['mI', 3.61], ['Cr', 3.92], ['Glx', 2.35]];
  var DIFF_LABELS = [['GABA+', 3.01, 1], ['Glx', 3.75, 1], ['NAA', 2.008, -1]];

  var ppm = new Float32Array(N), off = new Float32Array(N), diff = new Float32Array(N);
  var noiseSum = new Float32Array(N), diffNoise = new Float32Array(N);
  for (var i = 0; i < N; i++) ppm[i] = PPM_LEFT + (PPM_RIGHT - PPM_LEFT) * i / (N - 1);
  function lorentz(arr, peaks) {
    for (var i = 0; i < N; i++) {
      var s = 0;
      for (var p = 0; p < peaks.length; p++) {
        var d = (ppm[i] - peaks[p][0]) / peaks[p][2];
        s += peaks[p][1] / (1 + d * d);
      }
      arr[i] = s;
    }
  }
  lorentz(off, OFF_PEAKS);
  lorentz(diff, DIFF_PEAKS);

  function randn() {
    var u = 1 - Math.random(), v = Math.random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }
  // Light smoothing so noise looks like a real spectrum, not pixel hash.
  function addTransient() {
    var prev = 0;
    for (var i = 0; i < N; i++) { prev = 0.55 * prev + 0.45 * randn(); noiseSum[i] += prev * 1.7; }
  }
  for (var j = 0, prev = 0; j < N; j++) { prev = 0.55 * prev + 0.45 * randn(); diffNoise[j] = prev * 1.7; }

  var W = 0, H = 0, dpr = 1, layout = {};
  function resize() {
    var r = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width; H = r.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var wide = W > 900;
    layout = wide
      ? { x0: Math.max(W * 0.54, 760), x1: W * 0.97, base: H * 0.56, dbase: H * 0.745, amp: H * 0.34, alpha: 1 }
      : { x0: W * 0.04, x1: W * 0.96, base: H - 92, amp: 60, alpha: 0.6, compact: true };
    if (layout.compact) {
      // Narrow screens: one trace in the band between the buttons and the impact strip.
      var actions = document.querySelector('.hero-actions');
      if (actions) {
        var top = actions.getBoundingClientRect().bottom - r.top;
        layout.amp = Math.max(40, Math.min(110, layout.base - top - 36));
      }
      layout.dbase = layout.base; layout.dscale = 0;
      layout.axisY = layout.base + 22;
    } else {
      layout.dscale = layout.amp * 0.9;
      layout.axisY = layout.dbase + layout.dscale * 0.36 + 24;
    }
  }
  function xOf(p) { return layout.x0 + (layout.x1 - layout.x0) * (PPM_LEFT - p) / (PPM_LEFT - PPM_RIGHT); }

  function drawGrid(a) {
    ctx.save();
    ctx.globalAlpha = a * layout.alpha;
    ctx.strokeStyle = 'rgba(148,197,255,0.07)';
    ctx.fillStyle = 'rgba(148,163,184,0.7)';
    ctx.font = '11px "JetBrains Mono", ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.lineWidth = 1;
    for (var p = 4.0; p >= 1.0 - 1e-6; p -= 0.5) {
      var x = Math.round(xOf(p)) + 0.5;
      ctx.beginPath(); ctx.moveTo(x, layout.base - layout.amp * 1.05); ctx.lineTo(x, layout.axisY - 14); ctx.stroke();
      ctx.fillText(p.toFixed(1), x, layout.axisY);
    }
    ctx.textAlign = 'left';
    ctx.fillText('ppm', xOf(0.8), layout.axisY);
    ctx.restore();
  }

  function tracePath(values, base, scale, noise, noiseScale) {
    ctx.beginPath();
    for (var i = 0; i < N; i++) {
      var y = base - scale * (values[i] + (noise ? noise[i] * noiseScale : 0));
      var x = layout.x0 + (layout.x1 - layout.x0) * i / (N - 1);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
  }

  function drawOff(nex, a) {
    // noiseSum is a sum of nex unit-variance transients, so sum/nex has
    // standard deviation 1/sqrt(nex): exactly how averaging improves SNR.
    var noiseScale = 0.25 / nex;
    var g = ctx.createLinearGradient(layout.x0, 0, layout.x1, 0);
    g.addColorStop(0, '#22D3EE'); g.addColorStop(0.55, '#7DD3FC'); g.addColorStop(1, '#F5B544');
    ctx.save();
    ctx.globalAlpha = a * layout.alpha;
    // Keep the early, very noisy transients inside the plot band.
    ctx.beginPath();
    ctx.rect(layout.x0 - 4, layout.base - layout.amp * 1.15, layout.x1 - layout.x0 + 8, layout.amp * 1.45);
    ctx.clip();
    // fill
    tracePath(off, layout.base, layout.amp, noiseSum, noiseScale);
    ctx.lineTo(layout.x1, layout.base); ctx.lineTo(layout.x0, layout.base); ctx.closePath();
    var f = ctx.createLinearGradient(0, layout.base - layout.amp, 0, layout.base);
    f.addColorStop(0, 'rgba(34,211,238,0.16)'); f.addColorStop(1, 'rgba(34,211,238,0)');
    ctx.fillStyle = f; ctx.fill();
    // glowing line
    tracePath(off, layout.base, layout.amp, noiseSum, noiseScale);
    ctx.strokeStyle = g; ctx.lineWidth = 1.8; ctx.lineJoin = 'round';
    ctx.shadowColor = 'rgba(34,211,238,0.7)'; ctx.shadowBlur = 14;
    ctx.stroke();
    ctx.restore();
  }

  function drawDiff(a) {
    if (a <= 0) return;
    ctx.save();
    ctx.globalAlpha = a * layout.alpha;
    tracePath(diff, layout.dbase, layout.dscale, diffNoise, 0.12 / 16);
    ctx.strokeStyle = '#F5B544'; ctx.lineWidth = 1.6; ctx.lineJoin = 'round';
    ctx.shadowColor = 'rgba(245,181,68,0.7)'; ctx.shadowBlur = 12;
    ctx.stroke();
    ctx.restore();
  }

  function drawLabels(a) {
    if (a <= 0) return;
    ctx.save();
    ctx.globalAlpha = a * layout.alpha;
    ctx.font = '500 12px "JetBrains Mono", ui-monospace, monospace';
    ctx.textAlign = 'center';
    OFF_LABELS.forEach(function (l) {
      var i = Math.round((PPM_LEFT - l[1]) / (PPM_LEFT - PPM_RIGHT) * (N - 1));
      var x = xOf(l[1]), y = layout.base - layout.amp * off[i] - 14;
      ctx.fillStyle = '#BAE6FD'; ctx.fillText(l[0], x, y - 6);
      ctx.strokeStyle = 'rgba(186,230,253,0.4)'; ctx.beginPath(); ctx.moveTo(x, y - 2); ctx.lineTo(x, y + 6); ctx.stroke();
    });
    DIFF_LABELS.forEach(function (l) {
      var i = Math.round((PPM_LEFT - l[1]) / (PPM_LEFT - PPM_RIGHT) * (N - 1));
      var x = xOf(l[1]);
      var x2 = l[2] > 0 ? x : x + 30;
      var y = l[2] > 0 ? layout.dbase - layout.dscale * diff[i] - 16 : layout.dbase - layout.dscale * diff[i] + 4;
      ctx.fillStyle = '#FCD9A0'; ctx.fillText(l[0], x2, y);
    });
    ctx.textAlign = 'left';
    ctx.font = '11px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillStyle = 'rgba(148,163,184,0.85)';
    ctx.fillText('EDIT-OFF', layout.x0, layout.base + layout.amp * 0.22);
    ctx.fillStyle = 'rgba(252,217,160,0.85)';
    ctx.fillText('DIFF (ON − OFF)', layout.x0, layout.dbase + 30);
    ctx.restore();
  }

  var nex = 0, start = 0, running = false, raf = 0;
  function reset() { noiseSum.fill(0); nex = 0; }
  function setNex(n) {
    while (nex < n) { addTransient(); nex++; }
    if (nexEl) nexEl.textContent = String(nex).padStart(3, '0');
  }

  function frame(now) {
    if (!start) start = now;
    var t = now - start, fade = 1, post = 0;
    if (t < T_AVG) {
      setNex(Math.max(1, Math.round(Math.pow(NEX_MAX, t / T_AVG))));
    } else {
      setNex(NEX_MAX);
      post = Math.min(1, (t - T_AVG) / 900);
      if (t > T_AVG + T_HOLD) fade = Math.max(0, 1 - (t - T_AVG - T_HOLD) / T_FADE);
    }
    ctx.clearRect(0, 0, W, H);
    drawGrid(1);
    drawOff(nex, fade);
    if (!layout.compact) { drawDiff(post * fade); drawLabels(post * fade); }
    if (t > T_AVG + T_HOLD + T_FADE) { reset(); start = now; }
    if (running) raf = requestAnimationFrame(frame);
  }

  function drawStatic() {
    reset(); setNex(NEX_MAX);
    ctx.clearRect(0, 0, W, H);
    drawGrid(1); drawOff(nex, 1);
    if (!layout.compact) { drawDiff(1); drawLabels(1); }
  }
  function play() { if (!running && !reduced) { running = true; start = 0; raf = requestAnimationFrame(frame); } }
  function pause() { running = false; cancelAnimationFrame(raf); }

  resize();
  window.addEventListener('resize', function () { resize(); if (reduced || !running) drawStatic(); });
  if (reduced) { drawStatic(); return; }

  reset();
  if ('IntersectionObserver' in window && hero) {
    new IntersectionObserver(function (entries) {
      entries[0].isIntersecting ? play() : pause();
    }).observe(hero);
  } else { play(); }
  document.addEventListener('visibilitychange', function () { document.hidden ? pause() : play(); });

  // Hook for screenshots/tests: render a given time in ms without the loop.
  window.__spectrumAt = function (ms) {
    pause(); reset(); start = 1; frame(1 + ms); running = false;
  };
})();
