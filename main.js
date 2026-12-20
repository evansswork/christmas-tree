import "./style.css";
import * as T from "three";
import { gsap } from "gsap";
import letter from "./letter";
const $ = (s) => document.querySelector(s),
  canvas = $("canvas"),
  reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const renderer = new T.WebGLRenderer({ canvas, antialias: true }),
  camera = new T.PerspectiveCamera(48, 1, 0.05, 150);
function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
resize();
onresize = resize;
const outside = new T.Scene(),
  room = new T.Scene(),
  pi = Math.PI,
  tau = 2 * pi,
  { sin, cos, random: r } = Math;
let scene = outside;
function add(parent, obj, x = 0, y = 0, z = 0) {
  parent.add(obj);
  obj.position.set(x, y, z);
  return obj;
}
const group = (...a) => add(a[0], new T.Group(), ...a.slice(1));
const cube = new T.BoxGeometry(),
  sphere = new T.SphereGeometry(1, 14, 10),
  cone = new T.ConeGeometry(1, 1, 10);
const lit = (c) => new T.MeshBasicMaterial({ color: c }),
  mats = new Map();
function mesh(p, g, c, x, y, z, w, h, d) {
  if (typeof c === "number") {
    if (!mats.has(c)) mats.set(c, new T.MeshStandardMaterial({ color: c }));
    c = mats.get(c);
  }
  const m = add(p, new T.Mesh(g, c), x, y, z);
  m.scale.set(w, h, d);
  return m;
}
const box = (p, c, ...a) => mesh(p, cube, c, ...a),
  ball = (p, c, x, y, z, w, h = w, d = w) =>
    mesh(p, sphere, c, x, y, z, w, h, d);
function batch(root) {
  const sets = new Map();
  root.updateWorldMatrix(true, true);
  const inv = root.matrixWorld.clone().invert();
  root.traverse((m) => {
    if (m.isMesh) {
      const key = m.geometry.uuid + m.material.uuid;
      if (!sets.has(key)) sets.set(key, []);
      sets.get(key).push(m);
    }
  });
  for (const list of sets.values())
    if (list.length > 1) {
      const m = new T.InstancedMesh(
        list[0].geometry,
        list[0].material,
        list.length,
      );
      list.forEach((o, i) => {
        m.setMatrixAt(i, inv.clone().multiply(o.matrixWorld));
        o.removeFromParent();
      });
      root.add(m);
    }
}
function texture(draw) {
  const el = document.createElement("canvas");
  el.width = el.height = 512;
  draw(el.getContext("2d"));
  const tex = new T.CanvasTexture(el);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}
const halo = texture((c) => {
  const g = c.createRadialGradient(256, 256, 0, 256, 256, 256);
  ["white", "#ffffff66", "#ffffff19", "#ffffff00"].forEach((a, i) =>
    g.addColorStop([0, 0.1, 0.45, 1][i], a),
  );
  c.fillStyle = g;
  c.fillRect(0, 0, 512, 512);
});
function glow(p, x, y, z, size, color) {
  const o = add(
    p,
    new T.Sprite(
      new T.SpriteMaterial({
        map: halo,
        color,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    ),
    x,
    y,
    z,
  );
  o.scale.setScalar(size);
  return o;
}
const warm = lit(0xffcc73),
  white = lit(0xfff4cd),
  snow = 0xe1efff;
outside.background = new T.Color(0x06132b);
outside.add(new T.HemisphereLight(0xadcfff, 0xffc47c, 1.1));
add(outside, new T.DirectionalLight(0xffd490, 2), -4, 6, -3);
const chalet = new T.TextureLoader().load("/chalet.jpg");
chalet.colorSpace = T.SRGBColorSpace;
const plane = new T.PlaneGeometry();
mesh(
  outside,
  plane,
  new T.MeshBasicMaterial({ map: chalet }),
  0,
  0,
  0,
  (10 * 1672) / 941,
  10,
  1,
);
// Door edges in the chalet photograph, expressed in world units.
const doorway = group(outside, -0.032, -2.5, 0.012);
const hinge = group(doorway, -0.45, 0, 0.004);
const panel = chalet.clone();
panel.repeat.set(85 / 1672, 131 / 941);
panel.offset.set(790 / 1672, 171 / 941);
chalet.onUpdate = () => {
  panel.needsUpdate = true;
  chalet.onUpdate = null;
};
mesh(
  hinge,
  plane,
  new T.MeshBasicMaterial({ map: panel, side: T.DoubleSide }),
  0.45,
  0,
  0,
  0.9,
  1.39,
  1,
);
const light = mesh(doorway, plane, white, 0, 0, 0, 0.9, 1.39, 1);
const spill = glow(doorway, 0, 0, 0.02, 3, 0xffbe62);
const smooth = (t, a, b) => T.MathUtils.smoothstep(t, a, b);
const flakes = new T.BufferGeometry(),
  xyz = new Float32Array(6000);
for (let i = 0; i < xyz.length; i += 3)
  xyz.set([r() * 34 - 17, r() * 12 - 6, r() * 11], i);
flakes.setAttribute("position", new T.BufferAttribute(xyz, 3));
outside.add(
  new T.Points(
    flakes,
    new T.PointsMaterial({
      map: halo,
      size: 0.055,
      transparent: true,
      depthWrite: false,
    }),
  ),
);
const sleigh = group(outside, -12, 5, 10);
function rod(p, c, x, y, X, Y, z, w = 0.03) {
  box(
    p,
    c,
    (x + X) / 2,
    (y + Y) / 2,
    z,
    Math.hypot(X - x, Y - y),
    w,
    w,
  ).rotation.z = Math.atan2(Y - y, X - x);
}
const legs = [];
for (let i = 0; i < 3; i++) {
  const deer = group(sleigh, i * 1.65, i * 0.04, 0),
    fur = 0x643821;
  ball(deer, fur, 0, 0, 0, 0.47, 0.2, 0.2);
  ball(deer, fur, 0.38, 0.2, 0, 0.145, 0.32, 0.14).rotation.z = -0.45;
  ball(deer, 0xffeed8, -0.42, 0.07, 0, 0.12, 0.055, 0.065);
  ball(deer, 0x921414, 0.42, 0.25, 0, 0.16, 0.063, 0.16).rotation.z = -0.45;
  for (const sign of [-1, 1]) {
    ball(deer, 0x120900, 0.61, 0.5, 0.125 * sign, 0.025);
    ball(deer, fur, 0.49, 0.59, 0.11 * sign, 0.065, 0.1, 0.041).rotation.z =
      0.7;
    ball(deer, warm, 0.45, 0.26, 0.165 * sign, 0.032);
  }
  ball(deer, fur, 0.61, 0.45, 0, 0.23, 0.14, 0.14);
  ball(deer, lit(0xff4830), 0.84, 0.44, 0, 0.05);
  for (const a of [-1, 1]) {
    const z = a * 0.1;
    rod(deer, 0xf4c782, 0.54, 0.54, 0.28, 0.93, z, 0.04);
    rod(deer, 0xf4c782, 0.42, 0.73, 0.17, 0.78, z);
    rod(deer, 0xf4c782, 0.42, 0.73, 0.47, 1, z);
    for (const b of [-1, 1]) {
      const leg = group(deer, b * 0.28, 0, z);
      legs.push([leg, a * b]);
      rod(leg, fur, 0, 0, b * 0.15, -0.31, 0, 0.087);
      rod(leg, fur, b * 0.15, -0.31, b * 0.4, -0.48, 0, 0.055);
    }
  }
  rod(deer, warm, -1.27, -0.14, 0.4, 0.11, 0.18, 0.018);
}
box(sleigh, 0xa01512, -2, 0.02, 0, 1.54, 0.54, 0.81);
ball(sleigh, 0xa21517, -2.45, 0.45, 0, 0.44);
ball(sleigh, 0xb12516, -1.8, 0.44, 0, 0.32);
ball(sleigh, snow, -1.8, 0.79, 0, 0.24);
mesh(sleigh, cone, 0xbb1214, -1.8, 1.1, 0, 0.25, 0.4, 0.25);
for (const a of [-0.39, 0.39]) {
  rod(sleigh, warm, -2.93, -0.39, -1.16, -0.39, a, 0.07);
  rod(sleigh, warm, -1.16, -0.39, -0.94, -0.18, a, 0.07);
  rod(sleigh, warm, -2.82, 0.31, -1.22, 0.31, a, 0.08);
}
room.background = new T.Color(0x32160e);
room.add(new T.HemisphereLight(0xffe1b0, 0x986449, 0.9));
add(room, new T.PointLight(0xffb74b, 32), 3.7, 1.1, -3.5);
add(room, new T.PointLight(0xffda99, 27), -2, 4, 2);
add(room, new T.DirectionalLight(0xffedce, 1.45), 4, 7, 4);
const decor = group(room),
  gold = new T.MeshStandardMaterial({
    color: 0xffb535,
    metalness: 0.42,
    roughness: 0.21,
  });
const grain = texture((c) => {
  c.fillStyle = "#fff3df";
  c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2500; i++) {
    const x = r() * 512,
      y = r() * 512;
    c.strokeStyle = "rgba(56,21,5," + r() * 0.19 + ")";
    c.beginPath();
    c.moveTo(x, y);
    c.bezierCurveTo(x + 4, y + 80, x - 5, y + 120, x, y + 250);
    c.stroke();
  }
});
const woods = [0x643722, 0x532b1b, 0x482418, 0x62331d].map(
  (color) => new T.MeshStandardMaterial({ color, map: grain }),
);
const reflections = texture((c) => {
  c.fillStyle = "#442619";
  c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 45; i++) {
    c.fillStyle = i % 2 ? "#ffe19f" : "#fff7e5";
    c.fillRect(r() * 512, 100 + r() * 170, 4 + r() * 12, 12 + r() * 70);
  }
});
reflections.mapping = T.EquirectangularReflectionMapping;
gold.envMap = reflections;
for (let i = -16; i <= 16; i++) {
  box(decor, woods[Math.floor(r() * 4)], i * 0.45, -0.08, 0, 0.444, 0.15, 14);
  for (let j = 0; j < 4; j++) {
    const wall = group(decor);
    wall.rotation.y = (j * pi) / 2;
    box(wall, woods[(i + 16) % 4], i * 0.45, 3, -6, 0.446, 7, 0.2);
    if (i % 6 === 0) box(wall, 0x31150f, i * 0.45, 3, -5.82, 0.18, 7, 0.25);
  }
}
box(decor, 0x3d1b10, 0, 6, 0, 14, 0.2, 14);
for (const x of [-3, 0]) {
  box(decor, 0x170e10, x, 2.8, -5.7, 2.88, 4.5, 0.28);
  for (let j = -1; j <= 1; j++)
    for (let k = -2; k <= 2; k++)
      box(
        decor,
        lit(0x284663),
        x + 0.86 * j,
        2.8 + k * 0.82,
        -5.54,
        0.78,
        0.74,
        0.1,
      );
  for (let j = 0; j < 8; j++)
    box(
      decor,
      0x680e18,
      x - 1.5 + j * 0.09,
      2.7,
      -5.37 + sin(j * 2) * 0.09,
      0.16,
      5.3,
      0.23,
    );
}
const hearth = group(decor, 4.6, 0, -4.6);
hearth.rotation.y = -0.77;
box(hearth, 0x24100b, 0, 3, 0, 3, 6, 1);
for (let i = 0; i < 19; i++)
  for (let j = -2; j <= 2; j++) {
    if (i < 5 && Math.abs(j) < 2) continue;
    box(
      hearth,
      i < 6 ? 0xb7946a : woods[i % 4],
      j * 0.6,
      0.16 + i * 0.32,
      0.52,
      0.59,
      0.31,
      0.18,
    );
  }
box(hearth, 0xd6ab74, 0, 1.95, 0.58, 3.46, 0.2, 0.75);
box(hearth, 0x1a0803, 0, 0.72, 0.54, 1.9, 1.44, 0.08);
for (let i = 0; i < 80; i++) {
  const a = (tau * i) / 80;
  ball(
    hearth,
    i % 7 ? 0x194225 : 0xbb1510,
    0.73 * cos(a),
    3.23 + 0.73 * sin(a),
    0.72,
    0.14 + r() * 0.09,
  );
}
for (let i = -6; i <= 6; i++) {
  ball(hearth, 0x13351c, i * 0.24, 2.09, 0.87, 0.19);
  ball(hearth, warm, i * 0.24, 2.1, 1.05, 0.04);
}
const shadow = texture((c) => {
  const g = c.createRadialGradient(256, 256, 10, 256, 256, 256);
  g.addColorStop(0, "#130502ed");
  g.addColorStop(0.63, "#1003019a");
  g.addColorStop(1, "#0b010000");
  c.fillStyle = g;
  c.fillRect(0, 0, 512, 512);
});
const shade = new T.MeshBasicMaterial({
  map: shadow,
  transparent: true,
  depthWrite: false,
});
function contact(x, z, w) {
  mesh(decor, new T.PlaneGeometry(), shade, x, 0.036, z, w, w, 1).rotation.x =
    -pi / 2;
}
contact(0, 0, 5);
contact(4, -4, 4);
const flames = [];
for (let i = 0; i < 5; i++)
  box(hearth, 0x411909, 0, 0.09 + i * 0.06, 1.23, 1.65, 0.13, 0.17).rotation.z =
    0.12 * sin(i * 3.5);
for (let i = 0; i < 26; i++) {
  const f = mesh(
    hearth,
    cone,
    lit(i % 2 ? 0xffad21 : 0xff5b05),
    r() * 1.5 - 0.75,
    0.4,
    0.85 + r() * 0.2,
    0.13,
    1,
    0.15,
  );
  flames.push(f);
}
glow(hearth, 0, 0.64, 1.32, 3, 0xff7512);
for (const [rad, col] of [
  [2.65, 0x660e16],
  [2.49, 0xbd8a4f],
  [2.44, 0x801420],
  [2.31, 0xc69560],
  [2.28, 0x651020],
])
  mesh(
    decor,
    new T.CircleGeometry(rad, 96),
    col,
    0,
    0.015 + (3 - rad) * 0.01,
    0,
    1,
    1,
    1,
  ).rotation.x = -pi / 2;
const tree = group(decor);
tree.scale.set(1.27, 1.1, 1.27);
box(tree, 0x482611, 0, 1, 0, 0.32, 2, 0.32);
const foliage = [],
  colors = [];
function needle(x, y, z, a, len, dy, c, width) {
  const u = sin(a) * width,
    v = cos(a) * width;
  foliage.push(
    x - u,
    y,
    z + v,
    x + u,
    y,
    z - v,
    x + cos(a) * len,
    y + dy,
    z + sin(a) * len,
  );
  for (let i = 0; i < 3; i++) colors.push(c.r, c.g, c.b);
}
const greens = [0x092718, 0x113b23, 0x1e5431, 0x387042, 0x628348].map(
  (c) => new T.Color(c),
);
for (let i = 0; i < 37; i++) {
  const y = 0.66 + i * 0.104,
    R = (4.54 - y) * 0.4;
  for (let j = 0; j < 10 + R * 17; j++) {
    const a = j * 2.4 + i * 1.82 + r() * 0.2,
      L = R * (0.84 + r() * 0.3 + 0.07 * sin(i * 1.2));
    for (let k = 0; k < 14; k++) {
      const t = k / 14,
        x = cos(a) * L * t,
        z = sin(a) * L * t,
        h = y - 0.26 * t + 0.14 * t ** 4;
      for (const side of [-1, 1]) {
        const b = a + side * (0.38 + r() * 0.78),
          l = (0.12 + 0.18 * R) * (1 - 0.52 * t);
        const shade = Math.floor(t * 2 + r() * 1.7);
        needle(x, h, z, b, l, 0.08, greens[shade], 0.055);
        for (let n = 0; n < 7; n++) {
          const f = n / 7;
          needle(
            x + cos(b) * l * f,
            h + 0.08 * f,
            z + sin(b) * l * f,
            b + (r() - 0.5) * 2.7,
            0.045 + r() * 0.084,
            r() * 0.107,
            greens[Math.min(4, shade + (r() < 0.22 ? 1 : 0))],
            0.011,
          );
        }
      }
    }
  }
}
const geo = new T.BufferGeometry();
geo.setAttribute("position", new T.Float32BufferAttribute(foliage, 3));
geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
foliage.length = colors.length = 0;
add(
  tree,
  new T.Mesh(
    geo,
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
  ),
);
const red = new T.MeshStandardMaterial({
  envMap: reflections,
  color: 0xcf0615,
  roughness: 0.15,
  metalness: 0.22,
});
const bulbs = [];
for (let i = 0; i < 650; i++) {
  const t = i / 650,
    a = t * tau * 12,
    y = 0.66 + t * 3.72 + 0.08 * sin(5 * a),
    R = (4.56 - y) * 0.4 + 0.06,
    x = R * cos(a),
    z = R * sin(a);
  if (i % 6 === 0) {
    const s = (0.061 + r() * 0.071) * (1 - 0.38 * t);
    ball(tree, [red, gold, red, 0xffebc6][(i / 6) % 4], x, y, z, s);
    box(tree, gold, x, y + s, z, 0.056, 0.055, 0.056);
  } else {
    ball(tree, i % 3 ? white : warm, x, y, z, 0.026);
    if (i % 3 === 0) bulbs.push(glow(tree, x, y, z, 0.37, 0xff9828));
  }
}
const shape = new T.Shape();
for (let i = 0; i < 10; i++) {
  const a = (i * pi) / 5,
    s = i % 2 ? 0.17 : 0.41;
  shape[i ? "lineTo" : "moveTo"](sin(a) * s, cos(a) * s);
}
shape.closePath();
const star = add(
  room,
  new T.Mesh(
    new T.ExtrudeGeometry(shape, {
      depth: 0.08,
      bevelThickness: 0.035,
      bevelSize: 0.03,
    }),
    warm,
  ),
  0,
  5.2,
  0,
);
glow(room, 0, 5.23, 0.14, 1.85, 0xffad36);
function gift(parent, x, z, s, c) {
  contact(x, z, s * 2.45);
  const p = group(parent, x, 0.04, z);
  p.rotation.y = r() - 0.5;
  box(p, c, 0, s * 0.4, 0, s, s * 0.8, s);
  const lid = group(p, 0, s * 0.83, 0);
  box(lid, c, 0, 0, 0, s * 1.05, 0.13, s * 1.05);
  for (let i = 0; i < 2; i++) {
    const wrap = group(p);
    wrap.rotation.y = (i * pi) / 2;
    box(wrap, gold, 0, s * 0.4, 0, s * 0.135, s * 0.82, s * 1.01);
    box(lid, gold, 0, 0.07, 0, i ? s * 1.06 : 0.1, 0.02, i ? 0.1 : s * 1.06);
    mesh(
      lid,
      new T.TorusGeometry(0.1, 0.026, 6, 16),
      gold,
      i ? 0.1 : -0.1,
      0.15,
      0,
      1,
      0.65,
      1,
    ).rotation.z = i ? 0.45 : -0.45;
  }
  return lid;
}
for (let i = 1; i < 13; i++)
  gift(
    decor,
    2.04 * sin((i * tau) / 13),
    2.04 * cos((i * tau) / 13),
    0.46 + r() * 0.36,
    [red, 0xf2d5a2, 0x145134][i % 3],
  );
const lid = gift(room, 0, 2.3, 0.72, red),
  shine = glow(room, 0, 0.68, 2.34, 2, 0xffbc54);
shine.visible = false;
batch(decor);
const intro = $("#intro"),
  skip = $("#skip"),
  end = $("#end"),
  veil = $("#veil"),
  mail = $("#mail"),
  paper = $("article"),
  music = $("#music");
$("em").textContent = "To: " + letter.to;
$("h2").textContent = "Dear " + letter.to + ",";
$("p").textContent = letter.body;
$("footer").textContent = letter.from;
let audio,
  timer,
  note = 0;
function chime(n) {
  const tone = audio.createOscillator(),
    gain = audio.createGain(),
    t = audio.currentTime;
  tone.frequency.value = 440 * 2 ** ((n - 69) / 12);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.055, t + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 2);
  tone.connect(gain).connect(audio.destination);
  tone.start();
  tone.stop(t + 2);
}
function toggle() {
  audio ??= new AudioContext();
  if (timer) {
    clearInterval(timer);
    timer = null;
    audio.suspend();
  } else {
    audio.resume();
    const notes = [
      67, 69, 67, 64, 0, 0, 67, 69, 67, 64, 0, 0, 74, 74, 71, 0, 0, 0, 72, 72,
      67, 0, 0, 0,
    ];
    const play = () => {
      const n = notes[note++ % notes.length];
      if (n) chime(n);
    };
    play();
    timer = setInterval(play, 480);
  }
  music.setAttribute("aria-pressed", !!timer);
}
music.onclick = toggle;
let state = {},
  timeline,
  drag;
function reset() {
  timeline?.kill();
  state = { travel: 0, angle: 0, zoom: 0 };
  scene = outside;
  canvas.style.opacity = 1;
  lid.position.y = 0.72 * 0.83;
  lid.rotation.z = 0;
  shine.visible = false;
  intro.hidden = false;
  skip.hidden = end.hidden = veil.hidden = true;
  gsap.set(intro, { opacity: 1 });
}
reset();
function reveal() {
  skip.hidden = true;
  veil.hidden = false;
  mail.hidden = false;
  paper.hidden = true;
  mail.classList.remove("open");
  mail.focus();
}
function enter() {
  scene = room;
  canvas.style.opacity = 1;
}
skip.onclick = () => {
  timeline?.kill();
  intro.hidden = true;
  enter();
  state.angle = tau;
  state.zoom = 0;
  shine.visible = true;
  lid.position.y = 1.04;
  lid.rotation.z = 0.4;
  reveal();
};
$("#start").onclick = () => {
  if (!audio) toggle();
  if (reduced) {
    intro.hidden = true;
    skip.onclick();
    return;
  }
  skip.hidden = false;
  timeline = gsap
    .timeline({ defaults: { ease: "sine.inOut" } })
    .to(intro, {
      opacity: 0,
      duration: 0.8,
      onComplete: () => (intro.hidden = true),
    })
    .to(state, { travel: 1, duration: 10, ease: "none" }, 0)
    .to(canvas, { opacity: 0, duration: 0.5 }, 9.55)
    .call(() => (scene = room))
    .to(canvas, { opacity: 1, duration: 1 })
    .to(state, { angle: tau, duration: 12 }, 10)
    .to(state, { zoom: 1, duration: 2 })
    .call(() => (shine.visible = true))
    .to(lid.position, { y: 1.08, duration: 0.85 })
    .to(lid.rotation, { z: 0.4, duration: 0.85 }, "<")
    .call(reveal);
};
mail.onclick = () => {
  mail.classList.add("open");
  if (timer) chime(84);
  setTimeout(
    () => {
      mail.hidden = true;
      paper.hidden = false;
      paper.scrollTop = 0;
      $("#close").focus();
    },
    reduced ? 0 : 600,
  );
};
$("#close").onclick = () => {
  veil.hidden = true;
  end.hidden = false;
  shine.visible = false;
  gsap.to(state, { zoom: 0, duration: reduced ? 0 : 1 });
  gsap.to(lid.position, { y: 0.72 * 0.83 });
  gsap.to(lid.rotation, { z: 0 });
};
$("#read").onclick = reveal;
$("#again").onclick = reset;
canvas.onpointerdown = (e) => {
  if (!end.hidden && veil.hidden) {
    drag = e.clientX;
    canvas.setPointerCapture(e.pointerId);
  }
};
canvas.onpointermove = (e) => {
  if (drag != null) {
    state.angle -= (e.clientX - drag) * 0.008;
    drag = e.clientX;
  }
};
canvas.onlostpointercapture = () => (drag = null);
let last = 0;
renderer.setAnimationLoop((ms) => {
  const time = ms / 1000,
    dt = Math.min(0.06, time - last);
  last = time;
  const { travel: t, angle: a, zoom: q } = state,
    aspect = camera.aspect;
  if (scene === outside) {
    const descend = smooth(t, 0.24, 0.7),
      arrive = smooth(t, 0.51, 0.79),
      open = smooth(t, 0.77, 0.94);
    const f = Math.min(1, 1672 / 941 / aspect);
    camera.fov = (2 * Math.atan(0.445 * f) * 180) / pi;
    camera.updateProjectionMatrix();
    const z =
      11.22 -
      2.25 * descend -
      4.25 * smooth(t, 0.65, 0.91) -
      3.42 * smooth(t, 0.89, 1);
    const cy = Math.max(-5 + 0.445 * z * f, -2.5 * smooth(t, 0.36, 0.9));
    camera.position.set(-0.032 * arrive, cy, z);
    camera.lookAt(camera.position.x, cy, 0);
    hinge.rotation.y = -1.53 * open;
    hinge.visible = light.visible = spill.visible = open > 0;
    spill.material.opacity = open;
    const turn = smooth(t, 0.28, 0.57),
      side = smooth(t, 0.58, 0.76);
    const depth = 3.2 - 0.98 * arrive;
    const width = (z - depth) * 0.89 * f * aspect;
    const scale = Math.min(0.53, width * 0.104);
    sleigh.visible = t > 0 && t < 0.91;
    sleigh.rotation.y = 1.35 * turn - 0.91 * side;
    sleigh.rotation.z = -0.25 * sin(pi * descend);
    sleigh.position.set(
      width * (-0.95 + 1.07 * smooth(t, 0, 0.37) - 0.12 * turn) - 1.53 * side,
      (1 - descend) * (1.4 * f + 0.1 * sin(time * 4)) +
        descend * (-3.44 + scale * 0.46),
      depth,
    );
    sleigh.scale.setScalar(scale);
    legs.forEach(
      ([o, b]) => (o.rotation.z = b * sin(time * 9) * 0.52 * (1 - arrive)),
    );
    for (let i = 1; i < xyz.length; i += 3) {
      xyz[i] -= dt * (0.7 + (i % 5) * 0.17);
      if (xyz[i] < -6) xyz[i] = 6;
    }
    flakes.attributes.position.needsUpdate = true;
  } else {
    const dist = 5.55 - 0.65 * (1 - cos(a)) * 0.5 - q * 1.85;
    camera.fov =
      (2 *
        Math.atan(
          (Math.max(0.55, 0.375 / aspect) *
            (1 - 0.18 * sin(a / 2) ** 2 * (1 - q)) *
            5.55) /
            (dist + q * 1.85),
        ) *
        180) /
      pi;
    camera.updateProjectionMatrix();
    camera.position.set(
      sin(a) * dist,
      2.75 + 0.36 * sin(a) - q * 1.22,
      cos(a) * dist,
    );
    camera.lookAt(0, 2.75 - 1.96 * q, q * 2.3);
    star.rotation.y = a;
    bulbs.forEach(
      (bulb, i) =>
        (bulb.material.opacity = 0.72 + 0.28 * sin(time * 2 + i * 17)),
    );
    flames.forEach((f, i) => {
      f.scale.y = 0.68 + 0.36 * sin(time * 6 + i) + 0.21 * cos(time * 11 + i);
      f.position.y = f.scale.y * 0.5;
    });
  }
  renderer.render(scene, camera);
});
