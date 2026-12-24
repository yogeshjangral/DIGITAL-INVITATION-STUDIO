(() => {
  const cover = document.querySelector('#rs-cover');
  const invitation = document.querySelector('#rs-invitation');
  const card = document.querySelector('#rs-card');
  const openBtn = document.querySelector('#rs-open');
  const closeBtn = document.querySelector('#rs-close');
  const envelope = cover.querySelector('.rs-envelope');
  const countdown = document.querySelector('#rs-countdown');
  const digits = countdown.querySelectorAll('.rs-digit');
  const ceremony = Date.parse(document.querySelector('#rs-ceremony').dateTime);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const anchor = () => document.getElementById(location.hash.slice(1));
  let timer;
  let burstSky = () => {};

  function tick() {
    const seconds = Math.ceil((ceremony - Date.now()) / 1000);
    countdown.hidden = seconds <= 0;
    if (countdown.hidden) return;
    const parts = [
      Math.floor(seconds / 86400),
      Math.floor(seconds / 3600) % 24,
      Math.floor(seconds / 60) % 60,
      seconds % 60,
    ];
    parts.forEach((value, idx) => {
      const next = String(value).padStart(2, '0');
      const el = digits[idx];
      if (el.textContent && el.textContent !== next && !reducedMotion.matches) {
        el.classList.remove('tick');
        void el.offsetWidth;
        el.classList.add('tick');
      }
      el.textContent = next;
    });
    timer = setTimeout(tick, 1000);
  }

  function stage3D() {
    const root = document.documentElement;
    let tx = 0, ty = 0, px = 0, py = 0;
    let trx = 0, try_ = 0, rx = 0, ry = 0;
    let sx = 50, sy = 35, raf = 0;

    function loop() {
      px += (tx - px) * 0.08;
      py += (ty - py) * 0.08;
      rx += (trx - rx) * 0.12;
      ry += (try_ - ry) * 0.12;
      root.style.setProperty('--px', px.toFixed(4));
      root.style.setProperty('--py', py.toFixed(4));
      if (!cover.hidden && !cover.classList.contains('opening')) {
        envelope.style.setProperty('--env-rx', rx.toFixed(2) + 'deg');
        envelope.style.setProperty('--env-ry', ry.toFixed(2) + 'deg');
        envelope.style.setProperty('--sheen-x', sx.toFixed(1) + '%');
        envelope.style.setProperty('--sheen-y', sy.toFixed(1) + '%');
      }
      const moving = Math.abs(tx - px) > 0.001 || Math.abs(ty - py) > 0.001
        || Math.abs(trx - rx) > 0.02 || Math.abs(try_ - ry) > 0.02;
      if (moving && !reducedMotion.matches && finePointer.matches && !document.hidden) {
        raf = requestAnimationFrame(loop);
      } else raf = 0;
    }

    function kick() {
      if (!raf && !reducedMotion.matches && finePointer.matches && !document.hidden) {
        raf = requestAnimationFrame(loop);
      }
    }

    window.addEventListener('pointermove', event => {
      if (reducedMotion.matches || !finePointer.matches || event.pointerType !== 'mouse') return;
      tx = (event.clientX / (window.innerWidth || 1) - 0.5) * 2;
      ty = (event.clientY / (window.innerHeight || 1) - 0.5) * 2;
      if (!cover.hidden && !cover.classList.contains('opening')) {
        const rect = envelope.getBoundingClientRect();
        const overX = (event.clientX - (rect.left + rect.width / 2)) / Math.max(rect.width * 0.72, 180);
        const overY = (event.clientY - (rect.top + rect.height / 2)) / Math.max(rect.height * 0.9, 140);
        const cx = Math.max(-1, Math.min(1, overX));
        const cy = Math.max(-1, Math.min(1, overY));
        try_ = cx * 12;
        trx = -cy * 10;
        sx = 50 + cx * 38;
        sy = 50 + cy * 34;
        envelope.classList.toggle('tilting', Math.abs(overX) < 1.3 && Math.abs(overY) < 1.3);
      }
      kick();
    }, { passive: true });

    document.addEventListener('pointerleave', () => {
      tx = ty = trx = try_ = 0;
      envelope.classList.remove('tilting');
      kick();
    });

    reducedMotion.addEventListener('change', () => {
      if (reducedMotion.matches) {
        cancelAnimationFrame(raf);
        raf = 0;
        px = py = tx = ty = rx = ry = trx = try_ = 0;
        root.style.setProperty('--px', '0');
        root.style.setProperty('--py', '0');
        envelope.classList.remove('tilting');
        envelope.style.removeProperty('--env-rx');
        envelope.style.removeProperty('--env-ry');
      }
    });

    return {
      getParallax: () => ({ px, py }),
      resetTilt: () => {
        trx = try_ = 0;
        envelope.classList.remove('tilting');
        envelope.style.removeProperty('--env-rx');
        envelope.style.removeProperty('--env-ry');
      },
    };
  }

  function wholeCard3D() {
    let targetRx = 0, targetRy = 0, rx = 0, ry = 0;
    let scrollRx = 0, targetScrollRx = 0, lastY = window.scrollY;
    let gx = 50, gy = 18, raf = 0, scrollReset;

    function tickCard() {
      rx += (targetRx - rx) * 0.085;
      ry += (targetRy - ry) * 0.085;
      scrollRx += (targetScrollRx - scrollRx) * 0.12;
      if (!invitation.hidden && !card.classList.contains('closing')) {
        card.style.setProperty('--card-rx', rx.toFixed(2) + 'deg');
        card.style.setProperty('--card-ry', ry.toFixed(2) + 'deg');
        card.style.setProperty('--card-scroll-rx', scrollRx.toFixed(2) + 'deg');
        card.style.setProperty('--card-gx', gx.toFixed(1) + '%');
        card.style.setProperty('--card-gy', gy.toFixed(1) + '%');
      }
      const moving = Math.abs(targetRx - rx) > 0.015 || Math.abs(targetRy - ry) > 0.015
        || Math.abs(targetScrollRx - scrollRx) > 0.02;
      if (moving && !reducedMotion.matches && !document.hidden) raf = requestAnimationFrame(tickCard);
      else raf = 0;
    }

    function kick() {
      if (!raf && !reducedMotion.matches && !document.hidden) raf = requestAnimationFrame(tickCard);
    }

    window.addEventListener('pointermove', event => {
      if (reducedMotion.matches || !finePointer.matches || event.pointerType !== 'mouse') return;
      if (invitation.hidden || window.innerWidth <= 860) return;
      const nx = (event.clientX / (window.innerWidth || 1) - 0.5) * 2;
      const ny = (event.clientY / (window.innerHeight || 1) - 0.5) * 2;
      targetRy = nx * 2.4;
      targetRx = -ny * 1.6;
      gx = 50 + nx * 36;
      gy = 24 + ny * 28;
      kick();
    }, { passive: true });

    document.addEventListener('pointerleave', () => {
      targetRx = targetRy = 0;
      kick();
    });

    window.addEventListener('scroll', () => {
      if (reducedMotion.matches || invitation.hidden) return;
      const y = window.scrollY;
      const dy = y - lastY;
      lastY = y;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const progress = Math.max(0, Math.min(1, y / maxScroll));
      document.documentElement.style.setProperty('--drone-scroll-y', (-progress * 54).toFixed(1) + 'px');
      document.documentElement.style.setProperty('--drone-scroll-s', (progress * 0.16).toFixed(3));
      targetScrollRx = Math.max(-2.5, Math.min(2.5, dy * 0.065));
      clearTimeout(scrollReset);
      scrollReset = setTimeout(() => { targetScrollRx = 0; kick(); }, 115);
      kick();
    }, { passive: true });
  }

  // Delicate small 3D night-sky engine: champagne fireflies, tiny jasmine petals,
  // dusty-rose petals, gold foil flecks & slow-rising warm bokeh lanterns.
  function sky3D(stage) {
    const backCanvas = document.querySelector('#rs-sky-back');
    const frontCanvas = document.querySelector('#rs-sky-front');
    const backCtx = backCanvas.getContext('2d');
    const frontCtx = frontCanvas.getContext('2d');
    if (!backCtx || !frontCtx) return () => {};

    const FOCAL = 580;
    const PETAL_PTS = [
      [0, 0.94, 0.08], [-0.56, 0.54, 0.22], [-0.95, 0, 0.30], [-0.82, -0.62, 0.22],
      [-0.34, -0.98, 0.04], [0, -0.82, -0.05], [0.34, -0.98, 0.04], [0.82, -0.62, 0.22],
      [0.95, 0, 0.30], [0.56, 0.54, 0.22],
    ];
    const PAL = {
      jasmine: { top: '#fffdf7', bot: '#dfd3bc' },
      rose:    { top: '#e6a3aa', bot: '#9e535d' },
      gold:    { top: '#fff4cf', bot: '#b88f39' },
    };

    const items = [];
    const burst = [];
    let raf = 0, last = 0, width = 1, height = 1, cx = 0.5, cy = 0.5;

    function trig(rx, ry, rz) {
      return { cx: Math.cos(rx), sx: Math.sin(rx), cy: Math.cos(ry), sy: Math.sin(ry), cz: Math.cos(rz), sz: Math.sin(rz) };
    }
    function rot(x, y, z, t) {
      const y1 = y * t.cx - z * t.sx, z1 = y * t.sx + z * t.cx;
      const x2 = x * t.cy + z1 * t.sy, z2 = -x * t.sy + z1 * t.cy;
      return [x2 * t.cz - y1 * t.sz, x2 * t.sz + y1 * t.cz, z2];
    }
    function boundsAt(z) {
      const s = FOCAL / Math.max(140, FOCAL - z);
      return { hw: cx / s + 60, hh: cy / s + 60 };
    }

    function spawn(initial) {
      const z = -340 + Math.random() * 520;
      const b = boundsAt(z);
      const r = Math.random();
      const kind = r < 0.42 ? 'firefly' : (r < 0.54 ? 'lantern' : (r < 0.78 ? 'jasmine' : (r < 0.90 ? 'rose' : 'gold')));
      const rising = kind === 'firefly' || kind === 'lantern';
      return {
        x: (Math.random() * 2 - 1) * b.hw,
        y: initial ? (Math.random() * 2 - 1) * b.hh : (rising ? b.hh + 30 : -b.hh - 30),
        z,
        kind,
        front: z > 75 && Math.random() < 0.48,
        size: kind === 'lantern' ? 5 + Math.random() * 4 : (kind === 'firefly' ? 1.8 + Math.random() * 2.2 : 3.8 + Math.random() * 4.2),
        vy: rising ? -(10 + Math.random() * 18) : (20 + Math.random() * 26),
        vx: (Math.random() * 2 - 1) * 10,
        rx: Math.random() * Math.PI * 2, ry: Math.random() * Math.PI * 2, rz: Math.random() * Math.PI * 2,
        vrx: (Math.random() * 2 - 1) * 1.8, vry: (Math.random() * 2 - 1) * 2.0, vrz: (Math.random() * 2 - 1) * 1.3,
        phase: Math.random() * Math.PI * 2,
        freq: 0.6 + Math.random() * 1.2,
        opacity: kind === 'lantern' ? 0.35 + Math.random() * 0.25 : 0.7 + Math.random() * 0.28,
      };
    }

    function resize() {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      cx = width * 0.5;
      cy = height * 0.5;
      [backCanvas, frontCanvas].forEach(c => {
        c.width = Math.round(width * ratio);
        c.height = Math.round(height * ratio);
        c.style.width = width + 'px';
        c.style.height = height + 'px';
      });
      backCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
      frontCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = Math.min(84, Math.max(36, Math.round((width * height) / 14000)));
      items.length = 0;
      for (let i = 0; i < count; i++) items.push(spawn(true));
    }

    function drawItem(ctx, p, parX, parY, alphaOverride) {
      if (p.z >= FOCAL - 125) return;
      const depthAlpha = Math.max(0, Math.min(1, (p.z + 390) / 140))
        * Math.max(0, Math.min(1, (FOCAL - 125 - p.z) / 110));
      const alpha = (alphaOverride ?? p.opacity) * depthAlpha;
      if (alpha <= 0.02) return;
      const s = FOCAL / Math.max(120, FOCAL - p.z);
      const sx = cx + (p.x + parX) * s;
      const sy = cy + (p.y + parY) * s;

      if (p.kind === 'firefly' || p.kind === 'lantern') {
        const twinkle = p.kind === 'firefly' ? (0.45 + 0.55 * Math.sin(p.phase * 2.4)) : 0.85;
        const rad = Math.max(1.4, p.size * s * (p.kind === 'lantern' ? 2.4 : 2.1));
        const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, rad);
        g.addColorStop(0, p.kind === 'lantern' ? 'rgba(255, 224, 150, 0.95)' : 'rgba(255, 246, 200, 1)');
        g.addColorStop(0.4, 'rgba(232, 186, 98, 0.45)');
        g.addColorStop(1, 'rgba(232, 186, 98, 0)');
        ctx.save();
        ctx.globalAlpha = alpha * twinkle;
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(sx, sy, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        return;
      }

      const pal = PAL[p.kind] || PAL.gold;
      const t = trig(p.rx, p.ry, p.rz);
      const pts = PETAL_PTS.map(([lx, ly, lz]) => {
        const v = rot(lx * p.size, ly * p.size, lz * p.size, t);
        const ps = FOCAL / Math.max(120, FOCAL - (p.z + v[2]));
        return [cx + (p.x + parX + v[0]) * ps, cy + (p.y + parY + v[1]) * ps];
      });
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      const n = pts.length;
      ctx.moveTo((pts[n - 1][0] + pts[0][0]) * 0.5, (pts[n - 1][1] + pts[0][1]) * 0.5);
      for (let i = 0; i < n; i++) {
        const c = pts[i], nx = pts[(i + 1) % n];
        ctx.quadraticCurveTo(c[0], c[1], (c[0] + nx[0]) * 0.5, (c[1] + nx[1]) * 0.5);
      }
      ctx.closePath();
      const g = ctx.createLinearGradient(sx - p.size * s, sy - p.size * s, sx + p.size * s, sy + p.size * s);
      g.addColorStop(0, pal.top);
      g.addColorStop(1, pal.bot);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.restore();
    }

    function frame(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      backCtx.clearRect(0, 0, width, height);
      frontCtx.clearRect(0, 0, width, height);
      const { px, py } = stage.getParallax();
      const cardOpen = !invitation.hidden;
      const back = [], front = [];

      for (const p of items) {
        p.phase += dt * p.freq;
        p.x += (p.vx + Math.sin(p.phase) * 16) * dt;
        p.y += p.vy * dt;
        p.rx += p.vrx * dt;
        p.ry += p.vry * dt;
        p.rz += p.vrz * dt;
        const b = boundsAt(p.z);
        if (p.y > b.hh + 40 || p.y < -b.hh - 40) Object.assign(p, spawn(false));
        if (p.x > b.hw + 30) p.x = -b.hw - 15;
        if (p.x < -b.hw - 30) p.x = b.hw + 15;
        (p.front ? front : back).push(p);
      }

      for (let i = burst.length - 1; i >= 0; i--) {
        const b = burst[i];
        b.age += dt;
        if (b.age >= b.life) { burst.splice(i, 1); continue; }
        const drag = Math.exp(-b.drag * dt);
        b.vx *= drag; b.vy = b.vy * drag + b.gravity * dt; b.vz *= drag;
        b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
        b.rx += b.vrx * dt; b.ry += b.vry * dt; b.rz += b.vrz * dt;
        front.push(b);
      }

      back.sort((a, b) => a.z - b.z);
      front.sort((a, b) => a.z - b.z);
      for (const p of back) drawItem(backCtx, p, -px * 32 * ((p.z + 360) / 560), -py * 20 * ((p.z + 360) / 560));
      for (const p of front) {
        let a = p.age !== undefined ? Math.max(0, 1 - Math.pow(p.age / p.life, 2.2)) * p.opacity : p.opacity;
        if (p.age === undefined && cardOpen && Math.abs(p.x) < Math.min(width * 0.4, 340)) a *= 0.28;
        drawItem(frontCtx, p, -px * 48 * ((p.z + 360) / 560), -py * 26 * ((p.z + 360) / 560), a);
      }
      raf = requestAnimationFrame(frame);
    }

    function sync() {
      cancelAnimationFrame(raf);
      if (reducedMotion.matches || document.hidden) {
        backCtx.clearRect(0, 0, width, height);
        frontCtx.clearRect(0, 0, width, height);
        burst.length = 0;
        return;
      }
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }

    function spawnBurst(ox, oy, count = 42, spread = 1) {
      if (reducedMotion.matches) return;
      const startZ = 48;
      const s = FOCAL / (FOCAL - startZ);
      const wx = (ox - cx) / s, wy = (oy - cy) / s;
      for (let i = 0; i < count; i++) {
        const ang = -Math.PI * (0.04 + Math.random() * 0.92);
        const spd = (150 + Math.random() * 310) * spread;
        const r = Math.random();
        const kind = r < 0.45 ? 'firefly' : (r < 0.7 ? 'jasmine' : (r < 0.85 ? 'rose' : 'gold'));
        burst.push({
          x: wx + (Math.random() - 0.5) * 30, y: wy + (Math.random() - 0.5) * 18, z: startZ + (Math.random() - 0.5) * 30,
          vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 70, vz: -100 + Math.random() * 360,
          drag: 1.1 + Math.random() * 0.6, gravity: kind === 'firefly' ? 40 : 190,
          kind, size: kind === 'firefly' ? 2.2 + Math.random() * 2.2 : 4 + Math.random() * 4.8,
          rx: Math.random() * 6.28, ry: Math.random() * 6.28, rz: Math.random() * 6.28,
          vrx: (Math.random() * 2 - 1) * 5, vry: (Math.random() * 2 - 1) * 5, vrz: (Math.random() * 2 - 1) * 4,
          phase: Math.random() * 6.28, age: 0, life: 1.9 + Math.random() * 1.2, opacity: 0.95,
        });
      }
    }

    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', sync);
    reducedMotion.addEventListener('change', sync);
    resize();
    sync();
    return spawnBurst;
  }

  function setupFlipCards() {
    document.querySelectorAll('.rs-flip-card').forEach(btn => {
      btn.addEventListener('pointermove', event => {
        if (reducedMotion.matches || !finePointer.matches || event.pointerType !== 'mouse') return;
        const rect = btn.getBoundingClientRect();
        btn.style.setProperty('--tilt-y', (((event.clientX - rect.left) / rect.width - 0.5) * 16).toFixed(2) + 'deg');
        btn.style.setProperty('--tilt-x', (-(event.clientY - rect.top) / rect.height * 16 + 8).toFixed(2) + 'deg');
      }, { passive: true });
      btn.addEventListener('pointerleave', () => {
        btn.style.removeProperty('--tilt-y');
        btn.style.removeProperty('--tilt-x');
      });
      btn.addEventListener('click', () => {
        const flipped = btn.classList.toggle('is-flipped');
        btn.setAttribute('aria-pressed', String(flipped));
        if (!reducedMotion.matches) {
          const rect = btn.getBoundingClientRect();
          burstSky(rect.left + rect.width * 0.5, rect.top + rect.height * 0.35, 16, 0.6);
        }
      });
    });
  }

  function setupTimeline() {
    const rows = [...document.querySelectorAll('.rs-row')];
    rows.forEach(row => {
      row.addEventListener('pointermove', event => {
        if (reducedMotion.matches || !finePointer.matches || event.pointerType !== 'mouse') return;
        const rect = row.getBoundingClientRect();
        row.style.setProperty('--r-ry', (((event.clientX - rect.left) / rect.width - 0.5) * 13).toFixed(2) + 'deg');
        row.style.setProperty('--r-rx', (-((event.clientY - rect.top) / rect.height - 0.5) * 15).toFixed(2) + 'deg');
      }, { passive: true });
      row.addEventListener('pointerleave', () => {
        row.style.removeProperty('--r-rx');
        row.style.removeProperty('--r-ry');
      });
      row.addEventListener('click', () => {
        if (reducedMotion.matches) return;
        rows.forEach(o => o.classList.remove('active-row'));
        row.classList.add('active-row');
        const tr = row.querySelector('time').getBoundingClientRect();
        burstSky(tr.right + 16, tr.top + tr.height * 0.5, 14, 0.5);
        setTimeout(() => row.classList.remove('active-row'), 1000);
      });
    });
  }

  function showInvitation() {
    cover.hidden = true;
    invitation.hidden = false;
    document.body.classList.remove('is-opening', 'is-closing');
    document.body.classList.add('is-open');
    card.classList.remove('closing', 'opened');
    void card.offsetWidth;
    card.classList.add('opened');
    clearTimeout(timer);
    tick();
    window.scrollTo(0, 0);
    document.documentElement.style.setProperty('--drone-scroll-y', '0px');
    document.documentElement.style.setProperty('--drone-scroll-s', '0');
    document.querySelector('#rs-couple').focus({ preventScroll: true });
    if (!reducedMotion.matches) burstSky(window.innerWidth * 0.5, window.innerHeight * 0.4, 36, 1.0);
  }

  function showCover() {
    clearTimeout(timer);
    invitation.hidden = true;
    document.body.classList.remove('is-open', 'is-opening', 'is-closing');
    document.documentElement.style.setProperty('--drone-scroll-y', '0px');
    document.documentElement.style.setProperty('--drone-scroll-s', '0');
    card.classList.remove('closing', 'opened');
    cover.classList.remove('opening');
    stage.resetTilt();
    cover.hidden = false;
    window.scrollTo(0, 0);
  }

  const revealItems = [...document.querySelectorAll('.rs-reveal')];
  if ('IntersectionObserver' in window && !reducedMotion.matches) {
    revealItems.forEach(el => el.classList.add('rs-ready'));
    const io = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('rs-arrived');
          io.unobserve(entry.target);
        }
      }
    }, { threshold: 0.14 });
    revealItems.forEach(el => io.observe(el));
  }

  const stage = stage3D();
  wholeCard3D();
  burstSky = sky3D(stage);
  setupFlipCards();
  setupTimeline();

  openBtn.addEventListener('click', () => {
    if (cover.classList.contains('opening')) return;
    if (reducedMotion.matches) return showInvitation();
    const rect = envelope.getBoundingClientRect();
    stage.resetTilt();
    document.body.classList.add('is-opening');
    burstSky(rect.left + rect.width * 0.5, rect.top + rect.height * 0.5, 62, 1.2);
    cover.classList.add('opening');
    setTimeout(() => { if (!cover.hidden) showInvitation(); }, 820);
  });

  closeBtn.hidden = false;
  closeBtn.addEventListener('click', () => {
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    if (reducedMotion.matches) { showCover(); openBtn.focus({ preventScroll: true }); return; }
    const rect = closeBtn.getBoundingClientRect();
    document.body.classList.remove('is-open');
    document.body.classList.add('is-closing');
    burstSky(rect.left + rect.width * 0.5, rect.top + rect.height * 0.5, 32, 0.9);
    card.classList.add('closing');
    setTimeout(() => { showCover(); openBtn.focus({ preventScroll: true }); }, 640);
  });

  if (invitation.contains(anchor())) {
    cover.hidden = true;
    invitation.hidden = false;
    document.body.classList.add('is-open');
    card.classList.add('opened');
    tick();
    anchor().scrollIntoView();
  } else {
    showCover();
  }
  window.addEventListener('hashchange', () => {
    if (cover.hidden || !invitation.contains(anchor())) return;
    showInvitation();
    anchor().scrollIntoView();
  });

  // Opt-in local Web Audio nocturnal harp melody
  if (!window.AudioContext) return;
  const musicBtn = document.querySelector('#rs-music');
  musicBtn.hidden = false;
  const score = [
    [52, 64, 67, 71, 76], [48, 60, 67, 72, 76],
    [45, 64, 69, 72, 76], [47, 63, 66, 71, 75],
    [52, 67, 71, 76, 79], [48, 64, 67, 72, 74],
    [45, 64, 69, 72, 76], [47, 63, 66, 71, 0],
  ];
  let ctx, loop, bar = 0;

  function playBar() {
    const beat = 0.88;
    const start = ctx.currentTime + 0.06;
    score[bar].forEach((note, i) => {
      if (!note) return;
      const at = start + Math.max(i - 1, 0) * beat;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i ? 'sine' : 'triangle';
      osc.frequency.value = 440 * 2 ** ((note - 69) / 12);
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(i ? 0.048 : 0.036, at + 0.07);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 3.4);
      osc.connect(gain).connect(ctx.destination);
      osc.start(at);
      osc.stop(at + 3.5);
    });
    bar = (bar + 1) % score.length;
    loop = setTimeout(playBar, 4000 * beat);
  }

  musicBtn.addEventListener('click', async () => {
    try {
      if (ctx) { clearTimeout(loop); await ctx.close(); ctx = null; }
      else { ctx = new AudioContext(); await ctx.resume(); playBar(); }
      musicBtn.setAttribute('aria-pressed', String(Boolean(ctx)));
      musicBtn.title = ctx ? 'Stop music' : 'Play music';
      musicBtn.setAttribute('aria-label', musicBtn.title);
    } catch {
      musicBtn.title = 'Music unavailable';
      musicBtn.setAttribute('aria-label', musicBtn.title);
      musicBtn.disabled = true;
    }
  });
})();
