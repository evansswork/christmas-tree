import * as T from "three";
import { fbm, noise, seeded, snowNormals } from "../models/nature.js";
const { abs, sin, PI, hypot } = Math,
  { smoothstep, clamp } = T.MathUtils;
export const GROUND = -3.22;
// Height of the snow: a trodden path to the door between soft banks.
export function snowAt(x, z) {
  const side = abs(x + 0.032 - 0.16 * sin(z * 0.9) * smoothstep(z, 1, 3)),
    bank = smoothstep(side, 0.6, 1.2) * (0.1 + 0.14 * noise(x * 1.1, z * 1.1 + 5));
  const wall = (1 - smoothstep(z, 0.3, 1.3)) * smoothstep(side, 0.62, 1.3) * 0.13;
  const rise = bank + wall + 0.035 * fbm(x * 3, z * 3, 3) * smoothstep(side, 0, 0.5);
  // Packed, level snow where the sleigh comes to rest.
  const parked = 1 - smoothstep(hypot((x - 2.3) / 2.3, (z - 5.2) / 1.3), 0.75, 1.2);
  return GROUND + rise + (0.1 - rise) * parked + smoothstep(abs(x), 4, 9) * 0.5;
}
export function createYard({ scene, group, box, mesh, glow, add, fir, white }) {
  const r = seeded(11);
  const geo = new T.PlaneGeometry(26, 16.2, 260, 162);
  geo.rotateX(-PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i) + 8.15;
    p.setXYZ(i, x, snowAt(x, z), z);
  }
  geo.computeVertexNormals();
  const normals = snowNormals(5);
  normals.repeat.set(11, 7);
  normals.anisotropy = 8;
  const snow = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({
      color: 0xdbe4fb,
      roughness: 0.78,
      normalMap: normals,
      normalScale: new T.Vector2(0.9, 0.9),
    }),
  );
  snow.receiveShadow = true;
  scene.add(snow);

  // Firs frame the yard and cover the edges of the chalet photograph.
  const spots = [
    [-4.7, 1.5, 4.4], [4.9, 1.3, 4.2], [-6.5, 2.4, 6.2], [6.7, 2.2, 6], [-5.1, 4, 3.4], [5.2, 4.1, 3.6],
    [-7.6, 4.6, 6.8], [7.8, 4.6, 6.5], [-3.9, 0.9, 1.9], [4.05, 0.8, 1.7], [-8.8, 1.2, 7], [9, 1.1, 7.2], [-5.6, 6.6, 4.6], [6.1, 6.8, 4.8],
  ];
  const trees = new T.InstancedMesh(
    fir,
    new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.9 }),
    spots.length,
  );
  const o = new T.Object3D();
  spots.forEach(([x, z, s], i) => {
    o.position.set(x, snowAt(x, z) - 0.1, z);
    o.rotation.y = r() * 6;
    o.scale.set(s * 1.15, s, s * 1.15);
    o.updateMatrix();
    trees.setMatrixAt(i, o.matrix);
  });
  trees.castShadow = trees.receiveShadow = true;
  trees.frustumCulled = false;
  scene.add(trees);

  // Path lanterns wait for the light to come home.
  const pane = new T.MeshBasicMaterial({ color: 0x10182c }),
    iron = 0x17130f,
    lamps = [];
  for (const [x, z] of [[-0.98, 1.7], [0.98, 1.7], [-1.05, 3.9], [1.02, 3.9]]) {
    const y = snowAt(x, z),
      lamp = group(scene, x, y, z);
    box(lamp, iron, 0, 0.16, 0, 0.035, 0.42, 0.035);
    box(lamp, iron, 0, 0.375, 0, 0.16, 0.018, 0.16);
    box(lamp, pane, 0, 0.485, 0, 0.11, 0.2, 0.11);
    for (const a of [-1, 1])
      for (const b of [-1, 1]) box(lamp, iron, a * 0.062, 0.485, b * 0.062, 0.013, 0.21, 0.013);
    mesh(lamp, new T.ConeGeometry(0.125, 0.1, 4), iron, 0, 0.635, 0, 1, 1, 1).rotation.y = PI / 4;
    const cap = mesh(lamp, new T.SphereGeometry(1, 12, 8), 0xeaf1ff, 0, 0.665, 0, 0.085, 0.045, 0.085);
    cap.rotation.y = 1;
    lamp.traverse((m) => (m.castShadow = m.isMesh));
    const halo = glow(scene, x, y + 0.49, z + 0.07, 1.1, 0xffa243),
      light = add(scene, new T.PointLight(0xffa04a, 0, 3.4), x * 0.9, y + 0.62, z);
    lamps.push({ halo, light });
  }
  const windows = [-1.9, 1.85].map((x) => add(scene, new T.PointLight(0xffa149, 0, 5), x, -2, 0.75));
  const off = new T.Color(0x10182c),
    on = white.color.clone().multiplyScalar(1.1);

  // Each step leaves a print, so only her own trail crosses the fresh snow.
  const prints = new T.InstancedMesh(
    new T.CircleGeometry(1, 14).rotateX(-PI / 2),
    new T.MeshBasicMaterial({ color: 0x27335c, transparent: true, opacity: 0.42, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }),
    160,
  );
  prints.frustumCulled = false;
  scene.add(prints);
  let steps = 0,
    lastX = 0,
    lastZ = 0;
  return {
    reset() {
      steps = prints.count = 0;
      lastX = lastZ = 99;
    },
    step(x, z, yaw) {
      if (hypot(x - lastX, z - lastZ) < 0.15) return;
      lastX = x;
      lastZ = z;
      const side = steps % 2 ? 0.05 : -0.05;
      o.position.set(x + Math.cos(yaw) * side, 0, z - sin(yaw) * side);
      o.position.y = snowAt(o.position.x, o.position.z) + 0.009;
      o.rotation.set(0, yaw, 0);
      o.scale.set(0.034, 1, 0.07);
      o.updateMatrix();
      prints.setMatrixAt(steps++ % 160, o.matrix);
      prints.instanceMatrix.needsUpdate = true;
      prints.count = Math.min(steps, 160);
    },
    light(lit, time) {
      const flame = 1 + 0.05 * sin(time * 9) + 0.04 * sin(time * 23);
      pane.color.lerpColors(off, on, lit);
      for (const { halo, light } of lamps) {
        halo.material.opacity = 0.75 * lit * flame;
        light.intensity = 1 * lit * flame;
      }
      for (const w of windows) w.intensity = 2 * lit;
    },
  };
}
// Free walking inside the yard, around the parked sleigh.
export function roam(girl, axis, dt, sleigh) {
  const speed = 1.35 / Math.max(1, hypot(axis.x, axis.y));
  let x = girl.position.x + axis.x * speed * dt,
    z = girl.position.z - axis.y * speed * dt;
  z = clamp(z, 0.62, 6.4);
  // Only the doorstep reaches the house; the banks stop her elsewhere.
  if (z < 1.35) {
    const room = 0.5 + 2.6 * smoothstep(z, 0.95, 1.35);
    if (abs(x) > room) {
      if (girl.position.z >= 1.35) z = 1.35;
      else x = clamp(x, -room, room);
    }
  }
  x = clamp(x, -3.2, 3.2);
  const dx = x - sleigh.position.x,
    dz = z - sleigh.position.z,
    d = hypot(dx / 1.55, dz / 0.75);
  if (d < 1) {
    x = sleigh.position.x + dx / d;
    z = sleigh.position.z + dz / d;
  }
  const moved = hypot(x - girl.position.x, z - girl.position.z) > 0.0005;
  if (moved) {
    const yaw = Math.atan2(x - girl.position.x, z - girl.position.z),
      turn = Math.atan2(sin(yaw - girl.rotation.y), Math.cos(yaw - girl.rotation.y));
    girl.rotation.y += turn * Math.min(1, dt * 11);
  }
  girl.position.set(x, snowAt(x, z), z);
  return moved;
}
