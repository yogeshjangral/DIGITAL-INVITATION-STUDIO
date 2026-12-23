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
  function paint(c, green) {
    const dark = green ? "#073938" : "#151a40", mid = green ? "#176160" : "#343662";
    sky(c, dark, mid);
    sparkles(c, 88);
    sky(c, green ? "#073938" : "#132649", green ? "#35b9a2" : "#5689bd");
    oval(c, 490, 176, 117, 117, "#fbd993");
    for (let i = 0; i < 17; i++) {
      const h = 100 + i * 71 % 213;
      box(c, i * 46, 410 - h, 43, h, mid);
      for (let j = 0; j < h - 15; j += 15) box(c, i * 46 + 5, 420 - h + j, 33, 3, (i + j) % 4 ? "#ffffff52" : gold);
    }
    path(c, "M0 395L444 130L720 355V480H0Z", dark);
    for (let i = 0; i < 25; i++) path(c, `M${20 + i * 28} 437L444 130`, "#72d2d2", 2);
    path(c, "M0 397L444 130L720 355M0 427L444 187L720 385", cream, 5);
    box(c, 0, 437, 720, 43, dark);
  }
  window.paintInvitation = paint;
})();
