(() => {
  const cover = document.querySelector('#vv-cover');
  const invitation = document.querySelector('#vv-invitation');
  const card = document.querySelector('#vv-card');
  const openBtn = document.querySelector('#vv-open');
  const closeBtn = document.querySelector('#vv-close');
  const envelope = cover.querySelector('.vv-envelope');
  const terrace = document.querySelector('#vv-terrace');
  const countdown = document.querySelector('#vv-countdown');
  const digits = countdown.querySelectorAll('.vv-digit');
  const ceremony = Date.parse(document.querySelector('#vv-ceremony').dateTime);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const anchor = () => document.getElementById(location.hash.slice(1));
  let timer;
  let burstPetals = () => {};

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

  // Smooth 3D pointer parallax for courtyard backdrop, heading, envelope & terrace art.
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
      } else {
        raf = 0;
      }
    }

    function kick() {
      if (!raf && !reducedMotion.matches && finePointer.matches && !document.hidden) {
        raf = requestAnimationFrame(loop);
      }
    }

    window.addEventListener('pointermove', event => {
      if (reducedMotion.matches || !finePointer.matches || event.pointerType !== 'mouse') return;
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      tx = (event.clientX / w - 0.5) * 2;
      ty = (event.clientY / h - 0.5) * 2;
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
      if (terrace && !invitation.hidden) {
        terrace.style.transform = 'perspective(1000px) rotateX(' + (-ty * 2.5).toFixed(2) + 'deg) rotateY(' + (tx * 3.0).toFixed(2) + 'deg)';
      }
      kick();
    }, { passive: true });

    document.addEventListener('pointerleave', () => {
      tx = ty = trx = try_ = 0;
      envelope.classList.remove('tilting');
      if (terrace) terrace.style.removeProperty('transform');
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
        if (terrace) terrace.style.removeProperty('transform');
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

  // Whole-card 3D float, desktop tilt, gold sheen & scroll-velocity lean.
  function wholeCard3D() {
    let targetRx = 0, targetRy = 0, rx = 0, ry = 0;
    let scrollRx = 0, targetScrollRx = 0, lastY = window.scrollY;
    let gx = 50, gy = 18, raf = 0, scrollReset;

    function tickCard() {
      rx += (targetRx - rx) * 0.085;
      ry += (targetRy - ry) * 0.085;
      scrollRx += (targetScrollRx - scrollRx) * 0.12;
      if (!invitation.hidden) {
        card.style.setProperty('--card-rx', rx.toFixed(2) + 'deg');
        card.style.setProperty('--card-ry', ry.toFixed(2) + 'deg');
        card.style.setProperty('--card-scroll-rx', scrollRx.toFixed(2) + 'deg');
        card.style.setProperty('--card-gx', gx.toFixed(1) + '%');
        card.style.setProperty('--card-gy', gy.toFixed(1) + '%');
      }
      const moving = Math.abs(targetRx - rx) > 0.015 || Math.abs(targetRy - ry) > 0.015
        || Math.abs(targetScrollRx - scrollRx) > 0.02;
      if (moving && !reducedMotion.matches && !document.hidden) {
        raf = requestAnimationFrame(tickCard);
      } else {
        raf = 0;
      }
    }

    function kick() {
      if (!raf && !reducedMotion.matches && !document.hidden) {
        raf = requestAnimationFrame(tickCard);
      }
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
      // Smooth drone-like background parallax tracking scroll progress
      document.documentElement.style.setProperty('--drone-scroll-y', (-progress * 54).toFixed(1) + 'px');
      document.documentElement.style.setProperty('--drone-scroll-s', (progress * 0.16).toFixed(3));
      targetScrollRx = Math.max(-2.5, Math.min(2.5, dy * 0.065));
      clearTimeout(scrollReset);
      scrollReset = setTimeout(() => {
        targetScrollRx = 0;
        kick();
      }, 115);
      kick();
    }, { passive: true });

    reducedMotion.addEventListener('change', () => {
      if (reducedMotion.matches) {
        cancelAnimationFrame(raf);
        clearTimeout(scrollReset);
        raf = 0;
        card.style.removeProperty('--card-rx');
        card.style.removeProperty('--card-ry');
        card.style.removeProperty('--card-scroll-rx');
      }
    });
  }

  // True 3D marigold, rani magenta, coral petals, emerald leaves & metallic gold confetti ribbons.
  function petals3D(stage) {
    const backCanvas = document.querySelector('#vv-petals-back');
    const frontCanvas = document.querySelector('#vv-petals-front');
    const backCtx = backCanvas.getContext('2d');
    const frontCtx = frontCanvas.getContext('2d');
    if (!backCtx || !frontCtx) return () => {};

    const PALETTES = {
      marigold: { frontTop: '#ffe27a', frontBot: '#d97706', backTop: '#fcd34d', backBot: '#92400e', vein: '#78350f' },
      rani:     { frontTop: '#ff6ba3', frontBot: '#a6124d', backTop: '#e11d6b', backBot: '#6e0b31', vein: '#590826' },
      coral:    { frontTop: '#ffb08e', frontBot: '#d64527', backTop: '#f07152', backBot: '#9a2f18', vein: '#7d2211' },
      teal:     { frontTop: '#5eead4', frontBot: '#0f766e', backTop: '#2dd4bf', backBot: '#115e59', vein: '#0b3d3a' },
      leaf:     { frontTop: '#6ec490', frontBot: '#1b5e43', backTop: '#4ea371', backBot: '#13422f', vein: '#a9e3bc' },
      gold:     { frontTop: '#fff3b8', frontBot: '#c48a1d', backTop: '#f3d27a', backBot: '#8a5d10', vein: '#fff7d6' },
    };
    const AMBIENT_KEYS = ['marigold', 'rani', 'coral', 'marigold', 'rani', 'leaf', 'gold'];
    const LX = -0.32, LY = -0.58, LZ = 0.75;
    const FOCAL = 580;

    const PETAL_PTS = [
      [0.0, 0.94, 0.08], [-0.56, 0.54, 0.22], [-0.95, 0.0, 0.30], [-0.82, -0.62, 0.22],
      [-0.34, -0.98, 0.04], [0.0, -0.82, -0.05], [0.34, -0.98, 0.04], [0.82, -0.62, 0.22],
      [0.95, 0.0, 0.30], [0.56, 0.54, 0.22],
    ];
    const LEAF_PTS = [
      [0.0, 1.15, 0.04], [-0.36, 0.58, 0.14], [-0.60, 0.04, 0.20], [-0.40, -0.58, 0.12],
      [0.0, -1.10, -0.10], [0.40, -0.58, 0.12], [0.60, 0.04, 0.20], [0.36, 0.58, 0.14],
    ];
    const RIBBON_PTS = [
      [-0.85, -0.28, 0.08], [0.85, -0.28, -0.08], [0.85, 0.28, -0.08], [-0.85, 0.28, 0.08],
    ];

    const ambient = [];
    const burst = [];
    let raf = 0, last = 0, width = 1, height = 1, cx = 0.5, cy = 0.5;
    let pointerX = -9999, pointerY = -9999;

    function trig(rx, ry, rz) {
      return {
        cx: Math.cos(rx), sx: Math.sin(rx),
        cy: Math.cos(ry), sy: Math.sin(ry),
        cz: Math.cos(rz), sz: Math.sin(rz),
      };
    }

    function rot(x, y, z, t) {
      const y1 = y * t.cx - z * t.sx;
      const z1 = y * t.sx + z * t.cx;
      const x2 = x * t.cy + z1 * t.sy;
      const z2 = -x * t.sy + z1 * t.cy;
      return [x2 * t.cz - y1 * t.sz, x2 * t.sz + y1 * t.cz, z2];
    }

    function boundsAt(z) {
      const s = FOCAL / Math.max(140, FOCAL - z);
      return { hw: cx / s + 60, hh: cy / s + 60, s };
    }

    function spawn(initial) {
      const z = -340 + Math.random() * 520;
      const bounds = boundsAt(z);
      const palKey = AMBIENT_KEYS[Math.floor(Math.random() * AMBIENT_KEYS.length)];
      const kind = palKey === 'leaf' ? 'leaf' : (palKey === 'gold' ? 'ribbon' : 'petal');
      return {
        x: (Math.random() * 2 - 1) * bounds.hw,
        y: initial ? (Math.random() * 2 - 1) * bounds.hh : -bounds.hh - Math.random() * 55,
        z,
        size: kind === 'ribbon' ? 4 + Math.random() * 4 : 4.5 + Math.random() * 5,
        kind,
        palKey,
        front: z > 70 && Math.random() < 0.52,
        rx: Math.random() * Math.PI * 2,
        ry: Math.random() * Math.PI * 2,
        rz: Math.random() * Math.PI * 2,
        vrx: (Math.random() * 2 - 1) * (kind === 'ribbon' ? 2.8 : 1.85),
        vry: (Math.random() * 2 - 1) * (kind === 'ribbon' ? 3.2 : 1.95),
        vrz: (Math.random() * 2 - 1) * 1.4,
        fallSpeed: kind === 'ribbon' ? 24 + Math.random() * 28 : 28 + Math.random() * 34,
        driftX: 8 + Math.random() * 14,
        swayPhase: Math.random() * Math.PI * 2,
        swayFreq: 0.6 + Math.random() * 0.75,
        swayAmp: 16 + Math.random() * 28,
        opacity: 0.84 + Math.random() * 0.16,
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
      const count = Math.min(78, Math.max(34, Math.round((width * height) / 15000)));
      ambient.length = 0;
      for (let i = 0; i < count; i++) ambient.push(spawn(true));
    }

    function traceSmooth(ctx, pts) {
      const n = pts.length;
      ctx.beginPath();
      ctx.moveTo((pts[n - 1][0] + pts[0][0]) * 0.5, (pts[n - 1][1] + pts[0][1]) * 0.5);
      for (let i = 0; i < n; i++) {
        const curr = pts[i];
        const next = pts[(i + 1) % n];
        ctx.quadraticCurveTo(curr[0], curr[1], (curr[0] + next[0]) * 0.5, (curr[1] + next[1]) * 0.5);
      }
      ctx.closePath();
    }

    function drawPiece(ctx, p, parX, parY, alphaOverride) {
      if (p.z >= FOCAL - 125) return;
      const depthAlpha = Math.max(0, Math.min(1, (p.z + 390) / 140))
        * Math.max(0, Math.min(1, (FOCAL - 125 - p.z) / 110));
      const alpha = (alphaOverride ?? p.opacity) * depthAlpha;
      if (alpha <= 0.02) return;

      const pal = PALETTES[p.palKey] || PALETTES.marigold;
      const pts = p.kind === 'leaf' ? LEAF_PTS : (p.kind === 'ribbon' ? RIBBON_PTS : PETAL_PTS);
      const t = trig(p.rx, p.ry, p.rz);

      const projected = pts.map(([lx, ly, lz]) => {
        const v = rot(lx * p.size, ly * p.size, lz * p.size, t);
        const s = FOCAL / Math.max(120, FOCAL - (p.z + v[2]));
        return [cx + (p.x + parX + v[0]) * s, cy + (p.y + parY + v[1]) * s];
      });

      const n = rot(0, 0, 1, t);
      const dot = n[0] * LX + n[1] * LY + n[2] * LZ;
      const facing = n[2] >= 0;
      const light = Math.max(0.32, Math.min(1.12, 0.6 + 0.48 * Math.abs(dot)));

      const base = rot(0, 0.85 * p.size, 0.04 * p.size, t);
      const tip = rot(0, -0.9 * p.size, -0.02 * p.size, t);
      const bs = FOCAL / Math.max(120, FOCAL - (p.z + base[2]));
      const ts = FOCAL / Math.max(120, FOCAL - (p.z + tip[2]));
      const grad = ctx.createLinearGradient(
        cx + (p.x + parX + base[0]) * bs,
        cy + (p.y + parY + base[1]) * bs,
        cx + (p.x + parX + tip[0]) * ts,
        cy + (p.y + parY + tip[1]) * ts,
      );
      grad.addColorStop(0, facing ? pal.frontBot : pal.backBot);
      grad.addColorStop(1, facing ? pal.frontTop : pal.backTop);

      ctx.save();
      ctx.globalAlpha = alpha;
      if (p.kind === 'ribbon') {
        ctx.beginPath();
        ctx.moveTo(projected[0][0], projected[0][1]);
        for (let i = 1; i < projected.length; i++) ctx.lineTo(projected[i][0], projected[i][1]);
        ctx.closePath();
      } else {
        traceSmooth(ctx, projected);
      }
      ctx.fillStyle = grad;
      ctx.fill();

      if (light < 0.72) {
        ctx.fillStyle = 'rgba(72, 18, 36, ' + ((0.72 - light) * 0.4).toFixed(3) + ')';
        ctx.fill();
      } else if (dot > 0.35) {
        const spec = Math.pow(Math.min(1, (dot - 0.35) / 0.65), 2) * (p.kind === 'ribbon' ? 0.65 : 0.35);
        ctx.fillStyle = 'rgba(255, 246, 214, ' + spec.toFixed(3) + ')';
        ctx.fill();
      }

      if (p.kind === 'leaf' && Math.abs(n[2]) > 0.18) {
        ctx.beginPath();
        ctx.moveTo(cx + (p.x + parX + base[0]) * bs, cy + (p.y + parY + base[1]) * bs);
        ctx.lineTo(cx + (p.x + parX + tip[0]) * ts, cy + (p.y + parY + tip[1]) * ts);
        ctx.strokeStyle = pal.vein;
        ctx.globalAlpha = alpha * 0.45 * Math.abs(n[2]);
        ctx.lineWidth = 0.55;
        ctx.stroke();
      }
      ctx.restore();
    }

    function frame(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      backCtx.clearRect(0, 0, width, height);
      frontCtx.clearRect(0, 0, width, height);

      const { px, py } = stage.getParallax();
      const cardOpen = !invitation.hidden;
      const backList = [];
      const frontList = [];

      for (let i = 0; i < ambient.length; i++) {
        const p = ambient[i];
        p.swayPhase += dt * p.swayFreq;
        p.rx += p.vrx * dt;
        p.ry += p.vry * dt;
        p.rz += p.vrz * dt;
        const speedMul = 0.65 + 0.65 * Math.max(0, (p.z + 340) / 520);
        const lift = 0.72 + 0.28 * Math.sin(p.rx);
        p.x += (p.driftX + Math.sin(p.swayPhase) * p.swayAmp) * dt;
        p.y += p.fallSpeed * speedMul * lift * dt;

        if (finePointer.matches && pointerX > -500) {
          const ps = FOCAL / Math.max(120, FOCAL - p.z);
          const dx = cx + p.x * ps - pointerX;
          const dy = cy + p.y * ps - pointerY;
          const d2 = dx * dx + dy * dy;
          if (d2 < 11000 && d2 > 4) {
            const d = Math.sqrt(d2);
            const push = (1 - d2 / 11000) * 70 * dt;
            p.x += (dx / d) * push;
            p.y += (dy / d) * push * 0.45;
            p.vrz += (dx > 0 ? 1 : -1) * push * 0.04;
          }
        }

        const b = boundsAt(p.z);
        if (p.y > b.hh) Object.assign(p, spawn(false));
        else if (p.x > b.hw + 25) p.x = -b.hw - 15;
        else if (p.x < -b.hw - 25) p.x = b.hw + 15;

        if (p.front) frontList.push(p);
        else backList.push(p);
      }

      for (let i = burst.length - 1; i >= 0; i--) {
        const b = burst[i];
        b.age += dt;
        if (b.age >= b.life) {
          burst.splice(i, 1);
          continue;
        }
        const drag = Math.exp(-b.drag * dt);
        b.vx *= drag;
        b.vy = b.vy * drag + b.gravity * dt;
        b.vz *= drag;
        b.x += (b.vx + Math.sin(b.age * 4.5 + b.swayPhase) * 28) * dt;
        b.y += b.vy * dt;
        b.z += b.vz * dt;
        b.rx += b.vrx * dt;
        b.ry += b.vry * dt;
        b.rz += b.vrz * dt;
        frontList.push(b);
      }

      backList.sort((a, b) => a.z - b.z);
      frontList.sort((a, b) => a.z - b.z);

      for (const p of backList) {
        const df = (p.z + 360) / 560;
        drawPiece(backCtx, p, -px * 36 * df, -py * 22 * df);
      }
      for (const p of frontList) {
        const df = (p.z + 360) / 560;
        let alpha = p.age !== undefined
          ? Math.max(0, 1 - Math.pow(p.age / p.life, 2.2)) * p.opacity
          : p.opacity;
        if (p.age === undefined && cardOpen) {
          const ps = FOCAL / Math.max(120, FOCAL - p.z);
          if (Math.abs(p.x * ps) < Math.min(width * 0.42, 380)) alpha *= 0.22;
        }
        drawPiece(frontCtx, p, -px * 52 * df, -py * 30 * df, alpha);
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

    function spawnBurst(originX, originY, count = 48, spread = 1, onlyKey = null) {
      if (reducedMotion.matches) return;
      const startZ = 48;
      const s = FOCAL / (FOCAL - startZ);
      const wx = (originX - cx) / s;
      const wy = (originY - cy) / s;
      for (let i = 0; i < count; i++) {
        const angle = -Math.PI * (0.06 + Math.random() * 0.88);
        const speed = (170 + Math.random() * 340) * spread;
        const palKey = onlyKey || AMBIENT_KEYS[Math.floor(Math.random() * AMBIENT_KEYS.length)];
        const kind = palKey === 'leaf' ? 'leaf' : (palKey === 'gold' ? 'ribbon' : (Math.random() < 0.2 ? 'ribbon' : 'petal'));
        burst.push({
          x: wx + (Math.random() - 0.5) * 34,
          y: wy + (Math.random() - 0.5) * 18,
          z: startZ + (Math.random() - 0.5) * 36,
          vx: Math.cos(angle) * speed * (0.8 + Math.random() * 0.45),
          vy: Math.sin(angle) * speed - 85 - Math.random() * 145,
          vz: -110 + Math.random() * 380,
          drag: 1.05 + Math.random() * 0.65,
          gravity: 225 + Math.random() * 105,
          rx: Math.random() * Math.PI * 2,
          ry: Math.random() * Math.PI * 2,
          rz: Math.random() * Math.PI * 2,
          vrx: (Math.random() * 2 - 1) * 5.2,
          vry: (Math.random() * 2 - 1) * 5.5,
          vrz: (Math.random() * 2 - 1) * 4.0,
          size: kind === 'ribbon' ? 4 + Math.random() * 4 : 4.5 + Math.random() * 5.5,
          kind,
          palKey: kind === 'ribbon' && !onlyKey ? 'gold' : palKey,
          swayPhase: Math.random() * Math.PI * 2,
          age: 0,
          life: 2.1 + Math.random() * 1.4,
          opacity: 0.94,
        });
      }
    }

    window.addEventListener('pointermove', event => {
      if (event.pointerType === 'mouse') {
        pointerX = event.clientX;
        pointerY = event.clientY;
      }
    }, { passive: true });
    document.addEventListener('pointerleave', () => { pointerX = pointerY = -9999; });
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', sync);
    reducedMotion.addEventListener('change', sync);
    resize();
    sync();
    return spawnBurst;
  }

  // Interactive 3D flip celebration cards
  function setupFlipCards() {
    const cards = [...document.querySelectorAll('.vv-flip-card')];
    const keyMap = { '#f59e0b': 'marigold', '#14b8a6': 'teal', '#e11d6b': 'rani' };
    cards.forEach(btn => {
      btn.addEventListener('pointermove', event => {
        if (reducedMotion.matches || !finePointer.matches || event.pointerType !== 'mouse') return;
        const rect = btn.getBoundingClientRect();
        const nx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
        const ny = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
        btn.style.setProperty('--tilt-y', (nx * 8).toFixed(2) + 'deg');
        btn.style.setProperty('--tilt-x', (-ny * 8).toFixed(2) + 'deg');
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
          const colorKey = keyMap[btn.dataset.burst] || 'marigold';
          burstPetals(rect.left + rect.width * 0.5, rect.top + rect.height * 0.35, 16, 0.62, colorKey);
        }
      });
    });
  }

  // Interactive 3D timeline rows
  function setupTimeline() {
    const rows = [...document.querySelectorAll('.vv-row')];
    rows.forEach(row => {
      row.addEventListener('pointermove', event => {
        if (reducedMotion.matches || !finePointer.matches || event.pointerType !== 'mouse') return;
        const rect = row.getBoundingClientRect();
        const nx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
        const ny = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
        row.style.setProperty('--r-ry', (nx * 6.5).toFixed(2) + 'deg');
        row.style.setProperty('--r-rx', (-ny * 7.5).toFixed(2) + 'deg');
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
        burstPetals(tr.right + 16, tr.top + tr.height * 0.5, 12, 0.48);
        setTimeout(() => row.classList.remove('active-row'), 1000);
      });
    });
  }

  // Swatch palette chips trigger matching 3D petal bursts
  function setupSwatches() {
    document.querySelectorAll('[data-swatch]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (reducedMotion.matches) return;
        const rect = btn.getBoundingClientRect();
        burstPetals(rect.left + rect.width * 0.5, rect.top + rect.height * 0.5, 24, 0.78, btn.dataset.swatch);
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
    document.querySelector('#vv-couple').focus({ preventScroll: true });
    if (!reducedMotion.matches) {
      burstPetals(window.innerWidth * 0.5, window.innerHeight * 0.42, 42, 1.08);
    }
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

  // Scroll reveals
  const revealItems = [...document.querySelectorAll('.vv-reveal')];
  if ('IntersectionObserver' in window && !reducedMotion.matches) {
    revealItems.forEach(el => el.classList.add('vv-ready'));
    const io = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('vv-arrived');
          io.unobserve(entry.target);
        }
      }
    }, { threshold: 0.14 });
    revealItems.forEach(el => io.observe(el));
  }

  const stage = stage3D();
  wholeCard3D();
  burstPetals = petals3D(stage);
  setupFlipCards();
  setupTimeline();
  setupSwatches();

  openBtn.addEventListener('click', () => {
    if (cover.classList.contains('opening')) return;
    if (reducedMotion.matches) return showInvitation();
    const rect = envelope.getBoundingClientRect();
    stage.resetTilt();
    // Drone flies forward THROUGH the archway as sheer courtyard doors part & petals rush past
    document.body.classList.add('is-opening');
    burstPetals(rect.left + rect.width * 0.5, rect.top + rect.height * 0.5, 72, 1.24);
    cover.classList.add('opening');
    setTimeout(() => {
      if (!cover.hidden) showInvitation();
    }, 820);
  });

  closeBtn.hidden = false;
  closeBtn.addEventListener('click', () => {
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    if (reducedMotion.matches) {
      showCover();
      openBtn.focus({ preventScroll: true });
      return;
    }
    const rect = closeBtn.getBoundingClientRect();
    document.body.classList.remove('is-open');
    document.body.classList.add('is-closing');
    burstPetals(rect.left + rect.width * 0.5, rect.top + rect.height * 0.5, 36, 0.9);
    card.classList.add('closing');
    setTimeout(() => {
      showCover();
      openBtn.focus({ preventScroll: true });
    }, 640);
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

  // Opt-in local Web Audio festive melody (pentatonic plucked shimmer, zero external files)
  if (!window.AudioContext) return;
  const musicBtn = document.querySelector('#vv-music');
  musicBtn.hidden = false;
  const score = [
    [55, 67, 71, 74, 79], [52, 76, 74, 71, 67],
    [48, 72, 76, 79, 83], [50, 79, 76, 74, 71],
    [55, 79, 83, 79, 76], [52, 74, 71, 69, 67],
    [48, 72, 76, 74, 71], [50, 67, 71, 74, 0],
  ];
  let ctx, loop, bar = 0;

  function playBar() {
    const beat = 0.72;
    const start = ctx.currentTime + 0.05;
    score[bar].forEach((note, i) => {
      if (!note) return;
      const at = start + Math.max(i - 1, 0) * beat;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i ? 'sine' : 'triangle';
      osc.frequency.value = 440 * 2 ** ((note - 69) / 12);
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(i ? 0.05 : 0.04, at + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 2.8);
      osc.connect(gain).connect(ctx.destination);
      osc.start(at);
      osc.stop(at + 2.9);
    });
    bar = (bar + 1) % score.length;
    loop = setTimeout(playBar, 4000 * beat);
  }

  musicBtn.addEventListener('click', async () => {
    try {
      if (ctx) {
        clearTimeout(loop);
        await ctx.close();
        ctx = null;
      } else {
        ctx = new AudioContext();
        await ctx.resume();
        playBar();
      }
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
