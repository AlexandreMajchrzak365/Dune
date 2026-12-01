/* =========================================================
   ARRAKIS — scripts du site
   - Décor animé (ciel, dunes, épice, lunes, ver des sables)
   - Navigation sans rechargement (la musique continue)
   - Lecteur d'ambiance YouTube (Hans Zimmer – WaterTower Music)
   - Interactions des pages (compteurs, countdown, bandes-annonces…)
   ========================================================= */
(function () {
  "use strict";

  /* ---------------------------------------------------------
     Textes de l'interface (FR / EN)
     --------------------------------------------------------- */
  var STR = {
    fr: {
      gateTitle: "ARRAKIS",
      gateText: "Le désert vous attend. Entrez avec la bande originale de Hans Zimmer, ou dans le silence du sable.",
      gateSound: "Entrer avec la musique",
      gateSilent: "Entrer en silence",
      gateSmall: "La musique démarre sur « Herald of the Change », puis enchaîne tout l'album. Vous pourrez la couper à tout moment.",
      play: "Lecture", pause: "Pause", next: "Piste suivante", prev: "Piste précédente",
      vol: "Volume", open: "Afficher la playlist", resume: "▶ Reprendre la musique",
      album: "Dune (2021) · Hans Zimmer",
      note: "Bande originale officielle publiée par WaterTower Music sur YouTube.",
      embedErr: "La lecture intégrée est indisponible ici. ",
      embedLink: "Écouter sur YouTube",
      localNote: "Vous ouvrez le site directement depuis un fichier : YouTube bloque alors la musique et les bandes-annonces. Lancez plutôt un petit serveur local (voir <code>LISEZ-MOI.txt</code>) ou hébergez le dossier en ligne.",
      thump: ["Boum…", "Boum… boum…", "Le sable tremble…"],
      worm: "SHAI-HULUD !",
      wormHint: "Le ver a entendu votre martèlement.",
      musicPaused: "Musique en pause pendant la bande-annonce",
      cdDone: "En salles maintenant",
      cdUnits: ["jours", "heures", "min", "sec"],
      trailerFail: "Impossible de lire la vidéo ici. ",
      spoilerOpen: "Révéler (spoilers)"
    },
    en: {
      gateTitle: "ARRAKIS",
      gateText: "The desert awaits. Enter with Hans Zimmer's score, or in the silence of the sand.",
      gateSound: "Enter with music",
      gateSilent: "Enter in silence",
      gateSmall: "The music starts with “Herald of the Change”, then plays the whole album. You can mute it at any time.",
      play: "Play", pause: "Pause", next: "Next track", prev: "Previous track",
      vol: "Volume", open: "Show playlist", resume: "▶ Resume music",
      album: "Dune (2021) · Hans Zimmer",
      note: "Official soundtrack uploaded by WaterTower Music on YouTube.",
      embedErr: "Embedded playback is unavailable here. ",
      embedLink: "Listen on YouTube",
      localNote: "You opened the site straight from a file: YouTube then blocks the music and trailers. Run a small local server instead (see <code>README.txt</code>) or host the folder online.",
      thump: ["Thump…", "Thump… thump…", "The sand trembles…"],
      worm: "SHAI-HULUD!",
      wormHint: "The worm heard your thumper.",
      musicPaused: "Music paused during the trailer",
      cdDone: "In theaters now",
      cdUnits: ["days", "hours", "min", "sec"],
      trailerFail: "This video can't be played here. ",
      spoilerOpen: "Reveal (spoilers)"
    }
  };
  function lang() { return document.documentElement.lang === "en" ? "en" : "fr"; }
  function t(k) { return STR[lang()][k]; }

  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var isFile = location.protocol === "file:";

  /* Stockage sûr */
  var store = {
    get: function (k, d) { try { var v = sessionStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    lget: function (k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    lset: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  /* ---------------------------------------------------------
     Toast
     --------------------------------------------------------- */
  var toastEl, toastTimer;
  function toast(msg, ms) {
    if (!toastEl) { toastEl = document.createElement("div"); toastEl.id = "toast"; toastEl.setAttribute("role", "status"); document.body.appendChild(toastEl); }
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, ms || 2200);
  }

  /* =========================================================
     DÉCOR : ciel, dunes, épice, ver
     ========================================================= */
  var Sky = (function () {
    var cv, ctx, W = 0, H = 0, DPR = 1;
    var mouse = { x: .5, y: .5, px: 0, py: 0, vx: 0, vy: 0, inside: false };
    var mx = .5, my = .5;                  // valeurs lissées
    var scrollP = 0, scrollS = 0;          // progression du défilement
    var particles = [], stars = [], ripples = [];
    var thumps = [];
    var worm = null, farWorm = null, nextFar = 0;
    var theme = "dusk", themeMix = null;
    var t0 = performance.now();

    var PAL = {
      dusk:    { top: "#1b0c06", mid: "#5c2410", hor: "#e48a3a", sun: "#ffb15e", glow: "255,150,70",  dunes: ["#86441e", "#5f2d13", "#3e1c0c", "#221007"], hi: "255,186,120", dust: "236,190,130" },
      gold:    { top: "#170e07", mid: "#4f2d12", hor: "#dfa85b", sun: "#fff1c9", glow: "255,206,120", dunes: ["#8a5c2b", "#64411f", "#422a13", "#26170a"], hi: "255,222,160", dust: "240,210,150" },
      blue:    { top: "#03060d", mid: "#0c1a2c", hor: "#2f638c", sun: "#cdeeff", glow: "120,200,255", dunes: ["#2b354a", "#1e2738", "#151b28", "#0b0f18"], hi: "140,205,255", dust: "170,215,245" },
      crimson: { top: "#120405", mid: "#420c0a", hor: "#c23a1d", sun: "#ff8a58", glow: "255,90,50",   dunes: ["#5e1c11", "#43130b", "#2b0b07", "#170504"], hi: "255,140,100", dust: "240,160,120" },
      amber:   { top: "#140a05", mid: "#552a0f", hor: "#e69c3c", sun: "#ffe0a0", glow: "255,175,80",  dunes: ["#8c4f22", "#653816", "#43240e", "#261408"], hi: "255,200,130", dust: "240,200,140" },
      night:   { top: "#050407", mid: "#140e14", hor: "#5a3424", sun: "#ffc98a", glow: "230,140,80",  dunes: ["#3b2418", "#2a1911", "#1b100b", "#0e0806"], hi: "220,160,110", dust: "220,180,140" }
    };
    var NIGHT = { top: [3, 3, 8], mid: [10, 8, 15] };

    function hex(h) { h = h.replace("#", ""); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; }
    function mix(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
    function rgb(c, a) { return "rgba(" + (c[0] | 0) + "," + (c[1] | 0) + "," + (c[2] | 0) + "," + (a == null ? 1 : a) + ")"; }
    function smooth(e0, e1, x) { x = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return x * x * (3 - 2 * x); }

    // Palette courante (avec transition douce entre pages)
    var cur = null;
    function palOf(name) {
      var p = PAL[name] || PAL.dusk;
      return { top: hex(p.top), mid: hex(p.mid), hor: hex(p.hor), sun: hex(p.sun), glow: p.glow.split(",").map(Number), dunes: p.dunes.map(hex), hi: p.hi.split(",").map(Number), dust: p.dust.split(",").map(Number) };
    }
    function lerpPal(a, b, k) {
      return {
        top: mix(a.top, b.top, k), mid: mix(a.mid, b.mid, k), hor: mix(a.hor, b.hor, k), sun: mix(a.sun, b.sun, k),
        glow: mix(a.glow, b.glow, k), hi: mix(a.hi, b.hi, k), dust: mix(a.dust, b.dust, k),
        dunes: a.dunes.map(function (d, i) { return mix(d, b.dunes[i], k); })
      };
    }

    var LAYERS = [
      { base: .60, amp: .030, f: [.0021, .0047, .011], ph: [0.3, 1.7, 2.9], par: 8,  drift: .004, sp: 10 },
      { base: .69, amp: .046, f: [.0016, .0039, .009], ph: [2.1, .4, 1.1],  par: 18, drift: .007, sp: 22 },
      { base: .79, amp: .058, f: [.0013, .0031, .0075], ph: [4.0, 2.6, .8], par: 32, drift: .010, sp: 40 },
      { base: .91, amp: .070, f: [.0010, .0024, .0061], ph: [1.2, 3.3, 5.1], par: 52, drift: .014, sp: 64 }
    ];

    function duneY(li, x, time) {
      var L = LAYERS[li], s = W / 1400;
      var u = (x - (mx - .5) * L.par * 2) / Math.max(.6, s);
      var d = time * L.drift;
      var y = Math.sin(u * L.f[0] + L.ph[0] + d) * 1.0 + Math.sin(u * L.f[1] + L.ph[1] - d * .7) * .45 + Math.sin(u * L.f[2] + L.ph[2] + d * 1.3) * .18;
      var base = L.base * H - scrollS * L.sp;
      var yy = base - y * L.amp * H;
      // bosse du ver
      if (li === 3 && worm && worm.mound > 0) yy -= worm.mound * Math.exp(-Math.pow((x - worm.x) / (W * .045 + 40), 2));
      if (li === 1 && farWorm) yy -= farWorm.h * Math.exp(-Math.pow((x - farWorm.x) / 40, 2));
      return yy;
    }

    function resize() {
      DPR = Math.min(window.devicePixelRatio || 1, 1.6);
      W = window.innerWidth; H = window.innerHeight;
      cv.width = W * DPR; cv.height = H * DPR;
      cv.style.width = W + "px"; cv.style.height = H + "px";
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      var n = Math.max(70, Math.min(230, Math.round(W * H / 8500)));
      particles = [];
      for (var i = 0; i < n; i++) particles.push(newParticle(true));
      stars = [];
      for (var j = 0; j < 240; j++) stars.push({ x: Math.random() * W, y: Math.random() * H * .62, r: Math.random() * 1.2 + .2, tw: Math.random() * 6.28, sp: .5 + Math.random() * 2 });
    }

    function newParticle(anywhere) {
      var depth = Math.random();
      return {
        x: anywhere ? Math.random() * W : -10,
        y: H * (.35 + Math.random() * .65),
        vx: 0, vy: 0, depth: depth,
        s: .4 + depth * 1.9, a: .15 + depth * .55, ph: Math.random() * 6.28
      };
    }

    function onScroll() {
      var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      scrollP = Math.min(1, Math.max(0, window.scrollY / max));
      var bar = document.querySelector(".progress");
      if (bar) bar.style.setProperty("--p", scrollP.toFixed(4));
      if (reduced) draw(performance.now());
    }

    function setTheme(name) {
      if (!PAL[name]) name = "dusk";
      if (!cur) { cur = palOf(name); theme = name; return; }
      if (name === theme) return;
      themeMix = { from: cur, to: palOf(name), k: 0 };
      theme = name;
    }

    /* ---------- Ver des sables ---------- */
    function summonWorm(x) {
      if (worm) return;
      if (x == null) x = W * (.3 + Math.random() * .4);
      var dir = x > W / 2 ? -1 : 1;
      worm = { phase: "travel", t: 0, tx: x, x: dir > 0 ? -W * .15 : W * 1.15, sx: dir > 0 ? -W * .15 : W * 1.15, dir: dir, mound: 0, rise: 0, spray: [] };
    }

    function updateWorm(dt) {
      if (!worm) return;
      worm.t += dt;
      if (worm.phase === "travel") {
        var k = Math.min(1, worm.t / 2.6), e = 1 - Math.pow(1 - k, 2);
        worm.x = worm.sx + (worm.tx - worm.sx) * e;
        worm.mound = 22 * Math.min(1, worm.t * 2);
        for (var i = 0; i < 3; i++) worm.spray.push({ x: worm.x + (Math.random() - .5) * 60, y: duneY(3, worm.x, (performance.now() - t0) / 1000), vx: -worm.dir * (20 + Math.random() * 60), vy: -(60 + Math.random() * 120), life: 1 });
        if (k >= 1) {
          worm.phase = "rise"; worm.t = 0;
          document.body.classList.add("shake");
          setTimeout(function () { document.body.classList.remove("shake"); }, 950);
          toast(t("worm"), 2600);
        }
      } else if (worm.phase === "rise") {
        var k2 = Math.min(1, worm.t / 1.5);
        worm.rise = 1 - Math.pow(1 - k2, 3);
        worm.mound = 30;
        for (var j = 0; j < 6; j++) worm.spray.push({ x: worm.x + (Math.random() - .5) * 140, y: duneY(3, worm.x, (performance.now() - t0) / 1000), vx: (Math.random() - .5) * 220, vy: -(120 + Math.random() * 260), life: 1 });
        if (k2 >= 1 && worm.t > 2.6) { worm.phase = "sink"; worm.t = 0; }
      } else if (worm.phase === "sink") {
        var k3 = Math.min(1, worm.t / 1.6);
        worm.rise = 1 - k3 * k3;
        worm.mound = 30 * (1 - k3);
        if (k3 >= 1 && worm.spray.length === 0) worm = null;
      }
      if (worm) {
        for (var s = worm.spray.length - 1; s >= 0; s--) {
          var p = worm.spray[s];
          p.vy += 380 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * .7;
          if (p.life <= 0) worm.spray.splice(s, 1);
        }
        if (worm.phase === "sink" && worm.t > 1.6 && worm.spray.length === 0) worm = null;
      }
    }

    function drawWorm(time) {
      if (!worm || worm.rise <= 0) return;
      var unit = Math.min(W, H);
      var w = unit * .085, hgt = unit * .42 * worm.rise;
      var bx = worm.x, by = duneY(3, bx, time) + 20;
      var sway = Math.sin(time * 1.3) * unit * .02;
      var steps = 26, L = [], R = [];
      for (var i = 0; i <= steps; i++) {
        var k = i / steps;
        var cx = bx + sway * k * k + worm.dir * unit * .05 * k * k;
        var cy = by - hgt * k;
        var ww = w * (1.25 - .3 * k);
        L.push([cx - ww, cy]); R.push([cx + ww, cy]);
      }
      var top = [bx + sway + worm.dir * unit * .05, by - hgt];
      var c = cur.dunes[2], hi = cur.hi;
      var g = ctx.createLinearGradient(bx - w, 0, bx + w, 0);
      g.addColorStop(0, rgb(mix(c, [0, 0, 0], .35)));
      g.addColorStop(.55, rgb(mix(c, hi, .25)));
      g.addColorStop(1, rgb(mix(c, [0, 0, 0], .5)));
      ctx.beginPath();
      ctx.moveTo(L[0][0], L[0][1]);
      for (i = 1; i < L.length; i++) ctx.lineTo(L[i][0], L[i][1]);
      for (i = R.length - 1; i >= 0; i--) ctx.lineTo(R[i][0], R[i][1]);
      ctx.closePath(); ctx.fillStyle = g; ctx.fill();
      // anneaux
      ctx.strokeStyle = rgb(mix(c, [0, 0, 0], .55), .7); ctx.lineWidth = 1.4;
      for (i = 2; i < steps; i += 2) {
        ctx.beginPath(); ctx.moveTo(L[i][0], L[i][1]);
        ctx.quadraticCurveTo((L[i][0] + R[i][0]) / 2, L[i][1] + 7, R[i][0], R[i][1]); ctx.stroke();
      }
      // gueule
      var mrx = w * 1.05, mry = w * .4;
      ctx.save(); ctx.translate(top[0], top[1]);
      ctx.beginPath(); ctx.ellipse(0, 0, mrx, mry, 0, 0, 6.283);
      ctx.fillStyle = "#0a0503"; ctx.fill();
      ctx.lineWidth = 3; ctx.strokeStyle = rgb(hi, .55); ctx.stroke();
      // dents (cristal)
      ctx.fillStyle = "rgba(240,225,200,.85)";
      for (var a = 0; a < 40; a++) {
        var ang = a / 40 * 6.283;
        var ox = Math.cos(ang) * mrx * .96, oy = Math.sin(ang) * mry * .96;
        var ix = Math.cos(ang) * mrx * .74, iy = Math.sin(ang) * mry * .74;
        var px = -Math.sin(ang) * 3, py = Math.cos(ang) * 1.2;
        ctx.beginPath(); ctx.moveTo(ox + px, oy + py); ctx.lineTo(ix, iy); ctx.lineTo(ox - px, oy - py); ctx.fill();
      }
      ctx.beginPath(); ctx.ellipse(0, mry * .1, mrx * .5, mry * .42, 0, 0, 6.283);
      ctx.fillStyle = "rgba(255,140,60,.10)"; ctx.fill();
      ctx.restore();
    }

    function drawSpray() {
      if (!worm) return;
      for (var i = 0; i < worm.spray.length; i++) {
        var p = worm.spray[i];
        ctx.fillStyle = rgb(cur.dust, Math.max(0, p.life) * .8);
        ctx.fillRect(p.x, p.y, 2.2, 2.2);
      }
    }

    /* ---------- Rendu ---------- */
    var last = performance.now();
    function draw(now) {
      var time = (now - t0) / 1000;
      var dt = Math.min(.05, (now - last) / 1000); last = now;

      if (themeMix) {
        themeMix.k = Math.min(1, themeMix.k + dt * .8);
        cur = lerpPal(themeMix.from, themeMix.to, smooth(0, 1, themeMix.k));
        if (themeMix.k >= 1) themeMix = null;
      }
      mx += (mouse.x - mx) * .05; my += (mouse.y - my) * .05;
      scrollS += (scrollP - scrollS) * (reduced ? 1 : .08);
      var night = smooth(.05, .85, scrollS);

      // Ciel
      var top = mix(cur.top, NIGHT.top, night), mid = mix(cur.mid, NIGHT.mid, night * .9), hor = mix(cur.hor, mix(NIGHT.mid, cur.hor, .35), night * .85);
      var horizon = LAYERS[0].base * H;
      var g = ctx.createLinearGradient(0, 0, 0, horizon + 40);
      g.addColorStop(0, rgb(top)); g.addColorStop(.55, rgb(mid)); g.addColorStop(1, rgb(hor));
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

      // Étoiles
      var sa = .12 + night * .9;
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        var a = sa * (.55 + .45 * Math.sin(time * s.sp + s.tw)) * (1 - s.y / (H * .7));
        if (a <= .02) continue;
        ctx.fillStyle = "rgba(255,244,225," + a.toFixed(3) + ")";
        ctx.fillRect(s.x + (mx - .5) * -6, s.y + (my - .5) * -4, s.r, s.r);
      }

      // Lunes (Arrakis en a deux)
      var mA = smooth(.15, .7, scrollS);
      if (mA > 0) {
        moon(W * .78 + (mx - .5) * -14, H * (.30 - .12 * mA), Math.min(W, H) * .045, mA, .62);
        moon(W * .17 + (mx - .5) * -10, H * (.22 - .08 * mA), Math.min(W, H) * .022, mA * .9, .3);
      }

      // Soleil
      var sunR = Math.min(W, H) * .075;
      var sunX = W * .5 + (mx - .5) * -24;
      var sink = smooth(0, .22, scrollS);
      var sunY = horizon - H * .2 + sink * H * .3;
      var glow = ctx.createRadialGradient(sunX, sunY, sunR * .4, sunX, sunY, sunR * 7);
      glow.addColorStop(0, rgb(cur.glow, .55 * (1 - night * .7)));
      glow.addColorStop(.35, rgb(cur.glow, .16 * (1 - night * .6)));
      glow.addColorStop(1, rgb(cur.glow, 0));
      ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
      ctx.beginPath(); ctx.arc(sunX, sunY, sunR, 0, 6.283);
      ctx.fillStyle = rgb(cur.sun, .92 * (1 - sink * .35)); ctx.fill();

      // Brume d'horizon
      var hz = ctx.createLinearGradient(0, horizon - 80, 0, horizon + 60);
      hz.addColorStop(0, rgb(hor, 0)); hz.addColorStop(1, rgb(hor, .45));
      ctx.fillStyle = hz; ctx.fillRect(0, horizon - 80, W, 140);

      // Ver lointain (bosse sur la 2e couche)
      if (!reduced) {
        if (!farWorm && time > nextFar) { farWorm = { x: -60, h: 0, v: 40 + Math.random() * 30 }; }
        if (farWorm) {
          farWorm.x += farWorm.v * dt; farWorm.h = Math.min(9, farWorm.h + dt * 6);
          if (farWorm.x > W + 80) { farWorm = null; nextFar = time + 40 + Math.random() * 50; }
        }
      }

      // Dunes
      for (var li = 0; li < LAYERS.length; li++) {
        if (li === 3) drawWorm(time);
        var col = mix(cur.dunes[li], [4, 3, 6], night * (.55 - li * .05));
        var step = 7;
        ctx.beginPath(); ctx.moveTo(0, H);
        var pts = [];
        for (var x = -step; x <= W + step; x += step) { var y = duneY(li, x, time); pts.push(x, y); ctx.lineTo(x, y); }
        ctx.lineTo(W, H); ctx.closePath();
        var yTop = LAYERS[li].base * H - LAYERS[li].amp * H * 1.6 - scrollS * LAYERS[li].sp;
        var dg = ctx.createLinearGradient(0, yTop, 0, H);
        dg.addColorStop(0, rgb(mix(col, cur.hi, .18 - night * .12)));
        dg.addColorStop(.45, rgb(col));
        dg.addColorStop(1, rgb(mix(col, [0, 0, 0], .45)));
        ctx.fillStyle = dg; ctx.fill();
        // liseré de crête
        ctx.beginPath();
        for (var k = 0; k < pts.length; k += 2) { if (k === 0) ctx.moveTo(pts[k], pts[k + 1]); else ctx.lineTo(pts[k], pts[k + 1]); }
        ctx.strokeStyle = rgb(cur.hi, (.1 + li * .06) * (1 - night * .6)); ctx.lineWidth = 1 + li * .35; ctx.stroke();
      }

      // Ondes du marteleur
      for (var r = ripples.length - 1; r >= 0; r--) {
        var rp = ripples[r], age = time - rp.t;
        if (age > 2.4) { ripples.splice(r, 1); continue; }
        for (var ring = 0; ring < 3; ring++) {
          var ag = age - ring * .22; if (ag <= 0) continue;
          var rx = ag * 170, al = Math.max(0, .55 * (1 - ag / 2.2));
          ctx.beginPath(); ctx.ellipse(rp.x, rp.y, rx, rx * .16, 0, 0, 6.283);
          ctx.strokeStyle = rgb(cur.hi, al); ctx.lineWidth = 1.3; ctx.stroke();
        }
      }

      drawSpray();

      // Épice / poussière
      if (!reduced) {
        var spd = Math.hypot(mouse.vx, mouse.vy);
        for (var p = 0; p < particles.length; p++) {
          var q = particles[p];
          var wind = (.22 + q.depth * .9) * 60;
          q.vx += (wind - q.vx) * dt * .8;
          q.vy += (Math.sin(time * .8 + q.ph) * 8 - q.vy) * dt;
          if (mouse.inside) {
            var dx = q.x - mouse.px, dy = q.y - mouse.py, d2 = dx * dx + dy * dy, R = 150;
            if (d2 < R * R) {
              var d = Math.sqrt(d2) || 1, f = (1 - d / R);
              q.vx += (dx / d * 220 * f + mouse.vx * 2.4 * f) * dt * (1 + spd * .002);
              q.vy += (dy / d * 160 * f + mouse.vy * 2.4 * f) * dt;
            }
          }
          q.x += q.vx * dt; q.y += q.vy * dt;
          if (q.x > W + 20) { q.x = -20; q.y = H * (.35 + Math.random() * .65); }
          if (q.x < -30) q.x = W + 20;
          if (q.y < H * .2) q.y = H * .2; if (q.y > H + 10) q.y = H * .4;
          ctx.fillStyle = rgb(cur.dust, q.a * (.65 + .35 * Math.sin(time * 2 + q.ph)));
          ctx.fillRect(q.x, q.y, q.s, q.s * .8);
        }
        mouse.vx *= .9; mouse.vy *= .9;
      }
    }

    function moon(x, y, r, a, phase) {
      ctx.save();
      ctx.globalAlpha = a;
      var g = ctx.createRadialGradient(x, y, r * .2, x, y, r * 4);
      g.addColorStop(0, "rgba(255,240,215,.16)"); g.addColorStop(1, "rgba(255,240,215,0)");
      ctx.fillStyle = g; ctx.fillRect(x - r * 4, y - r * 4, r * 8, r * 8);
      ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fillStyle = "#efe2cb"; ctx.fill();
      ctx.beginPath(); ctx.arc(x + r * phase, y - r * .15, r * .98, 0, 6.283); ctx.fillStyle = "rgba(10,8,14,.78)"; ctx.fill();
      ctx.restore();
    }

    function loop(now) { draw(now); updateWorm(Math.min(.05, 1 / 60)); requestAnimationFrame(loop); }

    function isBackground(target) {
      return !target.closest("a,button,input,select,textarea,iframe,label,summary,details,.panel,.card,.path,.trailer,.faction,.term,.stats,.table-wrap,.theme,.cmp,.book,.site-header,#player,#gate,.countdown,.no-thump,p,li,h1,h2,h3,h4,blockquote,dl,img,svg");
    }

    function init() {
      cv = document.getElementById("sky");
      if (!cv) { cv = document.createElement("canvas"); cv.id = "sky"; document.body.prepend(cv); }
      ctx = cv.getContext("2d");
      setTheme(document.documentElement.getAttribute("data-theme") || "dusk");
      resize();
      window.addEventListener("resize", function () { resize(); if (reduced) draw(performance.now()); });
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("pointermove", function (e) {
        mouse.vx = e.clientX - mouse.px; mouse.vy = e.clientY - mouse.py;
        mouse.px = e.clientX; mouse.py = e.clientY; mouse.inside = true;
        mouse.x = e.clientX / W; mouse.y = e.clientY / H;
      }, { passive: true });
      document.addEventListener("pointerleave", function () { mouse.inside = false; });
      document.addEventListener("click", function (e) {
        if (!isBackground(e.target)) return;
        var x = e.clientX, time = (performance.now() - t0) / 1000;
        ripples.push({ x: x, y: Math.max(e.clientY, duneY(3, x, time) + 8), t: time });
        var now = Date.now();
        thumps = thumps.filter(function (tt) { return now - tt < 5000; });
        thumps.push(now);
        if (worm) return;
        if (thumps.length >= 3) { thumps = []; toast(t("thump")[2], 1500); setTimeout(function () { summonWorm(x); }, 500); }
        else toast(t("thump")[thumps.length - 1], 1100);
      });
      onScroll();
      nextFar = 12 + Math.random() * 20;
      if (reduced) draw(performance.now()); else requestAnimationFrame(loop);
    }

    return { init: init, setTheme: setTheme, summonWorm: summonWorm, refresh: onScroll };
  })();

  /* =========================================================
     LECTEUR D'AMBIANCE (YouTube IFrame API)
     Vidéo officielle : « DUNE Official Soundtrack | Full Album »
     WaterTower Music — https://www.youtube.com/watch?v=uTmBeR32GRA
     ========================================================= */
  var Music = (function () {
    var VID = "uTmBeR32GRA";
    var START = 189; // 3:09 → « Herald of the Change »
    var TRACKS = [
      ["Dream of Arrakis", 0], ["Herald of the Change", 189], ["Bene Gesserit", 489], ["Gom Jabbar", 724],
      ["The One", 845], ["Leaving Caladan", 996], ["Arrakeen", 1110], ["Ripples in the Sand", 1246],
      ["Visions of Chani", 1562], ["Night on Arrakis", 1829], ["Armada", 2132], ["Burning Palms", 2442],
      ["Stranded", 2687], ["Blood for Blood", 2744], ["The Fall", 2894], ["Holy War", 3046],
      ["Sanctuary", 3307], ["Premonition", 3417], ["Ornithopter", 3627], ["Sandstorm", 3742],
      ["Stillsuits", 3896], ["My Road Leads into the Desert", 4228]
    ];
    var st = store.get("arrakis-music", { on: false, t: START, vol: 55, decided: false });
    var root, player = null, ready = false, wantPlay = false, apiLoading = false, failed = false;
    var playing = false, ducked = false;

    var ICON = {
      play: '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l13-7.5z"/></svg>',
      pause: '<svg viewBox="0 0 24 24"><path d="M6 4h4.5v16H6zM13.5 4H18v16h-4.5z"/></svg>',
      next: '<svg viewBox="0 0 24 24"><path d="M5 5v14l10-7zM16 5h3v14h-3z"/></svg>',
      prev: '<svg viewBox="0 0 24 24"><path d="M19 5v14L9 12zM5 5h3v14H5z"/></svg>',
      list: '<svg viewBox="0 0 24 24"><path d="M4 6h12v2H4zm0 5h12v2H4zm0 5h8v2H4zm14-6v7.2a2.5 2.5 0 1 0 2 2.45V8h2V6h-4z"/></svg>'
    };

    function fmt(s) { s = Math.max(0, Math.floor(s)); var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(x).padStart(2, "0"); }
    function trackAt(sec) { var idx = 0; for (var i = 0; i < TRACKS.length; i++) if (sec >= TRACKS[i][1] - .5) idx = i; return idx; }

    function build() {
      root = document.getElementById("player");
      if (root) return;
      root = document.createElement("div");
      root.id = "player";
      root.innerHTML =
        '<button class="pl-resume" type="button"></button>' +
        '<div class="pl-panel" role="dialog" aria-label="Playlist">' +
          '<div class="pl-video"><div id="yt-ambient"></div></div>' +
          '<ul class="pl-tracks"></ul>' +
          '<p class="pl-note"></p>' +
        '</div>' +
        '<div class="pl-bar">' +
          '<button class="pl-btn main" data-a="toggle" type="button"></button>' +
          '<div class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i></div>' +
          '<div class="pl-info" data-a="open"><b class="pl-track"></b><small class="pl-album"></small></div>' +
          '<button class="pl-btn small hide-sm" data-a="prev" type="button">' + ICON.prev + '</button>' +
          '<button class="pl-btn small" data-a="next" type="button">' + ICON.next + '</button>' +
          '<input class="pl-vol" type="range" min="0" max="100" step="1">' +
          '<button class="pl-btn small" data-a="open" type="button">' + ICON.list + '</button>' +
        '</div>';
      document.body.appendChild(root);
      var ul = root.querySelector(".pl-tracks");
      TRACKS.forEach(function (tr, i) {
        var li = document.createElement("li");
        li.innerHTML = '<button type="button" data-seek="' + tr[1] + '"><em style="font-style:normal;color:var(--muted);width:20px">' + (i + 1) + '</em>' + tr[0] + '<span>' + fmt(tr[1]) + '</span></button>';
        ul.appendChild(li);
      });
      var vol = root.querySelector(".pl-vol");
      vol.value = st.vol;
      vol.addEventListener("input", function () { st.vol = +vol.value; save(); if (ready) player.setVolume(st.vol); });
      root.addEventListener("click", function (e) {
        var b = e.target.closest("[data-a],[data-seek],.pl-resume"); if (!b) return;
        if (b.classList.contains("pl-resume")) { play(); return; }
        var a = b.getAttribute("data-a");
        if (b.hasAttribute("data-seek")) { seek(+b.getAttribute("data-seek")); return; }
        if (a === "toggle") toggle();
        else if (a === "next") step(1);
        else if (a === "prev") step(-1);
        else if (a === "open") root.classList.toggle("open");
      });
      document.addEventListener("click", function (e) { if (root.classList.contains("open") && !e.target.closest("#player")) root.classList.remove("open"); });
      labels();
    }

    function labels() {
      if (!root) return;
      var tb = root.querySelector("[data-a=toggle]");
      tb.innerHTML = playing ? ICON.pause : ICON.play;
      tb.setAttribute("aria-label", playing ? t("pause") : t("play"));
      root.querySelector("[data-a=next]").setAttribute("aria-label", t("next"));
      root.querySelector("[data-a=prev]").setAttribute("aria-label", t("prev"));
      root.querySelector(".pl-vol").setAttribute("aria-label", t("vol"));
      root.querySelector("button[data-a=open]").setAttribute("aria-label", t("open"));
      root.querySelector(".pl-resume").textContent = t("resume");
      root.querySelector(".pl-album").textContent = t("album");
      var note = root.querySelector(".pl-note");
      note.innerHTML = failed
        ? t("embedErr") + '<a href="https://www.youtube.com/watch?v=' + VID + '&t=' + START + 's" target="_blank" rel="noopener">' + t("embedLink") + '</a>'
        : t("note") + ' <a href="https://www.youtube.com/watch?v=' + VID + '" target="_blank" rel="noopener">YouTube ↗</a>';
      updateTrack();
    }

    function updateTrack() {
      if (!root) return;
      var i = trackAt(st.t);
      root.querySelector(".pl-track").textContent = TRACKS[i][0];
      root.querySelectorAll(".pl-tracks button").forEach(function (b, j) { b.classList.toggle("cur", j === i); });
    }

    function save() { store.set("arrakis-music", st); }

    function loadAPI() {
      if (window.YT && window.YT.Player) { create(); return; }
      if (apiLoading) return;
      apiLoading = true;
      var prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = function () { if (prev) prev(); create(); Trailers.apiReady(); };
      var s = document.createElement("script");
      s.src = "https://www.youtube.com/iframe_api";
      s.onerror = function () { failed = true; labels(); };
      document.head.appendChild(s);
    }

    function create() {
      if (player) return;
      var vars = { start: Math.floor(st.t || START), autoplay: 0, controls: 1, rel: 0, playsinline: 1, modestbranding: 1 };
      if (/^https?:$/.test(location.protocol)) vars.origin = location.origin;
      player = new YT.Player("yt-ambient", {
        host: "https://www.youtube-nocookie.com",
        videoId: VID,
        playerVars: vars,
        events: {
          onReady: function () {
            ready = true;
            player.setVolume(st.vol);
            if (wantPlay || st.on) {
              player.playVideo();
              setTimeout(function () { if (!playing && st.on) root.classList.add("needs-resume"); }, 2200);
            }
          },
          onStateChange: function (e) {
            if (e.data === 1) { playing = true; st.on = true; ducked = false; root.classList.add("on"); root.classList.remove("needs-resume"); }
            else if (e.data === 2) { playing = false; if (!ducked) st.on = false; root.classList.remove("on"); }
            else if (e.data === 0) { player.seekTo(START, true); player.playVideo(); }
            save(); labels();
          },
          onError: function () { failed = true; playing = false; root.classList.remove("on", "needs-resume"); labels(); }
        }
      });
      setInterval(function () {
        if (ready && player && player.getCurrentTime) {
          var c = player.getCurrentTime();
          if (c > 0) { st.t = c; save(); updateTrack(); }
        }
      }, 1000);
    }

    function play() { st.on = true; wantPlay = true; save(); if (ready) player.playVideo(); else loadAPI(); }
    function pause() { st.on = false; wantPlay = false; save(); if (ready) player.pauseVideo(); }
    function toggle() { if (playing) pause(); else play(); }
    function seek(sec) { st.t = sec; save(); updateTrack(); if (ready) { player.seekTo(sec, true); player.playVideo(); } else { wantPlay = true; loadAPI(); } }
    function step(d) {
      var i = trackAt(ready ? player.getCurrentTime() : st.t) + d;
      if (i < 0) i = TRACKS.length - 1; if (i >= TRACKS.length) i = 0;
      seek(TRACKS[i][1]);
    }
    function duck() { if (playing && ready) { ducked = true; player.pauseVideo(); return true; } return false; }
    function unduck() { if (ducked && ready) { ducked = false; player.playVideo(); } }

    function gate() {
      if (st.decided || document.getElementById("gate")) return;
      var g = document.createElement("div");
      g.id = "gate";
      g.innerHTML =
        '<div class="g-inner">' +
          '<svg class="g-sigil" viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="1"><circle cx="50" cy="50" r="46"/><circle cx="50" cy="50" r="38" stroke-dasharray="2 4"/><path d="M50 8 L58 50 L50 92 L42 50 Z"/><path d="M8 50 L50 42 L92 50 L50 58 Z" opacity=".6"/><circle cx="50" cy="50" r="7"/></svg>' +
          '<h2>' + t("gateTitle") + '</h2>' +
          '<p>' + t("gateText") + '</p>' +
          '<div class="btn-row"><button class="btn primary" data-g="1" type="button"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l13-7.5z"/></svg>' + t("gateSound") + '</button>' +
          '<button class="btn" data-g="0" type="button">' + t("gateSilent") + '</button></div>' +
          '<small>' + t("gateSmall") + '</small>' +
        '</div>';
      document.body.appendChild(g);
      g.addEventListener("click", function (e) {
        var b = e.target.closest("[data-g]"); if (!b) return;
        st.decided = true; save();
        if (b.getAttribute("data-g") === "1") play();
        g.classList.add("gone");
        setTimeout(function () { g.remove(); }, 1300);
      });
    }

    function init() {
      build();
      if (!isFile) loadAPI(); else { failed = true; labels(); }
      if (!isFile) gate();
    }

    return { init: init, play: play, pause: pause, seek: seek, duck: duck, unduck: unduck, labels: labels, isPlaying: function () { return playing; } };
  })();

  /* =========================================================
     BANDES-ANNONCES (aperçu illustré → lecteur YouTube)
     ========================================================= */
  var Trailers = (function () {
    var queue = [];
    function start(el) {
      if (el.classList.contains("playing")) return;
      var id = el.getAttribute("data-yt");
      el.classList.add("playing");
      var holder = document.createElement("div");
      holder.className = "yt-holder";
      holder.style.cssText = "position:absolute;inset:0;z-index:3";
      var inner = document.createElement("div");
      holder.appendChild(inner);
      el.appendChild(holder);
      var fb = el.querySelector(".yt-fallback");
      if (fb) fb.innerHTML = t("trailerFail") + '&nbsp;<a href="https://www.youtube.com/watch?v=' + id + '" target="_blank" rel="noopener">YouTube ↗</a>';
      if (isFile) { el.classList.add("failed"); return; }
      var make = function () {
        var vars = { autoplay: 1, rel: 0, playsinline: 1, modestbranding: 1 };
        if (/^https?:$/.test(location.protocol)) vars.origin = location.origin;
        var p = new YT.Player(inner, {
          host: "https://www.youtube-nocookie.com", videoId: id, width: "100%", height: "100%", playerVars: vars,
          events: {
            onStateChange: function (e) {
              if (e.data === 1) { if (Music.duck()) toast(t("musicPaused"), 2200); }
              if (e.data === 0) Music.unduck();
            },
            onError: function () { el.classList.add("failed"); }
          }
        });
        var f = holder.querySelector("iframe"); if (f) { f.style.width = "100%"; f.style.height = "100%"; }
        return p;
      };
      var plain = function () {
        // Repli : iframe simple si l'API YouTube n'est pas disponible
        if (holder.querySelector("iframe")) return;
        var f = document.createElement("iframe");
        f.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0&playsinline=1";
        f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
        f.title = "YouTube";
        f.style.cssText = "position:absolute;inset:0;width:100%;height:100%;border:0";
        holder.innerHTML = ""; holder.appendChild(f);
        if (Music.duck()) toast(t("musicPaused"), 2200);
      };
      if (window.YT && window.YT.Player) make();
      else { queue.push(make); setTimeout(function () { if (!holder.querySelector("iframe")) { queue = queue.filter(function (q) { return q !== make; }); plain(); } }, 3500); }
    }
    function bind(scope) {
      scope.querySelectorAll(".trailer[data-yt]").forEach(function (el) {
        el.setAttribute("tabindex", "0"); el.setAttribute("role", "button");
        el.addEventListener("click", function () { start(el); });
        el.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); start(el); } });
      });
    }
    function apiReady() { while (queue.length) queue.shift()(); }
    return { bind: bind, apiReady: apiReady };
  })();

  /* =========================================================
     INITIALISATION PAR PAGE
     ========================================================= */
  var revealObs;
  function initPage() {
    var main = document.getElementById("main");
    if (!main) return;
    Sky.setTheme(document.documentElement.getAttribute("data-theme") || "dusk");
    Sky.refresh();
    Music.labels();

    // Bandeau d'avertissement pour l'ouverture en file://
    if (isFile && !main.querySelector(".local-note")) {
      var n = document.createElement("div"); n.className = "local-note"; n.innerHTML = "⚠ " + t("localNote");
      main.parentNode.insertBefore(n, main);
    }

    // Titre hero : découpe en lettres
    main.querySelectorAll("[data-split]").forEach(function (h) {
      var txt = h.textContent; h.textContent = ""; h.setAttribute("aria-label", txt);
      Array.prototype.forEach.call(txt, function (c, i) {
        var s = document.createElement("span"); s.className = "ch"; s.setAttribute("aria-hidden", "true");
        s.textContent = c === " " ? " " : c; s.style.animationDelay = (0.25 + i * 0.12) + "s"; h.appendChild(s);
      });
    });

    // Apparitions au défilement
    if (revealObs) revealObs.disconnect();
    revealObs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add("in");
          e.target.querySelectorAll("[data-count]").forEach(countUp);
          if (e.target.hasAttribute("data-count")) countUp(e.target);
          revealObs.unobserve(e.target);
        }
      });
    }, { threshold: .12, rootMargin: "0px 0px -40px 0px" });
    main.querySelectorAll(".reveal").forEach(function (el) { if (reduced) { el.classList.add("in"); el.querySelectorAll("[data-count]").forEach(countUp); } else revealObs.observe(el); });

    // Inclinaison 3D + reflet
    main.querySelectorAll(".tilt").forEach(function (el) {
      el.addEventListener("pointermove", function (e) {
        if (reduced) return;
        var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        el.style.transform = "perspective(900px) rotateY(" + ((x - .5) * 10) + "deg) rotateX(" + ((.5 - y) * 8) + "deg) translateY(-4px)";
        el.style.setProperty("--gx", (x * 100) + "%"); el.style.setProperty("--gy", (y * 100) + "%");
      });
      el.addEventListener("pointerleave", function () { el.style.transform = ""; });
    });

    // Couvertures de livres qui suivent la souris
    main.querySelectorAll(".book").forEach(function (b) {
      var c = b.querySelector(".cover"); if (!c) return;
      b.addEventListener("pointermove", function (e) {
        var r = c.getBoundingClientRect(), x = (e.clientX - (r.left + r.width / 2)) / window.innerWidth, y = (e.clientY - (r.top + r.height / 2)) / window.innerHeight;
        c.style.setProperty("--ry", (-8 + x * 26) + "deg"); c.style.setProperty("--rx", (2 - y * 14) + "deg");
      });
      b.addEventListener("pointerleave", function () { c.style.removeProperty("--ry"); c.style.removeProperty("--rx"); });
    });

    // Factions : retournement au toucher
    main.querySelectorAll(".faction").forEach(function (f) {
      f.setAttribute("tabindex", "0");
      f.addEventListener("click", function () { f.classList.toggle("flipped"); });
    });

    // Spoilers
    main.querySelectorAll(".spoiler").forEach(function (s) {
      var b = s.querySelector("button");
      if (b) { b.textContent = t("spoilerOpen"); b.addEventListener("click", function () { s.classList.add("open"); }); }
    });

    // Countdown
    main.querySelectorAll("[data-countdown]").forEach(countdown);

    // Bandes-annonces
    Trailers.bind(main);

    // Boutons « écouter dans le lecteur »
    main.querySelectorAll("[data-play-at]").forEach(function (b) {
      b.addEventListener("click", function () { Music.seek(+b.getAttribute("data-play-at")); });
    });

    // Bouton marteleur
    main.querySelectorAll("[data-worm]").forEach(function (b) {
      b.addEventListener("click", function () { toast(t("wormHint"), 1800); window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" }); setTimeout(function () { Sky.summonWorm(); }, 600); });
    });

    // Navigation des livres (section active)
    var bn = main.querySelector(".book-nav");
    if (bn) {
      var links = bn.querySelectorAll("a");
      var obs = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) links.forEach(function (a) { a.classList.toggle("on", a.getAttribute("href") === "#" + e.target.id); }); });
      }, { rootMargin: "-45% 0px -50% 0px" });
      main.querySelectorAll(".book[id]").forEach(function (b) { obs.observe(b); });
    }

    // Œil de machine (page IA)
    var eye = main.querySelector(".machine-eye");
    if (eye) {
      var iris = eye.querySelector(".iris");
      window.addEventListener("pointermove", function onEye(e) {
        if (!document.body.contains(eye)) { window.removeEventListener("pointermove", onEye); return; }
        var r = eye.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        var dx = e.clientX - cx, dy = e.clientY - cy, d = Math.hypot(dx, dy) || 1, m = Math.min(16, d / 18);
        iris.setAttribute("transform", "translate(" + (dx / d * m).toFixed(1) + " " + (dy / d * m).toFixed(1) + ")");
      });
    }

    // Quiz (page du jeu)
    main.querySelectorAll(".quiz").forEach(quiz);

    // Lien actif du menu
    var page = document.documentElement.getAttribute("data-page");
    document.querySelectorAll(".nav a").forEach(function (a) {
      if (a.getAttribute("data-page") === page) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
  }

  function countUp(el) {
    if (el.dataset.done) return; el.dataset.done = "1";
    var target = parseFloat(el.getAttribute("data-count")), dec = +(el.getAttribute("data-dec") || 0);
    var pre = el.getAttribute("data-pre") || "", suf = el.getAttribute("data-suf") || "", noGroup = el.hasAttribute("data-nogroup");
    var loc = lang() === "fr" ? "fr-FR" : "en-US";
    var fmtN = function (v) { return noGroup ? v.toFixed(dec).replace(".", lang() === "fr" ? "," : ".") : v.toLocaleString(loc, { minimumFractionDigits: dec, maximumFractionDigits: dec }); };
    if (reduced) { el.textContent = pre + fmtN(target) + suf; return; }
    var t1 = performance.now(), dur = 1800;
    (function f(now) {
      var k = Math.min(1, (now - t1) / dur), e = 1 - Math.pow(1 - k, 4);
      el.textContent = pre + fmtN(target * e) + suf;
      if (k < 1) requestAnimationFrame(f);
    })(t1);
  }

  var cdTimers = [];
  function countdown(el) {
    var target = new Date(el.getAttribute("data-countdown")).getTime();
    var mini = el.classList.contains("cd-mini");
    var u = t("cdUnits");
    if (mini) el.innerHTML = '<b data-k="d">0</b><span>' + u[0] + '</span><b data-k="h">0</b><span>h</span><b data-k="m">0</b><span>min</span>';
    else el.innerHTML = u.map(function (lab, i) { return '<div class="cd-cell"><b data-k="' + "dhms"[i] + '">00</b><span>' + lab + '</span></div>'; }).join("");
    var prev = {};
    function tick() {
      if (!document.body.contains(el)) { clearInterval(id); return; }
      var diff = target - Date.now();
      if (diff <= 0) { el.innerHTML = '<div class="cd-cell" style="min-width:260px"><b style="font-size:clamp(1.6rem,4vw,2.6rem)">' + t("cdDone") + '</b></div>'; clearInterval(id); return; }
      var v = { d: Math.floor(diff / 864e5), h: Math.floor(diff / 36e5) % 24, m: Math.floor(diff / 6e4) % 60, s: Math.floor(diff / 1e3) % 60 };
      Object.keys(v).forEach(function (k) {
        var b = el.querySelector('[data-k="' + k + '"]'); if (!b) return;
        var txt = k === "d" ? String(v[k]) : String(v[k]).padStart(2, "0");
        if (prev[k] !== txt) { b.textContent = txt; if (!mini && prev[k] != null) { var c = b.parentNode; c.classList.remove("tick"); void c.offsetWidth; c.classList.add("tick"); } prev[k] = txt; }
      });
    }
    var id = setInterval(tick, 1000); tick(); cdTimers.push(id);
  }

  function quiz(q) {
    var score = {}, steps = q.querySelectorAll(".quiz-q"), i = 0;
    q.addEventListener("click", function (e) {
      var b = e.target.closest("[data-v]"); if (b) {
        b.getAttribute("data-v").split(" ").forEach(function (k) { score[k] = (score[k] || 0) + 1; });
        steps[i].classList.remove("on"); i++;
        if (i < steps.length) steps[i].classList.add("on");
        else {
          var best = Object.keys(score).sort(function (a, c) { return score[c] - score[a]; })[0];
          var r = q.querySelector('.quiz-result[data-r="' + best + '"]') || q.querySelector(".quiz-result");
          r.classList.add("on");
        }
      }
      if (e.target.closest("[data-restart]")) {
        score = {}; i = 0;
        q.querySelectorAll(".quiz-result").forEach(function (r) { r.classList.remove("on"); });
        steps.forEach(function (s, j) { s.classList.toggle("on", j === 0); });
      }
    });
  }

  /* =========================================================
     EN-TÊTE : menu mobile + barre de progression
     ========================================================= */
  function initChrome() {
    document.addEventListener("click", function (e) {
      if (e.target.closest(".burger")) { document.body.classList.toggle("menu-open"); return; }
      if (e.target.closest(".nav a")) document.body.classList.remove("menu-open");
      var lg = e.target.closest("[data-lang]"); if (lg) store.lset("arrakis-lang", lg.getAttribute("data-lang"));
    });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") { document.body.classList.remove("menu-open"); var p = document.getElementById("player"); if (p) p.classList.remove("open"); } });
  }

  /* =========================================================
     NAVIGATION SANS RECHARGEMENT (garde la musique en vie)
     ========================================================= */
  var Nav = (function () {
    var busy = false;
    function sameSite(a) {
      if (!a || a.target === "_blank" || a.hasAttribute("download") || a.hasAttribute("data-noswap")) return false;
      var href = a.getAttribute("href"); if (!href || href.charAt(0) === "#" || /^(mailto|tel|javascript):/.test(href)) return false;
      var u = new URL(a.href, location.href);
      if (u.origin !== location.origin) return false;
      if (u.pathname === location.pathname && u.hash) return false;
      return /\.html$|\/$/.test(u.pathname);
    }
    function go(url, push) {
      if (busy) return; busy = true;
      document.documentElement.classList.add("swapping");
      fetch(url, { credentials: "same-origin" }).then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (html) {
        var doc = new DOMParser().parseFromString(html, "text/html");
        var nsw = doc.getElementById("swap"), osw = document.getElementById("swap");
        if (!nsw || !osw) throw 0;
        osw.style.transition = "opacity .35s"; osw.style.opacity = "0";
        setTimeout(function () {
          osw.innerHTML = nsw.innerHTML;
          document.title = doc.title;
          ["lang", "data-theme", "data-page"].forEach(function (k) { var v = doc.documentElement.getAttribute(k); if (v) document.documentElement.setAttribute(k, v); });
          var md = doc.querySelector('meta[name="description"]'), od = document.querySelector('meta[name="description"]');
          if (md && od) od.setAttribute("content", md.getAttribute("content"));
          var ni = doc.querySelector('link[rel="icon"]'), oi = document.querySelector('link[rel="icon"]');
          if (ni && oi) oi.setAttribute("href", new URL(ni.getAttribute("href"), url).href);
          if (push) history.pushState({}, "", url);
          var u = new URL(url, location.href);
          if (u.hash && document.querySelector(u.hash)) document.querySelector(u.hash).scrollIntoView();
          else window.scrollTo(0, 0);
          initPage();
          osw.style.opacity = "1";
          document.documentElement.classList.remove("swapping");
          busy = false;
        }, 300);
      }).catch(function () { location.href = url; });
    }
    function init() {
      if (isFile || !window.fetch || !window.history.pushState) return;
      document.addEventListener("click", function (e) {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        var a = e.target.closest("a"); if (!sameSite(a)) return;
        e.preventDefault(); go(a.href, true);
      });
      window.addEventListener("popstate", function () { go(location.href, false); });
    }
    return { init: init };
  })();

  /* ---------- Démarrage ---------- */
  function boot() {
    Sky.init();
    initChrome();
    Music.init();
    Nav.init();
    initPage();
    window.Arrakis = { summonWorm: Sky.summonWorm, music: Music };
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
