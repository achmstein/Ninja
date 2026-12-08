// Folds the built delivery-order mock-up into one HTML file, with a strip above it to pick the pin and the step.
// Run from src/pos_web:
//   MOCK=delivery-order npx vite build -c .mock/vite.config.ts && node .mock/delivery-order-build.mjs <out.html>
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const css = readFileSync(path.join(here, 'dist/app.css'), 'utf8')
const js = readFileSync(path.join(here, 'dist/app.js'), 'utf8')
const fonts = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Alexandria:wght@400;500;600;700&display=swap'
const app = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="${fonts}"><style>${css}</style></head><body><div id="root"></div><script>${js.replaceAll('</script', '<\\/script')}</script></body></html>`
const packed = Buffer.from(app, 'utf8').toString('base64')

const page = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Till: the delivery order pop-up, redrawn</title>
<style>
  body { margin: 0; min-height: 100vh; background: #e2e8f0; font: 14px/1.5 "Segoe UI", system-ui, sans-serif; display: flex; flex-direction: column; align-items: center; }
  .about { align-self: stretch; background: #fffbeb; border-bottom: 1px solid #fde68a; padding: 8px 16px; display: flex; flex-wrap: wrap; gap: 8px 16px; align-items: center; }
  .about span { color: #92400e; }
  .switch { display: inline-grid; grid-auto-flow: column; gap: 4px; background: #fef3c7; border-radius: 10px; padding: 3px; }
  .switch button { font: inherit; border: 0; background: transparent; padding: 5px 14px; border-radius: 7px; cursor: pointer; color: #92400e; white-space: nowrap; }
  .switch button[aria-pressed="true"] { background: #fff; color: #0f172a; font-weight: 600; box-shadow: 0 1px 2px rgba(15,23,42,.12); }
  iframe { margin: 24px 0; border: 10px solid #0f172a; background: #fff; box-shadow: 0 30px 60px rgba(15,23,42,.25); }
  iframe.tablet { width: 1180px; height: 760px; max-width: calc(100vw - 48px); border-radius: 28px; }
  iframe.phone { width: 390px; height: 800px; border-radius: 44px; }
</style>
</head>
<body>
<div class="about">
  <b>Mock-up, built from the web till's own code</b>
  <div class="switch" id="pin"><button data-v="exact" aria-pressed="true">Customer's pin</button><button data-v="approx" aria-pressed="false">Approximate pin</button><button data-v="none" aria-pressed="false">No pin</button></div>
  <div class="switch" id="step"><button data-v="waiting" aria-pressed="true">Waiting for a rider</button><button data-v="given" aria-pressed="false">With a rider</button><button data-v="cash" aria-pressed="false">Cash due</button></div>
  <div class="switch" id="size"><button data-v="tablet" aria-pressed="true">Tablet</button><button data-v="phone" aria-pressed="false">Phone</button></div>
  <span>The buttons inside work: give it to a rider, say it left, say it arrived.</span>
</div>
<iframe id="till" class="tablet" title="The till"></iframe>
<script>
  const bytes = Uint8Array.from(atob("${packed}"), (c) => c.charCodeAt(0));
  const state = { pin: 'exact', step: 'waiting', size: 'tablet' };
  function show() {
    const frame = document.getElementById('till');
    frame.className = state.size;
    frame.src = URL.createObjectURL(new Blob([bytes], { type: 'text/html;charset=utf-8' })) + '#pin=' + state.pin + '&step=' + state.step;
  }
  for (const id of ['pin', 'step', 'size']) document.getElementById(id).onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    for (const x of document.getElementById(id).children) x.setAttribute('aria-pressed', x === b);
    state[id] = b.dataset.v; show();
  };
  show();
</script>
</body>
</html>
`
writeFileSync(process.argv[2], page)
console.log('written', process.argv[2], Math.round(page.length / 1024) + ' KB')
