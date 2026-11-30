// Folds the built themes mock-up into one HTML file: the app in a phone-sized frame, with a strip above
// it to switch theme. Run from src/client_web: node .mock/themes/build.mjs <out.html>
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const css = readFileSync(path.join(here, 'dist/app.css'), 'utf8')
const js = readFileSync(path.join(here, 'dist/app.js'), 'utf8')
const fonts = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Cairo:wght@400;500;600;700;900&family=Tajawal:wght@400;500;700;800&family=Amiri:ital,wght@0,400;0,700;1,400&family=Lalezar&family=Playfair+Display:wght@900&display=swap'

const app = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="${fonts}"><style>${css}</style></head><body><div id="root"></div><script>${js.replaceAll('</script', '<\\/script')}</script></body></html>`
const packed = Buffer.from(app, 'utf8').toString('base64')

const themes = [
  ['classic', 'Classic', 'Clean and familiar, like the ordering apps: list rows, photo on the side, underlined tabs. Dock: a tab bar with the basket raised in its middle.'],
  ['noir', 'Noir', 'Dark and gold: serif names, photos in arches, thin gold rules. Dock: a slim floating capsule, the basket a gold diamond that opens into the total.'],
  ['pop', 'Pop', 'Bold and fun: thick black lines, hard shadows, loud colours, a big display font. Dock: a sticker toolbar and a tilted pink basket block that wiggles when you add.'],
  ['soft', 'Soft', 'Warm pastels and round shapes: a tinted panel per section, round photos. Dock: a dark pill of tabs and a round bubble that grows into the basket total.'],
  ['editorial', 'Editorial', 'A printed menu: masthead, numbered sections, big serif type, dotted price leaders. Dock: words over a double rule, the basket a black order slip standing on it.'],
]

const page = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Cove: theme ideas</title>
<style>
  body { margin: 0; min-height: 100vh; background: #e2e8f0; font: 14px/1.5 "Segoe UI", system-ui, sans-serif; display: flex; flex-direction: column; align-items: center; }
  .about { align-self: stretch; background: #fffbeb; border-bottom: 1px solid #fde68a; padding: 8px 16px; display: flex; flex-wrap: wrap; gap: 8px 16px; align-items: center; }
  .about span { color: #92400e; }
  .switch { display: inline-grid; grid-auto-flow: column; gap: 4px; background: #fef3c7; border-radius: 10px; padding: 3px; }
  .switch button { font: inherit; border: 0; background: transparent; padding: 5px 14px; border-radius: 7px; cursor: pointer; color: #92400e; white-space: nowrap; }
  .switch button[aria-pressed="true"] { background: #fff; color: #0f172a; font-weight: 600; box-shadow: 0 1px 2px rgba(15,23,42,.12); }
  iframe { width: 390px; height: 800px; margin: 24px 0; border: 10px solid #0f172a; border-radius: 44px; background: #fff; box-shadow: 0 30px 60px rgba(15,23,42,.25); }
</style>
</head>
<body>
<div class="about">
  <b>Theme ideas, built from the customer website's own code, as Cove</b>
  <div class="switch" id="theme">${themes.map(([v, label], i) => `<button data-v="${v}" aria-pressed="${i === 0}">${label}</button>`).join('')}</div>
  <span id="what">${themes[0][2]}</span>
</div>
<iframe id="phone" title="The app"></iframe>
<script>
  const bytes = Uint8Array.from(atob("${packed}"), (c) => c.charCodeAt(0));
  const what = ${JSON.stringify(Object.fromEntries(themes.map(([v, , w]) => [v, w])))};
  function show(theme) {
    const blob = new Blob([bytes], { type: 'text/html;charset=utf-8' });
    document.getElementById('phone').src = URL.createObjectURL(blob) + '#theme=' + theme;
    document.getElementById('what').textContent = what[theme];
  }
  document.getElementById('theme').onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    for (const x of document.getElementById('theme').children) x.setAttribute('aria-pressed', x === b);
    show(b.dataset.v);
  };
  show('classic');
</script>
</body>
</html>
`
writeFileSync(process.argv[2], page)
console.log('written', process.argv[2], Math.round(page.length / 1024) + ' KB')
