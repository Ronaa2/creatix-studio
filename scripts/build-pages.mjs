// Injecte les gabarits partagés dans les pages HTML publiques (opération idempotente).
// Usage : node scripts/build-pages.mjs
// Marqueurs reconnus dans chaque page :
//   <!-- @head {"title":"…","description":"…","path":"/…"} --> … <!-- /@head -->
//   <!-- @header page --> … <!-- /@header -->
//   <!-- @footer --> … <!-- /@footer -->
import fs from 'node:fs/promises';
import path from 'node:path';
import { head, header, footer } from './partials.mjs';

const ROOT = process.cwd();
const PAGES = ['index.html', 'studio.html', 'services.html', 'tools.html', 'lab.html', 'infinityplay.html', 'projets.html', 'contact.html', 'projet.html'];

for (const file of PAGES) {
  const p = path.join(ROOT, file);
  let html;
  try { html = await fs.readFile(p, 'utf8'); } catch { console.warn(`absent : ${file}`); continue; }
  html = html
    .replace(/<!-- @head (\{.*?\}) -->[\s\S]*?<!-- \/@head -->/, (_, json) => `<!-- @head ${json} -->\n  ${head(JSON.parse(json))}\n  <!-- /@head -->`)
    .replace(/<!-- @header ([a-z-]*) -->[\s\S]*?<!-- \/@header -->/, (_, page) => `<!-- @header ${page} -->\n  ${header(page)}\n  <!-- /@header -->`)
    .replace(/<!-- @footer -->[\s\S]*?<!-- \/@footer -->/, () => `<!-- @footer -->\n  ${footer()}\n  <!-- /@footer -->`);
  await fs.writeFile(p, html, 'utf8');
  console.log(`✓ ${file}`);
}
