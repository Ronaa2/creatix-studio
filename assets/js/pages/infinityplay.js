import { mountScenes, observeReveals } from '../site.js';
import { loadVisibleProjects, shotsOf, esc, projectUrl } from '../data.js';

mountScenes();

const box = document.querySelector('[data-games]');

async function loadItchGames() {
  try {
    const res = await fetch('/assets/data/infinityplay-games.json', { cache: 'no-cache' });
    if (!res.ok) return { synced_at: null, games: [] };
    return await res.json();
  } catch {
    return { synced_at: null, games: [] };
  }
}

function renderCard(g, i) {
  const external = /^https?:\/\//.test(g.url);
  const attrs = external ? ' target="_blank" rel="noopener noreferrer"' : '';
  const plats = (g.platforms || []).slice(0, 4).map(p => `<span>${esc(p)}</span>`).join('');
  return `<a class="ip-game spot" href="${esc(g.url)}"${attrs} data-reveal style="--d:${(i % 3) * .05}s">
    <div class="ip-game__cover">
      ${g.cover
        ? `<img src="${esc(g.cover)}" alt="Visuel de ${esc(g.title)}" loading="lazy" onerror="this.remove()">`
        : `<img class="ip-game__fallback" src="/assets/logo-infinityplay.png" alt="" loading="lazy">`}
    </div>
    <div class="ip-game__body">
      <div class="ip-game__top">
        <span class="ip-game__src">${esc(g.badge || 'itch.io')}</span>
        ${plats ? `<div class="ip-game__plats">${plats}</div>` : ''}
      </div>
      <h3>${esc(g.title)}</h3>
      <p>${esc(g.description || 'Jeu indépendant InfinityPlay disponible sur itch.io.')}</p>
      <span class="ip-game__cta">${external ? 'Jouer sur itch.io ↗' : 'Ouvrir la fiche →'}</span>
    </div>
  </a>`;
}

async function init() {
  const [itch, sb] = await Promise.all([loadItchGames(), loadVisibleProjects()]);

  const itchCards = (Array.isArray(itch.games) ? itch.games : []).map(g => ({
    title: g.title,
    description: g.short_text || '',
    cover: g.cover_url || '',
    url: g.url,
    platforms: g.platforms || [],
    badge: g.classification === 'game' ? 'Jeu · itch.io' : 'itch.io'
  }));

  const sbCards = (sb.projects || [])
    .filter(p => p._branch === 'infinityplay')
    .filter(p => !itchCards.some(g => g.title.toLowerCase() === String(p.name || '').toLowerCase()))
    .map(p => ({
      title: p.name,
      description: p.description || '',
      cover: shotsOf(p)[0] || '',
      url: projectUrl(p.id),
      platforms: [],
      badge: p.type || 'InfinityPlay'
    }));

  const all = [...itchCards, ...sbCards];

  if (!all.length) {
    box.hidden = true;
    return;
  }

  box.hidden = false;
  box.innerHTML = all.map(renderCard).join('');
  observeReveals(box);
}

init();
