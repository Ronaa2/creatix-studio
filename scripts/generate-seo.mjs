import fs from 'node:fs/promises';
import path from 'node:path';
import { head, header, footer } from './partials.mjs';

const ROOT = process.cwd();
const config = await fs.readFile(path.join(ROOT, 'supabase-config.js'), 'utf8');
const url = config.match(/url:\s*'([^']+)'/)?.[1];
const key = config.match(/publishableKey:\s*'([^']+)'/)?.[1];
if (!url || !key) throw new Error('Configuration Supabase introuvable dans supabase-config.js');

const endpoint = new URL('/rest/v1/projects', url);
endpoint.searchParams.set('select', 'id,name,type,description,details,status,visible,image,screenshots,links,sort_order,updated_at');
endpoint.searchParams.set('visible', 'eq.true');
endpoint.searchParams.set('order', 'sort_order.asc');
const response = await fetch(endpoint, { headers: { apikey: key, Authorization: `Bearer ${key}` } });
if (!response.ok) throw new Error(`Lecture Supabase impossible (${response.status}) : ${await response.text()}`);
const projects = await response.json();

const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const plain = value => String(value ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
const validUrl = value => { try { const u = new URL(value); return ['http:', 'https:'].includes(u.protocol) ? u.href : ''; } catch { return ''; } };

const files = [];
const urls = [
  'https://creatix-studio.fr/',
  'https://creatix-studio.fr/studio.html',
  'https://creatix-studio.fr/services.html',
  'https://creatix-studio.fr/tools.html',
  'https://creatix-studio.fr/lab.html',
  'https://creatix-studio.fr/infinityplay.html',
  'https://creatix-studio.fr/projets.html',
  'https://creatix-studio.fr/contact.html'
];

for (const p of projects) {
  if (!p.id || !/^[a-zA-Z0-9_-]+$/.test(p.id)) continue;
  const slug = encodeURIComponent(p.id);
  const pagePath = `/projets/${slug}/`;
  const canonical = `https://creatix-studio.fr${pagePath}`;
  const shots = Array.isArray(p.screenshots) && p.screenshots.length ? p.screenshots : (p.image ? [p.image] : []);
  const links = (Array.isArray(p.links) ? p.links : []).map(x => ({ label: plain(x.label), url: validUrl(x.url) })).filter(x => x.label && x.url);
  const description = plain(p.description || p.details || `${p.name} — projet Creatix Studio`).slice(0, 300);
  const image = validUrl(shots[0]) || 'https://creatix-studio.fr/assets/logo-creatix.png';
  const structured = {
    '@context': 'https://schema.org', '@type': 'CreativeWork', name: p.name, description,
    url: canonical, image, creator: { '@type': 'Organization', name: 'Creatix Studio', url: 'https://creatix-studio.fr/' }
  };
  const gallery = shots.map((u, i) => validUrl(u) ? `<figure style="margin:0"><img src="${esc(validUrl(u))}" alt="Capture ${i + 1} du projet ${esc(p.name)}" loading="lazy" style="border-radius:14px;max-height:640px;object-fit:contain"></figure>` : '').join('');
  const buttons = links.map(l => `<a class="btn btn--sm" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.label)} <span class="arr" aria-hidden="true">↗</span></a>`).join('');

  const html = `<!doctype html>
<html lang="fr" class="no-js">
<head>
  ${head({
    title: `${esc(p.name)} — Creatix Studio`,
    description: esc(description),
    path: pagePath,
    image: esc(image),
    jsonld: JSON.stringify(structured).replace(/</g, '\\u003c')
  })}
</head>
<body data-page="projets">
  ${header('projets')}
  <main id="main" class="pdetail">
    <div class="wrap">
      <nav class="pdetail__crumb" aria-label="Fil d'Ariane"><a class="link" href="/projets.html">← Tous les projets</a></nav>
      <div id="project-root" data-project-id="${esc(p.id)}">
        <article class="pdetail__card panel">
          <p class="kicker">${esc(p.type || 'PROJET DIGITAL')}</p>
          <h1 class="h2">${esc(p.name)}</h1>
          <p class="lead">${esc(description)}</p>
          <p><strong>Statut :</strong> ${esc(p.status || 'En développement')}</p>
          ${p.details ? `<div class="prose"><p>${esc(p.details)}</p></div>` : ''}
          ${buttons ? `<div class="pdetail__links">${buttons}</div>` : ''}
          ${gallery ? `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:16px;margin-top:24px">${gallery}</div>` : ''}
        </article>
      </div>
    </div>
  </main>
  <div class="lightbox" id="lightbox" aria-hidden="true" role="dialog" aria-modal="true" aria-label="Aperçu agrandi"><button class="lightbox__close" type="button" aria-label="Fermer l'aperçu">×</button><img alt=""></div>
  ${footer()}
  <script src="/supabase-config.js"></script>
  <script type="module" src="/assets/js/pages/projet.js"></script>
</body>
</html>`;

  const out = path.join(ROOT, 'projets', p.id, 'index.html');
  await fs.mkdir(path.dirname(out), { recursive: true });
  await fs.writeFile(out, html, 'utf8');
  files.push(out);
  urls.push(canonical);
}

const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${esc(u)}</loc></url>`).join('\n')}\n</urlset>\n`;
await fs.writeFile(path.join(ROOT, 'sitemap.xml'), xml, 'utf8');
console.log(`SEO généré : ${projects.length} projet(s), ${files.length} page(s) statique(s), sitemap.xml mis à jour.`);
