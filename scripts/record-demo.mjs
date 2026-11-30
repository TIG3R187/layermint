import { chromium } from "@playwright/test";
import { PNG } from "pngjs";
import gifenc from "gifenc";
import fs from "node:fs/promises";
import path from "node:path";
import { startPreview } from "./serve.mjs";

const root = path.resolve(import.meta.dirname, "..");
const { GIFEncoder, quantize, applyPalette } = gifenc;
const media = path.join(root, "docs", "media");
await fs.mkdir(media, { recursive: true });
const server = await startPreview(4174);
let browser;
try {
  let ready = false;
  for (let i = 0; i < 60; i++) {
    try {
      ready = (await fetch("http://127.0.0.1:4174")).ok;
    } catch {}
    if (ready) break;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  if (!ready) throw new Error("Build the app first with npm run build.");
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1100 },
    deviceScaleFactor: 1,
    reducedMotion: "reduce",
  });
  await page.goto("http://127.0.0.1:4174/#studio");
  await page
    .frameLocator('iframe[title="Working preview"]')
    .locator("h1")
    .waitFor();
  await page.screenshot({
    path: path.join(media, "workbench.png"),
    fullPage: true,
  });
  await page.goto("http://127.0.0.1:4174/#home");
  await page.screenshot({
    path: path.join(media, "landing.png"),
    fullPage: true,
  });
  await page.goto("http://127.0.0.1:4174/#studio");
  await page.setViewportSize({ width: 1100, height: 980 });
  const gif = GIFEncoder();
  async function capture(delay = 1600) {
    await page.waitForTimeout(200);
    const png = PNG.sync.read(await page.screenshot());
    const palette = quantize(png.data, 128);
    gif.writeFrame(applyPalette(png.data, palette), png.width, png.height, {
      palette,
      delay,
      repeat: 0,
    });
  }
  await capture();
  await page.getByRole("button", { name: /Give it an editorial feel/ }).click();
  await capture(2200);
  await page.getByRole("button", { name: "Keep change", exact: true }).click();
  await page.getByRole("button", { name: "Compare", exact: true }).click();
  await capture(2200);
  await page.getByRole("button", { name: "Compare", exact: true }).click();
  await page.getByRole("tab", { name: "Readability", exact: true }).click();
  await page.getByRole("button", { name: /Comfortable reading/ }).click();
  await capture(2200);
  await page.getByRole("button", { name: "Keep change", exact: true }).click();
  await page.getByRole("tab", { name: "Learn CSS", exact: true }).click();
  await page.getByRole("button", { name: /Explore fluid typography/ }).click();
  await capture(2200);
  await page.getByRole("button", { name: "Mobile", exact: true }).click();
  await capture(2200);
  await page
    .getByRole("button", { name: "Discard preview", exact: true })
    .click();
  await page.getByRole("button", { name: "Desktop", exact: true }).click();
  await page
    .getByRole("button", { name: "Export project", exact: true })
    .click();
  await capture(2200);
  gif.finish();
  await fs.writeFile(path.join(media, "walkthrough.gif"), gif.bytes());
  console.log(
    "Recorded docs/media/workbench.png, landing.png, and walkthrough.gif from the real app.",
  );
} finally {
  await browser?.close();
  server.closeAllConnections();
  server.close();
}
