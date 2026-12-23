(() => {
  function shape(c, d, fill, stroke = "", width = 1) {
    const path = new Path2D(d);
    if (fill) {
      c.fillStyle = fill;
      c.fill(path);
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = width;
      c.stroke(path);
    }
  }
  function oval(c, x, y, r, color, height = r) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, r, height, 0, 0, 2 * Math.PI);
    c.fill();
  }
  function sky(c, colors) {
    const wash = c.createLinearGradient(0, 0, 0, 480);
    colors.forEach((color, i) => wash.addColorStop(i / (colors.length - 1), color));
    c.fillStyle = wash;
    c.fillRect(0, 0, 720, 480);
  }
  function pavilion(c, x, y, scale, night = false) {
    const line = night ? "#e0b584" : "#9e5029";
    const stone = night ? "#1a3847" : "#e49758";
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    shape(c, "M-88 0V-104H88V0Z", stone, line, 3);
    for (let i = -1; i <= 1; i++) {
      c.save();
      c.translate(i * 54, 0);
      shape(
        c,
        "M-21 0V-50Q-25-71-10-73Q-7-84 0-90Q7-84 10-73Q25-71 21-50V0Z",
        night ? "#ffdc8e" : "#873b26",
        "#ffe0a4",
        4
      );
      shape(c, "M0-78V-50M-5-49H5L8-39L0-32L-8-39Z", "#f6c356", line, 1.8);
      c.restore();
    }
    shape(c, "M-102-103L-89-120H89L102-103Z M-72-120C-94-174-16-173 0-211C16-173 94-174 72-120Z", stone, line, 3);
    for (let i = -2; i <= 2; i++) {
      shape(c, "M0-207Q" + i * 32 + "-167 " + i * 25 + "-120", "", "#ffd99d", 2);
    }
    shape(c, "M0-232V-206 M-92-114H92 M-93-96H93 M-94-8H94", "", line, 3);
    oval(c, 0, -213, 6, "#fed278");
    c.restore();
  }
  function lake(c, green) {
    sky(c, green ? ["#062c36", "#176368", "#82b69e", "#17474e", "#062c36"] : ["#101c42", "#254579", "#cd99a1", "#295380", "#101c42"]);
    for (let i = 0; i < 128; i++) {
      const x = i * 83 % 719, y = (i * i * 71 + 13) % 231;
      oval(c, x, y, 1 + i % 3 * 0.4, "#fff7cb");
      if (i % 11 === 0) shape(c, "M" + x + " " + (y - 10) + "l2 8 6 2-6 2-2 8-2-8-6-2 6-2Z", "#ffdb94");
    }
    const halo = c.createRadialGradient(440, 115, 34, 440, 115, 147);
    halo.addColorStop(0, "#fff2c06b");
    halo.addColorStop(1, "#fff2c000");
    c.fillStyle = halo;
    c.fillRect(280, 0, 330, 280);
    shape(c, "M478 62A67 67 0 1 0 505 145A60 60 0 0 1 478 62", "#fff1bc");
    const ridge = green ? "#0c4448" : "#182955";
    shape(c, "M0 145Q98 154 152 217Q254 167 383 246Q532 142 720 198V285H0Z", ridge + "85");
    shape(c, "M0 192Q136 146 275 259Q519 270 720 167V293H0Z", ridge);
    pavilion(c, 107, 292, 0.44, true);
    pavilion(c, 174, 292, 0.24, true);
    for (let i = 0; i < 52; i++) oval(c, i * 41 % 720, 285 - i * 31 % 15, 2.6, "#ffdb94");
    for (let i = 0; i < 215; i++) {
      const y = 294 + i * 29 % 185;
      const x = i * 89 % 720;
      oval(c, x, y, 3 + i * 13 % 28, Math.abs(x - 440) < (y - 290) * 0.42 ? "#ffdd99a6" : "#c2edf444", 1.4);
    }
    for (let i = 0; i < 13; i++) {
      const x = i * 179 % 720, y = 336 + i * 61 % 138;
      if (x > 190 && x < 530) continue;
      oval(c, x, y, 16, "#102537", 5);
      shape(c, "M" + x + " " + y + "q-10-4 0-17q10 13 0 17", "#ffdc82");
      oval(c, x, y + 10, 6, "#ffbf6670", 2);
    }
  }
  const paint = lake;
  window.paintInvitation = paint;
})();
