/* =========================================================
   Concept 1 · DAGAT: canvas clouds over the aerial hero.
   Procedural cloud sprites (no image files), drawn once into
   offscreen canvases, then composited every frame.
   API: window.DagatClouds.create(canvas) -> controller
     .setProgress(0..1)  scroll part (0 = closed, 1 = gone)
     .setIntro(0..1)     load-in opening
     .setPointer(x, y)   normalised 0..1, for parallax
     .start() / .stop() / .resize()
   The loop only runs while started (main.js pauses it when the
   hero is off-screen or the tab is hidden).
   ========================================================= */
(function () {
  'use strict';

  function rand(seed) {
    // small deterministic PRNG so the sky looks the same every visit
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function smooth(e0, e1, x) {
    var t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
    return t * t * (3 - 2 * t);
  }

  /* One cloud sprite: a heap of soft puffs, flat-ish bottom,
     a warm-grey underside and bright tops (sun from above). */
  function makeSprite(r, w, h) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    var g = c.getContext('2d');
    var puffs = [];
    var n = 26 + Math.floor(r() * 12);
    for (var i = 0; i < n; i++) {
      var px = w * (0.14 + r() * 0.72);
      var spread = 1 - Math.abs(px / w - 0.5) * 1.6; // taller in the middle
      var py = h * (0.62 - r() * 0.34 * spread);
      var pr = h * (0.13 + r() * 0.2) * (0.6 + spread * 0.6);
      puffs.push([px, py, pr]);
    }
    // underside shadow
    puffs.forEach(function (p) {
      var grd = g.createRadialGradient(p[0], p[1] + p[2] * 0.35, 0, p[0], p[1] + p[2] * 0.35, p[2]);
      grd.addColorStop(0, 'rgba(150,170,182,0.55)');
      grd.addColorStop(1, 'rgba(150,170,182,0)');
      g.fillStyle = grd;
      g.beginPath(); g.arc(p[0], p[1] + p[2] * 0.35, p[2], 0, Math.PI * 2); g.fill();
    });
    // body
    puffs.forEach(function (p) {
      var grd = g.createRadialGradient(p[0], p[1] - p[2] * 0.25, 0, p[0], p[1], p[2]);
      grd.addColorStop(0, 'rgba(255,255,255,0.98)');
      grd.addColorStop(0.55, 'rgba(250,250,247,0.75)');
      grd.addColorStop(1, 'rgba(244,239,230,0)');
      g.fillStyle = grd;
      g.beginPath(); g.arc(p[0], p[1], p[2], 0, Math.PI * 2); g.fill();
    });
    // soft haze wisps
    for (var k = 0; k < 6; k++) {
      var hx = w * (0.1 + r() * 0.8), hy = h * (0.55 + r() * 0.2), hr = h * (0.3 + r() * 0.25);
      var hz = g.createRadialGradient(hx, hy, 0, hx, hy, hr);
      hz.addColorStop(0, 'rgba(255,255,255,0.25)');
      hz.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = hz;
      g.beginPath(); g.arc(hx, hy, hr, 0, Math.PI * 2); g.fill();
    }
    // feather the sprite to an ellipse so no puff is clipped by the
    // canvas rectangle (that showed as hard straight seams on screen)
    g.save();
    g.globalCompositeOperation = 'destination-in';
    g.translate(w / 2, h / 2);
    g.scale(1, h / w);
    var mask = g.createRadialGradient(0, 0, 0, 0, 0, w / 2);
    mask.addColorStop(0, 'rgba(0,0,0,1)');
    mask.addColorStop(0.62, 'rgba(0,0,0,1)');
    mask.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = mask;
    g.fillRect(-w / 2, -w / 2, w, w);
    g.restore();
    return c;
  }

  function create(canvas) {
    var ctx = canvas.getContext('2d');
    if (!ctx) return null;
    var r = rand(1973);
    var sprites = [];
    for (var i = 0; i < 5; i++) sprites.push(makeSprite(r, 640, 360));

    // Layout in normalised space; depth z drives size, speed and parting distance.
    var clouds = [];
    var cols = 5, rows = 4;
    for (var y = 0; y < rows; y++) {
      for (var x = 0; x < cols; x++) {
        var z = 0.35 + r() * 0.65;
        clouds.push({
          x: (x + 0.5) / cols + (r() - 0.5) * 0.18,
          y: (y + 0.5) / rows + (r() - 0.5) * 0.2,
          z: z,
          s: 0.42 + z * 0.5 + r() * 0.2,
          sp: sprites[Math.floor(r() * sprites.length)],
          drift: (0.004 + r() * 0.01) * (r() > 0.5 ? 1 : -1),
          ph: r() * Math.PI * 2,
          flip: r() > 0.5
        });
      }
    }
    // a few big foreground banks for depth
    for (var f = 0; f < 5; f++) {
      clouds.push({ x: f % 2 ? 0.92 + r() * 0.12 : -0.04 + r() * 0.12, y: 0.15 + r() * 0.8, z: 1.15, s: 1.3 + r() * 0.4, sp: sprites[f % sprites.length], drift: 0.006 * (r() > 0.5 ? 1 : -1), ph: r() * 6.28, flip: r() > 0.5 });
    }
    clouds.sort(function (a, b) { return a.z - b.z; });

    var W = 0, H = 0, dpr = 1;
    var progress = 0, intro = 0, mx = 0.5, my = 0.5, smx = 0.5, smy = 0.5;
    var running = false, raf = 0, t0 = performance.now();

    function resize() {
      var rect = canvas.getBoundingClientRect();
      W = Math.max(1, rect.width); H = Math.max(1, rect.height);
      // Soft atmospheric layers need far fewer pixels than the photograph.
      dpr = Math.min(1, 960 / W, 680 / H);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw(performance.now());
    }

    function draw(now) {
      var t = (now - t0) / 1000;
      smx += (mx - smx) * 0.05; smy += (my - smy) * 0.05;
      ctx.clearRect(0, 0, W, H);
      // open = how far the clouds have parted (intro rest state + scroll)
      var open = Math.min(1.25, intro * 0.62 + progress * 0.9);
      // cloud size: the width on landscape; on portrait at most ~2x the width
      var unit = Math.max(W, Math.min(H * 1.4, W * 2));
      var cx = 0.5, cy = 0.46;
      for (var i = 0; i < clouds.length; i++) {
        var c = clouds[i];
        var dx = c.x - cx, dy = (c.y - cy) * 0.8;
        var len = Math.sqrt(dx * dx + dy * dy) || 0.001;
        // clouds near the centre still need to move: push them sideways
        var ux = dx / len, uy = dy / len;
        if (len < 0.12) { ux = c.x < cx ? -1 : 1; uy = 0.2; }
        var f = open * (0.55 + c.z * 0.75) * 0.62;
        // part sideways by the screen width (not the larger of W/H): on a
        // portrait phone the old unit pushed every cloud off-screen at rest
        var pushX = f * Math.max(W, unit * 0.72), pushY = f * Math.max(W * 0.55, H * 0.4);
        // Independent horizontal currents and a slower rise at each depth.
        var rate = 0.16 + Math.abs(c.drift) * 9;
        var drift = Math.sin(t * rate + c.ph) * Math.min(90, W * .088) * (.45 + c.z * .65)
                  + Math.sin(t * .105 + c.ph * 2) * Math.min(30, W * .04);
        var px = c.x * W + ux * pushX + drift + (smx - 0.5) * -46 * c.z;
        var py = c.y * H + uy * pushY + Math.cos(t * (rate * .72) + c.ph) * Math.min(23, H * .032) * c.z + (smy - 0.5) * -22 * c.z;
        var sc = c.s * (1 + .034 * Math.sin(t * .24 + c.ph)) * (1 + open * 0.9 * c.z) * (unit / 1500);
        var w = c.sp.width * sc, h = c.sp.height * sc;
        var a = (1 - smooth(0.7, 1.2, open)) * (0.72 + c.z * 0.28);
        if (a <= 0.01) continue;
        if (px + w / 2 < 0 || px - w / 2 > W || py + h / 2 < 0 || py - h / 2 > H) continue;
        ctx.globalAlpha = Math.min(1, a);
        if (c.flip) {
          ctx.save(); ctx.translate(px, py); ctx.scale(-1, 1);
          ctx.drawImage(c.sp, -w / 2, -h / 2, w, h);
          ctx.restore();
        } else {
          ctx.drawImage(c.sp, px - w / 2, py - h / 2, w, h);
        }
      }
      ctx.globalAlpha = 1;
    }

    var lastDraw = 0;
    function loop(now) {
      if (!running) return;
      if (now - lastDraw >= 30) { draw(now); lastDraw = now; }
      raf = requestAnimationFrame(loop);
    }

    return {
      resize: resize,
      setProgress: function (p) { progress = p; if (!running && progress < .7) draw(performance.now()); },
      setIntro: function (v) { intro = v; if (!running) draw(performance.now()); },
      setPointer: function (x, y) { mx = x; my = y; },
      start: function () { if (running) return; running = true; raf = requestAnimationFrame(loop); },
      stop: function () { running = false; cancelAnimationFrame(raf); },
      isRunning: function () { return running; }
    };
  }

  window.DagatClouds = { create: create };
})();
