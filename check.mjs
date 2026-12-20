import { chromium } from "playwright";
const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
const p = await b.newPage({ viewport: { width: 900, height: 560 } });
p.on("pageerror", (e) => console.log(e.message));
p.setDefaultTimeout(45000);
await p.goto("http://localhost:5173");
async function shot(id) {
  await p.waitForTimeout(1600);
  await p.screenshot({ path: "/tmp/xmas" + id + ".jpg" });
}
await shot(1);
for (const id of ["start", "skip", "finish", "mail", "close"])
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
await b.close();
