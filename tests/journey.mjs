import assert from "node:assert/strict";
import { explore, fly, launch, roam, url } from "./pilot.mjs";
import letter from "../src/content/letter.js";
const b = await launch();
const p = await b.newPage({ viewport: { width: 650, height: 420 } });
p.on("pageerror", (e) => console.log(e.message));
p.setDefaultTimeout(45000);
await p.goto(url);
async function shot(id) {
  await p.waitForTimeout(1600);
  await p.screenshot({ path: "/tmp/xmas" + id + ".jpg" });
}
await p.click("#start");
// Steer through the valley, then gather what is left in the yard.
await fly(p);
assert.equal(await p.evaluate(() => window.game.lights.count()), letter.lights.length - 2);
await shot(6);
await roam(p);
assert.equal(await p.evaluate(() => window.game.lights.count()), letter.lights.length);
await shot(7);
await p.click("#door");
await p.keyboard.down("ArrowUp");
await p.waitForFunction(() => window.game.state.phase === "home");
await p.keyboard.up("ArrowUp");
// The tree opens once every keepsake in the hall has been found.
assert(await p.isHidden("#door"));
await explore(p);
assert(await p.evaluate(() => window.game.home.keepsakes.every((k) => k.state === "held")));
await p.keyboard.press("e");
await p.locator("#finish").waitFor();
await shot(8);
console.log("Journey completed");
await b.close();
