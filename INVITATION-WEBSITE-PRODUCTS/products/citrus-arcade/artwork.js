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
    sky(c, "#f4bd74", "#fff2cd");
    for (let i = 0; i < 5; i++) draw(c, 360, 435, 1 - i * 0.07, 0, () => {
      path(c, "M-214 45V-165A214 214 0 0 1 214 -165V65", i === 4 ? "#fff4ce" : "#d97949", i === 4 ? 0 : 4);
    });
    for (const x of [311, 409]) {
      c.beginPath();
      c.arc(x, 244, 80, 0, 2 * Math.PI);
      c.strokeStyle = "#a95c26";
      c.lineWidth = 12;
      c.stroke();
      c.strokeStyle = gold;
      c.lineWidth = 5;
      c.stroke();
    }
    path(c, "M285 136L298 117H324L337 136L311 164Z", leaf);
    path(c, "M285 136H337M298 117L311 164L324 117", cream, 2);
    for (let j = 0; j < 9; j++) draw(c, 360, 245, 1, (j - 4) * 0.25, () => {
      oval(c, 0, 147, 3, 7, "#bd672e");
    });
    for (const side of [-1, 1]) for (let j = 0; j < 4; j++) draw(c, 360 + side * (247 + Math.sin(j) * 35), 450 - j * 104, 1.1, side * 0.65, () => {
      spray(c);
      oval(c, -12, -37, 32, 32, "#e8701b");
      oval(c, -21, -49, 10, 5, "#ffb543");
    });
  }
  window.paintInvitation = paint;
})();
