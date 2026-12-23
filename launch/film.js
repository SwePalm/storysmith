function frame(c, j, t, k, images) {
  const id = k.id,
    u = t / k.seconds,
    base = "#0b1722",
    paper = "#fff1d2",
    fire = "#ff975f",
    mint = "#84dccc";
  const ease = (x) =>
    0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, x)));
  function box(x, y, w, h, r, f) {
    c.fillStyle = f;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  }
  function text(
    s,
    x,
    y,
    size,
    color = paper,
    font = "Georgia",
    align = "center",
  ) {
    c.fillStyle = color;
    c.textAlign = align;
    c.font = size + "px " + font;
    c.fillText(s, x, y);
  }
  function pic(img, x, y, w, h, r = 0) {
    c.save();
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.clip();
    c.drawImage(images[img], x, y, w, h);
    c.restore();
  }
  function logo(x, y, z) {
    text("✳", x - 133 * z, y, 50 * z, fire, "Arial");
    text("StorySmith", x + 30 * z, y, 48 * z);
  }
  function title(s) {
    text(s, 640, 87, 20, mint, "Arial");
  }
  function clip(n, sec, scale = 1) {
    c.save();
    c.translate(640, 350);
    c.scale(scale, scale);
    c.translate(-640, -360);
    illustrate(c, { id: "call" + n }, clocks[n], sec);
    c.restore();
  }
  c.save();
  box(0, 0, 1280, 720, 0, base);
  if (j <= 2 || id === "truth") {
    const scale =
      id === "truth" ? 0.68 : j === 0 ? 0.85 + 0.08 * ease(u) : 0.93;
    c.save();
    c.translate(640, id === "truth" ? 315 : 324);
    c.scale(scale, scale);
    box(-522, -265, 1044, 530, 7, "#f7f6ef");
    box(-522, -265, 1044, 13, 0, "#1c6565");
    const font =
      j === 2 && t > 1.3
        ? ["Arial", "Courier New", "Georgia", "Times New Roman"][
            Math.min(3, Math.floor((t - 1.3) * 1.6))
          ]
        : "Arial";
    text(
      "CUSTOMER SERVICE     /     QUARTERLY REVIEW",
      -460,
      -184,
      20,
      "#35625f",
      "Arial",
      "left",
    );
    text("Average call time", -460, -100, 49, "#192938", font, "left");
    text("−20%", -460, 101, 132, "#146855", font, "left");
    for (let m = 0; m < 6; m++)
      box(
        9 + m * 75,
        144 - [205, 199, 186, 192, 178, 164][m],
        51,
        [205, 199, 186, 192, 178, 164][m],
        2,
        m === 5 ? "#167663" : "#a0bdb4",
      );
    if (id === "truth") {
      c.strokeStyle = "#e24732";
      c.lineWidth = 19;
      c.beginPath();
      c.moveTo(-556, 216);
      c.lineTo(
        -556 + 1100 * ease((t - 0.8) / 0.55),
        216 - 456 * ease((t - 0.8) / 0.55),
      );
      c.stroke();
    }
    c.restore();
    if (j === 0) text("A FICTIONAL STORY", 640, 49, 15, "#abbec2", "Arial");
  } else if (j === 3 || j === 4) {
    logo(640, 159, 1);
    if (j === 3) {
      const tags = ["Tuesday", "Three calls", "Under a minute each"];
      tags.forEach((s, i) => {
        const a = ease((t - i * 0.44) / 0.6);
        c.globalAlpha = a;
        box(200 + i * 304, 295 + 65 * (1 - a), 275, 121, 10, "#223b47");
        text(s, 337 + i * 304, 365 + 65 * (1 - a), 25);
      });
    } else {
      text("What did those calls sound like", 640, 329, 61);
      c.globalAlpha = ease((t - 1.35) / 0.48);
      text("from the other end?", 640, 416, 72, fire);
    }
  } else if (j === 5) {
    logo(640, 112, 0.77);
    const w = 715 + 250 * ease(u);
    box(640 - w / 2 - 2, 157, w + 4, w * 0.46 + 4, 10, "#577687");
    c.save();
    c.beginPath();
    c.rect(640 - w / 2, 159, w, w * 0.46);
    c.clip();
    c.translate(640, 159 + w * 0.23);
    c.scale(w / 1280, w / 1280);
    c.translate(-640, -360);
    illustrate(c, { id: "call0" }, clocks[0], 0);
    c.restore();
    box(613, 125 + w * 0.23, 60, 60, 30, paper);
    c.fillStyle = base;
    c.beginPath();
    c.moveTo(636, 139 + w * 0.23);
    c.lineTo(636, 171 + w * 0.23);
    c.lineTo(660, 155 + w * 0.23);
    c.fill();
  } else if (j === 6) {
    clip(0, t);
  } else if (j >= 7 && j <= 9) {
    clip(1, clocks[1].lines[j - 7].at + Math.min(t, 1.3), 1 + 0.075 * (j - 7));
    text("0" + (j - 6), 115, 134, 76, paper);
    text("CALL", 115, 171, 20, fire, "Arial");
  } else if (j === 10) {
    clip(1, 5, 1.15);
    box(0, 0, 1280, 720, 0, "#02121b88");
    for (let x of [609, 654]) box(x, 311, 19, 80, 4, paper);
  } else if (j === 12) {
    const f = ease((t - 1) / 4);
    pic("practice", 10 - 440 * f, 9 - 122 * f, 1260 + 440 * f, 925 + 323 * f);
  } else if (j === 13) {
    clip(2, t);
  } else if (j === 14) {
    if (t < 2.6) {
      pic("deliver", -312, -67, 1904, 1398);
    } else {
      title("P O W E R P O I N T");
      for (let i = 0; i < 4; i++) {
        const f = ease((t - 2.6 - i * 0.12) / 0.5);
        pic(
          ["checks", "phone", "sun", "still"][i],
          40 + 303 * i,
          158 + 40 * (1 - f),
          285,
          160,
          6,
        );
      }
      text("Speaker notes", 640, 395, 25, mint, "Arial");
      text("“Nora spent all afternoon.”", 640, 470, 48);
    }
  } else if (j === 15 || j === 16) {
    pic("still", 0, 0, 1280, 720);
  } else if (j === 17) {
    text("Before you make your next slide,", 640, 284, 54);
    c.globalAlpha = ease((t - 1.9) / 0.65);
    text("watch the story you’re about to tell.", 640, 397, 64, fire);
  } else {
    logo(640, 286, 1.8);
    text("Bring one rough idea.", 640, 396, 47);
    text(
      "“Help me find the story in these notes.”",
      640,
      506,
      28,
      mint,
      "Arial",
    );
  }
  c.restore();

  const l = k.lines.find(
    (l) => t >= l.at - 0.05 && t < l.at + l.duration + 0.1,
  );
  if (l && ![4, 17, 18].includes(j)) {
    c.save();
    c.font = "32px Arial";
    const w = Math.max(...l.caption.map((x) => c.measureText(x).width)) + 44;
    const h = l.caption.length * 40 + 16;
    box(640 - w / 2, 685 - h, w, h, 7, "#06131bf2");
    l.caption.forEach((x, i) =>
      text(x, 640, 685 - h + 39 + i * 40, 32, "#fffaf0", "Arial"),
    );
    c.restore();
  }
}
