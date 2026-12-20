import { launch, url } from "./pilot.mjs";
import assert from "node:assert/strict";
import letter from "../src/content/letter.js";
const browser = await launch();
const p = await browser.newPage({
  hasTouch: true,
  viewport: { width: 390, height: 780 },
  reducedMotion: "reduce",
});
const cdp = await p.context().newCDPSession(p);
const hold = async (key) => {
  const box = await p.locator('[data-step="' + key + '"]').boundingBox();
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: box.x + 20, y: box.y + 20 }],
  });
};
const release = () =>
  cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
p.on("pageerror", console.error);
await p.goto(url);
await p.tap("#start");
await p.waitForTimeout(1600);
assert(await p.isHidden("#door"));
const z = () => p.evaluate(() => window.game.girl.position.z);
await p.waitForFunction(() => window.game.state.hop === 1);
const before = await z();
await hold("w");
await p.waitForTimeout(700);
await release();
assert((await z()) < before - 0.3);
// The door stays shut until every light is back, then opens at the doorstep.
const stand = (x, z) =>
  p.evaluate(([x, z]) => {
    const g = window.game.girl.position;
    g.x = x;
    g.z = z;
  }, [x, z]);
await stand(0, 1);
await p.waitForTimeout(300);
assert(await p.isHidden("#door"));
assert.match(await p.innerText("#guide"), /masih gelap/);
const homes = await p.evaluate(() => window.game.lights.lights.map((l) => [l.home.x, l.home.z]));
for (const [x, z] of homes) {
  await stand(x, Math.max(1.4, z));
  await p.waitForTimeout(250);
}
await stand(0, 1);
await p.waitForSelector("#door");
await p.screenshot({ path: "/tmp/xmas22.jpg" });
await p.tap("#door");
await hold("w");
await p.waitForFunction(() => window.game.state.phase === "home");
await release();
for (let i = 0; i < letter.memories.length; i++) {
  assert(await p.isHidden("#door"));
  await p.evaluate((i) => {
    const { girl, home } = window.game;
    const { x, z } = home.keepsakes[i].node.position;
    girl.position.set(x, 0, z);
  }, i);
  await p.waitForFunction((i) => window.game.home.keepsakes[i].state === "held", i);
  assert.equal(await p.innerText("#whisper"), letter.memories[i].line);
}
await stand(0, 3.5);
await p.tap("#door");
await p.waitForSelector("#finish");
await p.screenshot({ path: "/tmp/xmas23.jpg" });
await p.tap("#finish");
await p.waitForSelector("#action");
await p.screenshot({ path: "/tmp/xmas24.jpg" });
await p.tap("#action");
await p.getByText("Ambil surat").waitFor();
assert(await p.isHidden("#mail"));
await p.tap("#action");
await p.tap("#mail");
await p.waitForSelector("article:visible");
await browser.close();
