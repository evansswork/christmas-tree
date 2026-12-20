import { MathUtils } from "three";
const touch = matchMedia("(pointer: coarse)").matches;
const nav = document.querySelector("#nav"),
  door = document.querySelector("#door"),
  guide = document.querySelector("#guide");
const pressed = new Map(),
  directions = {
    ArrowUp: "w",
    ArrowDown: "s",
    ArrowLeft: "a",
    ArrowRight: "d",
  };
const key = (e) => directions[e.key] || e.key.toLowerCase();
let active = false,
  unlocked = false,
  progress = 0,
  offset = 0;
export function stopWalk() {
  active = false;
  nav.hidden = true;
  pressed.clear();
}
export function startWalk() {
  active = true;
  nav.hidden = false;
  door.hidden = true;
  unlocked = false;
  progress = offset = 0;
}
function unlock() {
  if (!active || door.hidden) return;
  unlocked = true;
  door.hidden = true;
}
door.onclick = unlock;
window.addEventListener("keydown", (e) => {
  if (!active) return;
  const k = key(e);
  if (["w", "s", "a", "d"].includes(k)) {
    e.preventDefault();
    if (!e.repeat) pressed.set(k, k);
  }
  if (k === "e" || k === "enter" || k === " ") unlock();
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
export function stepWalk(state, seconds, done) {
  if (!active) return;
  const dt = Math.min(seconds, 0.16);
  const keys = new Set(pressed.values());
  const forward = Number(keys.has("w")) - Number(keys.has("s"));
  const side = Number(keys.has("d")) - Number(keys.has("a"));
  const old = progress,
    x = offset;
  progress = MathUtils.clamp(
    progress + forward * dt * 0.195,
    0,
    unlocked && state.door > 0.65 ? 1 : 0.23,
  );
  // Funnel the approach through the doorway and finish beside the tree.
  const width =
    0.43 * (1 - MathUtils.smoothstep(progress, 0.09, 0.39)) +
    0.93 *
      MathUtils.smoothstep(progress, 0.42, 0.67) *
      (1 - MathUtils.smoothstep(progress, 0.84, 1));
  offset = MathUtils.clamp(offset + side * dt * 0.86, -width, width);
  state.travel = 0.49 + progress * 0.51;
  state.depart = Math.min(1, state.depart + dt * 0.58);
  state.door = MathUtils.clamp(state.door + (unlocked ? dt * 1.1 : 0), 0, 1);
  state.stride = Number(progress !== old || x !== offset);
  state.offset = offset;
  if (state.stride) state.facing = Math.atan2(x - offset, (progress - old) * 6);
  else state.facing *= Math.exp(-dt * 7);
  door.hidden = unlocked || progress < 0.18;
  const text = !door.hidden
    ? touch
      ? "Ketuk Buka pintu"
      : "Buka pintu · E"
    : unlocked
      ? "Tahan ↑ menuju pohon"
      : touch
        ? "Tahan ↑ untuk maju"
        : "Tahan ↑ untuk maju · WASD";
  if (guide.textContent !== text) guide.textContent = text;
  if (progress >= 1) {
    stopWalk();
    done();
  }
}
