(() => {
  const gold = "#f7bf66";
  const cream = "#fff1c8";
  const leaf = "#245c50";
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
  function rosebud(c) {
    for (let i = 0; i < 15; i++) draw(c, 0, 0, 1 - i * 0.052, i * 2.4, () => {
      oval(c, 0, -22, 30, 24, ["#b33954", "#f17775", "#ffad8e"][i % 3]);
    });
    oval(c, 0, 0, 6, 6, gold);
  }
  function paint(c, green) {
    const dark = green ? "#073938" : "#151a40", mid = green ? "#176160" : "#343662";
    sky(c, dark, mid);
    sparkles(c, 88);
    for (const a of [-0.45, 0.45]) draw(c, 360, 240, 1, a, () => {
      for (const r of [0, 10, 16]) path(c, `M${231 + r} 0a${231 + r} ${123 + r} 0 1 1 0 -1Z`, gold, r === 10 ? 5 : 1);
    });
    for (let i = 0; i < 12; i++) {
      const a = i * 0.52;
      draw(c, 360 + 258 * Math.cos(a), 240 + 164 * Math.sin(a), 0.74 + 0.25 * Math.cos(i * 4), a, () => {
        path(c, "M0 0Q38 -43 79 -10Q52 28 0 0", leaf);
        rosebud(c);
      });
    }
  }
  window.paintInvitation = paint;
})();
