(() => {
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
  function spray(c) {
    path(c, "M0 0Q10 -90 110 -162", leaf, 4);
    for (let j = 0; j < 6; j++) draw(c, 3 + j * j * 2.4, -15 - j * 23, 1 - j * 0.05, j % 2 ? 1.3 : -0.65, () => {
      path(c, "M0 0Q-31 -32 0 -72Q29 -41 0 0", j % 2 ? "#508668" : leaf);
      path(c, "M0 0V-57", "#ffdc8380", 1.5);
    });
  }
  function paint(c, green) {
    const dark = green ? "#073938" : "#151a40", mid = green ? "#176160" : "#343662";
    sky(c, dark, mid);
    sparkles(c, 88);
    sky(c, "#abc292", "#f6d599");
    for (let i = 0; i < 6; i++) draw(c, i * 135, 0, 1.35, Math.PI + 0.44, () => spray(c));
    path(c, "M165 203H555L772 480H-52Z", "#fff0cc");
    path(c, "M331 203H389L448 480H272Z", leaf);
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
      const x = 360 + side * (118 + 43 * i), y = 248 + i * 86;
      oval(c, x, y, 41 + 13 * i, 22 + i * 6, "#c69151");
      oval(c, x, y, 38 + 13 * i, 19 + i * 6, cream);
      oval(c, x, y, 19, 14, "#d6a12d");
      oval(c, x + 5, y - 11, 11, 9, "#d6a12d");
      path(c, `M${x + 5} ${y - 14}q5 -18 22 -10q-7 15 -22 10`, leaf);
    }
    for (let i = 0; i < 3; i++) draw(c, 360, 252 + i * 97, 0.68 + i * 0.06, 0, () => {
      oval(c, 0, 0, 22, 9, "#bd7536");
      box(c, -7, -70, 14, 70, cream);
      path(c, "M0 -71Q-13 -82 1 -104Q15 -79 0 -71", "#ff822e");
    });
  }
  window.paintInvitation = paint;
})();
