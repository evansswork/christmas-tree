import letter from "../src/content/letter.js";
import { launch, url } from "./pilot.mjs";
import assert from "node:assert/strict";
const b = await launch();
const p = await b.newPage({
  viewport: { width: 800, height: 500 },
  reducedMotion: "reduce",
});
p.on("pageerror", (e) => console.error(e));
await p.goto(url);
await p.click("#start");
await p.click("#skip");
async function snap(i) {
  await p.waitForTimeout(1200);
  await p.screenshot({ path: "/tmp/xmas" + i + ".jpg" });
}
await snap(12);
await p.click("#left");
await p.keyboard.press("ArrowRight");
await p.waitForTimeout(500);
// Keepsakes are hung first, and undo hands them back.
await p.mouse.click(400, 210);
assert.match(await p.innerText("#hint"), /1 hiasan\. 2 kenangan/);
await p.click("#undo");
assert.match(await p.innerText("#hint"), /^3 kenangan/);
for (const name of ["Bintang emas", "Salju", "Tongkat permen"]) {
  await p.click('[aria-label="' + name + '"]');
  await p.mouse.click(400, 210);
  assert.match(await p.innerText("#hint"), /1 hiasan/);
  await p.click("#undo");
}
await p.click('[aria-label="Emas"]');
await p.mouse.click(400, 210);
await snap(13);
assert.match(await p.innerText("#hint"), /1 hiasan/);
await p.click("#undo");
await p.setViewportSize({ width: 390, height: 780 });
await snap(14);
await p.mouse.click(195, 320);
assert.match(await p.innerText("#hint"), /1 hiasan/);
await p.click("#finish");
await p.click("#action");
await p.getByText("Ambil surat").waitFor();
await snap(21);
await p.click("#action");
await p.click("#mail");
await p.click("#close");
await p.getByText(letter.last).waitFor({ timeout: 5000 });
await p.click("#keep");
assert.deepEqual(await p.locator("#card li").allInnerTexts(), letter.lights);
await p.keyboard.press("Escape");
assert(await p.isHidden("#veil"));
await b.close();
