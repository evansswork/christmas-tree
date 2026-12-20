import { chromium } from "playwright";
const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
const p = await b.newPage({ viewport: { width: 650, height: 420 } });
p.on("pageerror", (e) => console.log(e.message));
p.setDefaultTimeout(12000);
await p.goto("http://localhost:5173");
async function shot(id) {
  await p.waitForTimeout(1600);
  await p.screenshot({ path: "/tmp/xmas" + id + ".jpg" });
}
await p.click("#start");
for (let i = 6; i < 11; i++) await shot(i);
await p.click("#finish", { timeout: 45000 });
await p.locator("#mail").waitFor({ timeout: 45000 });
await p.click("#mail");
await p.locator("article").waitFor();
console.log("Journey completed");
await b.close();
