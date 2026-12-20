import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  args: ["--enable-unsafe-swiftshader"],
});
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
await p.goto("http://localhost:5173");
await p.tap("#start");
await p.waitForTimeout(1600);
assert(await p.isHidden("#door"));
await hold("w");
await p.waitForSelector("#door");
await release();
await p.screenshot({ path: "/tmp/xmas22.jpg" });
await p.tap("#door");
await hold("w");
await p.waitForSelector("#finish", { timeout: 60000 });
await release();
await p.screenshot({ path: "/tmp/xmas23.jpg" });
await p.tap("#finish");
await p.waitForSelector("#action");
await p.screenshot({ path: "/tmp/xmas24.jpg" });
await p.tap("#action");
await p.getByText("Ambil surat").waitFor();
assert(await p.isHidden("#mail"));
await p.tap("#action");
await p.tap("#mail");
await p.waitForSelector("article");
await browser.close();
