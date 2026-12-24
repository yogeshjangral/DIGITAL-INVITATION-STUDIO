(() => {
  const cover = document.querySelector('#cover');
  const letter = document.querySelector('#invitation');
  const open = document.querySelector('#open');
  const close = document.querySelector('#close');
  const envelope = cover.querySelector('.envelope');
  const countdown = document.querySelector('.countdown');
  const digits = countdown.querySelectorAll('dd');
  const wedding = Date.parse(document.querySelector('#ceremony').dateTime);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const anchor = () => document.getElementById(location.hash.slice(1));
  let timer;
  let burstPetals = () => {};

  function tick() {
    const seconds = Math.ceil((wedding - Date.now()) / 1000);
    countdown.hidden = seconds <= 0;
    if (countdown.hidden) return;
    const parts = [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24,
      Math.floor(seconds / 60) % 60, seconds % 60];
    parts.forEach((part, index) => {
      const next = String(part).padStart(2, '0');
      const el = digits[index];
      if (el.textContent && el.textContent !== next && !reducedMotion.matches) {
        el.classList.remove('tick');
        void el.offsetWidth;
        el.classList.add('tick');
      }
      el.textContent = next;
    });
    timer = setTimeout(tick, 1000);
  }

  // Smooth 3D pointer parallax for the lake scene, heading, and tilted envelope.
  function stage3D() {
    const root = document.documentElement;
    let targetPx = 0, targetPy = 0, px = 0, py = 0;
    let targetRx = 0, targetRy = 0, rx = 0, ry = 0;
    let sx = 52, sy = 38;
    let raf;

    function apply() {
      px += (targetPx - px) * 0.08;
      py += (targetPy - py) * 0.08;
      rx += (targetRx - rx) * 0.12;
      ry += (targetRy - ry) * 0.12;
      root.style.setProperty('--px', px.toFixed(4));
      root.style.setProperty('--py', py.toFixed(4));
      if (!cover.hidden && !cover.classList.contains('opening')) {
        envelope.style.setProperty('--env-rx', rx.toFixed(2) + 'deg');
        envelope.style.setProperty('--env-ry', ry.toFixed(2) + 'deg');
        envelope.style.setProperty('--sheen-x', sx.toFixed(1) + '%');
        envelope.style.setProperty('--sheen-y', sy.toFixed(1) + '%');
      }
      const moving = Math.abs(targetPx - px) > 0.001 || Math.abs(targetPy - py) > 0.001
        || Math.abs(targetRx - rx) > 0.02 || Math.abs(targetRy - ry) > 0.02;
      if (moving && !reducedMotion.matches && finePointer.matches && !document.hidden) {
        raf = requestAnimationFrame(apply);
      } else {
        raf = 0;
      }
    }

    function kick() {
      if (!raf && !reducedMotion.matches && finePointer.matches && !document.hidden) {
        raf = requestAnimationFrame(apply);
      }
    }

    window.addEventListener('pointermove', event => {
      if (reducedMotion.matches || !finePointer.matches || event.pointerType !== 'mouse') return;
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      targetPx = (event.clientX / w - 0.5) * 2;
      targetPy = (event.clientY / h - 0.5) * 2;
      if (!cover.hidden && !cover.classList.contains('opening')) {
        const rect = envelope.getBoundingClientRect();
        const overX = (event.clientX - (rect.left + rect.width / 2)) / Math.max(rect.width * 0.7, 180);
        const overY = (event.clientY - (rect.top + rect.height / 2)) / Math.max(rect.height * 0.9, 140);
        const clampedX = Math.max(-1, Math.min(1, overX));
        const clampedY = Math.max(-1, Math.min(1, overY));
        targetRy = clampedX * 11;
        targetRx = -clampedY * 9;
        sx = 50 + clampedX * 38;
        sy = 50 + clampedY * 34;
        envelope.classList.toggle('tilting', Math.abs(overX) < 1.25 && Math.abs(overY) < 1.25);
      }
      const target = document.querySelector('.terrace');
      if (target && !letter.hidden) {
        const mx = (event.clientX / w - 0.5) * 2;
        const my = (event.clientY / h - 0.5) * 2;
        target.style.transform = 'perspective(1000px) rotateX(' + (-my * 2.4).toFixed(2) + 'deg) rotateY(' + (mx * 2.8).toFixed(2) + 'deg)';
      }
      kick();
    }, { passive: true });

    document.addEventListener('pointerleave', () => {
      targetPx = 0;
      targetPy = 0;
      targetRx = 0;
      targetRy = 0;
      envelope.classList.remove('tilting');
      const terrace = document.querySelector('.terrace');
      if (terrace) terrace.style.removeProperty('transform');
      kick();
    });

    reducedMotion.addEventListener('change', () => {
      if (reducedMotion.matches) {
        cancelAnimationFrame(raf);
        raf = 0;
        px = py = targetPx = targetPy = rx = ry = targetRx = targetRy = 0;
        root.style.setProperty('--px', '0');
        root.style.setProperty('--py', '0');
        envelope.classList.remove('tilting');
        envelope.style.removeProperty('--env-rx');
        envelope.style.removeProperty('--env-ry');
        const terrace = document.querySelector('.terrace');
        if (terrace) terrace.style.removeProperty('transform');
      }
    });

    return {
      getParallax: () => ({ px, py }),
      resetTilt: () => {
        targetRx = 0;
        targetRy = 0;
        envelope.classList.remove('tilting');
        envelope.style.removeProperty('--env-rx');
        envelope.style.removeProperty('--env-ry');
      },
    };
  }

  // True 3D tumbling red rose petals, deep crimson blossoms & botanical leaves — same on cover and open letter.
  function petals3D(stage) {
    const backCanvas = document.querySelector('#petals');
    const frontCanvas = document.querySelector('#petals-front');
    const backCtx = backCanvas.getContext('2d');
    const frontCtx = frontCanvas.getContext('2d');
    if (!backCtx || !frontCtx) return () => {};

    // Rich crimson / velvet red rose petals paired with botanical sage-green rose leaves.
    const PALETTES = [
      { frontTop: '#ec3b4f', frontBot: '#8b0f22', backTop: '#c4273a', backBot: '#670a19', vein: '#590814' }, // Velvet scarlet rose
      { frontTop: '#d6243b', frontBot: '#691022', backTop: '#a81c30', backBot: '#4c0917', vein: '#420612' }, // Deep garnet rose
      { frontTop: '#ff6470', frontBot: '#b31c31', backTop: '#d94a59', backBot: '#851324', vein: '#781020' }, // Bright ruby petal
      { frontTop: '#7ea260', frontBot: '#39552d', backTop: '#64854a', backBot: '#2d4523', vein: '#b9d49c' }, // Botanical rose leaf
      { frontTop: '#648c4f', frontBot: '#2b4523', backTop: '#517440', backBot: '#21371b', vein: '#a3c485' }, // Deep forest leaf
    ];

    // Normalized sunset light direction coming softly from the upper-left sky.
    const LX = -0.32, LY = -0.56, LZ = 0.76;
    const FOCAL = 580;

    // Cupped 3D closed-contour sample points [x, y, z] for red rose petals, lotus petals, and leaves.
    function makeRoseOutline() {
      return [
        [0.0, 0.92, 0.08],      // base attachment
        [-0.58, 0.56, 0.22],
        [-0.96, 0.0, 0.30],
        [-0.86, -0.62, 0.22],
        [-0.36, -0.98, 0.04],   // left lobe
        [0.0, -0.82, -0.05],    // gentle heart dip
        [0.36, -0.98, 0.04],    // right lobe
        [0.86, -0.62, 0.22],
        [0.96, 0.0, 0.30],
        [0.58, 0.56, 0.22],
      ];
    }

    function makeLeafOutline() {
      return [
        [0.0, 1.18, 0.04],      // short stem base
        [-0.34, 0.62, 0.14],
        [-0.60, 0.06, 0.20],
        [-0.42, -0.56, 0.12],
        [0.0, -1.12, -0.10],    // pointed curved leaf tip
        [0.42, -0.56, 0.12],
        [0.60, 0.06, 0.20],
        [0.34, 0.62, 0.14],
      ];
    }

    function makeFlowerPetal() {
      return [
        [0.0, 0.08, 0.0],
        [-0.38, -0.26, 0.10],
        [-0.44, -0.72, 0.18],
        [0.0, -1.02, 0.24],
        [0.44, -0.72, 0.18],
        [0.38, -0.26, 0.10],
      ];
    }

    const ROSE_PTS = makeRoseOutline();
    const LEAF_PTS = makeLeafOutline();
    const FLOWER_PETAL_PTS = makeFlowerPetal();

    const ambient = [];
    const burst = [];
    let frame = 0, last = 0, width = 1, height = 1, cx = 0.5, cy = 0.5;
    let pointerX = -9999, pointerY = -9999;

    function trig(rx, ry, rz) {
      return {
        cx: Math.cos(rx), sx: Math.sin(rx),
        cy: Math.cos(ry), sy: Math.sin(ry),
        cz: Math.cos(rz), sz: Math.sin(rz),
      };
    }

    function rotateVec(x, y, z, t) {
      const y1 = y * t.cx - z * t.sx;
      const z1 = y * t.sx + z * t.cx;
      const x2 = x * t.cy + z1 * t.sy;
      const z2 = -x * t.sy + z1 * t.cy;
      const xr = x2 * t.cz - y1 * t.sz;
      const yr = x2 * t.sz + y1 * t.cz;
      return [xr, yr, z2];
    }

    function visibleBoundsAt(z) {
      const s = FOCAL / Math.max(140, FOCAL - z);
      return { hw: cx / s + 60, hh: cy / s + 60, s };
    }

    function spawnAmbient(initial) {
      const z = -340 + Math.random() * 520; // -340 (far garden) to +180 (foreground)
      const isFront = z > 75 && Math.random() < 0.52;
      const bounds = visibleBoundsAt(z);
      const roll = Math.random();
      const kind = roll < 0.08 ? 'mote' : (roll < 0.22 ? 'blossom' : (roll < 0.48 ? 'leaf' : 'rose'));
      const palette = kind === 'leaf'
        ? (Math.random() < 0.55 ? 3 : 4)
        : Math.floor(Math.random() * 3); // Rich red rose palettes 0..2
      const size = kind === 'mote' ? 2 + Math.random() * 2.5
        : kind === 'blossom' ? 11 + Math.random() * 7
        : kind === 'leaf' ? 10 + Math.random() * 9
        : 10 + Math.random() * 11;
      const x = (Math.random() * 2 - 1) * bounds.hw;
      const y = initial
        ? (Math.random() * 2 - 1) * bounds.hh
        : -bounds.hh - Math.random() * 55;
      return {
        x, y, z,
        size,
        kind,
        palette,
        front: isFront,
        rx: Math.random() * Math.PI * 2,
        ry: Math.random() * Math.PI * 2,
        rz: Math.random() * Math.PI * 2,
        vrx: (Math.random() * 2 - 1) * (kind === 'blossom' ? 1.15 : 1.75),
        vry: (Math.random() * 2 - 1) * (kind === 'blossom' ? 1.1 : 1.85),
        vrz: (Math.random() * 2 - 1) * (kind === 'blossom' ? 0.9 : 1.25),
        fallSpeed: kind === 'mote' ? 10 + Math.random() * 14 : 28 + Math.random() * 34,
        driftX: 8 + Math.random() * 14,
        swayPhase: Math.random() * Math.PI * 2,
        swayFreq: 0.55 + Math.random() * 0.75,
        swayAmp: 16 + Math.random() * 30,
        flutter: Math.random() * Math.PI * 2,
        opacity: kind === 'mote' ? 0.5 + Math.random() * 0.35 : 0.85 + Math.random() * 0.15,
      };
    }

    function size() {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      cx = width * 0.5;
      cy = height * 0.5;
      [backCanvas, frontCanvas].forEach(canvas => {
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
        canvas.style.width = width + 'px';
        canvas.style.height = height + 'px';
      });
      backCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
      frontCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = Math.min(82, Math.max(36, Math.round((width * height) / 14500)));
      ambient.length = 0;
      for (let i = 0; i < count; i++) ambient.push(spawnAmbient(true));
    }

    function traceSmoothClosed(ctx, pts) {
      const n = pts.length;
      const last = pts[n - 1];
      const first = pts[0];
      ctx.beginPath();
      ctx.moveTo((last[0] + first[0]) * 0.5, (last[1] + first[1]) * 0.5);
      for (let i = 0; i < n; i++) {
        const curr = pts[i];
        const next = pts[(i + 1) % n];
        ctx.quadraticCurveTo(curr[0], curr[1], (curr[0] + next[0]) * 0.5, (curr[1] + next[1]) * 0.5);
      }
      ctx.closePath();
    }

    function drawSinglePetal(ctx, pts, p, pal, ox, oy, scale, t, alpha, parX, parY) {
      const projected = [];
      let minY = Infinity, maxY = -Infinity, minX = Infinity, maxX = -Infinity;
      for (let i = 0; i < pts.length; i++) {
        const v = rotateVec(pts[i][0] * p.size, pts[i][1] * p.size, pts[i][2] * p.size, t);
        const depth = Math.max(120, FOCAL - (p.z + v[2]));
        const ps = FOCAL / depth;
        const sx = cx + (ox + parX + v[0]) * ps;
        const sy = cy + (oy + parY + v[1]) * ps;
        projected.push([sx, sy]);
        if (sy < minY) minY = sy;
        if (sy > maxY) maxY = sy;
        if (sx < minX) minX = sx;
        if (sx > maxX) maxX = sx;
      }

      const normal = rotateVec(0, 0, 1, t);
      const dot = normal[0] * LX + normal[1] * LY + normal[2] * LZ;
      const frontFacing = normal[2] >= 0;
      const light = Math.max(0.28, Math.min(1.12, 0.58 + 0.48 * Math.abs(dot)));

      const base = rotateVec(0, 0.85 * p.size, 0.05 * p.size, t);
      const tip = rotateVec(0, -0.92 * p.size, -0.02 * p.size, t);
      const bScale = FOCAL / Math.max(120, FOCAL - (p.z + base[2]));
      const tScale = FOCAL / Math.max(120, FOCAL - (p.z + tip[2]));
      const bx = cx + (ox + parX + base[0]) * bScale;
      const by = cy + (oy + parY + base[1]) * bScale;
      const tx = cx + (ox + parX + tip[0]) * tScale;
      const ty = cy + (oy + parY + tip[1]) * tScale;

      const grad = ctx.createLinearGradient(bx, by, tx, ty);
      grad.addColorStop(0, frontFacing ? pal.frontBot : pal.backBot);
      grad.addColorStop(1, frontFacing ? pal.frontTop : pal.backTop);

      ctx.save();
      ctx.globalAlpha = alpha;
      traceSmoothClosed(ctx, projected);
      ctx.fillStyle = grad;
      ctx.fill();

      // Sunset shading & golden specular sheen from 3D normal.
      if (light < 0.72) {
        ctx.fillStyle = 'rgba(110, 42, 48, ' + ((0.72 - light) * 0.48).toFixed(3) + ')';
        ctx.fill();
      } else if (dot > 0.35) {
        const spec = Math.pow(Math.min(1, (dot - 0.35) / 0.65), 2) * 0.36;
        ctx.fillStyle = 'rgba(255, 240, 210, ' + spec.toFixed(3) + ')';
        ctx.fill();
      }

      // Delicate sunlit rim & center vein when petal isn't completely edge-on.
      if (Math.abs(normal[2]) > 0.16) {
        ctx.strokeStyle = 'rgba(255, 246, 230, ' + (0.28 * Math.min(1, Math.abs(normal[2]))).toFixed(3) + ')';
        ctx.lineWidth = Math.max(0.5, 0.75 * scale);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo((bx + tx) * 0.5 + (maxX - minX) * 0.04, (by + ty) * 0.5);
        ctx.strokeStyle = pal.vein;
        ctx.globalAlpha = alpha * (p.kind === 'leaf' ? 0.52 : 0.28) * Math.abs(normal[2]);
        ctx.lineWidth = Math.max(0.55, (p.kind === 'leaf' ? 0.95 : 0.7) * scale);
        ctx.stroke();

        // Secondary lateral veins for botanical leaves
        if (p.kind === 'leaf') {
          const mx = (bx + tx) * 0.5;
          const my = (by + ty) * 0.5;
          const dx = (tx - bx) * 0.16;
          const dy = (ty - by) * 0.16;
          ctx.beginPath();
          ctx.moveTo(mx * 0.72 + bx * 0.28, my * 0.72 + by * 0.28);
          ctx.lineTo(mx - dy * 0.9, my + dx * 0.9);
          ctx.moveTo(mx * 0.72 + bx * 0.28, my * 0.72 + by * 0.28);
          ctx.lineTo(mx + dy * 0.9, my - dx * 0.9);
          ctx.globalAlpha = alpha * 0.35 * Math.abs(normal[2]);
          ctx.lineWidth = Math.max(0.4, 0.6 * scale);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    function drawBlossom(ctx, p, pal, parX, parY, alpha) {
      const t = trig(p.rx, p.ry, p.rz);
      const petals = [];
      for (let k = 0; k < 5; k++) {
        const theta = (k * Math.PI * 2) / 5;
        const c = Math.cos(theta), s = Math.sin(theta);
        const pts = FLOWER_PETAL_PTS.map(([lx, ly, lz]) => {
          const rx = lx * c - ly * s;
          const ry = lx * s + ly * c;
          return rotateVec(rx * p.size, ry * p.size, lz * p.size, t);
        });
        const avgZ = pts.reduce((sum, v) => sum + v[2], 0) / pts.length;
        petals.push({ pts, avgZ, idx: k });
      }
      petals.sort((a, b) => a.avgZ - b.avgZ);

      const drawCore = () => {
        const cs = FOCAL / Math.max(120, FOCAL - p.z);
        const sx = cx + (p.x + parX) * cs;
        const sy = cy + (p.y + parY) * cs;
        ctx.save();
        ctx.globalAlpha = alpha * 0.95;
        ctx.fillStyle = '#c88b2e';
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(1.2, p.size * 0.17 * cs), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffe59c';
        ctx.beginPath();
        ctx.arc(sx - p.size * 0.04 * cs, sy - p.size * 0.04 * cs, Math.max(0.8, p.size * 0.09 * cs), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };

      let coreDrawn = false;
      for (const petal of petals) {
        if (!coreDrawn && petal.avgZ >= 0) {
          drawCore();
          coreDrawn = true;
        }
        const projected = petal.pts.map(v => {
          const ps = FOCAL / Math.max(120, FOCAL - (p.z + v[2]));
          return [cx + (p.x + parX + v[0]) * ps, cy + (p.y + parY + v[1]) * ps];
        });
        const normal = rotateVec(0, 0, 1, t);
        const shade = 0.72 + 0.28 * Math.max(0, Math.min(1, normal[0] * LX + normal[1] * LY + normal[2] * LZ + 0.3));
        const inner = petal.pts[0];
        const outer = petal.pts[3];
        const is = FOCAL / Math.max(120, FOCAL - (p.z + inner[2]));
        const os = FOCAL / Math.max(120, FOCAL - (p.z + outer[2]));
        const grad = ctx.createLinearGradient(
          cx + (p.x + parX + inner[0]) * is,
          cy + (p.y + parY + inner[1]) * is,
          cx + (p.x + parX + outer[0]) * os,
          cy + (p.y + parY + outer[1]) * os,
        );
        grad.addColorStop(0, pal.frontBot);
        grad.addColorStop(1, pal.frontTop);

        ctx.save();
        ctx.globalAlpha = alpha;
        traceSmoothClosed(ctx, projected);
        ctx.fillStyle = grad;
        ctx.fill();
        if (shade < 0.9) {
          ctx.fillStyle = 'rgba(130, 58, 60, ' + ((0.9 - shade) * 0.45).toFixed(3) + ')';
          ctx.fill();
        }
        ctx.strokeStyle = 'rgba(255, 248, 234, 0.32)';
        ctx.lineWidth = 0.65;
        ctx.stroke();
        ctx.restore();
      }
      if (!coreDrawn) drawCore();
    }

    function drawMote(ctx, p, parX, parY, alpha) {
      const s = FOCAL / Math.max(120, FOCAL - p.z);
      const sx = cx + (p.x + parX) * s;
      const sy = cy + (p.y + parY) * s;
      const r = Math.max(1, p.size * s * 1.9);
      const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
      grad.addColorStop(0, 'rgba(255, 244, 210, 1)');
      grad.addColorStop(0.45, 'rgba(244, 198, 118, 0.55)');
      grad.addColorStop(1, 'rgba(244, 198, 118, 0)');
      ctx.save();
      ctx.globalAlpha = alpha * (0.65 + 0.35 * Math.sin(p.swayPhase * 1.8));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    function drawParticle(ctx, p, parX, parY, alphaOverride) {
      if (p.z >= FOCAL - 125) return;
      const s = FOCAL / Math.max(120, FOCAL - p.z);
      const depthAlpha = Math.max(0, Math.min(1, (p.z + 390) / 140))
        * Math.max(0, Math.min(1, (FOCAL - 125 - p.z) / 110));
      const alpha = (alphaOverride ?? p.opacity) * depthAlpha;
      if (alpha <= 0.02) return;
      if (p.kind === 'mote') return drawMote(ctx, p, parX, parY, alpha);
      const pal = PALETTES[p.palette];
      if (p.kind === 'blossom') return drawBlossom(ctx, p, pal, parX, parY, alpha);
      const pts = p.kind === 'leaf' ? LEAF_PTS : ROSE_PTS;
      drawSinglePetal(ctx, pts, p, pal, p.x, p.y, s, trig(p.rx, p.ry, p.rz), alpha, parX, parY);
    }

    function stepAndDraw(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      backCtx.clearRect(0, 0, width, height);
      frontCtx.clearRect(0, 0, width, height);

      const { px, py } = stage.getParallax();
      const letterOpen = !letter.hidden;

      const backList = [];
      const frontList = [];

      for (let i = 0; i < ambient.length; i++) {
        const p = ambient[i];
        p.swayPhase += dt * p.swayFreq;
        p.flutter += dt * 1.4;
        p.rx += p.vrx * dt;
        p.ry += p.vry * dt;
        p.rz += p.vrz * dt;

        // Air resistance makes tilted flat petals drift sideways & float slower.
        const lift = 0.72 + 0.28 * Math.sin(p.rx);
        const speedMul = 0.65 + 0.65 * Math.max(0, (p.z + 340) / 520);
        p.x += (p.driftX + Math.sin(p.swayPhase) * p.swayAmp) * dt * (p.kind === 'mote' ? 0.55 : 1);
        p.y += p.fallSpeed * speedMul * lift * dt;

        // Gentle breeze nudge away from desktop cursor.
        if (finePointer.matches && pointerX > -500) {
          const ps = FOCAL / Math.max(120, FOCAL - p.z);
          const sx = cx + p.x * ps;
          const sy = cy + p.y * ps;
          const dx = sx - pointerX;
          const dy = sy - pointerY;
          const d2 = dx * dx + dy * dy;
          if (d2 < 11000 && d2 > 4) {
            const push = (1 - d2 / 11000) * 65 * dt;
            const d = Math.sqrt(d2);
            p.x += (dx / d) * push;
            p.y += (dy / d) * push * 0.45;
            p.vrz += (dx > 0 ? 1 : -1) * push * 0.04;
          }
        }

        const bounds = visibleBoundsAt(p.z);
        if (p.y > bounds.hh) {
          Object.assign(p, spawnAmbient(false));
        } else if (p.x > bounds.hw + 25) {
          p.x = -bounds.hw - 15;
        } else if (p.x < -bounds.hw - 25) {
          p.x = bounds.hw + 15;
        }

        if (p.front) {
          frontList.push(p);
        } else {
          backList.push(p);
        }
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
        b.x += (b.vx + Math.sin(b.age * 4 + b.swayPhase) * 28) * dt;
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
        const depthFactor = (p.z + 360) / 560;
        drawParticle(backCtx, p, -px * 38 * depthFactor, -py * 24 * depthFactor);
      }
      for (const p of frontList) {
        const depthFactor = (p.z + 360) / 560;
        let alpha = p.age !== undefined
          ? Math.max(0, 1 - Math.pow(p.age / p.life, 2.2)) * p.opacity
          : p.opacity;
        // Keep the same red petals & leaves visible in the inner view while keeping center text easy to read.
        if (p.age === undefined && letterOpen) {
          const ps = FOCAL / Math.max(120, FOCAL - p.z);
          const sx = cx + p.x * ps;
          const distFromCenter = Math.abs(sx - cx);
          const safeHalf = Math.min(width * 0.42, 315);
          if (distFromCenter < safeHalf) alpha *= 0.24;
        }
        drawParticle(frontCtx, p, -px * 52 * depthFactor, -py * 30 * depthFactor, alpha);
      }

      frame = requestAnimationFrame(stepAndDraw);
    }

    function sync() {
      cancelAnimationFrame(frame);
      if (reducedMotion.matches || document.hidden) {
        backCtx.clearRect(0, 0, width, height);
        frontCtx.clearRect(0, 0, width, height);
        burst.length = 0;
        return;
      }
      last = performance.now();
      frame = requestAnimationFrame(stepAndDraw);
    }

    function spawnBurst(originX, originY, count = 48, spread = 1) {
      if (reducedMotion.matches) return;
      const startZ = 45;
      const startScale = FOCAL / (FOCAL - startZ);
      const wx = (originX - cx) / startScale;
      const wy = (originY - cy) / startScale;
      for (let i = 0; i < count; i++) {
        const angle = -Math.PI * (0.06 + Math.random() * 0.88);
        const speed = (180 + Math.random() * 340) * spread;
        const roll = Math.random();
        const kind = roll < 0.20 ? 'blossom' : (roll < 0.46 ? 'leaf' : 'rose');
        burst.push({
          x: wx + (Math.random() - 0.5) * 36,
          y: wy + (Math.random() - 0.5) * 20,
          z: startZ + (Math.random() - 0.5) * 35,
          vx: Math.cos(angle) * speed * (0.8 + Math.random() * 0.45),
          vy: Math.sin(angle) * speed - 90 - Math.random() * 140,
          vz: -110 + Math.random() * 380,
          drag: 1.05 + Math.random() * 0.65,
          gravity: 220 + Math.random() * 110,
          rx: Math.random() * Math.PI * 2,
          ry: Math.random() * Math.PI * 2,
          rz: Math.random() * Math.PI * 2,
          vrx: (Math.random() * 2 - 1) * 5.2,
          vry: (Math.random() * 2 - 1) * 5.4,
          vrz: (Math.random() * 2 - 1) * 3.8,
          size: kind === 'blossom' ? 10 + Math.random() * 8 : 9 + Math.random() * 12,
          kind,
          palette: kind === 'leaf' ? (Math.random() < 0.55 ? 3 : 4) : Math.floor(Math.random() * 3),
          swayPhase: Math.random() * Math.PI * 2,
          age: 0,
          life: 2.2 + Math.random() * 1.4,
          opacity: 0.92 + Math.random() * 0.08,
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
    window.addEventListener('resize', size);
    document.addEventListener('visibilitychange', sync);
    reducedMotion.addEventListener('change', sync);
    size();
    sync();
    return spawnBurst;
  }

  let unfolding;
  function showLetter(insert) {
    cover.hidden = true;
    letter.hidden = false;
    letter.classList.remove('opened');
    void letter.offsetWidth;
    letter.classList.add('opened');
    clearTimeout(timer);
    tick();
    window.scrollTo(0, 0);
    document.querySelector('#couple').focus({ preventScroll: true });
    if (!reducedMotion.matches) {
      burstPetals(window.innerWidth * 0.5, Math.min(260, window.innerHeight * 0.28), 32, 0.95);
    }
    if (!insert || reducedMotion.matches || !letter.animate) return;

    // Keep the top edge and printed illustration attached to the moving insert in 3D.
    const page = letter.getBoundingClientRect();
    const scale = insert.width / page.width;
    const startHeight = insert.height / scale;
    letter.classList.add('unsealed');
    unfolding = letter.animate([
      {
        transform: 'perspective(1500px) translateY(' + (insert.top - page.top) + 'px) rotateX(18deg) rotateY(-4deg) scale(' + scale + ')',
        height: startHeight + 'px',
      },
      {
        transform: 'perspective(1500px) translateY(0) rotateX(0deg) rotateY(0deg) scale(1)',
        height: page.height + 'px',
      },
    ], { duration: 800, easing: 'cubic-bezier(.19,1,.22,1)' });
    unfolding.finished.then(finishUnfolding, () => {});
  }

  function finishUnfolding() {
    unfolding?.cancel();
    letter.classList.remove('unsealed');
  }
  reducedMotion.addEventListener('change', finishUnfolding);
  letter.querySelector('nav').addEventListener('click', finishUnfolding);

  // Scroll-triggered 3D reveals for each section & footer inside the letter.
  const revealTargets = [...letter.querySelectorAll('section, footer')];
  if ('IntersectionObserver' in window && !reducedMotion.matches) {
    revealTargets.forEach(el => el.classList.add('reveal-ready'));
    const entrance = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('arrived');
          entrance.unobserve(entry.target);
        }
      }
    }, { threshold: 0.14 });
    revealTargets.forEach(el => entrance.observe(el));
  }

  const stage = stage3D();
  burstPetals = petals3D(stage);

  // Whole-card 3D tilt, sheen & scroll-velocity lean for the entire opened invitation card.
  function wholeCard3D() {
    let targetRx = 0, targetRy = 0, rx = 0, ry = 0;
    let scrollRx = 0, targetScrollRx = 0, lastScrollY = window.scrollY;
    let gx = 50, gy = 22, raf = 0, scrollReset;

    function tickCard() {
      rx += (targetRx - rx) * 0.085;
      ry += (targetRy - ry) * 0.085;
      scrollRx += (targetScrollRx - scrollRx) * 0.12;
      if (!letter.hidden && !letter.classList.contains('unsealed')) {
        letter.style.setProperty('--card-rx', rx.toFixed(2) + 'deg');
        letter.style.setProperty('--card-ry', ry.toFixed(2) + 'deg');
        letter.style.setProperty('--card-scroll-rx', scrollRx.toFixed(2) + 'deg');
        letter.style.setProperty('--card-gx', gx.toFixed(1) + '%');
        letter.style.setProperty('--card-gy', gy.toFixed(1) + '%');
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
      if (letter.hidden || window.innerWidth <= 832) return;
      const nx = (event.clientX / (window.innerWidth || 1) - 0.5) * 2;
      const ny = (event.clientY / (window.innerHeight || 1) - 0.5) * 2;
      targetRy = nx * 2.8;
      targetRx = -ny * 1.9;
      gx = 50 + nx * 36;
      gy = 30 + ny * 28;
      kick();
    }, { passive: true });

    document.addEventListener('pointerleave', () => {
      targetRx = 0;
      targetRy = 0;
      kick();
    });

    window.addEventListener('scroll', () => {
      if (reducedMotion.matches || letter.hidden) return;
      const y = window.scrollY;
      const dy = y - lastScrollY;
      lastScrollY = y;
      targetScrollRx = Math.max(-2.6, Math.min(2.6, dy * 0.065));
      clearTimeout(scrollReset);
      scrollReset = setTimeout(() => {
        targetScrollRx = 0;
        kick();
      }, 110);
      kick();
    }, { passive: true });

    reducedMotion.addEventListener('change', () => {
      if (reducedMotion.matches) {
        cancelAnimationFrame(raf);
        clearTimeout(scrollReset);
        raf = 0;
        rx = ry = targetRx = targetRy = scrollRx = targetScrollRx = 0;
        letter.style.removeProperty('--card-rx');
        letter.style.removeProperty('--card-ry');
        letter.style.removeProperty('--card-scroll-rx');
      }
    });
  }
  wholeCard3D();

  // Interactive 3D tilt, sheen & diamond burst on each schedule timeline row.
  function schedule3D() {
    const rows = [...document.querySelectorAll('.schedule li')];
    rows.forEach(row => {
      row.addEventListener('pointermove', event => {
        if (reducedMotion.matches || !finePointer.matches || event.pointerType !== 'mouse') return;
        const rect = row.getBoundingClientRect();
        const nx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
        const ny = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
        row.style.setProperty('--row-ry', (nx * 6.5).toFixed(2) + 'deg');
        row.style.setProperty('--row-rx', (-ny * 7.5).toFixed(2) + 'deg');
        row.style.setProperty('--row-gx', ((nx * 0.5 + 0.5) * 100).toFixed(1) + '%');
        row.style.setProperty('--row-gy', ((ny * 0.5 + 0.5) * 100).toFixed(1) + '%');
      }, { passive: true });
      row.addEventListener('pointerleave', () => {
        row.style.removeProperty('--row-rx');
        row.style.removeProperty('--row-ry');
        row.style.removeProperty('--row-gx');
        row.style.removeProperty('--row-gy');
      });
      row.addEventListener('click', () => {
        if (reducedMotion.matches) return;
        rows.forEach(other => other.classList.remove('active-row'));
        row.classList.add('active-row');
        const timeRect = row.querySelector('time').getBoundingClientRect();
        burstPetals(timeRect.right + 16, timeRect.top + timeRect.height * 0.5, 10, 0.45);
        setTimeout(() => row.classList.remove('active-row'), 1100);
      });
    });
  }
  schedule3D();

  function showCover() {
    finishUnfolding();
    clearTimeout(timer);
    letter.hidden = true;
    letter.classList.remove('opened');
    cover.classList.remove('opening');
    stage.resetTilt();
    cover.hidden = false;
    window.scrollTo(0, 0);
  }

  open.addEventListener('click', () => {
    if (cover.classList.contains('opening')) return;
    if (reducedMotion.matches || !cover.getAnimations) return showLetter();
    const rect = envelope.getBoundingClientRect();
    stage.resetTilt();
    burstPetals(rect.left + rect.width * 0.5, rect.top + rect.height * 0.52, 54, 1.05);
    cover.classList.add('opening');
    // Stay in sync with the three paper layers, including on slower devices.
    const motion = cover.getAnimations({ subtree: true })
      .filter(animation => animation.animationName === 'lift-letter');
    Promise.allSettled(motion.map(animation => animation.finished)).then(() => {
      if (!cover.hidden) showLetter(cover.querySelector('.insert').getBoundingClientRect());
    });
  });

  close.addEventListener('click', () => {
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);
    showCover();
    open.focus({ preventScroll: true });
  });

  close.hidden = false;
  if (letter.contains(anchor())) {
    letter.classList.add('opened');
    tick();
    anchor().scrollIntoView();
  } else {
    showCover();
  }
  window.addEventListener('hashchange', () => {
    if (cover.hidden || !letter.contains(anchor())) return;
    showLetter();
    anchor().scrollIntoView();
  });

  // An opt-in, locally synthesised eight-bar melody. No samples or audio requests.
  if (!window.AudioContext) return;
  const music = document.querySelector('#music');
  music.hidden = false;
  const score = [
    [50, 69, 73, 76, 78], [47, 76, 73, 71, 69],
    [43, 67, 71, 74, 78], [45, 76, 73, 0, 69],
    [50, 78, 81, 76, 74], [47, 73, 69, 71, 66],
    [43, 67, 74, 71, 69], [45, 64, 69, 73, 0],
  ];
  let context;
  let loop;
  let bar = 0;

  function playBar() {
    const beat = 0.85;
    const start = context.currentTime + 0.06;
    score[bar].forEach((note, i) => {
      if (!note) return;
      const at = start + Math.max(i - 1, 0) * beat;
      const string = context.createOscillator();
      const envelope = context.createGain();
      string.type = i ? 'sine' : 'triangle';
      string.frequency.value = 440 * 2 ** ((note - 69) / 12);
      envelope.gain.setValueAtTime(0, at);
      envelope.gain.linearRampToValueAtTime(i ? 0.059 : 0.044, at + 0.065);
      envelope.gain.exponentialRampToValueAtTime(0.0001, at + 3.2);
      string.connect(envelope).connect(context.destination);
      string.start(at);
      string.stop(at + 3.3);
    });
    bar = (bar + 1) % score.length;
    loop = setTimeout(playBar, 4000 * beat);
  }

  music.addEventListener('click', async () => {
    try {
      if (context) {
        clearTimeout(loop);
        await context.close();
        context = null;
      } else {
        context = new AudioContext();
        await context.resume();
        playBar();
      }
      music.setAttribute('aria-pressed', String(Boolean(context)));
      music.title = context ? 'Stop music' : 'Play music';
      music.setAttribute('aria-label', music.title);
    } catch {
      music.title = 'Music unavailable';
      music.setAttribute('aria-label', music.title);
      music.disabled = true;
    }
  });
})();
