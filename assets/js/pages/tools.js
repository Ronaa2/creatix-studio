import { mountScenes, observeReveals } from '../site.js';
import { loadVisibleProjects, shotsOf, statusInfo, linksOf, esc, projectUrl, watchProjects } from '../data.js';
import { phone, statusPill, sourceNote } from '../ui.js';

mountScenes();

const root = document.querySelector('[data-tools]');
let filter = 'all';

async function render() {
  const { projects, source } = await loadVisibleProjects();
  const tools = projects.filter(p => p._branch === 'tools');
  document.querySelector('[data-count]').textContent = tools.length;
  document.querySelector('[data-source]').innerHTML = sourceNote(source);
  if (!tools.length) {
    root.innerHTML = '<div class="empty"><h3>Le catalogue se prépare.</h3><p>Aucun outil n\'est publié pour le moment. Revenez bientôt.</p></div>';
    return;
  }
  root.innerHTML = tools.map((p, i) => {
    const shots = shotsOf(p), st = statusInfo(p.status), links = linksOf(p).slice(0, 2);
    return `<article class="tool" data-reveal data-status="${st.cls}" style="--d:${(i % 2) * .06}s">
      <a class="tool__visual" href="${projectUrl(p.id)}" tabindex="-1" aria-hidden="true">
        ${phone(p, shots[0], { cls: 'phone--a' })}${shots[1] ? phone(p, shots[1], { cls: 'phone--b' }) : ''}
      </a>
      <div class="tool__body">
        <div class="tool__top"><span class="tool__n">T-${String(i + 1).padStart(2, '0')}</span>${statusPill(p)}</div>
        <h3 class="tool__name">${p.logo ? `<img src="${esc(p.logo)}" alt="" loading="lazy" onerror="this.remove()">` : ''}${esc(p.name)}</h3>
        <p class="tool__type">${esc(p.type || '')}</p>
        <p class="tool__desc">${esc(p.description)}</p>
        <div class="tool__actions">
          <a class="btn btn--sm" href="${projectUrl(p.id)}">Voir la fiche <span class="arr" aria-hidden="true">→</span></a>
          ${links.map(l => `<a class="btn btn--sm btn--ghost" href="${esc(new URL(l.url).href)}" target="_blank" rel="noopener noreferrer">${esc(l.label || 'Lien')} ↗</a>`).join('')}
        </div>
      </div>
    </article>`;
  }).join('');
  applyFilter();
  observeReveals(root);
}

function applyFilter() {
  let shown = 0;
  root.querySelectorAll('.tool').forEach(el => { const ok = filter === 'all' || el.dataset.status === filter; el.hidden = !ok; if (ok) shown++; });
  root.querySelector('.tools__none')?.remove();
  if (!shown && root.querySelector('.tool')) root.insertAdjacentHTML('beforeend', '<p class="tools__none empty">Aucun outil avec ce statut pour le moment.</p>');
}

document.querySelector('[data-filters]').addEventListener('click', e => {
  const b = e.target.closest('button[data-f]'); if (!b) return;
  filter = b.dataset.f;
  e.currentTarget.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  applyFilter();
});

render();
watchProjects(render);
