import { chromium } from "playwright";
export const url = process.env.URL ?? "http://localhost:5173";
export const launch = () =>
  chromium.launch({
    args: process.platform === "darwin" ? ["--use-angle=metal"] : ["--enable-unsafe-swiftshader"],
  });
// Plays with real key presses, reading positions from the development hook.
async function steer(p, read, done) {
  const held = new Set();
  for (;;) {
    const want = await p.evaluate(read);
    if (want === done) break;
    for (const k of ["w", "a", "s", "d"])
      if (want.includes(k) !== held.has(k)) {
        await p.keyboard[want.includes(k) ? "down" : "up"](k);
        want.includes(k) ? held.add(k) : held.delete(k);
      }
    await p.waitForTimeout(40);
  }
  for (const k of held) await p.keyboard.up(k);
}
export const fly = (p) =>
  steer(
    p,
    () => {
      const { state, valley, lights } = window.game;
      if (state.phase !== "fly") return ["gust", "title"].includes(state.phase) ? "" : "done";
      const h = valley.hero,
        next = lights.lights.find((l) => l.state === "free" && l.home.z < h.z + 1);
      if (!next) return "";
      const dx = next.home.x - 15 * Math.sin(next.home.z * 0.013) - h.x - h.vx * 0.25,
        dy = next.home.y - 1.2 - h.y - h.vy * 0.25;
      return (dx > 0.5 ? "d" : dx < -0.5 ? "a" : "") + (dy > 0.5 ? "w" : dy < -0.5 ? "s" : "");
    },
    "done",
  );
export const roam = (p) =>
  steer(
    p,
    () => {
      const { state, girl, lights } = window.game;
      if (state.phase !== "yard" || state.hop < 1) return "";
      if (!document.querySelector("#door").hidden) return "done";
      const g = girl.position,
        free = lights.lights.filter((l) => l.state === "free").sort((a, b) => b.home.z - a.home.z)[0];
      const x = free ? free.home.x : 0,
        z = free ? free.home.z : 1;
      // Line up with the path before walking up to the door.
      const aside = !free && Math.abs(g.x) > 0.3 && g.z < 1.8;
      return (
        (x - g.x > 0.15 ? "d" : x - g.x < -0.15 ? "a" : "") +
        (aside ? "" : z - g.z > 0.15 ? "s" : z - g.z < -0.15 ? "w" : "")
      );
    },
    "done",
  );
// Finds every keepsake in the hall, walking round the tree, then returns to it.
export const explore = (p) =>
  steer(
    p,
    () => {
      const { state, girl, home } = window.game;
      if (state.phase !== "home") return "";
      if (!document.querySelector("#door").hidden) return "done";
      const g = girl.position,
        next = home.nearest(girl)?.node.position ?? { x: 0, z: 0 };
      let { x, z } = next;
      const at = Math.atan2(g.x, g.z),
        turn = Math.atan2(Math.sin(Math.atan2(x, z) - at), Math.cos(Math.atan2(x, z) - at));
      if (Math.hypot(x, z) && Math.abs(turn) > 0.7) {
        const a = at + Math.sign(turn) * 0.6;
        x = Math.sin(a) * 5.4;
        z = Math.cos(a) * 5.4;
      }
      const dx = x - g.x,
        dz = z - g.z,
        side = Math.cos(home.yaw) * dx - Math.sin(home.yaw) * dz,
        ahead = -Math.sin(home.yaw) * dx - Math.cos(home.yaw) * dz,
        far = Math.hypot(dx, dz) * 0.38;
      return (side > far ? "d" : side < -far ? "a" : "") + (ahead > far ? "w" : ahead < -far ? "s" : "");
    },
    "done",
  );
