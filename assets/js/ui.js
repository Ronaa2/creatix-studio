// Fragments d'interface réutilisés par plusieurs pages (rendus à partir des données Supabase).
import { esc, shotsOf, statusInfo, projectUrl, BRANCHES } from './data.js';

export function initials(name) { return esc(String(name || '?').trim().charAt(0).toUpperCase()); }

/** Téléphone affichant une capture (ou un écran de secours aux initiales). */
export function phone(p, shot, { eager = false, cls = '' } = {}) {
  const img = shot ? `<img src="${esc(shot)}" alt="" ${eager ? '' : 'loading="lazy"'} decoding="async" onerror="this.remove()">` : '';
  return `<div class="phone ${cls}"><div class="phone__screen">${img}<b>${esc(p.name)}</b></div></div>`;
}

export function statusPill(p) {
  const s = statusInfo(p.status);
  return `<span class="pill ${s.cls}">${esc(s.label)}</span>`;
}

export function branchTag(p) {
  const b = BRANCHES[p._branch] || BRANCHES.tools;
  return `<span class="tag ${b.cls}">${esc(b.name)}</span>`;
}

/** Ligne d'index de projet (pages Projets / Tools / Lab). */
export function projectRow(p, i) {
  const shot = shotsOf(p)[0] || p.logo || '';
  return `<li class="prow" data-reveal style="--d:${Math.min(i, 6) * .05}s" data-branch="${esc(p._branch)}" data-status="${esc(statusInfo(p.status).cls)}">
    <a class="prow__a spot" href="${projectUrl(p.id)}" data-preview="${esc(shot)}">
      <span class="prow__n">${String(i + 1).padStart(2, '0')}</span>
      <span class="prow__logo">${p.logo ? `<img src="${esc(p.logo)}" alt="" loading="lazy" onerror="this.replaceWith(document.createTextNode('${initials(p.name)}'))">` : initials(p.name)}</span>
      <span class="prow__main"><span class="prow__name">${esc(p.name)}</span><span class="prow__desc">${esc(p.description)}</span></span>
      <span class="prow__type">${esc(p.type || 'Projet')}</span>
      <span class="prow__st">${statusPill(p)}</span>
      <span class="prow__arr" aria-hidden="true">→</span>
    </a>
  </li>`;
}

/** Aperçu flottant qui suit le curseur au survol d'une liste de projets (desktop uniquement). */
export function hoverPreview(list) {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const box = document.createElement('div');
  box.className = 'hover-preview'; box.setAttribute('aria-hidden', 'true');
  box.innerHTML = '<img alt="">';
  document.body.append(box);
  const img = box.querySelector('img');
  let x = 0, y = 0, cx = 0, cy = 0, raf = 0, on = false;
  const loop = () => {
    cx += (x - cx) * .16; cy += (y - cy) * .16;
    box.style.transform = `translate3d(${cx}px, ${cy}px, 0) rotate(${(x - cx) * .04}deg)`;
    raf = on || Math.abs(x - cx) > .5 ? requestAnimationFrame(loop) : 0;
  };
  list.addEventListener('pointermove', e => {
    x = Math.min(window.innerWidth - 230, Math.max(16, e.clientX + 24));
    y = Math.min(window.innerHeight - 360, Math.max(88, e.clientY - 120));
    if (!raf) raf = requestAnimationFrame(loop);
  });
  list.addEventListener('pointerover', e => {
    const a = e.target.closest('[data-preview]');
    const src = a?.dataset.preview;
    if (!src) { box.classList.remove('is-on'); on = false; return; }
    if (img.getAttribute('src') !== src) img.src = src;
    box.classList.add('is-on'); on = true;
  });
  list.addEventListener('pointerleave', () => { box.classList.remove('is-on'); on = false; });
}

export function sourceNote(source) {
  return source === 'supabase'
    ? '<span class="live"><i></i>Données en direct</span>'
    : '<span class="live live--off"><i></i>Hors ligne — données de secours</span>';
}
