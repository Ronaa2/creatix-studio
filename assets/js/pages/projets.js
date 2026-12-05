import { observeReveals } from '../site.js';
import { loadVisibleProjects, shotsOf, esc, projectUrl, BRANCHES, watchProjects } from '../data.js';
import { projectRow, hoverPreview, phone, statusPill, sourceNote, initials } from '../ui.js';

const list = document.querySelector('[data-projects]');
const grid = document.querySelector('[data-grid]');
const head = document.querySelector('.plist-head');
const initial = new URLSearchParams(location.search).get('branche');
let branch = BRANCHES[initial] ? initial : 'all', view = 'list';

async function render() {
  const { projects, source } = await loadVisibleProjects();
  document.querySelector('[data-total]').textContent = projects.length;
  document.querySelector('[data-source]').innerHTML = sourceNote(source);

  list.innerHTML = projects.length
    ? projects.map(projectRow).join('')
    : '<li class="empty"><h3>Aucun projet publié pour le moment.</h3></li>';

  grid.innerHTML = projects.map((p, i) => {
    const shot = shotsOf(p)[0] || '';
    const br = BRANCHES[p._branch] || BRANCHES.tools;
    const visual = shot
      ? phone(p, shot)
      : `<div class="pcard__placeholder"><span>${p.logo ? `<img src="${esc(p.logo)}" alt="" loading="lazy">` : initials(p.name)}</span><small>${esc(p.type || 'Projet')}</small></div>`;
    return `<a class="pcard spot" href="${projectUrl(p.id)}" data-branch="${esc(p._branch)}" data-reveal style="--d:${(i % 3) * .05}s">
      <div class="pcard__visual">${visual}</div>
      <div class="pcard__body">
        <div class="pcard__meta"><span class="tag ${br.cls}">${esc(br.name)}</span>${statusPill(p)}</div>
        <strong class="pcard__name">${esc(p.name)}</strong>
        <p class="pcard__desc">${esc(p.description)}</p>
        <span class="pcard__cta">Ouvrir la fiche <span aria-hidden="true">→</span></span>
      </div>
    </a>`;
  }).join('');

  apply();
  observeReveals(list);
  observeReveals(grid);
}

function apply() {
  const match = el => branch === 'all' || el.dataset.branch === branch;
  let shown = 0;
  list.querySelectorAll('.prow').forEach(el => {
    const ok = match(el);
    el.hidden = !ok;
    if (ok) shown++;
  });
  grid.querySelectorAll('.pcard').forEach(el => {
    const ok = match(el);
    el.hidden = !ok;
    if (ok && view === 'grid') el.classList.add('is-in');
  });

  list.hidden = view !== 'list';
  head.hidden = view !== 'list' || !shown;
  grid.hidden = view !== 'grid';

  list.parentElement.querySelector('.archive__none')?.remove();
  if (!shown && list.querySelector('.prow')) {
    grid.insertAdjacentHTML('afterend', `<p class="archive__none empty">Aucun projet publié dans ${esc(BRANCHES[branch]?.name || 'cette catégorie')} pour le moment.</p>`);
  }

  document.querySelectorAll('[data-filter="branch"] button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.f === branch)));
  document.querySelectorAll('[data-view] button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === view)));
}

document.querySelector('[data-filter="branch"]').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  branch = b.dataset.f;
  const u = new URL(location.href);
  branch === 'all' ? u.searchParams.delete('branche') : u.searchParams.set('branche', branch);
  history.replaceState(null, '', u);
  apply();
});

document.querySelector('[data-view]').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  view = b.dataset.v;
  apply();
});

hoverPreview(list);
render();
watchProjects(render);
