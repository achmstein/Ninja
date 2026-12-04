// Folds the offers mock-up into one HTML file: the app in a phone-sized frame.
// Run from src/client_web: MOCK=promo npx vite build -c .mock/vite.config.ts && node .mock/dock-build.mjs <out.html>
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const css = readFileSync(path.join(here, 'dist/app.css'), 'utf8')
const js = readFileSync(path.join(here, 'dist/app.js'), 'utf8')
const fonts = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Cairo:wght@400;500;600;700&display=swap'
const app = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="${fonts}"><style>${css}</style></head><body><div id="root"></div><script>${js.replaceAll('</script', '<\/script')}</script></body></html>`
const packed = Buffer.from(app, 'utf8').toString('base64')
const page = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Zinger: offers redone</title>
<style>body{margin:0;min-height:100vh;background:#e2e8f0;font:14px/1.5 "Segoe UI",system-ui,sans-serif;display:flex;flex-direction:column;align-items:center}
.about{align-self:stretch;background:#fffbeb;border-bottom:1px solid #fde68a;padding:8px 16px;color:#92400e}
iframe{width:390px;height:844px;margin:24px 0;border:10px solid #0f172a;border-radius:44px;background:#fff;box-shadow:0 30px 60px rgba(15,23,42,.25)}</style></head>
<body><div class="about"><b>Mock-up, built from the customer app's own code, as Zinger's four real offers.</b> Swipe or tap the picture; close it and open it again from the header. Header button: <button data-h="live">Live icon</button> <button data-h="gift">Gift + count</button> <button data-h="pill">Pill</button></div>
<iframe id="phone" title="The app"></iframe>
<script>const b=Uint8Array.from(atob("${packed}"),c=>c.charCodeAt(0));const u=URL.createObjectURL(new Blob([b],{type:'text/html;charset=utf-8'}));const f=document.getElementById('phone');const show=h=>{f.src='about:blank';setTimeout(()=>f.src=u+'#header='+h,30)};document.querySelectorAll('[data-h]').forEach(x=>x.onclick=()=>show(x.dataset.h));show('live');</script></body></html>`
writeFileSync(process.argv[2], page)
console.log('written', process.argv[2], Math.round(page.length / 1024) + ' KB')
