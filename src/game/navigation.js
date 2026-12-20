import { MathUtils } from "three";
const $ = (s) => document.querySelector(s),
  nav = $("#nav"),
  door = $("#door"),
  guide = $("#guide"),
  canvas = $("canvas");
export const touch = matchMedia("(pointer: coarse)").matches;
const pressed = new Map(),
  directions = { ArrowUp: "w", ArrowDown: "s", ArrowLeft: "a", ArrowRight: "d" };
const key = (e) => directions[e.key] || e.key.toLowerCase();
let mode = null,
  onDoor,
  progress = 0,
  offset = 0,
  aim = null;
// mode: "fly" steers the sleigh, "roam" walks the yard, "enter" goes through the door, "home" walks the hall.
export function setMode(next, doorway) {
  mode = next;
  onDoor = doorway;
  nav.hidden = !mode;
  nav.dataset.mode = mode;
  door.hidden = true;
  aim = null;
  if (!mode) pressed.clear();
  if (mode === "enter") {
    progress = 0.23;
    offset = 0;
  }
}
export function say(text) {
  if (guide.textContent !== text) guide.textContent = text;
}
export function offerDoor(on, text) {
  door.hidden = !on;
  if (on && door.textContent !== text) door.textContent = text;
}
export const pointerAim = () => aim;
export function axis() {
  const keys = new Set(pressed.values()),
    has = (k) => Number(keys.has(k));
  return { x: has("d") - has("a"), y: has("w") - has("s") };
}
function knock() {
  if (!door.hidden) onDoor();
}
door.onclick = knock;
window.addEventListener("keydown", (e) => {
  if (!mode) return;
  const k = key(e);
  if (["w", "s", "a", "d"].includes(k)) {
    e.preventDefault();
    if (!e.repeat) pressed.set(k, k);
  }
  if (k === "e" || (document.activeElement === document.body && (k === "enter" || k === " "))) knock();
});
window.addEventListener("keyup", (e) => pressed.delete(key(e)));
window.addEventListener("blur", () => pressed.clear());
for (const button of nav.querySelectorAll("[data-step]")) {
  button.onpointerdown = (e) => {
    button.setPointerCapture(e.pointerId);
    pressed.set(e.pointerId, button.dataset.step);
  };
  button.onlostpointercapture = (e) => pressed.delete(e.pointerId);
  button.oncontextmenu = (e) => e.preventDefault();
}
// Hold anywhere on the sky to steer toward that point.
const steer = (e) =>
  (aim = {
    x: MathUtils.clamp(((2 * e.clientX) / innerWidth - 1) * 1.5, -1, 1),
    y: MathUtils.clamp((0.95 - (2 * e.clientY) / innerHeight) * 1.5, -1, 1),
  });
canvas.addEventListener("pointerdown", (e) => {
  if (mode !== "fly") return;
  canvas.setPointerCapture(e.pointerId);
  steer(e);
});
canvas.addEventListener("pointermove", (e) => aim && steer(e));
canvas.addEventListener("lostpointercapture", () => (aim = null));
// Rail from the open doorway into the hall, where free walking takes over.
const INSIDE = 0.745;
export function stepEnter(state, seconds, done) {
  if (mode !== "enter") return;
  const dt = Math.min(seconds, 0.16),
    { x: side, y: forward } = axis(),
    old = progress,
    x = offset;
  state.door = Math.min(1, state.door + dt * 1.1);
  if (state.door > 0.65) progress = MathUtils.clamp(progress + forward * dt * 0.195, 0.23, INSIDE);
  // Funnel the approach through the doorway and finish beside the tree.
  const width =
    0.43 * (1 - MathUtils.smoothstep(progress, 0.09, 0.39)) +
    0.93 *
      MathUtils.smoothstep(progress, 0.42, 0.67) *
      (1 - MathUtils.smoothstep(progress, 0.84, 1));
  offset = MathUtils.clamp(offset + side * dt * 0.86, -width, width);
  state.travel = 0.49 + progress * 0.51;
  state.stride = Number(progress !== old || x !== offset);
  state.offset = offset;
  if (state.stride) state.facing = Math.atan2(x - offset, (progress - old) * 6);
  else state.facing *= Math.exp(-dt * 7);
  say("Tahan ↑ untuk masuk");
  if (progress >= INSIDE) {
    setMode(null);
    done();
  }
}
