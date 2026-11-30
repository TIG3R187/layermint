import { test, expect } from "@playwright/test";
import fs from "node:fs/promises";
import { unzipSync, strFromU8 } from "fflate";

test("demo changes, responsive comparison, undo, redo, and reload preserve real page styling", async ({
  page,
}) => {
  await page.goto("/#studio");
  const frame = page.frameLocator('iframe[title="Working preview"]');
  await expect(frame.locator("h1")).toHaveCSS(
    "font-family",
    "Arial, sans-serif",
  );
  await page.getByRole("button", { name: /Give it an editorial feel/ }).click();
  await expect(frame.locator("h1")).toHaveCSS("font-family", "Georgia, serif");
  await expect(
    page.getByText("BUILT-IN DEMO RECIPE", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Compare", exact: true }).click();
  await expect(page.locator('iframe[title="Original page"]')).toBeVisible();
  await page.getByRole("button", { name: "Mobile", exact: true }).click();
  await expect(page.locator('iframe[title="Working preview"]')).toHaveCSS(
    "width",
    "390px",
  );
  await page.getByRole("button", { name: "Keep change", exact: true }).click();
  await page.getByRole("button", { name: "Undo saved change" }).click();
  await expect(frame.locator("h1")).toHaveCSS(
    "font-family",
    "Arial, sans-serif",
  );
  await page.getByRole("button", { name: "Redo saved change" }).click();
  await expect(frame.locator("h1")).toHaveCSS("font-family", "Georgia, serif");
  await page.reload();
  await expect(frame.locator("h1")).toHaveCSS("font-family", "Georgia, serif");
  await page.getByRole("tab", { name: "Readability", exact: true }).click();
  await page.getByRole("button", { name: /Comfortable reading/ }).click();
  await expect(frame.locator(".sample-intro")).toHaveCSS("font-size", "17px");
  await page
    .getByRole("button", { name: "Discard preview", exact: true })
    .click();
  await expect(frame.locator(".sample-intro")).toHaveCSS("font-size", "13px");
});

test("import removes active content, selection is genuine, custom CSS and ZIP exports work", async ({
  page,
}) => {
  await page.goto("/#studio");
  await page.getByRole("button", { name: "Import a page" }).click();
  await page.getByLabel("PROJECT NAME", { exact: true }).fill("Boundary test");
  await page
    .getByLabel("HTML", { exact: true })
    .fill(
      '<main><h1 onclick="parent.pwned=true">My own page</h1><p>A quiet paragraph</p><script>parent.pwned=true</script><img src="https://evil.test/pixel"><input value="private"></main>',
    );
  await page
    .getByLabel("CSS · OPTIONAL", { exact: true })
    .fill("body{padding:30px;font-family:Arial}h1{color:#123456}");
  await page.getByRole("button", { name: "Import page", exact: true }).click();
  const frame = page.frameLocator('iframe[title="Working preview"]');
  await expect(frame.locator("h1")).toHaveText("My own page");
  await expect(frame.locator("img,input")).toHaveCount(0);
  expect(await page.evaluate(() => "pwned" in window)).toBe(false);
  expect(
    await frame.locator("body").evaluate(() => {
      try {
        void window.parent.document.body;
        return false;
      } catch {
        return true;
      }
    }),
  ).toBe(true);
  await expect(page.locator('iframe[title="Working preview"]')).toHaveAttribute(
    "sandbox",
    "allow-scripts",
  );
  await page.evaluate(() =>
    window.postMessage(
      { type: "layermint:select", token: "spoof", id: "node-1" },
      "*",
    ),
  );
  await expect(
    page.getByText("A little more specific?", { exact: true }),
  ).toBeVisible();
  await frame.locator("h1").click();
  await expect(
    page.getByText("Selected element", { exact: true }),
  ).toBeVisible();
  await page.getByRole("tab", { name: "Learn CSS", exact: true }).click();
  await page
    .getByLabel("YOUR CSS LAYER", { exact: true })
    .fill("h1{color:#143ce6}");
  await page.getByRole("button", { name: "Preview CSS", exact: true }).click();
  await expect(frame.locator("h1")).toHaveCSS("color", "rgb(20, 60, 230)");
  await page.getByRole("button", { name: "Keep change", exact: true }).click();
  await page
    .getByRole("button", { name: "Export project", exact: true })
    .click();
  const waiting = page.waitForEvent("download");
  await page.getByRole("button", { name: /HTML \+ CSS bundle/ }).click();
  const download = await waiting;
  const archive = unzipSync(
    new Uint8Array(await fs.readFile((await download.path())!)),
  );
  expect(Object.keys(archive)).toEqual(
    expect.arrayContaining([
      "index.html",
      "styles.css",
      "project.layermint.json",
    ]),
  );
  expect(strFromU8(archive["styles.css"])).toContain("h1{color:#143ce6}");
  expect(strFromU8(archive["index.html"])).not.toContain("<script");
  const backup = strFromU8(archive["project.layermint.json"]);
  await page
    .locator('input[type="file"]')
    .setInputFiles({
      name: "restored.layermint.json",
      mimeType: "application/json",
      buffer: Buffer.from(backup),
    });
  await expect(page.getByLabel("Project name", { exact: true })).toHaveValue(
    "Boundary test",
  );
  await expect(frame.locator("h1")).toHaveCSS("color", "rgb(20, 60, 230)");
  await page.route("**/export-check/index.html", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: strFromU8(archive["index.html"]),
    }),
  );
  await page.route("**/export-check/styles.css", (route) =>
    route.fulfill({
      contentType: "text/css",
      body: strFromU8(archive["styles.css"]),
    }),
  );
  await page.goto("/export-check/index.html");
  await expect(page.locator("h1")).toHaveCSS("color", "rgb(20, 60, 230)");
});

test("selected AI context is bounded and redacted, unsafe AI CSS is rejected, and no API key is sent", async ({
  page,
}) => {
  await page.route("http://127.0.0.1:8787/health", (route) =>
    route.fulfill({
      json: { service: "layermint-generator", configured: true },
      headers: { "access-control-allow-origin": "*" },
    }),
  );
  let payload: Record<string, any> | undefined;
  await page.route("http://127.0.0.1:8787/generate", async (route) => {
    payload = route.request().postDataJSON();
    await route.fulfill({
      json: {
        success: true,
        css: "p{background:url(https://evil.test)}",
        explanation: "Unsafe output",
      },
      headers: { "access-control-allow-origin": "*" },
    });
  });
  await page.goto("/#studio");
  await page.getByRole("button", { name: "Import a page" }).click();
  await page
    .getByLabel("HTML", { exact: true })
    .fill(
      "<main><h1>Do not share this heading</h1><p>Contact hello@example.com for details</p></main>",
    );
  await page.getByRole("button", { name: "Import page", exact: true }).click();
  await page
    .frameLocator('iframe[title="Working preview"]')
    .locator("p")
    .click();
  await page.getByRole("button", { name: /Demo mode/ }).click();
  await page
    .getByRole("button", { name: "Connect local server", exact: true })
    .click();
  await page.getByRole("checkbox", { name: /Allow this page/ }).check();
  await page
    .getByLabel("Describe a change")
    .fill("Make this paragraph easier to read");
  await page
    .getByRole("button", { name: "Preview change", exact: true })
    .click();
  await expect(page.getByRole("alert")).toContainText("External resources");
  expect(payload?.context.structure).toContain("[email removed]");
  expect(payload?.context.structure).not.toContain("Do not share this heading");
  expect(JSON.stringify(payload)).not.toContain("apiKey");
  expect(payload?.context.selector).toBe('[data-lm-id="node-2"]');
});

test("mobile navigation, dialog focus, and keyboard escape remain usable", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/#studio");
  await expect(
    page.getByRole("heading", { name: "A fresh perspective." }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await page.getByRole("button", { name: "Import a page" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("link", { name: "How it works", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Your first five minutes" }),
  ).toBeVisible();
});

test("relative assets and hash navigation work under the GitHub Pages project path", async ({
  page,
}) => {
  await page.route("**/layermint/**", async (route) => {
    const url = new URL(route.request().url());
    url.pathname = url.pathname.replace(/^\/layermint\//, "/");
    const response = await route.fetch({ url: url.href });
    await route.fulfill({ response });
  });
  await page.goto("/layermint/#studio");
  await expect(
    page.frameLocator('iframe[title="Working preview"]').locator("h1"),
  ).toBeVisible();
  await expect(page.locator(".brand img")).toHaveJSProperty("complete", true);
  await expect(page.locator(".brand img")).not.toHaveJSProperty("naturalWidth", 0);
  await page.getByRole("link", { name: "How it works", exact: true }).click();
  await expect(page).toHaveURL(/\/layermint\/#guide$/);
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Your first five minutes" }),
  ).toBeVisible();
});
