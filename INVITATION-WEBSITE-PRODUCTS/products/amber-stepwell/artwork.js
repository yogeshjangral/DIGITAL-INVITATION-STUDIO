(() => {
  const gold = "#f7bf66";
  const cream = "#fff1c8";
  function draw(c, x, y, scale, angle, work) {
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    c.rotate(angle);
    work();
    c.restore();
  }
  function path(c, d, color, line = 0) {
    const p = new Path2D(d);
    if (line) {
      c.strokeStyle = color;
      c.lineWidth = line;
      c.stroke(p);
    } else {
      c.fillStyle = color;
      c.fill(p);
    }
  }
  function oval(c, x, y, w, h, color) {
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    c.fillStyle = color;
    c.fill();
  }
  function box(c, x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function sky(c, top, bottom) {
    const ink = c.createLinearGradient(0, 0, 0, 480);
    ink.addColorStop(0, top);
    ink.addColorStop(1, bottom);
    c.fillStyle = ink;
    c.fillRect(0, 0, 720, 480);
  }
  function sparkles(c, n) {
    for (let j = 1; j <= n; j++) draw(c, j * 137 % 720, (j * j * 17 + 31 * j) % 460, 0.3 + j % 7 * 0.15, 0, () => {
      path(c, "M0 -7Q0 0 5 0Q0 0 0 7Q0 0 -5 0Q0 0 0 -7", cream);
    });
  }
  function lamp(c) {
    const glow = c.createRadialGradient(0, -45, 4, 0, -45, 88);
    glow.addColorStop(0, "#fff4a5cc");
    glow.addColorStop(1, "#ff8e2800");
    c.fillStyle = glow;
    c.fillRect(-90, -135, 180, 180);
    path(c, "M-70 0Q0 104 70 0Z", "#ab3c2c");
    path(c, "M-65 4Q0 77 65 4M-50 2Q0 58 50 2", gold, 3);
    oval(c, 0, 0, 70, 10, gold);
    oval(c, 0, 0, 57, 6, "#893135");
    path(c, "M0 0Q-28 -14 5 -76Q3 -49 13 -30Q23 -9 0 0", cream);
    path(c, "M0 0Q-9 -13 1 -31Q10 -11 0 0", "#ff982e");
  }
  function paint(c, green) {
    const dark = green ? "#073938" : "#151a40", mid = green ? "#176160" : "#343662";
    sky(c, dark, mid);
    sparkles(c, 88);
    oval(c, 360, 173, 82, 82, "#ffc375");
    for (let i = 0; i < 7; i++) draw(c, 30 + i * 110, 248, 1, 0, () => {
      path(c, "M-57 0V-130H57V0H46V-51Q46 -92 0 -116Q-46 -92 -46 -51V0Z", "#c36a46");
      path(c, "M-46 0V-51Q-46 -92 0 -116Q46 -92 46 -51V0", gold, 3);
      box(c, -56, -139, 112, 9, gold);
      path(c, "M-54 -140Q-8 -157 0 -192Q8 -157 54 -140Z", "#ef9960");
      oval(c, 0, -191, 4, 5, gold);
    });
    box(c, 0, 246, 720, 234, mid);
    for (let j = 0; j < 50; j++) oval(c, 360 + Math.sin(j * 7) * 42, 250 + j * 4.6, 5 + j % 6 * 8, 1.3, "#ffcb74aa");
    for (let j = 0; j < 10; j++) for (const side of [0, 1]) {
      const w = 318 - j * 26, x = side ? 720 - w : 0;
      box(c, x, 246 + j * 24, w, 24, "#a84e37");
      box(c, x, 246 + j * 24, w, 8, "#ed9c58");
      box(c, x, 246 + j * 24, w, 2, cream);
      if (j % 2 === 0) draw(c, side ? x + 20 : w - 20, 244 + j * 24, 0.21, 0, () => lamp(c));
    }
  }
  window.paintInvitation = paint;
})();
