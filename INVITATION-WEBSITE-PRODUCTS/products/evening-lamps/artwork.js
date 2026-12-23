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
    sky(c, "#641f47", "#d96339");
    for (let i = 0; i < 24; i++) draw(c, 360, 249, 1, i * Math.PI / 12, () => {
      path(c, "M0 0Q-67 -136 0 -224Q67 -136 0 0", gold, 2);
      oval(c, 0, -203, 4, 8, cream);
    });
    oval(c, 360, 324, 321, 52, "#792039");
    oval(c, 360, 310, 321, 52, "#ea8740");
    for (const x of [141, 360, 579]) draw(c, x, 282, x === 360 ? 1.7 : 1, 0, () => lamp(c));
    for (let j = 0; j < 39; j++) oval(c, 54 + j * 16, 408 + Math.sin(j * 0.5) * 10, 6, 3, gold);
  }
  window.paintInvitation = paint;
})();
