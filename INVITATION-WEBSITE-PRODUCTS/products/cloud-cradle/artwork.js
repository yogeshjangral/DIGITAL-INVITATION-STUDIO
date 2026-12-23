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
  function clouds(c, y, color) {
    for (let i = 0; i < 10; i++) oval(c, i * 83, y + 15 * Math.sin(i * 2), 88, 48 + i * 13 % 34, color);
    box(c, 0, y + 15, 720, 100, color);
  }
  function paint(c, green) {
    const dark = green ? "#073938" : "#151a40", mid = green ? "#176160" : "#343662";
    sky(c, dark, mid);
    sparkles(c, 88);
    sky(c, "#7199bd", "#f9d7cf");
    sparkles(c, 105);
    clouds(c, 389, "#f5d2cd");
    clouds(c, 445, "#fff3df");
    for (const x of [222, 498]) path(c, "M" + x + " 0V239", cream, 3);
    path(c, "M197 133C272 315 467 291 523 133C536 400 194 405 197 133", gold);
    path(c, "M204 168C271 368 450 368 516 168", cream, 4);
    for (let j = 0; j < 7; j++) oval(c, 250 + j * 36, 227 + Math.sin(j * 0.524) * 70, 6, 6, cream);
    draw(c, 360, 170, 1, 0, () => path(c, "M0 -60L15 -19L59 -19L23 8L37 50L0 25L-37 50L-23 8L-59 -19L-15 -19Z", cream));
  }
  window.paintInvitation = paint;
})();
