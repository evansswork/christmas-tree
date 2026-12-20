import * as T from "three";
const { sin, cos, PI, floor, imul } = Math;
export function seeded(a) {
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = imul(a ^ (a >>> 15), 1 | a);
    t = (t + imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hash(x, y) {
  let h = imul(x, 374761393) + imul(y, 668265263);
  h = imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
// Value noise; `wrap` makes the lattice repeat so the result can be tiled.
export function noise(x, y, wrap = 1 << 20) {
  const i = floor(x),
    j = floor(y),
    m = (n) => ((n % wrap) + wrap) % wrap;
  const u = (x - i) ** 2 * (3 - 2 * (x - i)),
    v = (y - j) ** 2 * (3 - 2 * (y - j));
  const a = hash(m(i), m(j)),
    b = hash(m(i + 1), m(j)),
    c = hash(m(i), m(j + 1)),
    d = hash(m(i + 1), m(j + 1));
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, y, octaves = 5, wrap) {
  let sum = 0,
    amp = 0.5;
  for (let i = 0; i < octaves; i++) {
    sum += amp * noise(x, y, wrap);
    x *= 2;
    y *= 2;
    if (wrap) wrap *= 2;
    amp /= 2;
  }
  return sum;
}
export function snowNormals(strength = 5) {
  const n = 256,
    h = new Float32Array(n * n),
    data = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++)
    h[i] = fbm(((i % n) / n) * 8, (floor(i / n) / n) * 8, 5, 8);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const at = (a, b) => h[((b + n) % n) * n + ((a + n) % n)];
      const v = new T.Vector3(
        (at(x - 1, y) - at(x + 1, y)) * strength,
        (at(x, y - 1) - at(x, y + 1)) * strength,
        1,
      ).normalize();
      data.set(
        [v.x * 127 + 128, v.y * 127 + 128, v.z * 127 + 128, 255],
        (y * n + x) * 4,
      );
    }
  const tex = new T.DataTexture(data, n, n);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}
// A snow-laden fir, one unit tall: drooping boughs, needle fringes, snow pads.
export function firGeometry(seed) {
  const r = seeded(seed),
    pos = [],
    col = [],
    nor = [];
  const greens = [0x0c1f18, 0x16332a, 0x24473a].map((c) => new T.Color(c)),
    snow = new T.Color(0xeaf1ff),
    frost = new T.Color(0x9fb6d8),
    bark = new T.Color(0x2b1a12);
  const tri = (pts, cs, n) => {
    for (let i = 0; i < 3; i++) {
      pos.push(...pts[i]);
      col.push(cs[i].r, cs[i].g, cs[i].b);
      nor.push(...n);
    }
  };
  for (let i = 0; i < 6; i++) {
    const a = (i * PI) / 3,
      b = a + PI / 3,
      n = [cos(a), 0, sin(a)];
    tri(
      [
        [0.018 * cos(a), 0, 0.018 * sin(a)],
        [0, 0.8, 0],
        [0.018 * cos(b), 0, 0.018 * sin(b)],
      ],
      [bark, bark, bark],
      n,
    );
  }
  const tiers = 24;
  for (let i = 0; i < tiers; i++) {
    const f = i / (tiers - 1),
      y0 = 0.12 + 0.86 * f,
      R = 0.255 * (1 - f) ** 0.86 + 0.012;
    const count = Math.round(6 + R * 34);
    for (let j = 0; j < count; j++) {
      const a = j * 2.4 + i * 1.7 + r() * 0.5,
        L = R * (0.72 + r() * 0.42),
        ca = cos(a),
        sa = sin(a),
        drop = 0.42 + r() * 0.3;
      const at = (t, s, up = 0) => [
        ca * L * t - sa * s,
        y0 - L * drop * t ** 1.5 + up,
        sa * L * t + ca * s,
      ];
      const steps = 5;
      let last = 0.1 * L;
      for (let k = 0; k < steps; k++) {
        const t = k / steps,
          u = (k + 1) / steps;
        const w = L * 0.3 * sin(PI * Math.min(1, u * 0.78 + 0.14)) * (0.7 + r() * 0.6);
        for (const side of [-1, 1])
          for (let n = 0; n < 4; n++) {
            const p = t + (n / 4) * (u - t),
              q = a + side * (0.35 + r() * 0.8),
              len = L * 0.2 + 0.016,
              base = at(p, side * w * 0.35);
            const c = greens[floor(r() * 3)];
            tri(
              [
                [base[0] - sa * 0.005, base[1], base[2] + ca * 0.005],
                [base[0] + ca * 0.006, base[1] - 0.006, base[2] + sa * 0.006],
                [
                  base[0] + cos(q) * len,
                  base[1] - 0.008 - r() * 0.024,
                  base[2] + sin(q) * len,
                ],
              ],
              [c, c, r() < 0.4 ? frost : c],
              [ca * 0.8, 0.5, sa * 0.8],
            );
          }
        if (r() < 0.86) {
          const thick = 0.006 + L * 0.06;
          for (const side of [-1, 1]) {
            const n = [ca * 0.45 - sa * side * 0.35, 0.82, sa * 0.45 + ca * side * 0.35];
            const inner = at(t, 0, thick),
              outer = at(u, 0, k === steps - 1 ? 0 : thick),
              e1 = at(t, side * last * 0.78, -0.002),
              e2 = at(u, side * w * 0.78, -0.004);
            tri([inner, outer, e1], [snow, snow, frost], n);
            tri([outer, e2, e1], [snow, frost, frost], n);
          }
        }
        last = w;
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(col, 3));
  geo.setAttribute("normal", new T.Float32BufferAttribute(nor, 3));
  return geo;
}
// Photograph the detailed fir once, so a whole forest can be drawn as cards.
export function firCard(renderer, geometry) {
  const scene = new T.Scene();
  scene.add(
    new T.Mesh(
      geometry,
      new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide }),
    ),
  );
  scene.add(new T.HemisphereLight(0x9fbcff, 0x1a2848, 1.5));
  const moon = new T.DirectionalLight(0xcfe0ff, 2);
  moon.position.set(-3, 3, 1);
  scene.add(moon);
  const camera = new T.OrthographicCamera(-0.3, 0.3, 1.01, -0.01, 0, 4);
  camera.position.z = 2;
  const shot = new T.WebGLRenderTarget(384, 640, {
    type: T.HalfFloatType,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
    samples: 4,
  });
  const color = renderer.getClearColor(new T.Color()),
    alpha = renderer.getClearAlpha();
  renderer.setClearColor(0x0c1f18, 0);
  renderer.setRenderTarget(shot);
  renderer.render(scene, camera);
  renderer.setRenderTarget(null);
  renderer.setClearColor(color, alpha);
  return shot.texture;
}
