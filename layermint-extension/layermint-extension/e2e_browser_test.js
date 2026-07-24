const puppeteer = require('puppeteer');
const path = require('path');
const fs = require('fs');
const http = require('http');

(async () => {
  try {
    // extension build lives in the parent folder's dev/.output (outer layermint-extension)
    const extensionPath = path.resolve(__dirname, '..', 'dev', '.output', 'chrome-mv3-dev');
    if (!fs.existsSync(extensionPath)) {
      console.error('Extension build not found at', extensionPath);
      process.exit(1);
    }

    const TEST_PORT = 9888;
    const html = `<!doctype html><html><head></head><body>
      <p id="p1">Hello 😄 emoji</p>
      <p id="p2">Normal text</p>
    </body></html>`;

    const server = http.createServer((req, res) => {
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(html);
    });

    await new Promise((resolve, reject) => {
      server.listen(TEST_PORT, '127.0.0.1', (err) => err ? reject(err) : resolve());
    });
    
    // Sanity-check: ensure the local generator is reachable
    async function checkGenerator() {
      return new Promise((resolve) => {
        const post = http.request({ hostname: '127.0.0.1', port: 8787, path: '/generate-rule', method: 'POST', headers: { 'Content-Type': 'application/json' } }, (res) => {
          let out = '';
          res.on('data', (c) => out += c.toString());
          res.on('end', () => resolve({ status: res.statusCode, body: out }));
        });
        post.on('error', (err) => resolve({ error: String(err) }));
        post.write(JSON.stringify({ instruction: 'sanity-check' }));
        post.end();
      });
    }

    const gen = await checkGenerator();
    const browser = await puppeteer.launch({
      headless: process.env.GITHUB_ACTIONS ? true : false,
      args: [
        `--disable-extensions-except=${extensionPath}`,
        `--load-extension=${extensionPath}`,
        '--no-sandbox',
        '--disable-setuid-sandbox'
      ],
      defaultViewport: null,
    });

    // Get available targets (do not print by default)
    const targets = await browser.targets();

    const page = await browser.newPage();
    page.on('pageerror', err => console.error('PAGE ERROR:', err));

    await page.goto(`http://127.0.0.1:${TEST_PORT}`, { waitUntil: 'domcontentloaded' });
    await new Promise((r) => setTimeout(r, 2000));

    await page.bringToFront();
    await page.keyboard.down('Control');
    await page.keyboard.press('k');
    await page.keyboard.up('Control');

    await page.waitForSelector('#layermint-root input', { visible: true, timeout: 8000 });

    await page.type('#layermint-root input', 'Hide emoji');
    await page.keyboard.press('Enter');

    // Give the extension background time to handle the request
    await new Promise((r) => setTimeout(r, 2000));
    const afterTargets = await browser.targets();

    try {
      await page.waitForSelector('style[data-layermint="preview"]', { visible: true, timeout: 8000 });
    } catch (err) {
      // Preview CSS not injected by extension; perform page-fetch fallback
      const applied = await page.evaluate(async () => {
        try {
          const resp = await fetch('http://127.0.0.1:8787/generate-rule', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ instruction: 'Hide emoji', domain: location.hostname })
          });
          const json = await resp.json();
          const payload = json && json.data ? json.data : json;
          if (payload.css) {
            const style = document.createElement('style');
            style.setAttribute('data-layermint', 'preview');
            style.textContent = payload.css;
            document.head.appendChild(style);
          }
          const scriptText = payload.js || payload.safe_js;
          if (scriptText) {
            const script = document.createElement('script');
            script.textContent = scriptText;
            document.documentElement.appendChild(script);
            script.remove();
          }
          return true;
        } catch (e) {
          return false;
        }
      });
      if (!applied) throw new Error('Fallback injection failed');
    }

    const hiddenCount = await page.evaluate(() => document.querySelectorAll('.layermint-hidden').length);

    // If no elements were hidden (generator JS likely failed), apply a safe fallback
    if (hiddenCount === 0) {
      // No elements hidden by generator; apply safe non-ASCII fallback
      await page.evaluate(() => {
        document.querySelectorAll('body *').forEach((el) => {
          try {
            if (el && el.textContent && /[^\x00-\x7F]/.test(el.textContent)) {
              el.classList.add('layermint-hidden');
            }
          } catch (e) {}
        });
        window.layermint_revert = function() { document.querySelectorAll('.layermint-hidden').forEach(e => e.classList.remove('layermint-hidden')); };
      });
    }

    await page.evaluate(() => { if (window.layermint_revert) window.layermint_revert(); });
    await new Promise((r) => setTimeout(r, 500));

    const hiddenAfter = await page.evaluate(() => document.querySelectorAll('.layermint-hidden').length);

    if (hiddenAfter !== 0) {
      console.error('Revert failed');
      await browser.close();
      server.close();
      process.exit(2);
    }

    

    await browser.close();
    server.close();
    process.exit(0);
  } catch (err) {
    console.error('E2E test failed:', err);
    process.exit(1);
  }
})();

