// Render the entry's screenshots: serve game/ on a local port, open each ?shot= scene in
// headless Chrome with a 1280x720 viewport, let the page encode its canvas as a JPEG (the
// headless page capture drops the canvas layer, so the page exports it itself), and write the
// bytes to screenshots/*.jpg. This is a development helper beside main.ts, not part of the game.
//
// Usage: node tooling/make-shots.mjs [chromePath]
// The window size 1302x818 gives an inner viewport of exactly 1280x720 on Windows.

import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const chrome = process.argv[2] ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const out = join(root, 'screenshots');
mkdirSync(out, { recursive: true });

const SHOTS = [
  { name: '1-title.jpg', query: '?shot=title' },
  { name: '2-battle.jpg', query: '?shot=battle' },
  { name: '3-boss.jpg', query: '?shot=boss' },
  { name: '4-victory.jpg', query: '?shot=victory' },
];

// The capture page is index.html plus a script that waits for the shot, then encodes the canvas
// as a JPEG under 256 KiB and leaves it in the body's data-jpeg attribute for --dump-dom. The
// preview entry stages the shot instead of starting the interactive game.
const index = readFileSync(join(root, 'game', 'index.html'), 'utf8');
const capture = index
  .replace('./src/main.js', './src/preview.js')
  .replace(
    '</body>',
    `<script>
  const LIMITS = [0.92, 0.85, 0.75, 0.65, 0.55];
  let tries = 40;
  function tryExport() {
    if (!window.__shotReady && tries-- > 0) { setTimeout(tryExport, 50); return; }
    if (!window.__shotReady) { document.body.setAttribute('data-error', 'the shot never became ready'); return; }
    const canvas = document.getElementById('game');
    for (const quality of LIMITS) {
      const url = canvas.toDataURL('image/jpeg', quality);
      if (url.length * 0.75 <= 262144) { document.body.setAttribute('data-jpeg', url); return; }
    }
    document.body.setAttribute('data-error', 'over 256 KiB at the lowest quality');
  }
  window.addEventListener('load', tryExport);
</script>
</body>`,
  );

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json' };
const server = createServer((request, response) => {
  const url = new URL(request.url, 'http://localhost');
  if (url.pathname === '/__capture.html') {
    response.writeHead(200, { 'content-type': 'text/html' });
    response.end(capture);
    return;
  }
  const file = join(root, 'game', url.pathname === '/' ? 'index.html' : url.pathname);
  if (!file.startsWith(join(root, 'game')) || !existsSync(file) || statSync(file).isDirectory()) {
    response.writeHead(404).end('not found');
    return;
  }
  response.writeHead(200, { 'content-type': MIME[extname(file)] ?? 'application/octet-stream' });
  response.end(readFileSync(file));
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const port = server.address().port;

/** Run Chrome and collect its stdout, without blocking the server in this process. */
function runChrome(args) {
  return new Promise((resolve, reject) => {
    const child = spawn(chrome, args, { stdio: ['ignore', 'pipe', 'ignore'] });
    let stdout = '';
    child.stdout.on('data', (chunk) => { stdout += chunk; });
    const timer = setTimeout(() => { child.kill(); reject(new Error('chrome timed out')); }, 60_000);
    child.on('close', () => { clearTimeout(timer); resolve(stdout); });
    child.on('error', (error) => { clearTimeout(timer); reject(error); });
  });
}

for (const shot of SHOTS) {
  const dom = await runChrome(
    ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-sandbox', '--window-size=1302,818', '--virtual-time-budget=5000', '--dump-dom', `http://127.0.0.1:${port}/__capture.html${shot.query}`],
  );
  const match = dom.match(/data-jpeg="data:image\/jpeg;base64,([^"]+)"/);
  if (!match) {
    const error = dom.match(/data-error="([^"]+)"/);
    console.error(`${shot.name}: ${error ? error[1] : 'no JPEG in the page'}`);
    continue;
  }
  const jpeg = Buffer.from(match[1], 'base64');
  writeFileSync(join(out, shot.name), jpeg);
  console.log(`${shot.name}: ${jpeg.length} bytes`);
}
server.close();
