// Synchronisation sécurisée du catalogue InfinityPlay depuis l'API officielle itch.io.
// IMPORTANT : La clé API (ITCH_API_KEY) est lue uniquement depuis l'environnement serveur
// (ex. GitHub Actions Secret) et n'est JAMAIS écrite dans les fichiers publics du site.
//
// Usage local : ITCH_API_KEY="..." node scripts/sync-itch.mjs
import fs from 'node:fs/promises';
import path from 'node:path';

const key = process.env.ITCH_API_KEY?.trim();
if (!key) {
  console.error('Erreur : variable d\'environnement ITCH_API_KEY manquante.');
  process.exit(1);
}

const outPath = path.join(process.cwd(), 'assets', 'data', 'infinityplay-games.json');
const endpoint = `https://itch.io/api/1/${encodeURIComponent(key)}/my-games`;

const res = await fetch(endpoint, { headers: { Accept: 'application/json' } });
if (!res.ok) {
  console.error(`API itch.io indisponible (HTTP ${res.status}).`);
  process.exit(1);
}

const payload = await res.json();
if (payload.errors?.length) {
  console.error('API itch.io :', payload.errors.join(', '));
  process.exit(1);
}

const safeUrl = value => {
  try {
    const u = new URL(value);
    return ['https:', 'http:'].includes(u.protocol) ? u.href : '';
  } catch { return ''; }
};

const games = (Array.isArray(payload.games) ? payload.games : [])
  .filter(g => g && g.published && safeUrl(g.url))
  .map(g => {
    const platforms = [];
    if (g.type === 'html') platforms.push('Web');
    if (g.p_windows) platforms.push('Windows');
    if (g.p_osx) platforms.push('macOS');
    if (g.p_linux) platforms.push('Linux');
    if (g.p_android) platforms.push('Android');
    return {
      id: Number(g.id) || 0,
      title: String(g.title || '').trim(),
      short_text: String(g.short_text || '').trim(),
      url: safeUrl(g.url),
      cover_url: safeUrl(g.cover_url),
      classification: String(g.classification || 'game'),
      published_at: g.published_at || null,
      platforms
    };
  })
  .filter(g => g.title);

const output = {
  synced_at: new Date().toISOString(),
  source: 'https://infinityplay.itch.io/',
  games
};

await fs.mkdir(path.dirname(outPath), { recursive: true });
await fs.writeFile(outPath, JSON.stringify(output, null, 2) + '\n', 'utf8');
console.log(`✓ ${games.length} jeu(x) publié(s) synchronisé(s) dans assets/data/infinityplay-games.json`);
