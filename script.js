/* =====================================================================
   EA Estructuras y Herrerías · «DEL PLANO A LA OBRA»
   JS propio (sin dependencias). anime.js 3.2.2 es opcional (solo íconos de pilares).
   Principios: contenido visible por defecto, todo con respaldo, un solo rAF de scroll.
   ===================================================================== */
(function () {
  'use strict';

  /* ---------- WhatsApp: ÚNICA constante del número ---------- */
  const WA_NUMBER = '525525639482';

  const root = document.documentElement;
  const MOTION = !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  root.classList.add('js');
  if (MOTION) root.classList.add('motion');
  window.__eaOk = true;

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
  const rand = (a, b) => a + Math.random() * (b - a);
  const FINE = window.matchMedia && matchMedia('(hover:hover) and (pointer:fine)').matches;

  const mouse = { x: 0, y: 0, sx: 0, sy: 0, px: -999, py: -999 };
  let readyAt = 0;

  /* ---------- 1. WhatsApp ---------- */
  function initWA() {
    const els = $$('[data-wa]');
    if (!WA_NUMBER) {
      els.forEach(e => { e.hidden = true; });
      const f = $('#waFloat'); if (f) f.hidden = true;
      const b = $('#formBtn'); if (b) b.hidden = true;
      const n = $('#formNote'); if (n) n.textContent = 'Escríbenos o llámanos con los datos de contacto.';
      return;
    }
    els.forEach(a => {
      a.href = 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(a.dataset.wa);
      a.target = '_blank';
      a.rel = 'noopener';
    });
    // Burbuja una sola vez por sesión
    try {
      if (!sessionStorage.getItem('eaBubble')) {
        setTimeout(() => {
          const bub = $('#waBubble'); if (!bub) return;
          bub.classList.add('show');
          sessionStorage.setItem('eaBubble', '1');
          setTimeout(() => bub.classList.remove('show'), 6000);
        }, 5000);
      }
    } catch (e) { /* sessionStorage no disponible */ }
  }

  /* ---------- 2. Cargador ---------- */
  function initLoader() {
    const n = $('#cargaN'), L = $('#cargador');
    const t0 = performance.now(), dur = MOTION ? 1500 : 300;
    (function tick(now) {
      const p = clamp((now - t0) / dur);
      if (n) n.textContent = String(Math.round(ease(p) * 100)).padStart(3, '0') + '%';
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
    setTimeout(() => { readyAt = performance.now(); root.classList.add('ready'); }, MOTION ? 1800 : 500);
    setTimeout(() => { if (L && L.parentNode) L.parentNode.removeChild(L); }, MOTION ? 2500 : 1000);
  }

  /* ---------- 3. Revelados (IO + respaldo por geometría) ---------- */
  const reveals = $$('.reveal');
  function showReveal(el) {
    if (el.classList.contains('is-in')) return;
    const d = el.dataset.delay;
    const inn = el.querySelector(':scope > .reveal__in');
    if (d) { el.style.transitionDelay = d + 'ms'; if (inn) inn.style.transitionDelay = d + 'ms'; }
    el.classList.add('is-in');
    setTimeout(() => {
      el.style.transitionDelay = '';
      if (inn) inn.style.transitionDelay = '';
      el.classList.add('rv-done');
    }, 1800);
  }
  function sweepReveals() {
    const vh = innerHeight;
    for (let i = 0; i < reveals.length; i++) {
      const el = reveals[i];
      if (el.classList.contains('is-in')) continue;
      const r = el.getBoundingClientRect();
      if (r.top < vh * 0.96 && r.bottom > 0) showReveal(el);
    }
  }
  function initReveal() {
    if (!('IntersectionObserver' in window)) { reveals.forEach(showReveal); return; }
    const io = new IntersectionObserver(es => {
      es.forEach(e => { if (e.isIntersecting) { showReveal(e.target); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    reveals.forEach(el => io.observe(el));
    setTimeout(sweepReveals, 2000);
    setTimeout(sweepReveals, 4500);
    window.addEventListener('load', () => setTimeout(sweepReveals, 2000));
  }

  /* ---------- 4. Header, menú, navegación activa ---------- */
  const hdr = $('#hdr');
  let lastY = scrollY;
  function initMenu() {
    const burger = $('#burger'), menu = $('#menu');
    if (!burger || !menu) return;
    const set = open => {
      root.classList.toggle('menu-open', open);
      burger.setAttribute('aria-expanded', open);
      burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      menu.setAttribute('aria-hidden', !open);
    };
    burger.addEventListener('click', () => set(!root.classList.contains('menu-open')));
    $$('a', menu).forEach(a => a.addEventListener('click', () => set(false)));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
    matchMedia('(min-width:1100px)').addEventListener && matchMedia('(min-width:1100px)').addEventListener('change', e => { if (e.matches) set(false); });
  }
  function initActiveNav() {
    if (!('IntersectionObserver' in window)) return;
    const links = $$('.hdr__nav a');
    const map = {};
    links.forEach(a => { map[a.getAttribute('href').slice(1)] = a; });
    const io = new IntersectionObserver(es => {
      es.forEach(e => {
        if (e.isIntersecting && map[e.target.id]) {
          links.forEach(l => l.removeAttribute('aria-current'));
          map[e.target.id].setAttribute('aria-current', 'true');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(map).forEach(id => { const s = document.getElementById(id); if (s) io.observe(s); });
  }

  /* ---------- 5. Motor de escena + scroll (un solo rAF) ---------- */
  const scenes = $$('[data-scene]').map(el => ({ el, type: el.dataset.scene, p: -1 }));
  const progBar = $('.progreso i');
  const hero = $('#inicio');
  const collage = $('#collage');
  const pieces = $$('.pieza[data-speed]');
  const marqM = $('#marqMuebles');
  let marqMTrack = null, marqMHalf = 0;
  let ticking = false;

  // Estados de cada escena
  const mani = { words: [], pilares: $$('.pilar') };
  const proc = { pasos: $$('.paso'), nodes: $$('.rail__node'), step: -1, chip: $('#hudChip') };
  const puerta = { el: $('#puerta'), open: false };
  const ruta = { steps: $$('.rstep') };

  function splitManifiesto() {
    const h = $('.mani__txt');
    if (!h || !MOTION) return;
    const frag = document.createDocumentFragment();
    h.childNodes.forEach(n => {
      if (n.nodeType === 3) {
        n.textContent.split(/(\s+)/).forEach(tok => {
          if (!tok) return;
          if (/^\s+$/.test(tok)) { frag.appendChild(document.createTextNode(' ')); return; }
          const s = document.createElement('span'); s.className = 'w'; s.textContent = tok; frag.appendChild(s);
        });
      } else if (n.nodeType === 1) {
        const s = document.createElement('span'); s.className = 'w kw'; s.textContent = n.textContent; frag.appendChild(s);
      }
    });
    h.textContent = '';
    h.appendChild(frag);
    mani.words = $$('.w', h);
  }

  function sceneProgress(el) {
    const r = el.getBoundingClientRect(), vh = innerHeight;
    const total = r.height - vh;
    if (total > vh * 0.15) return clamp(-r.top / total);
    return clamp((vh - r.top) / Math.max(1, r.height));
  }

  const handlers = {
    mani(s, p) {
      const a = clamp((p - 0.05) / 0.65), n = mani.words.length;
      const lit = Math.floor(a * (n + 2));
      for (let i = 0; i < n; i++) mani.words[i].classList.toggle('on', i < lit);
      const pil = clamp((p - 0.7) / 0.3);
      mani.pilares.forEach((el, i) => {
        const on = pil > i * 0.2 + 0.02;
        el.classList.toggle('on', on);
        if (on && !el._d) {
          el._d = 1;
          if (window.anime) {
            el.classList.add('via-anime');
            try {
              anime({ targets: el.querySelectorAll('.tr'), strokeDashoffset: [1, 0], duration: 1500, easing: 'easeInOutSine', delay: anime.stagger(120) });
            } catch (e) { el.classList.remove('via-anime'); }
          }
        }
      });
    },
    proceso(s, p) {
      const exp = clamp(p / 0.16);
      s.el.style.setProperty('--exp', exp.toFixed(3));
      const raw = clamp((p - 0.16) / 0.84);
      const step = Math.min(2, Math.floor(raw * 3));
      if (step !== proc.step) {
        proc.step = step;
        proc.pasos.forEach((el, i) => el.classList.toggle('is-active', i === step));
        proc.nodes.forEach((el, i) => el.classList.toggle('is-lit', i <= step));
        if (proc.chip) proc.chip.textContent = 'PASO 0' + (step + 1) + '/03';
      }
    },
    puerta(s, p) {
      const open = ease(clamp((p - 0.12) / 0.5));
      const st = s.el.style;
      st.setProperty('--open', open.toFixed(4));
      st.setProperty('--fade', (1 - clamp((open - 0.75) / 0.25)).toFixed(3));
      st.setProperty('--w', clamp((open - 0.3) / 0.4).toFixed(3));
      const cont = clamp((open - 0.55) / 0.35);
      st.setProperty('--cont', cont.toFixed(3));
      st.setProperty('--luz', clamp(open * 1.1).toFixed(3));
      st.setProperty('--sig', clamp((p - 0.8) / 0.18).toFixed(3));
      s.el.classList.toggle('is-open', cont > 0.4);
    },
    ruta(s, p) {
      ruta.steps.forEach(el => {
        const f = parseFloat(el.style.getPropertyValue('--f')) || 0;
        el.classList.toggle('is-lit', p >= f + 0.02);
      });
    },
    foot() { /* --p lo aplica el motor */ }
  };

  function frame() {
    ticking = false;
    const vh = innerHeight, y = scrollY;
    const docH = document.documentElement.scrollHeight - vh;

    if (progBar) progBar.style.transform = 'scaleX(' + (docH > 0 ? clamp(y / docH).toFixed(4) : 0) + ')';
    if (hdr) {
      hdr.classList.toggle('is-solid', y > 40);
      const down = y > lastY + 4, up = y < lastY - 4;
      if (down && y > 200 && !root.classList.contains('menu-open')) hdr.classList.add('is-hide');
      else if (up || y < 200) hdr.classList.remove('is-hide');
      if (down || up) lastY = y;
    }

    if (MOTION) {
      if (hero) {
        const hp = clamp(y / Math.max(1, hero.offsetHeight));
        hero.style.setProperty('--hp', hp.toFixed(3));
      }
      for (let i = 0; i < scenes.length; i++) {
        const s = scenes[i];
        const r = s.el.getBoundingClientRect();
        if (r.bottom < -vh || r.top > vh * 2) continue;
        const p = sceneProgress(s.el);
        if (Math.abs(p - s.p) < 0.0005) continue;
        s.p = p;
        s.el.style.setProperty('--p', p.toFixed(4));
        const h = handlers[s.type]; if (h) h(s, p);
      }
      // Parallax del collage de muebles
      if (collage && pieces.length) {
        const r = collage.getBoundingClientRect();
        if (r.bottom > -200 && r.top < vh + 200) {
          const d = clamp(r.top + r.height / 2 - vh / 2, -500, 500);
          pieces.forEach(el => el.style.setProperty('--py', (d * parseFloat(el.dataset.speed)).toFixed(1) + 'px'));
        }
      }
      // Marquesina outline de muebles (sentido contrario al scroll)
      if (marqMTrack) {
        const r = marqM.getBoundingClientRect();
        if (r.bottom > 0 && r.top < vh) {
          if (!marqMHalf) marqMHalf = marqMTrack.scrollWidth / 2;
          const x = marqMHalf ? -marqMHalf + ((y * 0.45) % marqMHalf) : 0;
          marqMTrack.style.transform = 'translate3d(' + x.toFixed(1) + 'px,0,0)';
        }
      }
    }
    sweepReveals();
  }
  function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }

  /* ---------- 6. Marquesina gigante (acelera con el scroll) ---------- */
  function initMarqVel() {
    const m = $('#marqGiga');
    if (!m || !MOTION) return;
    const track = $('.marq__track', m);
    track.classList.add('js-driven');
    let pos = 0, dir = 1, last = scrollY, vel = 0, half = 0, vis = false, raf = 0;
    const measure = () => { half = track.scrollWidth / 2; };
    measure();
    const loop = () => {
      raf = 0;
      if (!vis || document.hidden) return;
      const d = scrollY - last; last = scrollY;
      if (d !== 0) dir = d > 0 ? 1 : -1;
      vel = lerp(vel, Math.abs(d), 0.1);
      if (half) {
        pos += dir * (half / 50 / 60 + vel * 0.6);
        pos = ((pos % half) + half) % half;
        track.style.transform = 'translate3d(' + (-pos).toFixed(1) + 'px,0,0)';
      }
      raf = requestAnimationFrame(loop);
    };
    const go = () => { if (!raf && vis) { last = scrollY; raf = requestAnimationFrame(loop); } };
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => { vis = es[0].isIntersecting; go(); }).observe(m);
    } else { vis = true; go(); }
    document.addEventListener('visibilitychange', go);
    addEventListener('resize', measure);
    addEventListener('load', measure);
  }
  function initMarqMuebles() {
    if (!marqM || !MOTION) return;
    marqMTrack = $('.marq__track', marqM);
    marqMTrack.classList.add('js-driven');
    addEventListener('resize', () => { marqMHalf = 0; });
    addEventListener('load', () => { marqMHalf = 0; });
  }

  /* ---------- 7. Canvas: Fx genérico + chispas + polvo ---------- */
  function Fx(canvas, opts) {
    if (!canvas || !canvas.getContext) return null;
    const second = opts.second || null;
    const ctx = canvas.getContext('2d');
    const ctx2 = second ? second.getContext('2d') : null;
    let w = 0, h = 0, vis = false, raf = 0, last = 0;
    function size() {
      const dprMax = innerWidth < 768 ? 1.5 : 2;
      const dpr = Math.min(window.devicePixelRatio || 1, dprMax);
      const r = canvas.getBoundingClientRect();
      w = r.width; h = r.height;
      [[canvas, ctx], [second, ctx2]].forEach(([c, cx]) => {
        if (!c) return;
        c.width = Math.max(1, Math.round(w * dpr));
        c.height = Math.max(1, Math.round(h * dpr));
        cx.setTransform(dpr, 0, 0, dpr, 0, 0);
      });
    }
    function loop(t) {
      raf = 0;
      if (!vis || document.hidden) return;
      const dt = Math.min(50, t - (last || t)); last = t;
      ctx.clearRect(0, 0, w, h);
      if (ctx2) ctx2.clearRect(0, 0, w, h);
      opts.draw(ctx, ctx2, w, h, t, dt);
      if (MOTION) raf = requestAnimationFrame(loop);
    }
    function start() { if (!raf && vis) { last = 0; raf = requestAnimationFrame(loop); } }
    size();
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => { vis = es[0].isIntersecting; if (vis) start(); }).observe(canvas);
    } else { vis = true; start(); }
    document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });
    let rt = 0;
    addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { size(); if (!MOTION) start(); }, 150); });
    return { start, size };
  }

  function Sparks(max) {
    const p = [];
    return {
      emit(x, y, n) {
        for (let i = 0; i < n && p.length < max; i++) {
          p.push({ x, y, vx: rand(-2.5, 2.5), vy: rand(-4, -1), l: 0, m: rand(40, 80) });
        }
      },
      draw(ctx) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.lineWidth = 1.4; ctx.lineCap = 'round';
        for (let i = p.length - 1; i >= 0; i--) {
          const s = p[i];
          s.vy += 0.12; s.x += s.vx; s.y += s.vy; s.l++;
          if (s.l > s.m) { p.splice(i, 1); continue; }
          const k = 1 - s.l / s.m;
          ctx.strokeStyle = k > 0.6 ? 'rgba(255,210,122,' + k.toFixed(2) + ')' : k > 0.3 ? 'rgba(255,122,26,' + Math.min(1, k + 0.25).toFixed(2) + ')' : 'rgba(255,122,26,' + (k * 2).toFixed(2) + ')';
          ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * 1.6, s.y - s.vy * 1.6); ctx.stroke();
        }
        ctx.globalCompositeOperation = 'source-over';
      }
    };
  }
  function makeDust(n) {
    return Array.from({ length: n }, () => ({ x: Math.random(), y: Math.random(), r: 1 + Math.random(), v: 0.00004 + Math.random() * 0.00007, ph: Math.random() * 6.28 }));
  }
  function drawDust(ctx, dust, w, h, t, dt, alpha) {
    ctx.fillStyle = '#E8C979';
    for (let i = 0; i < dust.length; i++) {
      const d = dust[i];
      if (MOTION) { d.y -= d.v * dt; if (d.y < -0.02) { d.y = 1.02; d.x = Math.random(); } }
      const a = (0.25 + 0.6 * (0.5 + 0.5 * Math.sin(t * 0.002 + d.ph))) * alpha;
      ctx.globalAlpha = a;
      ctx.fillRect(d.x * w, d.y * h, d.r, d.r);
    }
    ctx.globalAlpha = 1;
  }

  /* ----- HERO: wireframe de pergolado + soldadura ----- */
  function initHero() {
    const cWire = $('#heroWire'), cSp = $('#heroSparks'), tilt = $('#cardTilt');
    if (!cWire || !cSp) return;
    const W = 2, D = 1.2, H = 2.2;
    const edges = [], nodes = [];
    const E = (a, b, al) => edges.push({ a, b, al: al || 1, lama: al === 0.35 });
    [[-W, -D], [W, -D], [W, D], [-W, D]].forEach(([x, z]) => {
      E([x, 0, z], [x, H, z]);
      nodes.push([x, 0, z], [x, H, z]);
      const sx = x > 0 ? -1 : 1, sz = z > 0 ? -1 : 1;
      E([x, H - 0.7, z], [x + sx * 0.7, H, z]);
      E([x, H - 0.7, z], [x, H, z + sz * 0.7]);
      const q = 0.25;
      E([x - q, 0, z - q], [x + q, 0, z - q], 0.8); E([x + q, 0, z - q], [x + q, 0, z + q], 0.8);
      E([x + q, 0, z + q], [x - q, 0, z + q], 0.8); E([x - q, 0, z + q], [x - q, 0, z - q], 0.8);
    });
    E([-W, H, -D], [W, H, -D]); E([W, H, -D], [W, H, D]); E([W, H, D], [-W, H, D]); E([-W, H, D], [-W, H, -D]);
    for (let x = -2; x <= 2; x++) {
      E([x, H, -D], [x, H, D]);
      [-D, 0, D].forEach(z => nodes.push([x, H, z]));
    }
    [-D, 0, D].forEach(z => E([-W, H, z], [W, H, z]));
    for (let x = -2; x <= 2.001; x += 0.5) E([x, H + 0.08, -D], [x, H + 0.08, D], 0.35);

    const sparks = Sparks(innerWidth < 768 ? 70 : 120);
    const dust = makeDust(50);
    const n = edges.length, STEP = 2100 / n, DUR = 700;
    const weldable = edges.map((e, i) => i).filter(i => !edges[i].lama);
    let weld = null, nextWeld = 0;
    const TX = 0.38, ct = Math.cos(TX), st = Math.sin(TX), D0 = 8;

    function draw(ctx, ctx2, w, h, t, dt) {
      const mobile = w < 768;
      mouse.sx += (mouse.x - mouse.sx) * 0.05; mouse.sy += (mouse.y - mouse.sy) * 0.05;
      drawDust(ctx2, dust, w, h, t, dt, 1);
      if (tilt && FINE && MOTION) {
        tilt.style.setProperty('--rx', (-mouse.sy * 6).toFixed(2) + 'deg');
        tilt.style.setProperty('--ry', (mouse.sx * 6).toFixed(2) + 'deg');
      }
      const tb = MOTION ? (readyAt ? t - readyAt : -1) : 99999;
      if (tb < 0) { sparks.draw(ctx2); return; }
      const ang = MOTION ? t * 0.00025 + mouse.sx * 0.25 : 0.6;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      const sc = Math.min(w, h) * (mobile ? 0.22 : 0.17);
      const cx = w * 0.5, cy = h * (mobile ? 0.42 : 0.46);
      const aMul = mobile ? 0.55 : 1;
      const pr = p => {
        const y = p[1] - H / 2;
        const x1 = p[0] * ca + p[2] * sa, z1 = -p[0] * sa + p[2] * ca;
        const y1 = y * ct - z1 * st, z2 = y * st + z1 * ct;
        const k = D0 / (D0 - z2);
        return [cx + x1 * k * sc, cy - y1 * k * sc, z2];
      };
      ctx.lineWidth = 1.2; ctx.lineCap = 'round';
      const proj = new Array(n);
      for (let i = 0; i < n; i++) {
        const e = edges[i];
        const A = pr(e.a), B = pr(e.b);
        proj[i] = [A, B];
        const g = ease(clamp((tb - i * STEP) / DUR));
        if (g <= 0) continue;
        const dn = clamp(((A[2] + B[2]) / 2 + 3) / 6);
        const al = (0.25 + 0.65 * dn) * e.al * aMul;
        ctx.strokeStyle = 'rgba(201,162,75,' + al.toFixed(3) + ')';
        ctx.beginPath(); ctx.moveTo(A[0], A[1]);
        ctx.lineTo(A[0] + (B[0] - A[0]) * g, A[1] + (B[1] - A[1]) * g);
        ctx.stroke();
      }
      // nodos con anillo pulsante
      const na = clamp((tb - 1800) / 1000);
      if (na > 0) {
        for (let i = 0; i < nodes.length; i++) {
          const q = pr(nodes[i]);
          const dn = clamp((q[2] + 3) / 6);
          ctx.fillStyle = 'rgba(232,201,121,' + ((0.4 + 0.5 * dn) * na * aMul).toFixed(3) + ')';
          ctx.beginPath(); ctx.arc(q[0], q[1], 2.2, 0, 6.283); ctx.fill();
          const ph = ((t * 0.0008 + i * 0.37) % 2);
          if (ph < 1) {
            ctx.strokeStyle = 'rgba(201,162,75,' + ((1 - ph) * 0.5 * na * aMul).toFixed(3) + ')';
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.arc(q[0], q[1], 2.2 + ph * 9, 0, 6.283); ctx.stroke();
            ctx.lineWidth = 1.2;
          }
        }
      }
      // soldadura
      if (MOTION && tb > 3000) {
        if (!weld && t > nextWeld) { weld = { e: weldable[(Math.random() * weldable.length) | 0], t0: t }; nextWeld = t + 2200; }
        if (weld) {
          const u = (t - weld.t0) / 1200;
          if (u > 1) weld = null;
          else {
            const [A, B] = proj[weld.e];
            const x = lerp(A[0], B[0], u), y = lerp(A[1], B[1], u);
            const g = ctx2.createRadialGradient(x, y, 0, x, y, 20);
            g.addColorStop(0, 'rgba(255,179,71,1)'); g.addColorStop(0.3, 'rgba(255,122,26,.55)'); g.addColorStop(1, 'rgba(255,122,26,0)');
            ctx2.fillStyle = g; ctx2.beginPath(); ctx2.arc(x, y, 20, 0, 6.283); ctx2.fill();
            ctx2.fillStyle = '#FFB347'; ctx2.beginPath(); ctx2.arc(x, y, 3, 0, 6.283); ctx2.fill();
            sparks.emit(x, y, 6);
          }
        }
      }
      sparks.draw(ctx2);
    }
    Fx(cWire, { second: cSp, draw });
  }

  /* ----- PROCESO: chispas sobre la soldadura ----- */
  function initProcSparks() {
    const c = $('#procSparks');
    if (!c || !MOTION) return;
    const sparks = Sparks(60);
    Fx(c, {
      draw(ctx, _c2, w, h) {
        if (proc.step === 1) sparks.emit(w * 0.5, h * 0.78, 3);
        sparks.draw(ctx);
      }
    });
  }

  /* ----- CONTACTO: polvo + chispas suaves ----- */
  function initContactoFx() {
    const c = $('#contactoFx');
    if (!c) return;
    const dust = makeDust(40), sparks = Sparks(30);
    let next = 0;
    Fx(c, {
      draw(ctx, _c2, w, h, t, dt) {
        drawDust(ctx, dust, w, h, t, dt, 0.8);
        if (MOTION && t > next) { sparks.emit(rand(0.1, 0.9) * w, h * 0.96, 4); next = t + rand(700, 1500); }
        sparks.draw(ctx);
      }
    });
  }

  /* ---------- 8. Cursor, botones magnéticos, spotlight ---------- */
  function initPointer() {
    window.addEventListener('mousemove', e => {
      mouse.x = (e.clientX / innerWidth) * 2 - 1;
      mouse.y = (e.clientY / innerHeight) * 2 - 1;
      mouse.px = e.clientX; mouse.py = e.clientY;
    }, { passive: true });
    if (!FINE || !MOTION) return;

    // Cursor personalizado
    const dot = document.createElement('div'), ring = document.createElement('div');
    dot.className = 'cur-dot'; ring.className = 'cur-ring'; ring.innerHTML = '<span></span>';
    dot.setAttribute('aria-hidden', 'true'); ring.setAttribute('aria-hidden', 'true');
    document.body.append(dot, ring);
    root.classList.add('has-cursor');
    const label = $('span', ring);
    let rx = -99, ry = -99, active = false;
    document.addEventListener('mouseover', e => {
      const t = e.target.closest && e.target.closest('a,button,[data-cursor]');
      ring.classList.toggle('is-big', !!t);
      label.textContent = t && t.dataset.cursor ? t.dataset.cursor : '';
    });
    document.addEventListener('mouseleave', () => { dot.style.opacity = ring.style.opacity = 0; });
    document.addEventListener('mouseenter', () => { dot.style.opacity = ring.style.opacity = 1; });
    (function loop() {
      rx = lerp(rx, mouse.px, 0.18); ry = lerp(ry, mouse.py, 0.18);
      dot.style.transform = 'translate3d(' + mouse.px + 'px,' + mouse.py + 'px,0)';
      ring.style.transform = 'translate3d(' + rx + 'px,' + ry + 'px,0)';
      requestAnimationFrame(loop);
    })();

    // Botones magnéticos
    $$('.btn--magnetic').forEach(b => {
      b.addEventListener('mousemove', e => {
        const r = b.getBoundingClientRect();
        const dx = clamp((e.clientX - (r.left + r.width / 2)) / (r.width / 2), -1, 1);
        const dy = clamp((e.clientY - (r.top + r.height / 2)) / (r.height / 2), -1, 1);
        b.style.translate = (dx * 8).toFixed(1) + 'px ' + (dy * 8).toFixed(1) + 'px';
      });
      b.addEventListener('mouseleave', () => { b.style.translate = ''; });
    });

    // Coordenadas del HUD del proceso
    const stage = $('#procesoStage'), coords = $('#hudCoords');
    if (stage && coords) {
      let raf = 0, ev = null;
      stage.addEventListener('mousemove', e => {
        ev = e;
        if (raf) return;
        raf = requestAnimationFrame(() => {
          raf = 0;
          const r = stage.getBoundingClientRect();
          const x = Math.round(clamp((ev.clientX - r.left) / r.width) * 999), y = Math.round(clamp((ev.clientY - r.top) / r.height) * 999);
          coords.textContent = 'X ' + String(x).padStart(3, '0') + ' · Y ' + String(y).padStart(3, '0');
        });
      });
    }
  }
  function initSpotlight() {
    $$('.bcard').forEach(c => {
      c.addEventListener('mousemove', e => {
        const r = c.getBoundingClientRect();
        c.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        c.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
  }

  /* ---------- 9. Servicios: acordeón con auto-avance ---------- */
  function initAcc() {
    const row = $('#srvRow');
    if (!row) return;
    const items = $$('.srv', row);
    let cur = 0, timer = 0, resumeT = 0, paused = false, visible = false;
    const restartBar = () => {
      const bar = $('.srv__bar', items[cur]);
      if (!bar) return;
      bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = '';
    };
    const set = i => {
      cur = i;
      items.forEach((it, k) => {
        const on = k === i;
        it.classList.toggle('is-active', on);
        $('.srv__btn', it).setAttribute('aria-expanded', String(on));
      });
      restartBar();
    };
    const schedule = () => {
      clearTimeout(timer);
      if (!MOTION || paused || !visible) return;
      timer = setTimeout(() => { set((cur + 1) % items.length); schedule(); }, 6000);
    };
    const pause = () => { paused = true; clearTimeout(timer); clearTimeout(resumeT); row.classList.add('is-paused'); };
    const resumeLater = () => {
      clearTimeout(resumeT);
      resumeT = setTimeout(() => { paused = false; row.classList.remove('is-paused'); restartBar(); schedule(); }, 8000);
    };
    items.forEach((it, i) => {
      $('.srv__btn', it).addEventListener('click', () => { if (i !== cur) set(i); pause(); resumeLater(); });
    });
    row.addEventListener('mouseenter', pause);
    row.addEventListener('mouseleave', resumeLater);
    row.addEventListener('focusin', pause);
    row.addEventListener('focusout', resumeLater);
    row.addEventListener('touchstart', () => { pause(); resumeLater(); }, { passive: true });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => {
        visible = es[0].isIntersecting;
        if (visible) { restartBar(); schedule(); } else clearTimeout(timer);
      }, { threshold: 0.25 }).observe(row);
    }
  }

  /* ---------- 10. Índice de especialidades ---------- */
  function initIdx() {
    const list = $('#idx');
    if (!list) return;
    const rows = $$('.idx__row', list);
    const desktop = () => matchMedia('(min-width:900px)').matches;
    rows.forEach(row => {
      const btn = $('.idx__btn', row);
      btn.addEventListener('click', () => {
        if (desktop()) return;
        const willOpen = !row.classList.contains('is-open');
        rows.forEach(r => { r.classList.remove('is-open'); $('.idx__btn', r).setAttribute('aria-expanded', 'false'); });
        if (willOpen) { row.classList.add('is-open'); btn.setAttribute('aria-expanded', 'true'); }
      });
    });
    // Vista previa que sigue al cursor
    const prev = $('#idxPrev'), A = $('#idxImgA'), B = $('#idxImgB');
    if (!prev || !FINE || !MOTION) return;
    let front = A, back = B, x = 0, y = 0, raf = 0, on = false, curSrc = '';
    A.style.opacity = 1; B.style.opacity = 0;
    const loop = () => {
      const tx = mouse.px - 140, ty = mouse.py - 105;
      const vx = tx - x;
      x = lerp(x, tx, 0.14); y = lerp(y, ty, 0.14);
      const rot = clamp(vx * 0.12, -8, 8);
      prev.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) rotate(' + rot.toFixed(2) + 'deg)';
      if (on || Math.abs(vx) > 0.5) raf = requestAnimationFrame(loop); else raf = 0;
    };
    const show = src => {
      if (src !== curSrc) {
        curSrc = src; back.src = src; back.style.opacity = 1; front.style.opacity = 0;
        const t = front; front = back; back = t;
      }
    };
    rows.forEach(row => {
      row.addEventListener('mouseenter', () => {
        if (!desktop()) return;
        if (!on) { x = mouse.px - 140; y = mouse.py - 105; }
        on = true; prev.classList.add('on'); show(row.dataset.img);
        if (!raf) raf = requestAnimationFrame(loop);
      });
    });
    list.addEventListener('mouseleave', () => { on = false; prev.classList.remove('on'); });
  }

  /* ---------- 11. Formulario → WhatsApp ---------- */
  function initForm() {
    const form = $('#form');
    if (!form) return;
    const btn = $('#formBtn'), span = $('span', btn), note = $('#formNote');
    const nombre = $('#f-nombre'), tipo = $('#f-tipo');
    const setErr = (input, msg) => {
      const f = input.closest('.field');
      $('.err', f).textContent = msg;
      f.classList.toggle('is-bad', !!msg);
      input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    };
    nombre.addEventListener('input', () => setErr(nombre, ''));
    tipo.addEventListener('change', () => setErr(tipo, ''));
    form.addEventListener('submit', e => {
      e.preventDefault();
      let ok = true;
      if (nombre.value.trim().length < 2) { setErr(nombre, 'Escribe tu nombre para poder atenderte.'); ok = false; }
      if (!tipo.value) { setErr(tipo, 'Elige el tipo de proyecto que tienes en mente.'); ok = false; }
      if (!ok) { (nombre.value.trim().length < 2 ? nombre : tipo).focus(); return; }
      if (!WA_NUMBER) { note.textContent = 'Por ahora escríbenos o llámanos con los datos de contacto.'; return; }
      const d = new FormData(form);
      const msg = 'Hola, soy ' + d.get('nombre').toString().trim() + '. Quiero cotizar: ' + d.get('tipo') + '. Zona: ' +
        (d.get('ciudad').toString().trim() || 'por definir') + '. Detalles: ' +
        (d.get('mensaje').toString().trim() || 'te los comparto por aquí') +
        '. (Enviado desde la página de EA Estructuras y Herrerías)';
      const url = 'https://wa.me/' + WA_NUMBER + '?text=' + encodeURIComponent(msg);
      const w = window.open(url, '_blank', 'noopener');
      if (!w) location.href = url;
      const old = span.textContent;
      span.textContent = '¡Listo! Abriendo WhatsApp…';
      form.reset();
      setTimeout(() => { span.textContent = old; }, 2500);
    });
  }

  /* ---------- 12. Varios ---------- */
  function initMisc() {
    const up = $('#toTop');
    if (up) up.addEventListener('click', () => window.scrollTo({ top: 0, behavior: MOTION ? 'smooth' : 'auto' }));
  }

  /* ---------- Arranque ---------- */
  function boot() {
    initWA();
    initLoader();
    initReveal();
    initMenu();
    initActiveNav();
    splitManifiesto();
    initMarqVel();
    initMarqMuebles();
    initPointer();
    initSpotlight();
    initAcc();
    initIdx();
    initForm();
    initMisc();
    initHero();
    initProcSparks();
    initContactoFx();
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', () => { marqMHalf = 0; scenes.forEach(s => { s.p = -1; }); onScroll(); });
    frame();
    setTimeout(frame, 300);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
