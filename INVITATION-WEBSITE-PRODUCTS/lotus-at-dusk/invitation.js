(() => {
  const cover = document.querySelector('#cover');
  const letter = document.querySelector('#invitation');
  const open = document.querySelector('#open');
  const close = document.querySelector('#close');
  const reply = document.querySelector('#reply');
  const party = document.querySelector('#party');
  const rsvp = document.querySelector('#rsvp');
  const confirmation = document.querySelector('#confirmation');
  const countdown = document.querySelector('.countdown');
  const digits = countdown.querySelectorAll('dd');
  const wedding = Date.parse(document.querySelector('#ceremony').dateTime);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const anchor = () => document.getElementById(location.hash.slice(1));
  let timer;

  function tick() {
    const seconds = Math.ceil((wedding - Date.now()) / 1000);
    countdown.hidden = seconds <= 0;
    if (countdown.hidden) return;
    const parts = [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24,
      Math.floor(seconds / 60) % 60, seconds % 60];
    parts.forEach((part, index) => {
      digits[index].textContent = String(part).padStart(2, '0');
    });
    timer = setTimeout(tick, 1000);
  }

  // Snow moves behind the paper and never receives pointer events.
  function snowfall() {
    const canvas = document.querySelector('#snow');
    const toggle = document.querySelector('#snow-toggle');
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const flakes = [];
    const spray = [];
    let enabled = true;
    let frame, last, width, height;

    function size() {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = Math.min(145, Math.max(42, Math.round(width * height / 7700)));
      flakes.length = 0;
      for (let i = 0; i < count; i++) {
        const depth = Math.random();
        flakes.push({
          x: Math.random() * width, y: Math.random() * height,
          phase: Math.random() * Math.PI * 2, speed: 24 + 48 * depth,
          r: i % 8 === 0 ? 5 + 4 * depth : 1 + 2 * depth,
        });
      }
    }

    function paint(x, y, radius, angle, opacity) {
      ctx.globalAlpha = opacity;
      ctx.beginPath();
      if (radius < 5) {
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
        return;
      }
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      for (let i = 0; i < 6; i++) {
        ctx.moveTo(0, 0);
        ctx.lineTo(0, radius);
        ctx.moveTo(-radius * .25, radius * .83);
        ctx.lineTo(0, radius * .57);
        ctx.lineTo(radius * .25, radius * .83);
        ctx.rotate(Math.PI / 3);
      }
      ctx.stroke();
      ctx.restore();
    }

    function draw(now) {
      const dt = Math.min(.05, (now - last) / 1000);
      last = now;
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = ctx.strokeStyle = '#fffefa';
      ctx.lineCap = 'round';
      ctx.lineWidth = 1.25;
      for (const flake of flakes) {
        flake.phase += dt * .94;
        flake.x += dt * (7 + Math.sin(flake.phase) * 23);
        flake.y += dt * flake.speed;
        if (flake.y > height + 10) {
          flake.y = -10;
          flake.x = Math.random() * width;
        }
        if (flake.x > width + 10) flake.x = -10;
        if (flake.x < -10) flake.x = width + 10;
        paint(flake.x, flake.y, flake.r, flake.phase * .6, .69 + .25 * Math.sin(flake.phase));
      }
      for (let i = spray.length - 1; i >= 0; i--) {
        const p = spray[i];
        p.age += dt;
        p.vy += 310 * dt;
        p.vx *= Math.exp(-1.2 * dt);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        paint(p.x, p.y, p.r, p.age * 3, Math.max(0, 1 - p.age / 1.45));
        if (p.age >= 1.45) spray.splice(i, 1);
      }
      frame = requestAnimationFrame(draw);
    }

    function sync() {
      cancelAnimationFrame(frame);
      toggle.hidden = reducedMotion.matches;
      toggle.setAttribute('aria-pressed', String(enabled));
      toggle.title = enabled ? 'Stop snow' : 'Start snow';
      if (!enabled || reducedMotion.matches || document.hidden) {
        ctx.clearRect(0, 0, width, height);
        spray.length = 0;
        return;
      }
      last = performance.now();
      frame = requestAnimationFrame(draw);
    }

    open.addEventListener('click', () => {
      if (!enabled || reducedMotion.matches || cover.classList.contains('opening')) return;
      const rect = cover.querySelector('.envelope').getBoundingClientRect();
      for (let i = 0; i < 30; i++) {
        const angle = Math.random() * Math.PI;
        const speed = Math.min(440, rect.width) * (.48 + Math.random() * .78);
        spray.push({ x: rect.left + rect.width * .5, y: rect.top + rect.height * .54,
          vx: speed * Math.cos(angle), vy: -speed * Math.sin(angle) - 80,
          r: i % 5 ? 1 + Math.random() * 2 : 6, age: 0 });
      }
    });
    toggle.addEventListener('click', () => {
      enabled = !enabled;
      sync();
    });
    window.addEventListener('resize', size);
    document.addEventListener('visibilitychange', sync);
    reducedMotion.addEventListener('change', sync);
    size();
    sync();
  }

  let unfolding;
  function showLetter(insert) {
    cover.hidden = true;
    letter.hidden = false;
    clearTimeout(timer);
    tick();
    window.scrollTo(0, 0);
    document.querySelector('#couple').focus({ preventScroll: true });
    if (!insert || reducedMotion.matches || !letter.animate) return;

    // Keep the top edge and printed illustration attached to the moving insert.
    const page = letter.getBoundingClientRect();
    const scale = insert.width / page.width;
    // Resize the sheet itself so its double border and shadow travel with the bottom edge.
    const startHeight = insert.height / scale;
    letter.classList.add('unsealed');
    unfolding = letter.animate([
      { transform: 'translateY(' + (insert.top - page.top) + 'px) scale(' + scale + ')',
        height: startHeight + 'px' },
      { transform: 'none', height: page.height + 'px' },
    ], { duration: 720, easing: 'cubic-bezier(.19,1,.22,1)' });
  }

  function finishUnfolding() {
    unfolding?.cancel();
    letter.classList.remove('unsealed');
  }
  reducedMotion.addEventListener('change', finishUnfolding);
  letter.querySelector('nav').addEventListener('click', finishUnfolding);

  if ('IntersectionObserver' in window) {
    const entrance = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        rsvp.classList.add('arrived');
        entrance.disconnect();
      }
    });
    entrance.observe(rsvp);
  }
  snowfall();

  function showCover() {
    finishUnfolding();
    clearTimeout(timer);
    letter.hidden = true;
    cover.classList.remove('opening');
    cover.hidden = false;
    window.scrollTo(0, 0);
  }

  open.addEventListener('click', () => {
    if (cover.classList.contains('opening')) return;
    if (reducedMotion.matches || !cover.getAnimations) return showLetter();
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

  function syncParty() {
    party.hidden = reply.elements.answer.value !== 'yes';
    reply.elements.count.disabled = party.hidden;
  }

  reply.addEventListener('change', syncParty);
  reply.addEventListener('submit', event => {
    event.preventDefault();
    const name = reply.elements.guest.value.trim();
    const count = Number(reply.elements.count.value);
    const summary = reply.elements.answer.value === 'yes'
      ? 'Attending · ' + count + (count === 1 ? ' guest' : ' guests')
      : 'Unable to attend';
    const message = confirmation.querySelector('p');
    message.textContent = name + ' — ' + summary + '. This sample reply was not sent.';
    // Avoid a scroll jump when a short confirmation replaces a tall form.
    rsvp.style.minHeight = rsvp.offsetHeight + 'px';
    reply.hidden = true;
    confirmation.hidden = false;
    message.focus();
  });
  document.querySelector('#edit').addEventListener('click', () => {
    confirmation.hidden = true;
    reply.hidden = false;
    rsvp.style.removeProperty('min-height');
    reply.elements.guest.focus();
  });

  reply.hidden = close.hidden = false;
  syncParty();
  if (letter.contains(anchor())) {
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
