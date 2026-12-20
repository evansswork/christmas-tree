import { actors } from "./actors";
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
// Project the image onto the facade, roof, balcony and snow-covered approach.
const facade = new T.PlaneGeometry((10 * 1672) / 941, 10, 180, 120);
const pos = facade.attributes.position;
for (let i = 0; i < pos.count; i++) {
  const x = pos.getX(i),
    y = pos.getY(i);
  const roof = y - 0.01 + Math.abs(x) * 0.51;
  const depth =
    y < -4.48
      ? 3.157 + (-4.48 - y) * 6.3
      : y < -3.22
        ? 11.22 * (1 + 3.22 / y)
        : Math.abs(x) < 4.24 && roof > 1.22 && roof < 1.58
          ? 0.38
          : Math.abs(x) < 3.37 && y < -0.69 && y > -1.28
            ? 0.27
            : 0;
  const k = 1 - depth / 11.22;
  pos.setXYZ(i, x * (y < -4.48 ? 0.72 : k), y < -3.22 ? -3.22 : y * k, depth);
}
add(
  outside,
  new T.Mesh(
    facade,
    new T.MeshBasicMaterial({ map: chalet, side: T.DoubleSide }),
  ),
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
const flake = texture((c) => {
  const g = c.createRadialGradient(256, 256, 0, 256, 256, 256);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.22, "#edf6ffca");
  g.addColorStop(0.5, "#edf6ff26");
  g.addColorStop(1, "#ffffff00");
  c.fillStyle = g;
  c.fillRect(0, 0, 512, 512);
});
const flakes = new T.BufferGeometry(),
  xyz = new Float32Array(12000);
for (let i = 0; i < xyz.length; i += 3)
  xyz.set([r() * 19 - 9.5, r() * 12 - 6, r() * 11], i);
flakes.setAttribute("position", new T.BufferAttribute(xyz, 3));
outside.add(
  new T.Points(
    flakes,
    new T.PointsMaterial({
      map: flake,
      size: 0.083,
      transparent: true,
      depthWrite: false,
    }),
  ),
);
const { girl, sleigh, pose } = actors({
  outside,
  add,
  group,
  box,
  ball,
  mesh,
  warm,
});
add(outside, new T.DirectionalLight(0xffe5cd, 1.9), 2, 5, 5);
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
const reflections = new T.TextureLoader().load("/hall.jpg");
reflections.colorSpace = T.SRGBColorSpace;
reflections.mapping = T.EquirectangularReflectionMapping;
gold.envMap = reflections;
// Continuous cylindrical hall with a radial floor and a pitched ceiling.
const hall = new T.LatheGeometry(
  [
    new T.Vector2(0.001, 0),
    new T.Vector2(13, 0),
    new T.Vector2(13, 11),
    new T.Vector2(0.001, 15),
  ],
  128,
);
const uv = hall.attributes.uv;
for (let i = 0; i < uv.count; i++)
  uv.setXY(i, 1 - uv.getX(i), [0, 0.413, 0.9, 1][i % 4]);
const walls = add(
  room,
  new T.Mesh(
    hall,
    new T.MeshBasicMaterial({ map: reflections, side: T.DoubleSide }),
  ),
);
walls.rotation.y = 0.55;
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
const riderShadow = mesh(outside, plane, shade, 0, -3.208, 0, 4, 1.35, 1);
riderShadow.rotation.x = -pi / 2;
const girlShadow = mesh(room, plane, shade, 0, 0.045, 0, 1.23, 0.75, 1);
girlShadow.rotation.x = -pi / 2;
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
      L = R * (0.81 + r() * 0.35 + 0.123 * sin(i * 1.2));
    for (let k = 0; k < 14; k++) {
      const t = k / 14,
        x = cos(a) * L * t,
        z = sin(a) * L * t,
        h = y - 0.26 * t + 0.14 * t ** 4;
      for (const side of [-1, 1]) {
        const b = a + side * (0.38 + r() * 0.78),
          l = (0.12 + 0.18 * R) * (1 - 0.52 * t);
        const shade = Math.max(
          0,
          Math.floor(t * 2.2 + r() * 1.6 + 0.49 * sin(i * 1.2)),
        );
        needle(x, h, z, b, l, 0.08, greens[shade], 0.055);
        for (let n = 0; n < 7; n++) {
          const f = n / 7;
          needle(
            x + cos(b) * l * f,
            h + 0.08 * f,
            z + sin(b) * l * f,
            b + (r() - 0.5) * 2.7,
            0.045 + r() * 0.098,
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
  if (i % 24 === 0) {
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
const starGlow = glow(room, 0, 5.23, 0.14, 1.85, 0xffad36);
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
  outside.add(girl);
  girl.visible = false;
  items.splice(0).forEach((item) => item.removeFromParent());
  tools.hidden = true;
  canvas.style.opacity = 1;
  lid.position.y = 0.72 * 0.83;
  lid.rotation.z = 0;
  shine.visible = false;
  intro.hidden = false;
  skip.hidden = end.hidden = veil.hidden = true;
  gsap.set(intro, { opacity: 1 });
}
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
const tools = $("#tools"),
  items = [],
  target = new T.Mesh(
    new T.ConeGeometry(2.34, 5.12, 80),
    new T.MeshBasicMaterial(),
  );
target.position.y = 2.61;
target.updateMatrixWorld();
const ray = new T.Raycaster(),
  pointer = new T.Vector2();
let choice = 0,
  walkTo = 0;
const choices = [
  red,
  gold,
  new T.MeshStandardMaterial({ color: 0xfefaf0, envMap: reflections }),
  new T.MeshStandardMaterial({
    color: 0x2683c9,
    envMap: reflections,
    metalness: 0.36,
  }),
];
const ornamentGeometry = new T.OctahedronGeometry(0.19);
function updateCount() {
  $("#undo").disabled = !items.length;
  $("#finish").textContent = items.length ? "Selesai ✦" : "Hias otomatis";
  $("#hint").textContent = items.length
    ? items.length + " hiasan · Geser untuk memutar"
    : "Pilih warna, lalu ketuk pohon";
}
function place(point, index) {
  const item = group(room, point.x, point.y, point.z);
  if (index === 3)
    mesh(item, ornamentGeometry, choices[index], 0, 0, 0, 1, 1.27, 1);
  else ball(item, choices[index], 0, 0, 0, 0.168);
  box(item, gold, 0, 0.177, 0, 0.08, 0.078, 0.08);
  items.push(item);
  if (!reduced)
    gsap.from(item.scale, {
      x: 0.01,
      y: 0.01,
      z: 0.01,
      duration: 0.34,
      ease: "back.out",
    });
  updateCount();
}
document.querySelectorAll("[data-tone]").forEach(
  (button, i) =>
    (button.onclick = () => {
      choice = i;
      document
        .querySelectorAll("[data-tone]")
        .forEach((b) => b.setAttribute("aria-pressed", b === button));
    }),
);
$("#undo").onclick = () => {
  items.pop()?.removeFromParent();
  updateCount();
};
function decorate() {
  enter();
  room.add(girl);
  girl.scale.setScalar(1.12);
  state.walk = walkTo = -0.39;
  state.reach = 0;
  state.angle = 0;
  state.zoom = 0;
  star.visible = starGlow.visible = false;
  skip.hidden = true;
  tools.hidden = false;
  updateCount();
}
skip.onclick = () => {
  timeline?.kill();
  intro.hidden = true;
  decorate();
};
function moveGirl(sign) {
  if (tools.hidden) return;
  walkTo += sign * 0.41;
  const angle =
    state.angle +
    Math.atan2(sin(walkTo - state.angle), cos(walkTo - state.angle));
  gsap.to(state, {
    angle: angle - Math.max(-0.39, Math.min(0.39, angle - state.angle)),
    duration: reduced ? 0 : 0.34,
    overwrite: "auto",
  });
  $("#hint").textContent = "Ketuk pohon untuk memasang hiasan";
}
$("#left").onclick = () => moveGirl(-1);
$("#right").onclick = () => moveGirl(1);
window.addEventListener("keydown", (e) => {
  if (!tools.hidden && ["ArrowLeft", "ArrowRight", "a", "d"].includes(e.key)) {
    e.preventDefault();
    if (!e.repeat) moveGirl(e.key === "a" || e.key === "ArrowLeft" ? -1 : 1);
  }
});
$("#finish").onclick = () => {
  if (!items.length)
    for (let i = 0; i < 32; i++) {
      const a = i * 2.4,
        y = 0.97 + i * 0.106,
        R = (5.17 - y) * 0.46;
      place(new T.Vector3(sin(a) * R, y, cos(a) * R), i % 4);
    }
  tools.hidden = true;
  star.visible = starGlow.visible = true;
  gsap.killTweensOf(state, "angle");
  const start = state.angle;
  const endAngle = Math.ceil(start / tau) * tau;
  walkTo = -0.96;
  timeline = gsap
    .timeline({ defaults: { ease: "sine.inOut" } })
    .to(state, {
      angle: endAngle - start < 4 ? endAngle + tau : endAngle,
      duration: reduced ? 0 : 7,
    })
    .to(state, { zoom: 1, duration: reduced ? 0 : 1.5 })
    .call(() => (shine.visible = true))
    .to(lid.position, { y: 1.08, duration: 0.85 })
    .to(lid.rotation, { z: 0.4, duration: 0.85 }, "<")
    .call(reveal);
};
reset();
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
    .call(decorate)
    .to(canvas, { opacity: 1, duration: 0.7 });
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
  if ((!tools.hidden || !end.hidden) && veil.hidden) {
    gsap.killTweensOf(state, "angle");
    drag = { x: e.clientX, y: e.clientY, angle: state.angle };
    canvas.setPointerCapture(e.pointerId);
  }
};
canvas.onpointermove = (e) => {
  if (drag) {
    state.angle = drag.angle - (e.clientX - drag.x) * 0.008;
    if (!tools.hidden && Math.abs(e.clientX - drag.x) > 7)
      walkTo = state.angle - 0.39;
  }
};
canvas.onpointerup = (e) => {
  if (
    !drag ||
    tools.hidden ||
    Math.hypot(drag.x - e.clientX, drag.y - e.clientY) > 7
  )
    return;
  pointer.set(
    (2 * e.clientX) / innerWidth - 1,
    1 - (2 * e.clientY) / innerHeight,
  );
  ray.setFromCamera(pointer, camera);
  const hit = ray.intersectObject(target)[0];
  if (!hit || hit.point.y < 0.6 || hit.point.y > 4.68) {
    $("#hint").textContent = "Ketuk bagian hijau pohon";
    return;
  }
  const p = hit.point;
  const heading = Math.atan2(p.x, p.z);
  walkTo = state.angle + (Math.sin(heading - state.angle) > 0 ? 0.39 : -0.39);
  if (items.some((item) => item.position.distanceTo(p) < 0.27)) {
    $("#hint").textContent = "Pilih cabang yang masih kosong";
    return;
  }
  place(p, choice);
  if (timer) chime(72 + choice * 3);
  gsap.fromTo(
    state,
    { reach: 1.9 },
    { reach: 0, duration: 0.9, overwrite: "auto" },
  );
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
    const ride = smooth(t, 0.02, 0.55),
      step = smooth(t, 0.55, 0.66),
      walk = smooth(t, 0.66, 0.91),
      open = smooth(t, 0.78, 0.9);
    const f = Math.min(1, 1672 / 941 / aspect);
    camera.fov = (2 * Math.atan(0.445 * f) * 180) / pi;
    camera.updateProjectionMatrix();
    const z =
      11.22 -
      5.32 * smooth(t, 0, 0.31) -
      1.95 * smooth(t, 0.48, 0.74) -
      2.84 * smooth(t, 0.8, 1) +
      Math.max(0, 1 - aspect) *
        3.5 *
        smooth(t, 0.12, 0.3) *
        (1 - smooth(t, 0.52, 0.75));
    const x = (-1.36 + ride * 0.67) * smooth(t, 0, 0.28) * (1 - walk);
    camera.position.set(x, -2.35 * smooth(t, 0, 0.28) - 0.12 * walk, z);
    camera.lookAt(x, -2.66 * smooth(t, 0, 0.28) + 0.19 * walk, 1.4);
    hinge.rotation.y = -1.53 * open;
    hinge.visible = light.visible = spill.visible = open > 0;
    spill.material.opacity = open;
    sleigh.visible = t > 0;
    sleigh.scale.setScalar(0.54);
    const depart = smooth(t, 0.66, 0.9);
    sleigh.position.set(
      -5.1 + 5.22 * ride + 4.5 * depart,
      -3.22,
      2.64 - 1.28 * ride,
    );
    sleigh.rotation.y = 0.29;
    riderShadow.position.set(sleigh.position.x, -3.201, sleigh.position.z);
    riderShadow.rotation.z = 0.29;
    riderShadow.visible = sleigh.visible;
    const seat = sleigh.localToWorld(new T.Vector3(-2.12, 0.16, 0));
    girl.visible = t > 0 && t < 0.935;
    girl.scale.setScalar(0.54);
    girl.position.set(
      (seat.x - 4.5 * depart + 0.2 * step) * (1 - walk),
      seat.y - 0.086 * step + 0.26 * sin(step * pi),
      (seat.z - 0.68 * step) * (1 - walk) + 0.1 * walk,
    );
    girl.rotation.y = 1.26 + 1.88 * step;
    pose(time, Math.min(1, ride * 7) * (1 - smooth(t, 0.46, 0.55)), t < 0.59);
    if (t > 0.65)
      pose(time, Math.min(1, depart * 10), false, 0, Math.sin(pi * walk));
    for (let i = 1; i < xyz.length; i += 3) {
      xyz[i - 1] += dt * 0.17 * sin(time + i);
      xyz[i] -= dt * (0.7 + (i % 5) * 0.17);
      if (xyz[i] < -6) xyz[i] = 6;
    }
    flakes.attributes.position.needsUpdate = true;
  } else {
    const dist = 5.55 - 0.65 * (1 - cos(a)) * 0.5 - q * 1.85;
    camera.fov =
      (2 *
        Math.atan(
          (Math.max(
            tools.hidden ? 0.55 : 0.699,
            (tools.hidden ? 0.375 : 0.49) / aspect,
          ) *
            (1 - (tools.hidden ? 0.18 : 0) * sin(a / 2) ** 2 * (1 - q)) *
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
    camera.lookAt(0, (tools.hidden ? 2.75 : 2.15) - 1.96 * q, q * 2.3);
    star.rotation.y = a;
    bulbs.forEach(
      (bulb, i) =>
        (bulb.material.opacity = 0.72 + 0.28 * sin(time * 2 + i * 17)),
    );
    const delta = Math.atan2(
      sin(walkTo - state.walk),
      cos(walkTo - state.walk),
    );
    state.walk += Math.sign(delta) * Math.min(Math.abs(delta), dt * 1.75);
    girl.position.set(2.82 * sin(state.walk), 0.046, 2.82 * cos(state.walk));
    girl.rotation.y =
      state.walk + pi + (Math.abs(delta) > 0.05 ? -Math.sign(delta) * 1.28 : 0);
    girl.visible =
      q < 0.15 && (!tools.hidden || Math.cos(state.walk - a) < 0.76);
    girlShadow.visible = girl.visible;
    girlShadow.position.set(girl.position.x, 0.047, girl.position.z);
    pose(time, Math.min(1, Math.abs(delta) * 8), false, state.reach);
  }
  renderer.render(scene, camera);
});
