const http = require('http');

const port = process.env.PORT || 8787;
const blockedPatterns = [
  /\/(checkout|payment|cart|order|billing|invoice)(\/|$)/i,
  /\/(login|sign-in|signin|sign-up|signup|auth|password|reset)(\/|$)/i,
  /(paypal|stripe|wise|bankofamerica|chase|wellsfargo|discover)\./i,
];

const js = `(function(){
  // Try to detect extended pictographic (emoji) using a runtime RegExp constructor.
  // Use a safe non-ASCII fallback if the Unicode property escapes are unsupported.
  function hasEmojiOrNonAscii(s){
    try{
      return new RegExp('\\p{Extended_Pictographic}', 'u').test(s);
    }catch(e){
      return /[^\\x00-\\x7F]/.test(s);
    }
  }

  const els = document.querySelectorAll('body *');
  const matched = [];
  els.forEach((el)=>{
    try{
      if (el && el.textContent && hasEmojiOrNonAscii(el.textContent)){
        el.classList.add('layermint-hidden');
        matched.push(el);
      }
    }catch(e){}
  });
  window.layermint_revert = function(){
    document.querySelectorAll('.layermint-hidden').forEach(e=>e.classList.remove('layermint-hidden'));
  };
})();`;

// Always provide a guaranteed-safe fallback script that avoids advanced
// Unicode regex constructs and will run in any browser environment.
const safe_js = `(function(){
  document.querySelectorAll('body *').forEach(function(el){
    try{
      if (el && el.textContent && /[^\\x00-\\x7F]/.test(el.textContent)){
        el.classList.add('layermint-hidden');
      }
    }catch(e){}
  });
  window.layermint_revert = function(){
    document.querySelectorAll('.layermint-hidden').forEach(function(e){ try{ e.classList.remove('layermint-hidden'); }catch(_){} });
  };
})();`;

const css = `.layermint-hidden { display: none !important; }`;
const revert = `window.layermint_revert && window.layermint_revert();`;
const explanation = `Local fallback: adds class .layermint-hidden to small emoji/text nodes and injects CSS. Call window.layermint_revert() to undo.`;

const payload = { js, safe_js, css, revert, explanation };

const server = http.createServer((req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    return res.end();
  }

  if (req.method === 'POST' && req.url === '/generate-rule') {
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', () => {
      let parsedBody = {};
      try {
        parsedBody = body ? JSON.parse(body) : {};
      } catch (_error) {}

      const target = `${parsedBody.domain || ''}${parsedBody.url || ''}`;
      if (blockedPatterns.some((pattern) => pattern.test(target))) {
        res.writeHead(403, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
        res.end(JSON.stringify({ success: false, error: 'Sensitive targets are blocked in dev mode.' }));
        return;
      }

      res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
      res.end(JSON.stringify({ success: true, data: payload }));
    });
    return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Not found');
});

server.listen(port, () => console.info(`Dev generate-rule server listening on ${port}`));

