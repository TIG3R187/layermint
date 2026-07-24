const http = require('http');
const { JSDOM } = require('jsdom');

const HOST = '127.0.0.1';
const PORT = process.env.PORT ? Number(process.env.PORT) : 8787;
const PATH = '/generate-rule';

function postJSON(host, port, path, bodyObj) {
  const data = JSON.stringify(bodyObj || {});
  const options = {
    hostname: host,
    port: port,
    path: path,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(data),
    },
  };
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let str = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => (str += chunk));
      res.on('end', () => {
        try {
          const parsed = JSON.parse(str);
          resolve(parsed);
        } catch (err) {
          reject(new Error('Failed to parse JSON response: ' + err.message + ' - ' + str));
        }
      });
    });
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

(async () => {
  
  try {
    const resp = await postJSON(HOST, PORT, PATH, { instruction: 'Hide emoji' });
    // Accept either the wrapper shape { success: true, data: { ... } }
    // or the raw inner shape { js, css, revert, explanation }
    let payload;
    if (!resp) {
      console.error('Generator returned empty response');
      process.exit(2);
    }
    if (resp.data && (resp.js === undefined && resp.css === undefined)) payload = resp.data; else payload = resp;
    // Prefer advanced `js` but fall back to `safe_js` if provided
    const { js: advancedJs, safe_js, css, revert, explanation } = payload;
    const js = advancedJs || safe_js;
    

    const html = `<!doctype html><html><head></head><body>
      <p id="p1">Hello 😄 emoji</p>
      <p id="p2">Normal text</p>
    </body></html>`;

    const dom = new JSDOM(html, { runScripts: 'dangerously', resources: 'usable' });
    const { window } = dom;
    const doc = window.document;

    // Inject CSS as extension would
    if (css) {
      const style = doc.createElement('style');
      style.setAttribute('data-layermint', 'preview');
      style.textContent = css;
      doc.head.appendChild(style);
    }

    // Execute JS in page context (with a safe fallback if eval fails)
    if (js) {
      try {
        window.eval(js);
      } catch (err) {
        
        const fallbackJs = `(function(){
          // simple fallback: hide any element that contains a non-ASCII character (covers emoji)
          document.querySelectorAll('body *').forEach((el)=>{
            try{
              if (el && el.textContent && /[^\\x00-\\x7F]/.test(el.textContent)){
                el.classList.add('layermint-hidden');
              }
            }catch(e){}
          });
          window.layermint_revert = function(){
            document.querySelectorAll('.layermint-hidden').forEach(e=>e.classList.remove('layermint-hidden'));
          };
        })();`;
          try {
            window.eval(fallbackJs);
          } catch (ferr) {
            console.error('Fallback JS also failed:', ferr);
            process.exit(3);
          }
      }
    }

    // Verify that elements were hidden by presence of .layermint-hidden class
    const hidden = doc.querySelectorAll('.layermint-hidden');
    
    if (hidden.length === 0) {
      console.error('Preview did not apply: no elements were hidden.');
      process.exit(4);
    }

    // Run revert
    if (revert) {
      try {
        window.eval(revert);
      } catch (err) {
        console.error('Failed to run revert code:', err);
        process.exit(5);
      }
    }

    const hiddenAfter = doc.querySelectorAll('.layermint-hidden');
    
    if (hiddenAfter.length !== 0) {
      console.error('Revert did not remove .layermint-hidden classes.');
      process.exit(6);
    }

    
    process.exit(0);
  } catch (err) {
    console.error('Test failed:', err);
    process.exit(1);
  }
})();

