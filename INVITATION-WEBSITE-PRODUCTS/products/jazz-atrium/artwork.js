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
    for (let i = -13; i <= 13; i++) draw(c, 360, 332, 1, i * 0.108, () => {
      path(c, "M0 0L-11 -289L0 -316L11 -289Z", i % 2 ? "#be7951" : gold);
      path(c, "M0 0V-286", dark, 2);
    });
    for (let j = 0; j < 6; j++) for (let i = -8; i < 8; i++) {
      const a = 44 + j * 11, b = a + 11;
      path(c, `M${360 + i * a} ${330 + j * 25}h${a}L${360 + (i + 1) * b} ${355 + j * 25}h-${b}Z`, (i + j) % 2 ? mid : "#9a664e");
    }
    oval(c, 358, 407, 206, 23, "#100c2299");
    path(c, "M183 288L427 166Q470 149 534 161L451 212L450 292H560V339H510L505 406H491L485 339H266L260 406H244L239 339H183Z", dark);
    box(c, 186, 294, 373, 3, gold);
    for (let i = 0; i < 27; i++) {
      box(c, 201 + i * 13, 307, 12, 22, cream);
      if (i % 7 !== 2 && i % 7 !== 6) box(c, 210 + i * 13, 307, 7, 13, dark);
    }
  }
  window.paintInvitation = paint;
})();
