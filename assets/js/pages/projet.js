import { observeReveals } from '../site.js';
import { loadVisibleProjects, shotsOf, linksOf, statusInfo, BRANCHES, esc, projectUrl, SITE_ROOT } from '../data.js';
import { initials, statusPill } from '../ui.js';

const root = document.getElementById('project-root');
const lb = document.getElementById('lightbox');
const lbImg = lb?.querySelector('img');
const STEPS = ['Idée', 'En développement', 'Bientôt fini', 'Terminé'];

const ICONS = {
  store: '<path d="M6 3.5v17l14-8.5z"/>',
  code: '<path d="M8 8l-4 4 4 4M16 8l4 4-4 4"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>'
};
const linkIcon = label => /play|store|apk|télécharg/i.test(label) ? ICONS.store : /github|code|source/i.test(label) ? ICONS.code : ICONS.globe;

function fail(msg) {
  root.innerHTML = `<div class="empty" style="margin-block:48px">
    <h2>${esc(msg)}</h2>
    <p>Ce projet n'est plus disponible ou son identifiant est incorrect.</p>
    <a class="btn btn--sm" href="${SITE_ROOT}projets.html">Retour aux projets <span class="arr" aria-hidden="true">→</span></a>
  </div>`;
}

async function init() {
  const id = root?.dataset.projectId || new URLSearchParams(location.search).get('id');
  if (!id) return fail('Projet introuvable');
  const { projects } = await loadVisibleProjects();
  const idx = projects.findIndex(p => p.id === id);
  if (idx < 0) return fail('Projet introuvable');
  render(projects[idx], projects[idx - 1], projects[idx + 1]);
}

function render(p, prev, next) {
  document.title = `${p.name} — Creatix Studio`;
  const branch = BRANCHES[p._branch] || BRANCHES.tools;
  if (p._branch && p._branch !== 'infinityplay') document.body.dataset.tone = p._branch;

  const shots = shotsOf(p);
  const links = linksOf(p);
  const st = statusInfo(p.status);
  const step = st.step;

  const pagerItem = (q, label) => q
    ? `<a class="pdetail__page spot" href="${projectUrl(q.id)}"><small>${label}</small><strong>${esc(q.name)}</strong><span>${esc(q.type || '')}</span></a>`
    : '<span></span>';

  root.innerHTML = `
    <section class="pdetail__hero" data-reveal>
      <div class="pdetail__logo">
        ${p.logo
          ? `<img src="${esc(p.logo)}" alt="Logo ${esc(p.name)}" onerror="this.replaceWith(Object.assign(document.createElement('span'),{textContent:'${initials(p.name)}'}))">`
          : `<span>${initials(p.name)}</span>`}
      </div>
      <div class="pdetail__intro">
        <div class="pdetail__tags">
          <a class="tag ${branch.cls}" href="${SITE_ROOT}${branch.page}">${esc(branch.name)}</a>
          ${p.type ? `<span class="pdetail__type">${esc(p.type)}</span>` : ''}
          ${statusPill(p)}
        </div>
        <h1 class="h2">${esc(p.name)}</h1>
        <p class="lead">${esc(p.description)}</p>
        ${links.length ? `<div class="pdetail__links">
          ${links.map(l => `<a class="btn btn--sm" href="${esc(new URL(l.url).href)}" target="_blank" rel="noopener noreferrer">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${linkIcon(l.label || '')}</svg>
            ${esc(l.label || 'Voir le projet')} <span class="arr" aria-hidden="true">↗</span></a>`).join('')}
        </div>` : ''}
      </div>
    </section>

    ${shots.length ? `<section class="pdetail__showcase" aria-label="Captures d'écran" data-reveal>
      <div class="cf-stage">
        <div class="cf-track">
          ${shots.map((u, k) => `<figure class="cf-item"><img src="${esc(u)}" alt="Capture ${k + 1} de ${esc(p.name)}" draggable="false" loading="${k === 0 ? 'eager' : 'lazy'}"></figure>`).join('')}
        </div>
      </div>
      ${shots.length > 1 ? `<div class="cf-controls">
        <button class="cf-btn" type="button" data-dir="-1" aria-label="Capture précédente">‹</button>
        <div class="cf-dots">${shots.map((_, k) => `<button class="cf-dot" type="button" data-go="${k}" aria-label="Capture ${k + 1}"></button>`).join('')}</div>
        <button class="cf-btn" type="button" data-dir="1" aria-label="Capture suivante">›</button>
      </div>` : ''}
    </section>` : ''}

    <section class="pdetail__info">
      <div class="panel pdetail__card" data-reveal>
        <p class="kicker">À propos</p>
        <h2>Présentation</h2>
        <div class="prose"><p>${esc(p.details || p.description || 'Les détails de ce projet seront bientôt disponibles.').replace(/\n+/g, '</p><p>')}</p></div>
      </div>
      <div class="panel pdetail__card" data-reveal style="--d:.08s">
        <p class="kicker">Suivi</p>
        <h2>Avancement</h2>
        <ol class="pdetail__steps">
          ${STEPS.map((s, k) => `<li class="${k < step ? 'is-done' : k === step ? 'is-now' : ''}"><span>${String(k + 1).padStart(2, '0')}</span><strong>${s}${k === step && /pause/i.test(p.status || '') ? ' (en pause)' : ''}</strong></li>`).join('')}
        </ol>
      </div>
    </section>

    <nav class="pdetail__pager" aria-label="Autres projets">
      ${pagerItem(prev, '← Projet précédent')}
      ${pagerItem(next, 'Projet suivant →')}
    </nav>`;

  observeReveals(root);
  requestAnimationFrame(() => root.querySelectorAll('[data-reveal]').forEach(el => el.classList.add('is-in')));
  if (shots.length) coverflow(shots);
}

function coverflow(shots) {
  const stage = root.querySelector('.cf-stage');
  const items = [...stage.querySelectorAll('.cf-item')];
  const dots = [...root.querySelectorAll('.cf-dot')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let cur = 0, sx = null, moved = false;

  const layout = () => {
    const w = stage.clientWidth;
    const gap = Math.min(280, w * (w < 640 ? .38 : .3));
    const rot = reduce ? 0 : (w < 640 ? 24 : 36);
    items.forEach((el, i) => {
      const d = i - cur, a = Math.abs(d);
      el.style.transform = `translateX(calc(-50% + ${d * gap}px)) translateZ(${reduce ? 0 : -a * 160}px) rotateY(${-Math.sign(d) * Math.min(a, 1) * rot}deg) scale(${a ? .86 : 1})`;
      el.style.opacity = a > 2 ? 0 : 1 - a * .32;
      el.style.zIndex = 10 - a;
      el.style.pointerEvents = a > 2 ? 'none' : 'auto';
      el.classList.toggle('is-active', a === 0);
    });
    dots.forEach((x, i) => x.classList.toggle('on', i === cur));
  };
  const go = n => { cur = Math.max(0, Math.min(items.length - 1, n)); layout(); };
  layout();
  addEventListener('resize', layout);
  root.querySelectorAll('[data-dir]').forEach(b => b.addEventListener('click', () => go(cur + Number(b.dataset.dir))));
  dots.forEach(d => d.addEventListener('click', () => go(Number(d.dataset.go))));
  items.forEach((el, i) => el.addEventListener('click', () => {
    if (moved) { moved = false; return; }
    i === cur ? openLightbox(shots[i]) : go(i);
  }));
  stage.addEventListener('pointerdown', e => { sx = e.clientX; });
  addEventListener('pointerup', e => {
    if (sx == null) return;
    const dx = e.clientX - sx; sx = null; moved = Math.abs(dx) > 40;
    if (moved) go(cur + (dx < 0 ? 1 : -1));
  });
  addEventListener('keydown', e => {
    if (lb?.classList.contains('open')) return;
    if (e.key === 'ArrowRight') go(cur + 1);
    if (e.key === 'ArrowLeft') go(cur - 1);
  });
}

function openLightbox(url) {
  if (!lb || !lbImg) return;
  lbImg.src = url;
  lb.classList.add('open');
  lb.setAttribute('aria-hidden', 'false');
}
function closeLightbox() {
  if (!lb) return;
  lb.classList.remove('open');
  lb.setAttribute('aria-hidden', 'true');
}
lb?.addEventListener('click', closeLightbox);
addEventListener('keydown', e => { if (e.key === 'Escape') closeLightbox(); });

init();
