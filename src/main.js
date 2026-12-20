import { axis, offerDoor, pointerAim, say, setMode, stepEnter, touch } from "./game/navigation.js";
import { createLights } from "./game/lights.js";
import { centre, createValley } from "./scenes/valley.js";
import { createYard, roam, snowAt } from "./scenes/yard.js";
import { firCard, firGeometry } from "./models/nature.js";
import { actors } from "./models/actors.js";
import { createHall } from "./scenes/hall.js";
import { createTree } from "./models/tree.js";
import { createHome } from "./game/home.js";
import "./styles/style.css";
import * as T from "three";
import { gsap } from "gsap";
import letter from "./content/letter.js";
const $ = (s) => document.querySelector(s),
  canvas = $("canvas"),
  reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const renderer = new T.WebGLRenderer({ canvas, antialias: true }),
  camera = new T.PerspectiveCamera(48, 1, 0.05, 500);
// Phones start at a lower internal resolution; text stays sharp.
let sharpness = touch ? 1.5 : 2;
function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, sharpness));
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
resize();
onresize = resize;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
const outside = new T.Scene(),
  room = new T.Scene(),
  pi = Math.PI,
  tau = 2 * pi,
  { sin, cos, floor, random: r } = Math;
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
// Draw repeated shapes as one instance set; `rigid` keeps moving child groups apart.
function batch(root, rigid) {
  const sets = new Map();
  root.updateWorldMatrix(true, true);
  const inv = root.matrixWorld.clone().invert();
  const collect = (m) => {
    if (m.isMesh) {
      const key = m.geometry.uuid + m.material.uuid;
      if (!sets.has(key)) sets.set(key, []);
      sets.get(key).push(m);
    }
  };
  if (rigid) root.children.forEach(collect);
  else root.traverse(collect);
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
outside.background = new T.Color(0x020921);
outside.add(new T.HemisphereLight(0x9db6f5, 0x4a4f80, 1.05));
const moon = add(outside, new T.DirectionalLight(0xbccfff, 1.15), -5, 7.5, 8);
moon.target.position.set(0, -3, 3);
outside.add(moon.target);
moon.castShadow = true;
moon.shadow.mapSize.set(2048, 2048);
Object.assign(moon.shadow.camera, { left: -8, right: 8, top: 7, bottom: -6, near: 1, far: 22 });
moon.shadow.normalBias = 0.03;
const porchLight = add(outside, new T.DirectionalLight(0xffd9ae, 0), 2, 4, 6);
const houseLit = { value: 1 },
  bulb = lit(0xffcc73),
  pane = lit(0xfff4cd);
const loader = new T.TextureLoader();
const [chalet, reflections] = await Promise.all(
  ["/images/chalet.webp", "/images/hall.webp"].map((path) => loader.loadAsync(path)),
).catch((err) => {
  $("#start").textContent = "Gagal memuat · Coba lagi";
  $("#start").disabled = false;
  $("#start").onclick = () => location.reload();
  throw err;
});
chalet.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
chalet.colorSpace = T.SRGBColorSpace;
const plane = new T.PlaneGeometry();
// Project the image onto the facade, roof and balcony. Real snow hides its base.
const facade = new T.PlaneGeometry((10 * 1672) / 941, 10, 180, 120);
const pos = facade.attributes.position;
for (let i = 0; i < pos.count; i++) {
  const x = pos.getX(i),
    y = pos.getY(i);
  const roof = y - 0.01 + Math.abs(x) * 0.51;
  const depth =
    Math.abs(x) < 4.24 && roof > 1.22 && roof < 1.58
      ? 0.38
      : Math.abs(x) < 3.37 && y < -0.69 && y > -1.28
        ? 0.27
        : 0;
  const k = 1 - depth / 11.22;
  pos.setXYZ(i, x * k, y * k, depth);
}
// Cut the doorway out of the projected facade. The hall is drawn behind it.
const siding = new T.MeshBasicMaterial({ map: chalet, side: T.DoubleSide });
siding.onBeforeCompile = (shader) => {
  shader.uniforms.houseLit = houseLit;
  // Moonlit grade for every lamp-lit pixel; light then spreads from the door.
  shader.fragmentShader = ("uniform float houseLit;\n" + shader.fragmentShader).replace(
    "#include <map_fragment>",
    `
 if(abs(vMapUv.x-.4982)<.0252 && abs(vMapUv.y-.25)<.0694)discard;
 #include <map_fragment>
 float lum=dot(diffuseColor.rgb,vec3(.3,.59,.11));
 float heat=smoothstep(-.01,.05,diffuseColor.r-diffuseColor.b);
 vec3 cold=vec3(.42,.62,1.25)*(pow(lum,.8)*.17);
 float far=length((vMapUv-vec2(.498,.25))*vec2(1.78,1.));
 float on=smoothstep(far-.18,far,houseLit*1.25-.18);
 diffuseColor.rgb=mix(mix(diffuseColor.rgb,cold,heat),diffuseColor.rgb,on);`,
  );
};
add(outside, new T.Mesh(facade, siding));
// Door edges in the chalet photograph, expressed in world units.
const doorway = group(outside, -0.032, -2.5, 0.012);
const hinge = group(doorway, -0.45, 0, 0.004);
// Use a separate wood surface so the raised wreath is not baked into the door.
const panel = texture((c) => {
  for (let n = 0; n < 8; n++) {
    const x = n * 64;
    const gradient = c.createLinearGradient(x, 0, x + 64, 0);
    gradient.addColorStop(0, "#58250e");
    gradient.addColorStop(0.05, "#a35829");
    gradient.addColorStop(0.1, "#965022");
    gradient.addColorStop(1, "#713316");
    c.fillStyle = gradient;
    c.fillRect(x, 0, 64, 512);
    for (let i = 0; i < 180; i++) {
      const u = x + r() * 64,
        v = r() * 640 - 135;
      c.strokeStyle = r() < 0.5 ? "#38100626" : "#ffbe6326";
      c.lineWidth = 0.3 + r();
      c.beginPath();
      c.moveTo(u, v);
      c.bezierCurveTo(u + 6, v + 48, u - 5, v + 80, u, v + 140);
      c.stroke();
    }
  }
});
for (const side of [-1, 1])
  box(hinge, 0x88451f, 0.45 + side * 0.408, 0, 0.008, 0.082, 1.39, 0.026);
for (const y of [0.62, -0.62, -0.214])
  box(hinge, 0x88451f, 0.45, y, 0.008, 0.78, 0.081, 0.026);
mesh(
  hinge,
  plane,
  new T.MeshStandardMaterial({ map: panel, side: T.DoubleSide }),
  0.45,
  0,
  0,
  0.9,
  1.39,
  1,
);
// Timber reveal, brass hardware and threshold remain in front of the room.
for (const side of [-1, 1]) {
  box(doorway, 0x4a210e, side * 0.466, 0, 0, 0.038, 1.46, 0.09);
  box(doorway, 0x92603a, side * 0.493, 0, 0.04, 0.019, 1.46, 0.025);
}
box(doorway, 0x482611, 0, 0.711, 0.01, 1.01, 0.04, 0.11);
box(doorway, 0x835127, 0, -0.701, 0.01, 1, 0.032, 0.105);
box(hinge, 0x482109, 0.45, 0, -0.027, 0.899, 1.39, 0.05);
box(hinge, 0x4d2810, 0.823, -0.08, 0.008, 0.048, 0.151, 0.018);
ball(hinge, 0xdca64c, 0.823, -0.062, 0.038, 0.03);
// Raised mouldings, evergreen wreath and sconces give the close-up real depth.
const porch = [];
const wreath = group(hinge, 0.45, 0.26, 0.024);
for (let j = 0; j < 78; j++) {
  const a = (j * tau) / 78;
  ball(
    wreath,
    j % 9 === 0 ? 0xb91316 : j % 2 ? 0x194325 : 0x0d321b,
    0.171 * sin(a),
    0.171 * cos(a),
    0.015,
    0.028,
    0.037,
    0.024,
  ).rotation.z = -a;
  if (j % 6 === 0)
    ball(wreath, bulb, 0.169 * sin(a), 0.169 * cos(a), 0.044, 0.009);
}
batch(wreath);
for (const side of [-1, 1]) {
  const bow = ball(
    hinge,
    0xb60711,
    0.45 + side * 0.061,
    0.084,
    0.088,
    0.071,
    0.04,
    0.025,
  );
  bow.rotation.z = side * 0.4;
  box(
    hinge,
    0xb60711,
    0.45 + side * 0.035,
    -0.022,
    0.055,
    0.053,
    0.24,
    0.016,
  ).rotation.z = side * 0.21;
  const lamp = group(doorway, side * 0.77, 0.39, 0.072);
  box(lamp, 0x351a0e, 0, 0, 0, 0.132, 0.235, 0.085);
  box(lamp, pane, 0, 0, 0.05, 0.11, 0.18, 0.065);
  for (const s of [-1, 1])
    box(lamp, 0x39220d, s * 0.052, 0, 0.088, 0.009, 0.19, 0.008);
  mesh(
    lamp,
    new T.CylinderGeometry(0.021, 0.125, 0.09, 4),
    0x4f321d,
    0,
    0.14,
    0.029,
    1,
    1,
    1,
  ).rotation.y = pi / 4;
  porch.push([
    glow(lamp, 0, 0, 0.102, 0.73, 0xffae47),
    add(lamp, new T.PointLight(0xffb356, 0.48, 1.4), 0, 0, 0.241),
  ]);
}
const hallCamera = new T.PerspectiveCamera();
const entryZ = 8.5,
  ratio = 1.12 / 0.54;
function drawThroughDoor(fromHall = false) {
  hallCamera.copy(camera);
  if (fromHall) {
    camera.position.set(
      hallCamera.position.x / ratio - 0.032,
      hallCamera.position.y / ratio - 3.22,
      (hallCamera.position.z - entryZ) / ratio,
    );
  } else
    hallCamera.position.set(
      (camera.position.x + 0.032) * ratio,
      (camera.position.y + 3.22) * ratio,
      entryZ + camera.position.z * ratio,
    );
  renderer.render(room, hallCamera);
  renderer.autoClear = false;
  renderer.clearDepth();
  renderer.setClearColor(0x020921);
  outside.background = null;
  renderer.render(outside, camera);
  outside.background = night;
  renderer.autoClear = true;
}
const night = outside.background;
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
room.background = new T.Color(0x32160e);
const decor = group(room),
  gold = new T.MeshStandardMaterial({
    color: 0xffb535,
    metalness: 0.42,
    roughness: 0.21,
  });

reflections.colorSpace = T.SRGBColorSpace;
reflections.mapping = T.EquirectangularReflectionMapping;
gold.envMap = reflections;
const { girl, sleigh, pose } = actors({ outside, batch, add, group, box, ball, mesh, warm, gold });
const fir = firGeometry(5);
const yard = createYard({ scene: outside, group, box, mesh, glow, add, fir, white });
const valley = createValley({ glow, group, box, mesh, batch, card: firCard(renderer, fir) });
// Framing while dressing the tree: girl, tree and star all stay in view.
const VIEW = { dist: 6.3, y: 2.8, look: 1.95, half: 0.64, side: 0.46 };
const hall = createHall({ room, photo: reflections, renderer, add, glow, light: touch });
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
contact(0, 0, 4.4);
const footShadow = mesh(outside, plane, shade, 0, -3.208, 0, 0.65, 0.36, 1);
footShadow.rotation.x = -pi / 2;
const girlShadow = mesh(room, plane, shade, 0, 0.045, 0, 1.23, 0.75, 1);
girlShadow.rotation.x = -pi / 2;
const tree = group(decor);
tree.scale.set(1.27, 1.1, 1.27);
const red = new T.MeshStandardMaterial({
  color: 0xcf0615,
  roughness: 0.15,
  metalness: 0.22,
});
const evergreen = group(room);
evergreen.scale.copy(tree.scale);
const { lamps, update: lightTree } = createTree({
  parent: evergreen,
  light: touch,
  trunk: new T.MeshStandardMaterial({ color: 0x3a1e0e, roughness: 1 }),
});
lamps.forEach(({ t, x, y, z }, i) => {
  if (i % 24) return;
  const s = (0.061 + r() * 0.071) * (1 - 0.38 * t);
  ball(tree, [red, gold, red, 0xffebc6][(i / 6) % 4], x, y, z, s);
  box(tree, gold, x, y + s, z, 0.056, 0.055, 0.056);
});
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
function gift(parent, x, z, s, c, special = false) {
  contact(x, z, s * 2.45);
  const p = group(parent, x, 0.04, z);
  p.rotation.y = special ? 0 : r() - 0.5;
  if (special) {
    box(p, c, 0, 0.03, 0, s, 0.06, s);
    box(p, 0x671421, 0, 0.42, 0, s - 0.03, 0.055, s - 0.03);
    for (const sign of [-1, 1]) {
      box(p, c, 0, s * 0.4, (sign * (s - 0.03)) / 2, s, s * 0.8, 0.03);
      box(p, c, (sign * (s - 0.03)) / 2, s * 0.4, 0, 0.03, s * 0.8, s);
    }
  } else box(p, c, 0, s * 0.4, 0, s, s * 0.8, s);
  const lid = group(p, 0, s * 0.83, 0);
  box(lid, c, 0, 0, 0, s * 1.05, 0.13, s * 1.05);
  for (let i = 0; i < 2; i++) {
    const wrap = group(p);
    wrap.rotation.y = (i * pi) / 2;
    if (special) {
      for (const sign of [-1, 1])
        box(wrap, gold, 0, s * 0.4, sign * s * 0.5, 0.102, s * 0.8, 0.012);
    } else box(wrap, gold, 0, s * 0.4, 0, s * 0.135, s * 0.82, s * 1.01);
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
// Wrapping papers: candy stripes, little stars, plaid and dots.
const papers = [
  ["#8f1020", (c) => { c.fillStyle = "#e9d6b4"; for (let i = -8; i < 16; i++) { c.setTransform(1, 0, -1, 1, i * 64, 0); c.fillRect(0, 0, 14, 512); } }],
  ["#dcc398", (c) => {
    c.fillStyle = "#9b1a24";
    for (let i = 0; i < 32; i++) {
      c.setTransform(1, 0, 0, 1, (i % 4) * 128 + (i % 8 < 4 ? 32 : 96), floor(i / 4) * 64 + 32);
      for (let k = 0; k < 4; k++) { c.rotate(pi / 4); c.fillRect(-1.6, -15, 3.2, 30); }
    }
  }],
  ["#123f2b", (c) => {
    for (const [tint, at, w] of [["#0a2a1bcc", 0, 46], ["#b4232caa", 70, 12], ["#e3c27a99", 92, 4]])
      for (let i = 0; i < 4; i++) { c.fillStyle = tint; c.fillRect(i * 128 + at, 0, w, 512); c.fillRect(0, i * 128 + at, 512, w); }
  }],
  ["#1d3558", (c) => {
    c.fillStyle = "#e8eef8";
    for (let i = 0; i < 128; i++) { c.beginPath(); c.arc((i % 8) * 64 + (floor(i / 8) % 2 ? 48 : 16), floor(i / 8) * 32 + 16, i % 3 ? 4 : 7, 0, tau); c.fill(); }
  }],
].map(([base, draw]) => new T.MeshStandardMaterial({ roughness: 0.55, map: texture((c) => { c.fillStyle = base; c.fillRect(0, 0, 512, 512); draw(c); }) }));
for (let i = 1; i < 13; i++)
  gift(decor, 2.16 * sin((i * tau) / 13), 2.16 * cos((i * tau) / 13), 0.46 + r() * 0.36, papers[(i * 3) % 4]);
const giftZ = 2.87;
const lid = gift(room, 0, giftZ, 0.8, red, true);
const pivot = group(lid.parent, 0, 0.664, -0.4);
pivot.attach(lid);
const shine = glow(room, 0, 0.7, giftZ, 1.22, 0xffaf48);
shine.visible = false;
const envelope = group(room, 0, 0.523, giftZ);
box(envelope, 0xffe1af, 0, 0, 0, 0.63, 0.03, 0.401);
const flap = new T.BufferGeometry();
flap.setAttribute(
  "position",
  new T.Float32BufferAttribute(
    [-0.315, 0.018, -0.2, 0.315, 0.018, -0.2, 0, 0.018, 0.07],
    3,
  ),
);
add(
  envelope,
  new T.Mesh(
    flap,
    new T.MeshBasicMaterial({ color: 0xfff4d9, side: T.DoubleSide }),
  ),
);
ball(envelope, red, 0, 0.027, 0.063, 0.054, 0.017, 0.054);
mesh(
  envelope,
  star.geometry,
  gold,
  0,
  0.046,
  0.063,
  0.086,
  0.086,
  0.02,
).rotation.x = -pi / 2;
const action = $("#action");
function resetGift() {
  pivot.rotation.x = 0;
  envelope.visible = true;
  envelope.position.set(0, 0.523, giftZ);
  envelope.rotation.x = 0;
  action.hidden = true;
}
batch(decor);
for (const part of [decor, lid.parent, girl]) part.traverse((m) => (m.castShadow = m.receiveShadow = m.isMesh && m.material !== shade));
const intro = $("#intro"),
  skip = $("#skip"),
  end = $("#end"),
  veil = $("#veil"),
  mail = $("#mail"),
  paper = $("article"),
  music = $("#music");
$("em").textContent = "To: " + letter.to;
$("article h2").textContent = "Dear " + letter.to + ",";
$("article p").textContent = letter.body;
$("footer").textContent = letter.from;
const card = $("#card"),
  mist = $("#mist"),
  total = letter.lights.length;
for (const line of letter.lights)
  $("#card ul").append(Object.assign(document.createElement("li"), { textContent: line }));
$("#card small").textContent = total + " cahaya, satu kata. Baca dari atas.";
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
let wind;
// Looped noise through a slow filter; it follows the outdoor scenes.
function startWind() {
  const n = audio.sampleRate * 4,
    buffer = audio.createBuffer(1, n, audio.sampleRate),
    data = buffer.getChannelData(0);
  let v = 0;
  for (let i = 0; i < n; i++)
    data[i] = (v = v * 0.985 + (r() - 0.5) * 0.12) * sin((pi * i) / n) ** 0.5;
  const source = audio.createBufferSource(),
    filter = audio.createBiquadFilter(),
    lfo = audio.createOscillator(),
    depth = audio.createGain();
  source.buffer = buffer;
  source.loop = true;
  filter.frequency.value = 520;
  lfo.frequency.value = 0.13;
  depth.gain.value = 260;
  wind = audio.createGain();
  wind.gain.value = 0;
  lfo.connect(depth).connect(filter.frequency);
  source.connect(filter).connect(wind).connect(audio.destination);
  source.start();
  lfo.start();
}
function toggle() {
  audio ??= new AudioContext();
  if (!wind) startWind();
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
const lights = createLights({
  glow,
  lines: letter.lights,
  onCollect(n) {
    if (timer) chime([67, 69, 71, 74, 76, 79, 81, 83][(n - 1) % 8]);
    if (n === total) gsap.delayedCall(reduced ? 0 : 0.9, ignite);
  },
});
const home = createHome({
  room,
  hall,
  glow,
  memories: letter.memories,
  onFind(k) {
    read.add(k.i);
    kept.push(k.i);
    lights.say(k.line);
    if (timer) [76, 79, 84].forEach((n, i) => setTimeout(() => chime(n), i * 130));
  },
});
// Keepsakes found but not yet hung, and the memories she has already read.
const kept = [],
  read = new Set();
const flightLights = lights.lights.slice(0, -2);
function fog(on, seconds = 1) {
  return gsap.to(mist, { autoAlpha: on ? 1 : 0, duration: reduced ? 0 : seconds });
}
function ride(parent) {
  parent.add(sleigh);
  sleigh.add(girl);
  girl.position.set(-2.2, 0.1, 0);
  girl.rotation.set(0, pi / 2, 0);
  girl.scale.setScalar(1);
  girl.visible = sleigh.visible = true;
}
function reset() {
  timeline?.kill();
  gsap.killTweensOf([state, pivot.rotation, mist, houseLit, ignite]);
  setMode(null);
  state = {
    phase: "title",
    gust: 0,
    land: 0,
    hop: 0,
    blend: 0,
    cheer: 0,
    travel: 0,
    angle: 0,
    zoom: 0,
    door: 0,
    offset: 0,
    stride: 0,
    facing: 0,
    bend: 0,
    lift: 0,
    inspect: 0,
    finale: 0,
  };
  kept.length = 0;
  read.clear();
  home.show("away");
  resetGift();
  houseLit.value = 1;
  lights.reset();
  lights.show(false);
  valley.reset();
  yard.reset();
  gsap.set(mist, { autoAlpha: 0 });
  scene = outside;
  outside.add(sleigh, girl);
  girl.visible = sleigh.visible = false;
  star.visible = starGlow.visible = false;
  girlShadow.visible = false;
  items.splice(0).forEach(removeItem);
  tools.hidden = true;

  shine.visible = false;
  intro.hidden = false;
  skip.hidden = end.hidden = veil.hidden = true;
  gsap.set(intro, { opacity: 1 });
}
// A gust carries the lights off the house and into the night.
const sockets = [
  [-1.9, -2, 0.4], [1.85, -2, 0.4], [-0.8, -2.1, 0.4], [0.74, -2.1, 0.4],
  [0, -0.3, 0.5], [-1.5, -0.3, 0.5], [1.55, -0.3, 0.5], [0, 1.2, 0.6],
];
const socket = (i) => sockets[i % sockets.length];
function scatter() {
  state.phase = "gust";
  lights.lights.forEach((l) => {
    lights.place(l, outside, ...socket(l.i), 0.001);
    l.state = "away";
    const side = l.i % 2 ? 1 : -1;
    const flight = gsap
      .timeline()
      .to(l, { size: 0.3, duration: 0.5, delay: l.i * 0.1 })
      .to(l.node.position, { x: side * (1 + l.i * 0.45), y: 7.5 + l.i * 0.4, z: 3, duration: 2.6, ease: "power2.in" })
      .to(l.node.position, { x: side * 0.6, duration: 1.3, ease: "sine.inOut", yoyo: true, repeat: 1 }, "<");
    parting.push(flight);
  });
  gsap.to(houseLit, { keyframes: { value: [0.75, 0.9, 0.5, 0.65, 0.2, 0.35, 0] }, duration: 2.1 });
  timeline = gsap
    .timeline({ defaults: { ease: "sine.inOut" } })
    .to(intro, { opacity: 0, duration: 0.7, onComplete: () => (intro.hidden = true) })
    .to(state, { gust: 1, duration: 2.8 }, 0.9)
    .to(mist, { autoAlpha: 1, duration: 0.9 }, 2.9)
    .call(takeOff);
}
const parting = [];
function takeOff() {
  parting.splice(0).forEach((t) => t.kill());
  state.phase = "fly";
  houseLit.value = 0;
  scene = valley.scene;
  ride(valley.scene);
  sleigh.scale.setScalar(1);
  flightLights.forEach((l, i) => {
    const z = -58 - i * 53;
    const x = (i % 2 ? 1 : -1) * (2.5 + ((i * 2.3) % 4.5));
    lights.place(l, valley.scene, centre(z) + x, 7 + ((i * 3.1) % 5.5), z, 1);
  });
  lights.lights.slice(-2).forEach((l) => l.node.removeFromParent());
  lights.show(true);
  setMode("fly");
  say(touch ? "Tahan dan geser layar untuk mengarahkan kereta" : "Arahkan kereta dengan ← ↑ ↓ → atau tahan mouse");
  fog(false, 1.4);
}
// Lights missed in the sky are already waiting in the yard.
const perches = [[-2.2, 3.2], [1.7, 2.2], [-2.6, 4.4], [2.5, 3.2], [-1.5, 2.1], [0.3, 3.3], [2.4, 1.8], [-2.8, 2.2]];
function settle() {
  houseLit.value = 0;
  scene = outside;
  lights.lights
    .filter((l) => l.state !== "held")
    .forEach((l, i) => {
      const [x, z] = perches[i % perches.length];
      lights.place(l, outside, x, snowAt(x, z) + 0.42, z, 0.3);
    });
  ride(outside);
  sleigh.scale.setScalar(0.54);
  lights.show(true);
}
function touchDown() {
  setMode(null);
  state.phase = "land";
  timeline = gsap
    .timeline()
    .add(fog(true, 0.9))
    .call(() => {
      settle();
      lights.carry(outside, sleighPath.getPoint(0), 0.3);
      state.landed = true;
    })
    .add(fog(false, 1.2))
    .to(state, { land: 1, duration: 4.2, ease: "power1.out" }, "<")
    .call(alight);
}
function alight() {
  state.phase = "yard";
  state.land = 1;
  poseSleigh(1);
  sleigh.updateWorldMatrix(true, true);
  outside.attach(girl);
  girl.rotation.order = "XYZ";
  const turn = girl.rotation.y;
  const from = girl.position.clone(),
    to = new T.Vector3(0.45, snowAt(0.45, 6), 6);
  timeline = gsap.timeline().to(state, {
    hop: 1,
    duration: reduced ? 0 : 0.9,
    ease: "sine.inOut",
    onUpdate() {
      girl.position.lerpVectors(from, to, state.hop);
      girl.position.y += 0.3 * sin(state.hop * pi);
      girl.rotation.set(0, turn + (pi - turn) * state.hop, 0);
    },
    onComplete: () => setMode("roam", enterHouse),
  });
}
function ignite() {
  lights.lights.forEach((l, i) => {
    const p = new T.Vector3(...socket(i));
    l.state = "home";
    gsap.to(l.node.position, {
      x: p.x, y: p.y, z: p.z,
      duration: reduced ? 0 : 1.1,
      delay: reduced ? 0 : i * 0.09,
      ease: "power2.in",
      onComplete: () => l.node.removeFromParent(),
    });
  });
  gsap.to(houseLit, { value: 1, duration: reduced ? 0 : 2.4, delay: reduced ? 0 : 1, ease: "power1.inOut" });
  if (timer) [60, 64, 67, 72].forEach((n, i) => setTimeout(() => chime(n), 1100 + i * 110));
}
function enterHouse() {
  state.from = {
    position: camera.position.clone(),
    quaternion: camera.quaternion.clone(),
    fov: camera.fov,
    girl: girl.position.clone(),
    yaw: girl.rotation.y,
  };
  lights.say("");
  lights.show(false);
  state.phase = "enter";
  state.travel = 0.49 + 0.23 * 0.51;
  setMode("enter");
  gsap.to(state, { blend: 1, duration: reduced ? 0 : 0.8, ease: "sine.inOut" });
}
const sleighPath = new T.CatmullRomCurve3([
  new T.Vector3(-1.5, 1.9, 13.5), new T.Vector3(-0.9, 0.1, 9.6), new T.Vector3(0.3, -2.1, 6.7),
  new T.Vector3(1.25, snowAt(1.25, 5.6) + 0.12, 5.6), new T.Vector3(2.3, snowAt(2.3, 5.2) - 0.02, 5.2),
]);
function poseSleigh(k) {
  sleigh.position.copy(sleighPath.getPoint(k));
  const turn = smooth(k, 0.3, 1);
  sleigh.rotation.set(0.12 * sin(pi * turn), pi / 2 - 1.22 * turn, -0.2 * sin(pi * smooth(k, 0, 0.85)), "YZX");
}
function reveal() {
  skip.hidden = true;
  veil.hidden = false;
  mail.hidden = false;
  paper.hidden = card.hidden = true;
  mail.classList.remove("open");
  mail.focus();
}
function enter() {
  scene = room;
  state.phase = "room";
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
  new T.MeshStandardMaterial({ color: 0xfefaf0, roughness: 0.2 }),
  new T.MeshStandardMaterial({
    color: 0x2683c9,
    roughness: 0.12,
    metalness: 0.36,
  }),
];
const ornamentGeometry = new T.OctahedronGeometry(0.19);
function removeItem(item) {
  gsap.killTweensOf(item.scale);
  item.removeFromParent();
  item.traverse((o) => {
    if (o.isInstancedMesh) o.dispose();
    if (o.isSprite) o.material.dispose();
  });
}
function updateCount() {
  const slot = $("#keepsake");
  if (slot.hidden && kept.length) slot.click();
  slot.hidden = !kept.length;
  if (slot.hidden && choice === 7) $("[data-tone]").click();
  $("#undo").disabled = !items.length;
  $("#finish").textContent = items.length ? "Selesai ✦" : "Hias otomatis";
  const n = items.length;
  $("#hint").textContent = kept.length
    ? (n ? n + " hiasan. " : "") + kept.length + " kenangan siap digantung. Ketuk pohon"
    : !n
    ? "Pohonnya masih redup. Pilih hiasan, lalu ketuk pohon"
    : n < total
      ? n + " hiasan, " + (total - n) + " lagi sampai pohon menyala"
      : n + " hiasan. Pohonnya menyala!";
}
function place(point, index) {
  const item = group(room, point.x, point.y, point.z);
  item.rotation.y = Math.atan2(point.x, point.z);
  if (index === 7) {
    item.keepsake = kept.shift();
    const charm = add(item, home.model(item.keepsake), 0, 0, 0.06);
    charm.scale.setScalar(1.15);
    glow(item, 0, 0, 0.02, 0.8, 0xffb765);
    if (!read.has(item.keepsake)) lights.say(letter.memories[item.keepsake].line);
    read.add(item.keepsake);
  } else if (index === 4) {
    mesh(item, star.geometry, gold, 0, 0, 0, 0.52, 0.52, 0.52);
    glow(item, 0, 0, 0.065, 0.56, 0xffc255);
  } else if (index === 5) {
    for (let i = 0; i < 6; i++) {
      const branch = group(item);
      branch.rotation.z = (i * pi) / 3;
      box(branch, white, 0, 0.112, 0, 0.025, 0.223, 0.032);
      for (const sign of [-1, 1])
        box(
          branch,
          white,
          sign * 0.033,
          0.15,
          0,
          0.021,
          0.092,
          0.029,
        ).rotation.z = -sign * 0.78;
    }
  } else if (index === 6) {
    item.rotation.z = -0.32;
    for (let i = 0; i < 35; i++) {
      const arc = (pi * (i - 19)) / 15;
      ball(
        item,
        i % 6 < 3 ? red : white,
        i < 19 ? -0.075 : -0.075 * cos(arc),
        i < 19 ? -0.22 + i * 0.019 : 0.141 + 0.075 * sin(arc),
        0,
        0.034,
      );
    }
  } else if (index === 3)
    mesh(item, ornamentGeometry, choices[index], 0, 0, 0, 1, 1.27, 1);
  else ball(item, choices[index], 0, 0, 0, 0.168);
  if (index < 4) box(item, gold, 0, 0.177, 0, 0.08, 0.078, 0.08);
  if (index === 5 || index === 6) batch(item);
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
  if (items.length) {
    const item = items.pop();
    if (item.keepsake !== undefined) kept.unshift(item.keepsake);
    removeItem(item);
  }
  updateCount();
};
// Inside, she is free to wander; the tree waits until all keepsakes are found.
function arrive() {
  enter();
  state.phase = "home";
  room.add(girl);
  girl.rotation.set(0, girl.rotation.y, 0);
  girl.scale.setScalar(1.12);
  sleigh.visible = false;
  home.show("free");
  setMode("home", () => {
    setMode(null);
    const at = Math.atan2(girl.position.x, girl.position.z);
    // A breath of mist covers the move to the decorating view.
    timeline = gsap.timeline().add(fog(true, 0.35)).call(() => {
      decorate();
      state.walk = walkTo = at;
      state.angle = at + 0.39;
    });
  });
}
function guideHome() {
  const next = home.nearest(girl),
    near = Math.hypot(girl.position.x, girl.position.z) < 4;
  offerDoor(!next && near, "Hias pohon");
  if (next) {
    const n = home.keepsakes.filter((k) => k.state === "free").length;
    say(n + " kenangan " + (n < letter.memories.length ? "lagi" : "tersimpan di sini") + ". Coba dekati " + next.place);
  } else say(near ? (touch ? "Ketuk Hias pohon" : "Hias pohon · E") : "Bawa kenangannya ke pohon");
}
function decorate() {
  setMode(null);
  gsap.killTweensOf([state, mist, houseLit, ignite]);
  parting.splice(0).forEach((t) => t.kill());
  fog(false, 0.6);
  houseLit.value = 1;
  lights.reset();
  lights.show(false);
  sleigh.visible = false;
  enter();
  home.show("away");
  kept.splice(0, Infinity, ...letter.memories.keys());
  room.add(girl);
  girl.rotation.set(0, girl.rotation.y, 0);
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
      place(new T.Vector3(sin(a) * R, y, cos(a) * R), [5, 8, 13].includes(i) && kept.length ? 7 : i % 7);
    }
  tools.hidden = true;
  state.finished = true;
  star.visible = starGlow.visible = true;
  // The star leaves her hands and settles on top.
  if (!reduced)
    gsap.from(star.position, { x: girl.position.x * 1.1, y: 1.5, z: girl.position.z * 1.1, duration: 2.2, ease: "power2.inOut" });
  gsap.killTweensOf(state, "angle");
  const start = state.angle;
  const endAngle = Math.ceil(start / tau) * tau;
  walkTo = state.angle - 0.39;
  timeline = gsap
    .timeline({ defaults: { ease: "sine.inOut" } })
    .to(state, {
      angle: endAngle - start < 4 ? endAngle + tau : endAngle,
      duration: reduced ? 0 : 7,
    })
    .to(state, { zoom: 1, duration: reduced ? 0 : 1.5 })
    .call(() => promptAction("Buka kado", openGift));
};
function promptAction(text, next) {
  action.textContent = text;
  action.hidden = false;
  action.onclick = () => {
    action.hidden = true;
    next();
  };
  action.focus({ preventScroll: true });
}
function openGift() {
  timeline = gsap
    .timeline({ defaults: { ease: "sine.inOut" } })
    .to(state, { bend: 1, duration: reduced ? 0 : 0.83 })
    .to(pivot.rotation, { x: -1.79, duration: reduced ? 0 : 1.18 })
    .to(state, { lift: 1, duration: reduced ? 0 : 1.18 }, "<")
    .call(() => {
      shine.visible = true;
      shine.material.opacity = 0.22;
      if (timer) chime(79);
    })
    .to(state, {
      inspect: 1,
      bend: 0.55,
      lift: 0,
      duration: reduced ? 0 : 1.34,
    })
    .call(() => promptAction("Ambil surat", takeLetter));
}
function takeLetter() {
  timeline = gsap
    .timeline({ defaults: { ease: "power2.inOut" } })
    .to(envelope.position, {
      y: 1,
      z: giftZ + 0.31,
      duration: reduced ? 0 : 0.88,
    })
    .to(envelope.rotation, { x: 0.54, duration: reduced ? 0 : 0.88 }, "<")
    .call(() => {
      envelope.visible = false;
      reveal();
    });
}
$("#start").onclick = () => {
  if (!audio) toggle();
  skip.hidden = false;
  if (!reduced) return scatter();
  intro.hidden = true;
  settle();
  alight();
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
  if (state.finale) end.hidden = false;
  else toWindow();
};
// After the letter she walks to the window, and the last line appears.
function toWindow() {
  shine.visible = false;
  state.finale = 0.001;
  timeline = gsap
    .timeline()
    .to(state, { bend: 0, lift: 0, duration: reduced ? 0 : 0.8 })
    .to(pivot.rotation, { x: 0, duration: reduced ? 0 : 0.9 }, "<")
    .to(state, { finale: 1, duration: reduced ? 0 : 7, ease: "sine.inOut" }, reduced ? 0 : 0.4)
    .call(() => lights.say(letter.last, true))
    .to({}, { duration: reduced ? 0 : 1.6 })
    .call(() => (end.hidden = false));
}
$("#read").onclick = reveal;
$("#again").onclick = reset;
$("#keep").onclick = () => {
  veil.hidden = card.hidden = false;
  mail.hidden = paper.hidden = true;
  $("#shut").focus();
};
$("#shut").onclick = () => {
  veil.hidden = true;
  $("#keep").focus();
};
window.addEventListener("keydown", (e) => {
  if (e.key !== "Escape" || veil.hidden) return;
  if (!card.hidden) $("#shut").click();
  else if (!paper.hidden) $("#close").click();
});
canvas.onpointerdown = (e) => {
  if (state.phase === "home" || !tools.hidden) {
    gsap.killTweensOf(state, "angle");
    drag = { x: e.clientX, y: e.clientY, angle: state.angle };
    canvas.setPointerCapture(e.pointerId);
  }
};
canvas.onpointermove = (e) => {
  if (drag && state.phase === "home") {
    home.turn((drag.x - e.clientX) * 0.006);
    drag.x = e.clientX;
  } else if (drag) {
    state.angle = drag.angle - (e.clientX - drag.x) * 0.008;
    if (!tools.hidden && Math.abs(e.clientX - drag.x) > 7)
      walkTo = state.angle - 0.39;
  }
};
canvas.onpointerup = (e) => {
  if (!action.hidden) {
    pointer.set(
      (2 * e.clientX) / innerWidth - 1,
      1 - (2 * e.clientY) / innerHeight,
    );
    ray.setFromCamera(pointer, camera);
    if (
      ray.intersectObject(pivot.parent, true).length ||
      ray.intersectObject(envelope, true).length
    )
      action.click();
    return;
  }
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
  if (timer) chime(72 + choice * 3);
  place(p, choice);
  gsap.fromTo(
    state,
    { reach: 1.9 },
    { reach: 0, duration: 0.9, overwrite: "auto" },
  );
};
canvas.onlostpointercapture = () => (drag = null);
ride(valley.scene);
await renderer.compileAsync(valley.scene, camera);
reset();
await Promise.all([
  renderer.compileAsync(outside, camera),
  renderer.compileAsync(room, camera),
  document.fonts.ready,
]);
$("#start").textContent = "Mulai perjalanan　→";
$("#start").disabled = false;
document.body.classList.remove("loading");
let last = 0,
  slow = 0;
const chest = new T.Vector3(),
  look = new T.Vector3(),
  wide = new T.Vector3(),
  tone = new T.Color(),
  dusk = new T.Color(0x10182c);
function yardCamera(x, z) {
  const narrow = Math.max(0, 1 - camera.aspect);
  // Tall screens show less to the sides, so follow her more closely there.
  camera.position.set(x * Math.min(1, 0.72 + 0.6 * narrow), -1.72 + 0.1 * narrow, z + 3 + 0.9 * narrow);
  look.set(x * Math.min(1, 0.55 + 0.9 * narrow), -2.42, z - 2.2);
  camera.fov = 46 + 10 * narrow;
}
function guideYard() {
  const left = total - lights.count();
  const near = girl.position.z < 1.75 && Math.abs(girl.position.x) < 0.8;
  const ready = !left && houseLit.value > 0.6;
  offerDoor(ready && near, "Buka pintu");
  if (ready) say(near ? (touch ? "Ketuk Buka pintu" : "Buka pintu · E") : "Rumahnya menyala. Pergilah ke pintu");
  else if (left) {
    const ahead = lights.lights.some((l) => l.state === "free" && l.home.z < girl.position.z + 0.8);
    say(
      near
        ? "Rumahnya masih gelap. " + left + " cahaya lagi di halaman"
        : ahead
          ? left + " cahaya menunggu di halaman" + (touch ? "" : " · WASD")
          : left + " cahaya ada di belakangmu",
    );
  } else say("Cahayanya pulang…");
}
function renderOutside(time, dt, seconds) {
  for (let i = 1; i < xyz.length; i += 3) {
    xyz[i - 1] += dt * 0.17 * sin(time + i);
    xyz[i] -= dt * (0.7 + (i % 5) * 0.17);
    if (xyz[i] < -6) xyz[i] = 6;
  }
  flakes.attributes.position.needsUpdate = true;
  const lamp = houseLit.value;
  yard.light(lamp, time);
  bulb.color.lerpColors(dusk, tone.set(0xffcc73), lamp);
  pane.color.lerpColors(dusk, tone.set(0xfff4cd), lamp);
  for (const [halo, light] of porch) {
    halo.material.opacity = lamp;
    light.intensity = 0.48 * lamp;
  }
  porchLight.intensity = 1.3 * lamp;
  const f = Math.min(1, 1672 / 941 / camera.aspect),
    photoFov = (2 * Math.atan(0.445 * f) * 180) / pi;
  hinge.rotation.y = 1.62 * smooth(state.door, 0, 1);
  footShadow.visible = false;
  if (state.phase === "title" || state.phase === "gust") {
    const g = state.gust;
    camera.fov = photoFov;
    camera.position.set(0.16 * sin(time * 0.22), 0.05 * sin(time * 0.31), 11.22 - 0.8 * g);
    camera.lookAt(0, 5.2 * g * g, 0);
  } else if (state.phase === "land") {
    const k = state.land;
    poseSleigh(k);
    pose(time, 1 - smooth(k, 0.82, 1), true);
    yardCamera(0.45, 6);
    const q = smooth(k, 0.25, 1);
    camera.position.lerp(wide.set(0, -1.1, 11), 1 - q);
    look.lerp(wide.set(0.2, -1.5, 0), 1 - q);
    camera.fov = T.MathUtils.lerp(photoFov, camera.fov, q);
    camera.lookAt(look);
    sleigh.localToWorld(chest.set(-2.2, 1.5, 0));
    lights.update(time, dt, chest, 0);
  } else if (state.phase === "yard") {
    const stride = state.hop === 1 && roam(girl, axis(), Math.min(seconds, 0.16), sleigh);
    if (state.hop === 1) {
      guideYard();
      if (stride) yard.step(girl.position.x, girl.position.z, girl.rotation.y);
    }
    state.stride = Number(stride);
    pose(time, 0, state.hop < 0.35, 0, state.stride);
    const { x, z } = girl.position;
    state.eye ??= { x: 0.45, z: 6 };
    state.eye.x = T.MathUtils.damp(state.eye.x, x, 4, dt);
    state.eye.z = T.MathUtils.damp(state.eye.z, z, 4, dt);
    yardCamera(state.eye.x, state.eye.z);
    camera.lookAt(look);
    chest.set(x, girl.position.y + 0.5, z);
    lights.update(time, dt, chest, state.hop === 1 ? 0.62 : 0);
  } else {
    const t = state.travel,
      walk = smooth(t, 0.49, 0.69),
      approach = smooth(t, 0.4, 0.69),
      inside = smooth(t, 0.69, 1);
    const insideFov = (2 * Math.atan(Math.max(VIEW.half, VIEW.side / camera.aspect)) * 180) / pi;
    if (t >= 0.69) {
      if (girl.parent !== room) room.add(girl);
      girl.scale.setScalar(1.12);
      girl.position.set(-1.072 * inside + state.offset, 0.046 * inside, entryZ + (2.608 - entryZ) * inside);
      girl.rotation.y = pi - 0.39 * inside + state.facing;
      girlShadow.visible = true;
      girlShadow.position.set(girl.position.x, 0.047, girl.position.z);
      camera.fov = T.MathUtils.lerp(photoFov, insideFov, inside);
      camera.updateProjectionMatrix();
      camera.position.set(
        0,
        T.MathUtils.lerp(0.65 * ratio, VIEW.y, inside),
        T.MathUtils.lerp(entryZ + 1.65 * ratio, VIEW.dist, inside),
      );
      camera.lookAt(0, camera.position.y - (VIEW.y - VIEW.look) * inside, 0);
      pose(time, 0, false, 0, state.stride);
      if (camera.position.z > entryZ + 0.16) drawThroughDoor(true);
      else renderer.render(room, camera);
      return;
    }
    if (girl.parent !== outside) outside.add(girl);
    girlShadow.visible = false;
    girl.scale.setScalar(0.54);
    const { from, blend } = state;
    girl.position.set(-0.032 + state.offset, -3.21, 1.05 * (1 - walk)).lerp(from.girl, 1 - blend);
    girl.rotation.y = T.MathUtils.lerp(from.yaw, pi * Math.sign(from.yaw || 1), blend) + state.facing;
    footShadow.visible = true;
    footShadow.position.set(girl.position.x, -3.2, girl.position.z);
    camera.position.set(-0.032 * walk, -2.39 - 0.18 * approach, 5.9 - 4.25 * approach);
    camera.lookAt(-0.032 * walk, -2.39 - 0.18 * approach - 0.23 * (1 - approach), 0);
    camera.position.lerp(from.position, 1 - blend);
    camera.quaternion.slerp(from.quaternion, 1 - blend);
    camera.fov = T.MathUtils.lerp(from.fov, photoFov, blend);
    pose(time, 0, false, 0, state.stride);
  }
  camera.updateProjectionMatrix();
  if (state.door > 0) drawThroughDoor();
  else renderer.render(outside, camera);
}
const heading = new T.Vector3();
function strollToWindow(f) {
  hall.at(0.556, 1, heading);
  const { x, z } = heading,
    { x: gx, z: gz } = girl.position;
  // Round the tree on the open side, then straight up to the glass.
  const from = Math.atan2(gx, gz),
    to = Math.atan2(x, z),
    turn = (((to - from) % tau) - tau) % tau,
    at = (k) => {
      const a = from + turn * smooth(k, 0, 0.8),
        d = T.MathUtils.lerp(Math.hypot(gx, gz), 7.6, smooth(k, 0.2, 1));
      return [sin(a) * d, cos(a) * d];
    };
  const [x0, z0] = at(f),
    [x1, z1] = at(Math.min(1, f + 0.02));
  const yaw = f < 0.97 ? Math.atan2(x1 - x0, z1 - z0) : to;
  girl.position.set(x0, 0.046, z0);
  girl.rotation.y += Math.atan2(sin(yaw - girl.rotation.y), cos(yaw - girl.rotation.y)) * smooth(f, 0, 0.12);
  // The tree stays lit at the edge of the frame, the moon above her.
  const narrow = Math.max(0, 1 - camera.aspect),
    back = -3 + 1.6 * narrow,
    aside = 3.7 - 0.7 * narrow,
    k = smooth(f, 0, 0.85);
  wide.set(x * back + z * aside, 2.1, z * back - x * aside);
  look.set(x * 9 + z * aside * 0.45, 4.9, z * 9 - x * aside * 0.45);
  const start = camera.quaternion.clone();
  camera.position.lerp(wide, k);
  camera.lookAt(look);
  camera.quaternion.slerpQuaternions(start, camera.quaternion.clone(), k);
  camera.fov = T.MathUtils.lerp(camera.fov, (2 * Math.atan(Math.max(0.62, 0.36 / camera.aspect)) * 180) / pi, k);
  camera.updateProjectionMatrix();
  return f > 0.01 && f < 0.985 ? 1 : 0;
}
renderer.setAnimationLoop((ms) => {
  const time = ms / 1000,
    seconds = time - last,
    dt = Math.min(0.06, seconds);
  last = time;
  // Trade resolution for smooth motion on slower devices.
  slow = seconds > 0.03 && seconds < 0.5 ? slow + seconds : Math.max(0, slow - seconds);
  if (slow > 1.5) {
    if (sharpness > 1 && devicePixelRatio > 1) {
      sharpness = Math.max(1, Math.min(sharpness, devicePixelRatio) - 0.5);
      resize();
    } else if (scene === room) hall.mirror.visible = false;
    slow = 0;
  }
  stepEnter(state, seconds, arrive);
  if (wind) {
    const level = { fly: 0.5, land: 0.35, gust: 0.45, yard: 0.16, title: 0.1, home: 0.03, room: 0.03 }[state.phase] ?? 0;
    wind.gain.value = T.MathUtils.damp(wind.gain.value, level, 2, dt);
  }
  const goal = state.finished ? 1 : Math.min(1, Math.max(items.length / total, read.size * 0.1));
  state.cheer = T.MathUtils.damp(state.cheer, goal, 3, dt);
  const cheer = state.cheer;
  if (scene === valley.scene) {
    if (state.phase === "fly" && valley.fly(Math.min(seconds, 0.16), axis(), pointerAim())) touchDown();
    pose(time, 1, true);
    valley.render(renderer, camera, sleigh, time);
    const { hero } = valley;
    lights.update(time, dt, chest.set(centre(hero.z) + hero.x, hero.y + 1.2, hero.z), 2.9);
    if (state.phase === "fly" && hero.z < -44) say(hero.z > -75 ? "Dekati cahayanya" : "");
    return;
  }
  // Light climbs the tree, then fills the hall, as ornaments are hung.
  gold.envMapRotation.copy(hall.turn(camera.aspect));
  hall.update(time, cheer);
  lightTree(time, cheer, canvas.height);
  const { angle: a, zoom: q } = state,
    aspect = camera.aspect;
  if (scene === outside) {
    renderOutside(time, dt, seconds);
    return;
  } else if (state.phase === "home") {
    const step = Math.min(seconds, 0.16),
      moving = home.walk(girl, axis(), step);
    girl.visible = girlShadow.visible = true;
    girlShadow.position.set(girl.position.x, 0.047, girl.position.z);
    home.update(time, dt, girl);
    home.camera(camera, girl, dt);
    pose(time, 0, false, 0, Number(moving));
    guideHome();
  } else {
    const { dist } = VIEW;
    camera.fov =
      (2 *
        Math.atan(
          (Math.max(
            tools.hidden ? VIEW.half - 0.05 : VIEW.half,
            VIEW.side / aspect,
          ) *
            dist) /
            (dist + q * 0.72),
        ) *
        180) /
      pi;
    camera.updateProjectionMatrix();
    camera.position.set(
      sin(a) * dist,
      VIEW.y + 0.14 * sin(a) - q * 1.22,
      cos(a) * dist,
    );
    camera.lookAt(0, (tools.hidden ? VIEW.look + 0.3 : VIEW.look) * (1 - q) + 0.87 * q, q * 2.3);
    if (q > 0) {
      const v = state.inspect;
      camera.position.lerp(
        new T.Vector3(0.65 - 0.61 * v, 1.86 + 0.49 * v, giftZ + 2.3 - 1.16 * v),
        q,
      );
      const aim = new T.Vector3(0, 2.51, 0).lerp(
        new T.Vector3(
          -0.26 + 0.26 * v,
          0.99 - 0.46 * v,
          giftZ + 0.09 * (1 - v),
        ),
        q,
      );
      camera.lookAt(aim);
      camera.fov = T.MathUtils.lerp(
        camera.fov,
        (2 *
          Math.atan(Math.max(0.57 - 0.3 * v, (0.59 - 0.31 * v) / aspect)) *
          180) /
          pi,
        q,
      );
      camera.updateProjectionMatrix();
    }
    star.rotation.y = a;
    starGlow.position.set(star.position.x, star.position.y + 0.03, star.position.z + 0.14);
    if (tools.hidden || drag) walkTo = a - (aspect < 0.8 ? 0.29 : 0.39);
    const delta = Math.atan2(
      sin(walkTo - state.walk),
      cos(walkTo - state.walk),
    );
    state.walk += Math.sign(delta) * Math.min(Math.abs(delta), dt * 2.4);
    const relative = Math.atan2(sin(state.walk - a), cos(state.walk - a));
    state.walk = a + T.MathUtils.clamp(relative, -0.42, 0.42);
    girl.position.set(2.82 * sin(state.walk), 0.046, 2.82 * cos(state.walk));
    girl.rotation.y =
      state.walk + pi + (Math.abs(delta) > 0.05 ? -Math.sign(delta) * 1.28 : 0);
    if (q > 0) {
      girl.position.lerp(new T.Vector3(-0.73, 0.046, giftZ + 0.56), q);
      girl.rotation.y = T.MathUtils.lerp(girl.rotation.y, 2.13, q);
    }
    let pace = Math.min(1, Math.abs(delta) * 8) * (1 - q);
    if (state.finale) pace = strollToWindow(state.finale);
    girl.visible = true;
    girlShadow.visible = true;
    girlShadow.position.set(girl.position.x, 0.047, girl.position.z);
    pose(
      time,
      pace,
      false,
      state.reach * (1 - q),
      pace,
      state.bend,
      state.lift,
    );
  }
  renderer.render(scene, camera);
});
if (import.meta.env.DEV) window.game = { home, renderer, lights, girl, valley, houseLit, get state() { return state; } };
