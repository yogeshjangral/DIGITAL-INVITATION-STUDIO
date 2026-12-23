(() => {
  const gold = "#f7bf66";
  const cream = "#fff1c8";
  const rose = "#cb4b58";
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
    sky(c, "#73c4d4", "#fff2c1");
    oval(c, 527, 99, 65, 65, "#ffe398");
    clouds(c, 312, "#fff7db");
    oval(c, 168, 490, 464, 172, "#8dae65");
    oval(c, 586, 490, 386, 150, "#448265");
    for (let i = 0; i < 66; i++) oval(c, i * 117 % 720, 381 + i * 23 % 100, 3, 2, i % 2 ? cream : gold);
    for (const [x, y, s, a] of [[194, 126, 0.87, -0.4], [398, 153, 1.12, 0.23], [590, 199, 0.56, 0.48]]) {
      draw(c, x, y, s, a, () => {
        path(c, "M0 94C78 141 -69 195 12 248", rose, 3);
        for (let j = 0; j < 3; j++) draw(c, [22, 2, -13][j], 131 + j * 35, 1, 0.3, () => path(c, "M-12 -7L12 7V-7L-12 7Z", rose));
        path(c, "M0 -89L76 -12L0 94L-76 -12Z", rose);
        path(c, "M0 -89L-76 -12H0V94L76 -12H0Z", gold);
        path(c, "M0 -89V94M-76 -12Q0 -49 76 -12", cream, 3);
        oval(c, 0, -12, 16, 16, cream);
      });
    }
    path(c, "M250 401H415L475 460H195Z", "#fff1d5");
    for (let j = 0; j < 8; j++) path(c, "M" + (255 + j * 22) + " 401L" + (205 + j * 37) + " 460", "#df625b99", 12);
  }
  window.paintInvitation = paint;
})();
