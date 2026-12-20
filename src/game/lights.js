import * as T from "three";
const $ = (s) => document.querySelector(s);
// The lights that left the house: they drift, follow whoever finds them, and go home.
export function createLights({ glow, add, lines, onCollect }) {
  const hud = $("#lights"),
    whisper = $("#whisper");
  let quiet;
  const core = new T.SphereGeometry(0.1, 16, 12),
    hot = new T.MeshBasicMaterial({ color: 0xfff3cf, fog: false });
  const lights = lines.map((line, i) => {
    const node = new T.Group();
    node.add(new T.Mesh(core, hot));
    const halo = glow(node, 0, 0, 0, 3, 0xffb045),
      near = glow(node, 0, 0, 0, 1, 0xffe2a0);
    hud.append(document.createElement("i"));
    return { i, line, node, halo, near, home: new T.Vector3(), state: "away" };
  });
  const count = () => lights.filter((l) => l.state === "held" || l.state === "home").length;
  function tally() {
    const n = count();
    [...hud.children].forEach((b, i) => b.classList.toggle("on", i < n));
    hud.setAttribute("aria-label", n + " dari " + lights.length + " cahaya");
  }
  function say(text, stay) {
    clearTimeout(quiet);
    whisper.textContent = text;
    whisper.hidden = !text;
    whisper.classList.toggle("last", !!stay);
    if (text && !stay) quiet = setTimeout(() => (whisper.hidden = true), 4600);
  }
  return {
    lights,
    count,
    say,
    reset() {
      lights.forEach((l) => {
        l.state = "away";
        l.node.removeFromParent();
      });
      say("");
      tally();
    },
    place(l, scene, x, y, z, size) {
      scene.add(l.node);
      l.home.set(x, y, z);
      l.node.position.copy(l.home);
      l.size = size;
      l.state = "free";
    },
    // Held lights trail behind their carrier, also across scenes.
    carry(scene, at, size) {
      for (const l of lights)
        if (l.state === "held") {
          scene.add(l.node);
          l.node.position.copy(at);
          l.size = size;
        }
    },
    update(time, dt, at, reach) {
      let n = 0;
      for (const l of lights) {
        const pulse = 1 + 0.12 * Math.sin(time * 3 + l.i * 2);
        l.node.scale.setScalar(l.size * (l.state === "held" ? 0.5 : 1));
        l.halo.scale.setScalar(3 * pulse);
        if (l.state === "free") {
          l.node.position.set(
            l.home.x,
            l.home.y + 0.35 * l.size * Math.sin(time * 1.6 + l.i),
            l.home.z,
          );
          const d = l.node.position.distanceTo(at);
          if (d < reach) {
            l.state = "held";
            tally();
            say(l.line);
            onCollect(count(), l);
          }
        } else if (l.state === "held") {
          const a = time * 0.9 + (n * Math.PI * 2) / lights.length,
            w = l.size * (1 + 0.2 * (n % 3));
          const goal = new T.Vector3(
            at.x + Math.cos(a) * w,
            at.y + l.size * (0.4 + 0.35 * Math.sin(time * 1.3 + n * 2)),
            at.z + Math.sin(a) * w * 0.7,
          );
          l.node.position.lerp(goal, 1 - Math.exp(-dt * (4 + (n % 3))));
          n++;
        }
      }
    },
    show: (on) => (hud.hidden = !on),
  };
}
