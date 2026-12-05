// Creatix Studio — runtime commun à toutes les pages publiques.
// Navigation, révélations au défilement, transitions de page, spotlight et chargement adaptatif de la 3D.

const root = document.documentElement;
root.classList.remove('no-js');
root.classList.add('js');

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- Niveau de qualité 3D ---------- */
function webglOK() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch { return false; }
}
export function quality() {
  if (!webglOK()) return 'none';
  if (reduceMotion.matches) return 'static';
  const conn = navigator.connection;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const small = Math.min(screen.width, screen.height) < 700;
  const weak = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
  if (conn?.saveData || (coarse && small) || weak) return 'low';
  return 'high';
}

/* ---------- En-tête : état au défilement ---------- */
const hdr = document.querySelector('.hdr');
let lastY = scrollY;
function onScroll() {
  const y = scrollY;
  hdr?.classList.toggle('is-scrolled', y > 16);
  const menuOpen = document.body.classList.contains('menu-open');
  hdr?.classList.toggle('is-hidden', !menuOpen && y > 480 && y > lastY + 4);
  if (y < lastY - 4 || y < 480) hdr?.classList.remove('is-hidden');
  lastY = y;
}
addEventListener('scroll', onScroll, { passive: true });
onScroll();

/* ---------- Menu mobile ---------- */
const burger = document.querySelector('.burger');
const menu = document.getElementById('menu');
function setMenu(open) {
  if (!burger || !menu) return;
  burger.setAttribute('aria-expanded', String(open));
  burger.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
  menu.classList.toggle('is-open', open);
  menu.toggleAttribute('inert', !open);
  document.body.classList.toggle('menu-open', open);
  if (open) menu.querySelector('a')?.focus({ preventScroll: true });
}
if (menu) menu.setAttribute('inert', '');
burger?.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('menu-open')) { setMenu(false); burger?.focus(); } });
matchMedia('(min-width: 1081px)').addEventListener('change', e => e.matches && setMenu(false));

/* ---------- Titres animés mot à mot ---------- */
export function splitWords(el) {
  if (el.dataset.splitDone) return;
  el.dataset.splitDone = '1';
  let i = 0;
  const walk = node => {
    [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.append(' '); return; }
          const w = document.createElement('span'); w.className = 'w';
          const s = document.createElement('span'); s.textContent = part; s.style.setProperty('--i', i++);
          w.append(s); frag.append(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
    });
  };
  walk(el);
  el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
}
document.querySelectorAll('.split').forEach(splitWords);

/* ---------- Révélations ---------- */
const revealIO = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); revealIO.unobserve(e.target); } });
}, { threshold: .14, rootMargin: '0px 0px -6% 0px' }) : null;
export function observeReveals(scope = document) {
  scope.querySelectorAll('[data-reveal]:not(.is-in), .split:not(.is-in)').forEach(el => {
    if (el.classList.contains('split')) splitWords(el);
    revealIO ? revealIO.observe(el) : el.classList.add('is-in');
  });
}
observeReveals();
// Le contenu au-dessus de la ligne de flottaison apparaît dès le chargement.
requestAnimationFrame(() => document.querySelectorAll('.hero .split, .hero [data-reveal]').forEach(el => el.classList.add('is-in')));

/* ---------- Texte manifeste qui s'allume au défilement ---------- */
document.querySelectorAll('.scrub').forEach(el => {
  const words = [];
  el.querySelectorAll('[data-scrub-text]').forEach(p => {
    const parts = p.textContent.split(/(\s+)/);
    p.textContent = '';
    parts.forEach(t => { if (/^\s+$/.test(t)) p.append(' '); else if (t) { const s = document.createElement('span'); s.className = 'sw'; s.textContent = t; p.append(s); words.push(s); } });
  });
  if (reduceMotion.matches) { words.forEach(w => w.classList.add('on')); return; }
  const update = () => {
    const r = el.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (innerHeight * .78 - r.top) / (r.height + innerHeight * .2)));
    const n = Math.round(p * words.length);
    words.forEach((w, i) => w.classList.toggle('on', i < n));
  };
  addEventListener('scroll', update, { passive: true }); update();
});

/* ---------- Frises de progression liées au défilement ---------- */
document.querySelectorAll('.steps[data-progress]').forEach(el => {
  const steps = [...el.querySelectorAll('.step')];
  const update = () => {
    const r = el.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (innerHeight * .7 - r.top) / (r.height || 1)));
    const cap = el.dataset.progress ? Number(el.dataset.progress) : 1;
    const v = Math.min(p * 1.15, cap);
    el.style.setProperty('--p', v.toFixed(3));
    steps.forEach((s, i) => s.classList.toggle('is-on', v >= (i / steps.length) - .001 && i / Math.max(1, steps.length) <= cap));
  };
  addEventListener('scroll', update, { passive: true }); update();
});

/* ---------- Spotlight au survol ---------- */
document.addEventListener('pointermove', e => {
  const el = e.target.closest?.('.spot');
  if (!el) return;
  const r = el.getBoundingClientRect();
  el.style.setProperty('--mx', `${e.clientX - r.left}px`);
  el.style.setProperty('--my', `${e.clientY - r.top}px`);
}, { passive: true });

/* ---------- Transitions entre pages ---------- */
// Navigateurs avec View Transitions inter-documents : géré en CSS. Sinon, fondu par rideau.
const hasVT = 'onpagereveal' in window || CSS.supports?.('view-transition-name: none') && 'PageRevealEvent' in window;
if (!document.querySelector('.curtain')) { const c = document.createElement('div'); c.className = 'curtain'; c.setAttribute('aria-hidden', 'true'); document.body.append(c); }
document.addEventListener('click', e => {
  const a = e.target.closest?.('a[href]');
  if (!a || hasVT || reduceMotion.matches) return;
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  if (a.target && a.target !== '_self') return;
  if (a.hasAttribute('download')) return;
  const url = new URL(a.href, location.href);
  if (url.origin !== location.origin || url.protocol.startsWith('mailto')) return;
  if (url.pathname === location.pathname && url.hash) return;
  e.preventDefault();
  document.body.classList.add('is-leaving');
  setTimeout(() => { location.href = url.href; }, 300);
});
addEventListener('pageshow', () => document.body.classList.remove('is-leaving'));

/* ---------- Année du pied de page ---------- */
document.querySelectorAll('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });

/* ---------- Scènes 3D chargées à la demande ---------- */
const SCENES = {
  core: () => import('./three/core.js'),
  lab: () => import('./three/lab.js'),
  modules: () => import('./three/modules.js'),
  scaffold: () => import('./three/scaffold.js'),
  rings: () => import('./three/rings.js'),
  arcade: () => import('./three/arcade.js')
};
export function mountScenes(options = {}) {
  const tier = quality();
  document.documentElement.dataset.gfx = tier;
  document.querySelectorAll('[data-scene]').forEach(el => {
    if (tier === 'none') return; // le poster CSS reste visible
    const load = () => SCENES[el.dataset.scene]?.()
      .then(m => m.default(el, { tier, ...(options[el.dataset.scene] || {}) }))
      .catch(err => console.warn('Scène 3D indisponible :', err));
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); load(); } }, { rootMargin: '200px' });
    io.observe(el);
  });
}
