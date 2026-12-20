import * as T from "three";
import { seeded } from "./nature.js";
const { sin, cos, PI } = Math;
export function actors({ outside, batch, add, group, box, ball, mesh, warm, gold }) {
  const r = seeded(7),
    ink = 0x1a1114,
    cream = 0xffeacd;
  const cloth = (color, roughness = 0.95) =>
    new T.MeshStandardMaterial({ color, roughness, side: T.DoubleSide });
  const fur = cloth(0x4d2614, 0.62),
    sock = cloth(0x1d1110, 0.7),
    coat = cloth(0x9c0a1c),
    wool = cloth(0xf3e4cd),
    skin = cloth(0xeeb08c, 0.7),
    leather = cloth(0x3b1d12, 0.55),
    lacquer = cloth(0x8f0b18, 0.28),
    tights = cloth(0x1d1620);
  // Skin a smooth body over rings [x, y, z, half width (z), half height].
  function loft(p, material, rings, steps = 28, around = 18) {
    const n = rings.length - 1,
      at = new T.CatmullRomCurve3(rings.map(([x, y, z]) => new T.Vector3(x, y, z)), false, "centripetal"),
      size = new T.CatmullRomCurve3(rings.map((q) => new T.Vector3(q[3], q[4] ?? q[3], 0)));
    const pos = [],
      index = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps,
        c = at.getPoint(t),
        d = at.getTangent(t),
        s = size.getPoint(t);
      const up = new T.Vector3(-d.y, d.x, 0).normalize();
      for (let j = 0; j <= around; j++) {
        const a = (j / around) * 2 * PI;
        pos.push(
          c.x + up.x * sin(a) * Math.max(0.001, s.y),
          c.y + up.y * sin(a) * Math.max(0.001, s.y),
          c.z + cos(a) * Math.max(0.001, s.x),
        );
        if (i < steps && j < around) {
          const k = i * (around + 1) + j;
          index.push(k, k + 1, k + around + 1, k + 1, k + around + 2, k + around + 1);
        }
      }
    }
    if (!n) return;
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setIndex(index);
    geo.computeVertexNormals();
    return mesh(p, geo, material, 0, 0, 0, 1, 1, 1);
  }
  // Tapering ribbons for manes, tails and hair.
  function strands(p, material, count, path, facing) {
    const pos = [],
      nor = [];
    for (let i = 0; i < count; i++) {
      const pts = path(i / count, r),
        w = 0.011 + r() * 0.012,
        n = pts.length - 1,
        out = facing?.(pts[0]) ?? [(r() - 0.5) * 0.8, 0.5, r() - 0.5];
      for (let k = 0; k < n; k++) {
        const a = pts[k],
          b = pts[k + 1],
          u = w * (1 - (k / n) ** 2),
          v = w * (1 - ((k + 1) / n) ** 2);
        pos.push(
          a[0] - u, a[1], a[2] - u, a[0] + u, a[1], a[2] + u, b[0] - v, b[1], b[2] - v,
          a[0] + u, a[1], a[2] + u, b[0] + v, b[1], b[2] + v, b[0] - v, b[1], b[2] - v,
        );
        for (let q = 0; q < 6; q++) nor.push(...out);
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute("normal", new T.Float32BufferAttribute(nor, 3));
    return mesh(p, geo, material, 0, 0, 0, 1, 1, 1);
  }
  function tube(p, material, points, radius) {
    const curve = new T.CatmullRomCurve3(points.map((q) => new T.Vector3(...q)));
    return mesh(p, new T.TubeGeometry(curve, 36, radius, 8), material, 0, 0, 0, 1, 1, 1);
  }

  const girl = group(outside),
    head = group(girl, 0, 1.36, 0),
    boots = [],
    arms = [];
  head.scale.setScalar(0.82);
  const hair = cloth(0x351b10, 0.85);
  ball(head, hair, 0, 0.02, -0.045, 0.222, 0.235, 0.2);
  ball(head, skin, 0, 0, 0.012, 0.19, 0.228, 0.186);
  loft(head, hair, [[0, 0.1, -0.08, 0.1, 0.19], [0, -0.1, -0.115, 0.09, 0.2], [0, -0.3, -0.145, 0.07, 0.185], [0, -0.42, -0.15, 0.04, 0.13]], 14);
  strands(head, hair, 420, (t, r) => {
    // Hair falls from the crown, parted around the face.
    const a = PI * (0.93 + 1.14 * t),
      x = cos(a) * 0.215,
      z = sin(a) * 0.205 - 0.03,
      len = 0.46 + r() * 0.16,
      curl = r() * 6;
    return Array.from({ length: 7 }, (_, k) => {
      const f = k / 6;
      return [
        x * (1 + 0.16 * f) + 0.02 * sin(f * 5 + curl) * f,
        0.14 - len * f,
        z - 0.03 * f + 0.02 * cos(f * 5 + curl) * f + r() * 0.012,
      ];
    });
  }, ([x, , z]) => new T.Vector3(x + (r() - 0.5) * 0.2, 0.06, z - 0.04).normalize().toArray());
  mesh(head, new T.CylinderGeometry(0.075, 0.085, 0.16, 16), skin, 0, -0.25, 0, 1, 1, 1);
  ball(head, skin, 0, -0.03, 0.193, 0.015, 0.021, 0.017);
  for (const sign of [-1, 1]) {
    ball(head, ink, sign * 0.074, 0.01, 0.181, 0.017, 0.023, 0.012);
    ball(head, cream, sign * 0.074 + 0.004, 0.018, 0.191, 0.005);
    box(head, hair, sign * 0.076, 0.058, 0.183, 0.05, 0.009, 0.012).rotation.z = -sign * 0.12;
    ball(head, 0xe08a70, sign * 0.105, -0.055, 0.146, 0.034, 0.018, 0.016);
    const arm = group(girl, sign * 0.172, 1.06, 0);
    arms.push(arm);
    loft(arm, coat, [[0, 0.05, 0, 0.03], [sign * 0.02, 0, 0, 0.078], [sign * 0.035, -0.17, 0.01, 0.07], [sign * 0.03, -0.35, 0.03, 0.066]], 14);
    ball(arm, wool, sign * 0.03, -0.345, 0.03, 0.078, 0.036, 0.078);
    ball(arm, leather, sign * 0.028, -0.41, 0.035, 0.05, 0.072, 0.056);
    const leg = group(girl, sign * 0.092, 0.65, 0);
    boots.push(leg);
    loft(leg, tights, [[0, 0, 0, 0.084], [0, -0.2, 0, 0.066], [0, -0.36, 0, 0.056]], 10);
    loft(leg, leather, [[0, -0.28, 0, 0.078], [0, -0.44, 0, 0.066], [0, -0.56, 0.005, 0.062], [0, -0.61, 0.005, 0.066]], 12);
    ball(leg, leather, 0, -0.585, 0.055, 0.067, 0.055, 0.125);
    box(leg, ink, 0, -0.63, 0.045, 0.125, 0.026, 0.24);
    ball(leg, wool, 0, -0.285, 0, 0.087, 0.034, 0.087);
  }
  ball(head, 0xa83a3c, 0, -0.103, 0.176, 0.036, 0.009, 0.012);
  // Knitted cap with a ribbed turn-up.
  mesh(
    head,
    new T.SphereGeometry(1, 40, 18, 0, 2 * PI, 0, PI * 0.5),
    coat, 0, 0.1, -0.02, 0.236, 0.255, 0.222,
  ).rotation.x = -0.1;
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * 2 * PI;
    ball(head, wool, 0.228 * cos(a), 0.108 + 0.02 * sin(a), 0.214 * sin(a) - 0.015, 0.03, 0.05, 0.03);
  }
  for (let i = 0; i < 26; i++)
    ball(head, wool, (r() - 0.5) * 0.09, 0.37 + (r() - 0.5) * 0.08, -0.05 + (r() - 0.5) * 0.09, 0.036);
  // Coat with folds that deepen toward the hem.
  const gown = new T.LatheGeometry(
    [[0.285, 0.47], [0.29, 0.5], [0.245, 0.64], [0.19, 0.79], [0.158, 0.88], [0.172, 0.98], [0.186, 1.07], [0.15, 1.14], [0.07, 1.19]].map((q) => new T.Vector2(...q)),
    72,
  );
  const gp = gown.attributes.position;
  for (let i = 0; i < gp.count; i++) {
    const x = gp.getX(i),
      y = gp.getY(i),
      z = gp.getZ(i),
      f = 1 + 0.075 * T.MathUtils.smoothstep(0.88 - y, 0, 0.36) * sin(Math.atan2(z, x) * 11);
    gp.setXYZ(i, x * f, y, z * f * 0.84);
  }
  gown.computeVertexNormals();
  mesh(girl, gown, coat, 0, 0, 0, 1, 1, 1);
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * 2 * PI,
      f = 0.285 * (1 + 0.075 * sin(a * 11));
    ball(girl, wool, f * cos(a), 0.49, f * 0.84 * sin(a), 0.032, 0.036, 0.032);
  }
  const belt = mesh(girl, new T.TorusGeometry(0.16, 0.016, 8, 40), leather, 0, 0.875, 0, 1, 0.84, 1.6);
  belt.rotation.x = PI / 2;
  for (let i = 0; i < 4; i++)
    ball(girl, gold, 0, 0.69 + i * 0.105, [0.196, 0.16, 0.142, 0.152][i], 0.014);
  // Scarf: two wraps and a tail that lifts in the wind.
  for (const [y, s] of [[1.14, 0.108], [1.18, 0.092]])
    mesh(girl, new T.TorusGeometry(s, 0.045, 10, 30), wool, 0, y, 0, 1, 0.92, 1).rotation.x = PI / 2 + 0.06;
  const scarf = group(girl, 0.07, 1.13, -0.205);
  box(scarf, wool, 0, -0.15, -0.015, 0.072, 0.32, 0.026);
  for (let i = 0; i < 6; i++) box(scarf, coat, 0, -0.03 - i * 0.049, -0.015, 0.074, 0.022, 0.029);
  // Pivot the coat, head and arms at the hips without tipping the boots.
  const torso = group(girl, 0, 0.65, 0);
  for (const part of [...girl.children])
    if (part !== torso && !boots.includes(part)) torso.attach(part);
  for (const part of [head, torso]) batch(part, true);

  const sleigh = group(outside),
    horse = group(sleigh, 1.11, 0, 0),
    feet = [];
  loft(horse, fur, [
    [-1.03, 1.2, 0, 0.02, 0.04], [-0.98, 1.2, 0, 0.15, 0.2], [-0.76, 1.2, 0, 0.275, 0.345],
    [-0.42, 1.2, 0, 0.275, 0.325], [-0.05, 1.14, 0, 0.3, 0.35], [0.34, 1.13, 0, 0.3, 0.375],
    [0.66, 1.17, 0, 0.265, 0.375], [0.88, 1.22, 0, 0.19, 0.29], [1, 1.24, 0, 0.03, 0.06],
  ], 48, 26);
  loft(horse, fur, [
    [0.5, 1.2, 0, 0.17, 0.3], [0.76, 1.46, 0, 0.145, 0.285], [0.96, 1.72, 0, 0.11, 0.2],
    [1.1, 1.92, 0, 0.088, 0.142], [1.2, 2.0, 0, 0.06, 0.09],
  ], 30, 22);
  loft(horse, fur, [
    [1.07, 2.02, 0, 0.03, 0.05], [1.14, 1.98, 0, 0.085, 0.115], [1.26, 1.88, 0, 0.1, 0.145],
    [1.4, 1.73, 0, 0.074, 0.1], [1.51, 1.6, 0, 0.066, 0.078], [1.57, 1.53, 0, 0.056, 0.062], [1.6, 1.5, 0, 0.01, 0.015],
  ], 34, 20);
  ball(horse, sock, 1.56, 1.535, 0, 0.056, 0.06, 0.062);
  strands(horse, sock, 300, (t, r) => {
    const x = 0.62 + 0.52 * t,
      y = 1.67 + 0.42 * t,
      len = 0.26 + r() * 0.17,
      sway = r();
    return Array.from({ length: 6 }, (_, k) => {
      const f = k / 5;
      return [x - 0.1 * f - 0.05 * sway * f, y + 0.035 * sin(f * 3) - len * f ** 1.4, 0.02 + (0.13 + 0.04 * sway) * Math.min(1, f * 2.4)];
    });
  });
  for (let i = 0; i < 2; i++)
    strands(horse, sock, 18, (t, r) =>
      Array.from({ length: 5 }, (_, k) => [1.13 + 0.05 * k + r() * 0.02, 2.07 - 0.06 * k, (r() - 0.5) * 0.08]));
  const tail = group(horse, -0.99, 1.3, 0);
  strands(tail, sock, 190, (t, r) => {
    const len = 0.62 + r() * 0.3,
      z = (r() - 0.5) * 0.16,
      b = 0.16 + r() * 0.12;
    return Array.from({ length: 8 }, (_, k) => {
      const f = k / 7;
      return [-b * sin(Math.min(1, f * 1.5) * PI * 0.5) - 0.05 * f, 0.06 * sin(f * PI) - len * f ** 1.3, z * (0.3 + f)];
    });
  });
  for (const side of [-1, 1]) {
    for (const sign of [-1, 1]) {
      // side: 1 fore, -1 hind.
      const leg = group(horse, 0.605 * side, 1.06, 0.165 * sign),
        shin = group(leg, -0.071 * side, -0.51, 0);
      feet.push({ leg, shin, phase: sign * side });
      loft(leg, fur, side > 0
        ? [[0.02, 0.16, 0, 0.06, 0.1], [0.01, 0, 0, 0.1, 0.145], [-0.035, -0.25, 0, 0.074, 0.09], [-0.071, -0.53, 0, 0.055, 0.064]]
        : [[-0.06, 0.22, 0, 0.08, 0.14], [-0.04, 0, 0, 0.125, 0.22], [0.03, -0.25, 0, 0.082, 0.125], [0.071, -0.53, 0, 0.052, 0.068]], 18);
      loft(shin, sock, [
        [0, 0.03, 0, 0.05, 0.06], [0.02 * side, -0.14, 0, 0.036, 0.042], [0.05 * side, -0.31, 0, 0.034, 0.04],
        [0.066 * side, -0.38, 0, 0.044, 0.052], [0.09 * side, -0.44, 0, 0.04, 0.046],
      ], 16, 12);
      mesh(shin, new T.CylinderGeometry(0.047, 0.066, 0.085, 14), ink, 0.1 * side, -0.485, 0, 1, 1, 1);
    }
    const ear = mesh(horse, new T.ConeGeometry(0.038, 0.16, 10), fur, 1.1, 2.12, 0.056 * side, 1, 1, 0.6);
    ear.rotation.set(side * 0.16, 0, -0.16);
    ball(horse, ink, 1.272, 1.915, 0.088 * side, 0.027, 0.027, 0.018);
    ball(horse, cream, 1.28, 1.924, 0.104 * side, 0.005);
    ball(horse, ink, 1.575, 1.545, 0.04 * side, 0.014);
    tube(horse, leather, [[1.1, 2.04, 0.07 * side], [1.24, 1.8, 0.107 * side], [1.47, 1.6, 0.077 * side]], 0.011);
    tube(sleigh, leather, [[-1.74, 1.04, side * 0.17], [0.2, 1.16, side * 0.3], [1.75, 1.5, side * 0.24], [2.58, 1.61, side * 0.08]], 0.009);
    tube(sleigh, leather, [[-0.75, 0.6, side * 0.42], [0.4, 0.86, side * 0.43], [1.75, 1.1, side * 0.33]], 0.028);
  }
  // Harness: girth, collar and a row of bells.
  for (const [x, y, rx, ry, w] of [[0.33, 1.13, 0.308, 0.383, 0.024], [0.71, 1.28, 0.262, 0.39, 0.042]]) {
    const strap = mesh(horse, new T.TorusGeometry(1, w / 0.34, 8, 44), w > 0.03 ? lacquer : leather, x, y, 0, rx, ry, 0.34);
    strap.rotation.y = PI / 2;
  }
  for (let i = 0; i < 13; i++) {
    const a = (i / 12) * PI * 1.1 - PI * 1.05;
    ball(horse, gold, 0.765, 1.28 + 0.4 * sin(a), 0.272 * cos(a), 0.03);
  }
  const nose = mesh(horse, new T.TorusGeometry(0.082, 0.011, 6, 24), leather, 1.45, 1.665, 0, 1, 1.12, 1);
  nose.rotation.set(0, PI / 2, 0.72, "ZYX");

  // Cutter sleigh: one lacquered profile, curled front and back.
  const lip = [[-2.93, 1.16], [-2.76, 1.12], [-2.52, 0.95], [-2.1, 0.83], [-1.5, 0.74], [-1.05, 0.82], [-0.74, 1.02], [-0.5, 1.1]],
    keel = [[-0.5, 1.1], [-0.6, 0.78], [-0.86, 0.5], [-1.3, 0.38], [-2.2, 0.38], [-2.62, 0.6], [-2.82, 0.88], [-2.93, 1.16]];
  const smooth = (q) => new T.CatmullRomCurve3(q.map(([x, y]) => new T.Vector3(x, y, 0))).getPoints(40);
  const hull = new T.Shape([...smooth(lip), ...smooth(keel)].map(({ x, y }) => new T.Vector2(x, y)));
  const sides = new T.ExtrudeGeometry(hull, { depth: 0.035, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 2 });
  const belly = smooth(keel),
    bp = [],
    bi = [];
  belly.forEach(({ x, y }, i) => {
    bp.push(x, y, -0.5, x, y, 0.5);
    if (i) bi.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1);
  });
  const floor = new T.BufferGeometry();
  floor.setAttribute("position", new T.Float32BufferAttribute(bp, 3));
  floor.setIndex(bi);
  floor.computeVertexNormals();
  mesh(sleigh, floor, lacquer, 0, 0, 0, 1, 1, 1);
  const rim = (q, z, w) => tube(sleigh, gold, smooth(q).filter((_, i) => i % 4 === 0).map(({ x, y }) => [x, y, z]), w);
  for (const side of [-1, 1]) {
    mesh(sleigh, sides, lacquer, 0, 0, side * 0.5 - 0.0175, 1, 1, 1);
    rim(lip, side * 0.5, 0.024);
    rim(keel, side * 0.5, 0.015);
    tube(sleigh, gold, [[-2.42, 0.82, side * 0.532], [-2.12, 0.6, side * 0.532], [-1.5, 0.52, side * 0.532], [-1.02, 0.63, side * 0.532], [-0.82, 0.84, side * 0.532]], 0.009);
    tube(sleigh, gold, [[-3.06, 0.2, side * 0.44], [-2.9, 0.05, side * 0.44], [-1.9, 0.04, side * 0.44], [-0.75, 0.05, side * 0.44], [-0.32, 0.2, side * 0.44], [-0.22, 0.47, side * 0.44], [-0.4, 0.58, side * 0.44]], 0.028);
    for (const x of [-2.3, -1.15])
      tube(sleigh, gold, [[x, 0.05, side * 0.44], [x + 0.06, 0.2, side * 0.47], [x, 0.42, side * 0.45]], 0.02);
  }
  // Gilded scrollwork on the back, the side the chase camera sees.
  for (const s of [-1, 1])
    tube(sleigh, gold, [[-2.895, 1.0, 0], [-2.87, 0.92, s * 0.2], [-2.82, 0.8, s * 0.36], [-2.74, 0.68, s * 0.26], [-2.78, 0.74, s * 0.12], [-2.84, 0.84, s * 0.1]], 0.011);
  // Bench for two and a folded blanket beside the rider.
  const plush = cloth(0x5a0a14, 0.85);
  loft(sleigh, plush, [[-2.58, 0.6, 0, 0.45, 0.02], [-2.5, 0.62, 0, 0.47, 0.1], [-2.0, 0.62, 0, 0.47, 0.11], [-1.86, 0.6, 0, 0.45, 0.02]], 14, 30);
  loft(sleigh, plush, [[-2.5, 0.65, 0, 0.44, 0.03], [-2.58, 0.8, 0, 0.46, 0.07], [-2.7, 1.03, 0, 0.44, 0.05], [-2.74, 1.08, 0, 0.4, 0.01]], 14, 30);
  // A stable lantern on the dash lights the sleigh from close by.
  const lamp = group(sleigh, -0.72, 1.12, 0.36);
  box(lamp, 0x2a170d, 0, -0.1, 0, 0.14, 0.02, 0.14);
  mesh(lamp, new T.CylinderGeometry(0.045, 0.05, 0.16, 10), warm, 0, 0, 0, 1, 1, 1);
  for (const [x, z] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) box(lamp, 0x2a170d, x * 0.06, 0, z * 0.06, 0.012, 0.2, 0.012);
  mesh(lamp, new T.ConeGeometry(0.11, 0.08, 4), 0x2a170d, 0, 0.14, 0, 1, 1, 1).rotation.y = PI / 4;
  add(lamp, new T.PointLight(0xffa850, 1.7, 6), -0.35, 0.3, -0.3);
  for (const actor of [girl, sleigh]) actor.traverse((m) => (m.castShadow = m.isMesh));

  function pose(time, walking, seated, reach = 0, stride = walking, bend = 0, lift = 0) {
    torso.rotation.x = bend * 0.99;
    head.rotation.x = bend * 0.26;
    torso.position.z = -0.105 * bend;
    torso.position.y = 0.65 - 0.055 * bend + Math.abs(sin(time * 9)) * stride * 0.018;
    feet.forEach(({ leg, shin, phase }) => {
      leg.rotation.z = sin(time * 10) * walking * phase * 0.42;
      shin.rotation.z = -Math.max(0, phase * cos(time * 10)) * walking * 0.65;
    });
    horse.position.y = walking * 0.035 * sin(time * 20);
    tail.rotation.z = -walking * 0.2 - 0.06 * sin(time * 1.7);
    tail.rotation.x = 0.09 * sin(time * 2.3);
    scarf.rotation.x = seated ? walking * (1.1 + 0.16 * sin(time * 13)) : 0.08 + stride * 0.22 * (1 + sin(time * 9));
    head.rotation.y = 0.125 * sin(time * 2);
    boots.forEach((b, i) => {
      const wave = (i ? 1 : -1) * sin(time * 9) * stride;
      b.rotation.x = seated ? -1.36 : wave * 0.52;
      arms[i].rotation.x = seated ? -1.2 : wave * -0.48 - (i ? reach : 0) - bend * (1.25 + lift * 1.08);
    });
  }
  return { girl, sleigh, pose };
}
