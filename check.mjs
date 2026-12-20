import assert from "node:assert/strict";
import { launch, url } from "./pilot.mjs";
const b = await launch();
const p = await b.newPage({ viewport: { width: 900, height: 560 } });
p.on("pageerror", (e) => console.log(e.message));
p.setDefaultTimeout(45000);
await p.goto(url);
async function shot(id) {
  await p.waitForTimeout(1600);
  await p.screenshot({ path: "/tmp/xmas" + id + ".jpg" });
}
await shot(1);
await p.click("#start");
await p.waitForFunction(() => window.game.state.phase === "fly");
// A held pointer steers the sleigh.
await p.mouse.move(800, 200);
await p.mouse.down();
await p.waitForTimeout(1500);
await p.mouse.up();
assert((await p.evaluate(() => window.game.valley.hero.x)) > 3);
// Lights missed in the sky wait in the yard.
await p.evaluate(() => (window.game.valley.hero.z = -401));
await p.waitForFunction(() => window.game.state.hop === 1);
assert.equal(
  await p.evaluate(() => window.game.lights.lights.filter((l) => l.state === "free").length),
  await p.evaluate(() => window.game.lights.lights.length - window.game.lights.count()),
);
for (const id of [
  "skip",
  "finish",
  "action",
  "action",
  "mail",
  "close",
])
  await p.click("#" + id);
await shot(2);
await p.mouse.move(300, 220);
await p.mouse.down();
await p.mouse.move(500, 220);
await p.mouse.up();
await p.setViewportSize({ width: 375, height: 740 });
await shot(3);
await p.click("#read");
await p.click("#mail");
await shot(4);
await p.click("#close");
await p.click("#again");
await shot(5);
await p.emulateMedia({ reducedMotion: "reduce" });
await p.click("#start");
await p.click("#skip");
await p.click("#finish");
await p.getByText("Buka kado", { exact: true }).click();
await p.getByText("Ambil surat", { exact: true }).waitFor({ timeout: 45000 });
await shot(25);
await b.close();
