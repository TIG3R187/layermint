const fs = require('fs');
const http = require('http');
const path = require('path');

function loadPuppeteer() {
  try {
    return require('puppeteer');
  } catch (_error) {
    return require(path.resolve(__dirname, 'layermint-extension/node_modules/puppeteer'));
  }
}

const puppeteer = loadPuppeteer();

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function resolveExtensionPath() {
  const candidates = [
    path.resolve(__dirname, '.output/chrome-mv3'),
    path.resolve(__dirname, 'dev/.output/chrome-mv3-dev'),
  ];

  return candidates.find((candidate) => fs.existsSync(candidate));
}

(async () => {
  try {
    const extensionPath = resolveExtensionPath();
    if (!extensionPath) {
      console.error('Extension build not found in production or dev output directories.');
      process.exit(1);
    }

    const artifactsDir = path.resolve(__dirname, '../artifacts');
    fs.mkdirSync(artifactsDir, { recursive: true });

    const testPort = 9888;
    const html = `<!doctype html><html><head></head><body>
      <p id="p1">Hello 😄 emoji</p>
      <p id="p2">Normal text</p>
    </body></html>`;

    const server = http.createServer((_req, res) => {
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(html);
    });

    await new Promise((resolve, reject) => {
      server.listen(testPort, '127.0.0.1', (error) => (error ? reject(error) : resolve()));
    });

    const browser = await puppeteer.launch({
      headless: false,
      args: [
        `--disable-extensions-except=${extensionPath}`,
        `--load-extension=${extensionPath}`,
        '--no-sandbox',
        '--disable-setuid-sandbox',
      ],
      defaultViewport: { width: 1440, height: 960 },
    });

    const page = await browser.newPage();
    await page.goto(`http://127.0.0.1:${testPort}/?__layermint_test__=1`, { waitUntil: 'domcontentloaded' });
    await wait(1000);

    await page.bringToFront();
    await page.keyboard.down('Control');
    await page.keyboard.press('k');
    await page.keyboard.up('Control');

    await page.waitForSelector('#layermint-root textarea', { visible: true, timeout: 10000 });
    await page.type('#layermint-root textarea', 'Hide emoji reactions');
    await page.evaluate(() => {
      const previewButton = Array.from(document.querySelectorAll('button')).find((button) => button.textContent === 'Preview');
      if (previewButton instanceof HTMLElement) {
        previewButton.click();
      }
    });

    try {
      await page.waitForFunction(() => {
        const target = document.getElementById('p1');
        return Boolean(target) && window.getComputedStyle(target).display === 'none';
      }, { timeout: 10000 });
    } catch (error) {
      const diagnostics = await page.evaluate(() => ({
        errors: Array.from(document.querySelectorAll('.layermint-error')).map((node) => node.textContent),
        success: Array.from(document.querySelectorAll('.layermint-success')).map((node) => node.textContent),
        buttonLabels: Array.from(document.querySelectorAll('button')).map((button) => button.textContent),
        previewStyles: document.querySelectorAll('[data-layermint-preview]').length,
        targetDisplay: document.getElementById('p1') ? window.getComputedStyle(document.getElementById('p1')).display : null,
      }));
      console.error('Preview diagnostics:', diagnostics);
      throw error;
    }
    await page.screenshot({ path: path.join(artifactsDir, 'layermint-extension-preview.png'), fullPage: true });

    await page.evaluate(() => {
      const undoButton = Array.from(document.querySelectorAll('button')).find((button) => button.textContent === 'Undo Preview');
      if (undoButton instanceof HTMLElement) {
        undoButton.click();
      }
    });

    await page.waitForFunction(() => {
      const target = document.getElementById('p1');
      return Boolean(target) && window.getComputedStyle(target).display !== 'none';
    }, { timeout: 10000 });

    await browser.close();
    server.close();
    process.exit(0);
  } catch (error) {
    console.error('E2E test failed:', error);
    process.exit(1);
  }
})();

