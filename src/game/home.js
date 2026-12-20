import * as T from "three";
const { sin, cos, PI, hypot, atan2, max, min } = Math;
const wrap = (a) => atan2(sin(a), cos(a));
// Column of hall.webp that each keepsake waits in front of, and its distance from the tree.
const SPOTS = [
  [0.879, 5.6],
  [0.556, 8.2],
  [0.112, 7],
];
function outline(draw) {
  const shape = new T.Shape();
  draw(shape);
  return new T.ExtrudeGeometry(shape, { depth: 0.05, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 2, curveSegments: 10 }).center();
}
// A stocking from the hearth, the moon from the window, a heart from the sofa.
const shapes = [
  outline((s) => {
    s.moveTo(-0.09, 0.2).lineTo(0.07, 0.2).lineTo(0.07, -0.04);
    s.bezierCurveTo(0.1, -0.07, 0.2, -0.07, 0.2, -0.14).bezierCurveTo(0.2, -0.21, 0, -0.2, -0.05, -0.18);
    s.bezierCurveTo(-0.11, -0.15, -0.09, -0.06, -0.09, 0.2);
  }),
  outline((s) => {
    s.absarc(0, 0, 0.2, 0.9, 2 * PI - 0.9, false);
    s.quadraticCurveTo(-0.09, 0, 0.2 * cos(0.9), 0.2 * sin(0.9));
  }),
  outline((s) => {
    s.moveTo(0, -0.19).bezierCurveTo(-0.3, 0.02, -0.17, 0.25, 0, 0.1).bezierCurveTo(0.17, 0.25, 0.3, 0.02, 0, -0.19);
  }),
];
const tints = [0xd01222, 0xffe6a6, 0xe8465a].map((color) => new T.MeshStandardMaterial({ color, roughness: 0.3, emissive: color, emissiveIntensity: 0.22 }));
export function createHome({ room, hall, glow, memories, onFind }) {
  const eye = new T.Vector3(),
    look = new T.Vector3();
  const goal = new T.Vector3();
  let yaw = 0,
    fresh = true;
  const model = (i) => new T.Mesh(shapes[i], tints[i]);
  const keepsakes = memories.map((memory, i) => {
    const node = new T.Group();
    room.add(node);
    node.add(model(i));
    glow(node, 0, 0, 0, 1.5, 0xffb14e);
    return { ...memory, i, node, state: "away" };
  });
  return {
    keepsakes,
    model,
    get yaw() {
      return yaw;
    },
    show(state) {
      for (const k of keepsakes) {
        k.state = state;
        k.node.visible = state === "free";
        k.node.scale.setScalar(1);
      }
      yaw = 0;
      fresh = true;
    },
    turn(by) {
      yaw = wrap(yaw + by);
    },
    walk(girl, axis, dt) {
      const g = girl.position,
        step = (2.7 * dt) / max(1, hypot(axis.x, axis.y));
      let x = g.x + (cos(yaw) * axis.x - sin(yaw) * axis.y) * step,
        z = g.z + (-sin(yaw) * axis.x - cos(yaw) * axis.y) * step;
      const d = hypot(x, z) || 1,
        near = T.MathUtils.clamp(d, 3, hall.reach(x, z) - 1);
      x *= near / d;
      z *= near / d;
      const moved = hypot(x - g.x, z - g.z) > 0.001;
      if (moved) {
        const heading = atan2(x - g.x, z - g.z);
        girl.rotation.y += wrap(heading - girl.rotation.y) * min(1, dt * 10);
        // The camera drifts round behind her unless she walks toward it.
        if (axis.y >= 0) yaw = wrap(yaw + wrap(heading + PI - yaw) * min(1, dt * 0.85));
      }
      g.set(x, 0.046, z);
      return moved;
    },
    camera(camera, girl, dt) {
      const g = girl.position;
      let back = 3.5;
      const want = () => eye.set(g.x + sin(yaw) * back, 2.35, g.z + cos(yaw) * back);
      while (back > 1.5 && hypot(want().x, eye.z) > hall.reach(eye.x, eye.z) - 0.4) back -= 0.1;
      // Step around the tree instead of looking out from inside its branches.
      const d = hypot(eye.x, eye.z);
      if (d < 2.3) {
        eye.x *= 2.3 / d;
        eye.z *= 2.3 / d;
      }
      // Pick up from wherever the walk through the door left the camera.
      if (fresh) camera.getWorldDirection(look).multiplyScalar(5).add(camera.position);
      const k = 1 - Math.exp(-dt * 5);
      camera.position.lerp(eye, k);
      look.lerp(eye.set(g.x - sin(yaw) * 0.8, 1.5, g.z - cos(yaw) * 0.8), k);
      fresh = false;
      camera.lookAt(look);
      camera.fov = T.MathUtils.lerp(camera.fov, (2 * Math.atan(max(0.6, 0.36 / camera.aspect)) * 180) / PI, k);
      camera.updateProjectionMatrix();
    },
    update(time, dt, girl) {
      for (const k of keepsakes) {
        const { node } = k,
          g = girl.position;
        if (k.state === "free") {
          hall.at(...SPOTS[k.i], node.position);
          node.position.y = 1.2 + 0.09 * sin(time * 1.7 + k.i);
          node.rotation.y = time * 0.9;
          if (hypot(g.x - node.position.x, g.z - node.position.z) < 1.15) {
            k.state = "held";
            onFind(k);
          }
        } else if (k.state === "held") {
          // Found keepsakes keep her company on the way to the tree.
          const a = time * 0.8 + k.i * 2.1;
          goal.set(g.x + cos(a) * 0.75, 1.9 + 0.12 * sin(time * 1.5 + k.i), g.z + sin(a) * 0.75);
          node.position.lerp(goal, 1 - Math.exp(-dt * 4));
          node.scale.setScalar(T.MathUtils.damp(node.scale.x, 0.5, 4, dt));
          node.rotation.y += dt;
        }
      }
    },
    nearest(girl) {
      return keepsakes.filter((k) => k.state === "free").sort((a, b) => a.node.position.distanceTo(girl.position) - b.node.position.distanceTo(girl.position))[0];
    },
  };
}
