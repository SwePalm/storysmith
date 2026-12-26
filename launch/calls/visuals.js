function illustrate(c, b, k, t) {
  const n = +b.id.slice(-1),
    pi = Math.PI,
    cream = "#fff0c8",
    ink = "#0b2028",
    warm = "#ffbe69";
  const ease = (x) => 0.5 - 0.5 * Math.cos(pi * Math.min(1, Math.max(0, x)));
  function gradient(x, y, a, d, ...cols) {
    let g = c.createLinearGradient(x, y, a, d);
    cols.forEach((v, i) => g.addColorStop(i / (cols.length - 1), v));
    return g;
  }
  function path(d, f, s, w = 2) {
    let p = new Path2D(d);
    if (f) {
      c.fillStyle = f;
      c.fill(p);
    }
    if (s) {
      c.strokeStyle = s;
      c.lineWidth = w;
      c.stroke(p);
    }
  }
  function oval(x, y, r, f, h = r) {
    c.fillStyle = f;
    c.beginPath();
    c.ellipse(x, y, r, h, 0, 0, 2 * pi);
    c.fill();
  }
  function box(x, y, w, h, r, f) {
    c.fillStyle = f;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  }
  function label(v, x, y, size, color = cream, font = "Georgia") {
    c.fillStyle = color;
    c.textAlign = "center";
    c.font = size + "px " + font;
    c.fillText(v, x, y);
  }
  c.save();
  c.lineCap = "round";
  box(
    0,
    0,
    1280,
    720,
    0,
    gradient(0, 700, 1100, 0, "#071b26", "#16414a", "#216065"),
  );
  if (n === 0) {
    for (let j = 0; j < 3; j++) {
      c.save();
      c.translate(320 + 320 * j, 345);
      const p = ease((t - 0.62 * j) / 0.95);
      oval(0, 0, 112, "#112e38");
      for (let m = 0; m < 60; m++) {
        c.rotate(pi / 30);
        box(-1, -101, 2, m % 5 ? 5 : 12, 1, "#558480");
      }
      c.beginPath();
      c.arc(0, 0, 120, -pi / 2, -pi / 2 + pi * 2 * p);
      c.strokeStyle = "#80debd";
      c.lineWidth = 7;
      c.stroke();
      if (p > 0.97) path("M-34 1 L-9 26 L39 -24", null, "#80debd", 12);
      c.restore();
    }
    label("T U E S D A Y", 640, 143, 23, cream, "Arial");
    if (t >= (k.lines[1]?.at ?? k.seconds * 0.55)) label("Under a minute each.", 640, 584, 49);
    c.restore();
    return;
  }
  const progress = ease(t / k.seconds),
    sun = n === 1 ? 0.14 : n === 2 ? 0.14 + 0.77 * progress : 0.91;
  c.save();
  c.translate(810 - 560 * sun, 200);
  c.rotate(-0.53);
  for (let i = -1; i < 2; i++)
    for (let j = -1; j < 2; j++)
      box(
        i * 370,
        j * 380,
        342,
        350,
        2,
        gradient(0, -360, 0, 770, "#ffd68800", "#ffca7355", "#ffc36508"),
      );
  c.restore();
  c.save();
  c.translate(n === 2 ? 865 : 640, 403);
  const zoom =
    n === 2 ? 0.81 : n === 3 ? 0.9 - 0.08 * progress : 1 + 0.05 * progress;
  c.scale(zoom, zoom);
  c.lineWidth = 11;
  path(
    "M-220 -160 C-510 -120 -248 313 -535 126 Q-650 62 -742 204",
    null,
    ink,
    13,
  );
  for (let j = 0; j < 36; j++) {
    let a = j / 36;
    path(
      "M" + (-226 - 135 * a) + " " + (-145 + 200 * a) + "q -36 -5 -12 23",
      null,
      "#09242a",
      6,
    );
  }
  oval(35, 183, 321, "#03182655", 69);
  oval(12, 182, 256, "#071820aa", 49);
  box(-246, 94, 492, 108, 43, "#591e26");
  path(
    "M-249 145 L-197 -107 Q-191 -143 -148 -143 L148 -143 Q191 -143 197 -107 L249 145 Q252 184 207 184 L-207 184 Q-252 184 -249 145",
    gradient(
      -245,
      0,
      249,
      0,
      "#8a2424",
      "#ef4930",
      "#e83c27",
      "#9b201d",
      "#621922",
    ),
  );
  path(
    "M-225 122 L-177 -96 Q-170 -119 -143 -119 L143 -119 Q170 -119 177 -96 L225 122 Q230 148 194 148 L-194 148 Q-230 148 -225 122",
    gradient(-80, -146, 35, 142, "#aa271c", "#ff6942", "#ef4829", "#bb2f1e"),
  );
  path("M-213 73 L-177 -96 Q-170 -119 -143 -119", null, "#ffb875", 4);
  c.save();
  c.translate(0, 22);
  c.scale(1, 0.84);
  oval(0, 6, 137, "#761a18");
  oval(0, 0, 136, gradient(-110, -90, 105, 130, cream, "#da994e", "#6d492d"));
  oval(0, 0, 128, ink);
  oval(0, 0, 118, "#22404a");
  for (let i = 0; i < 10; i++) {
    let a = 0.02 - i * 0.525,
      x = Math.cos(a) * 92,
      y = Math.sin(a) * 92;
    oval(x, y, 21, "#b8885e");
    oval(x, y - 2, 20, ink);
    label((i + 1) % 10, x, y + 6, 23, cream, "Arial");
  }
  oval(0, 0, 59, ink);
  oval(0, 0, 52, "#f8deb0");
  label("Nora", 0, 10, 32, ink);
  path("M58 67 L97 93", null, cream, 12);
  c.restore();
  const ring =
    n === 1 ? k.lines.some((l) => t > l.at && t < l.at + 0.52) : false;
  c.save();
  c.translate(0, ring ? -6 * Math.abs(Math.sin(t * 35)) : 0);
  c.rotate(ring ? 0.019 * Math.sin(t * 42) : 0);
  const receiver =
    "M-275 -116 Q-265 -238 -197 -248 Q0 -270 197 -248 Q265 -238 275 -116 Q224 -83 136 -102 L123 -159 Q0 -181 -123 -159 L-136 -102 Q-224 -83 -275 -116";
  c.shadowBlur = 22;
  c.shadowOffsetY = 17;
  c.shadowColor = "#490d18ad";
  path(
    receiver,
    gradient(
      0,
      -260,
      0,
      -94,
      "#ff9558",
      "#f15534",
      "#d72e23",
      "#7f151c",
      "#aa2821",
    ),
  );
  c.shadowColor = "transparent";
  path("M-253 -195 Q-238 -236 -192 -239 Q-42 -252 84 -246", null, "#ffbc82", 5);
  for (let x of [-207, 207]) {
    box(x - 78, -126, 156, 41, 16, "#681b26");
    box(
      x - 78,
      -136,
      156,
      38,
      15,
      gradient(
        x - 78,
        0,
        x + 78,
        0,
        "#a6261e",
        "#ff7843",
        "#e8412b",
        "#8b1920",
      ),
    );
  }
  c.restore();
  c.restore();
  if (n === 2) {
    label("Under 3 min", 270, 310, 56);
    if (t >= (k.lines[1]?.at ?? k.seconds * 0.55)) label("All afternoon.", 270, 404, 58, warm);
  }
  let shade = c.createRadialGradient(620, 330, 210, 630, 360, 760);
  shade.addColorStop(0, "#03161b00");
  shade.addColorStop(1, "#02152194");
  box(0, 0, 1280, 720, 0, shade);
  c.restore();
}
