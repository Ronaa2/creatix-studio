import { mountScenes, observeReveals } from '../site.js';
import { loadVisibleProjects, shotsOf, statusInfo, esc, projectUrl, watchProjects } from '../data.js';
import { phone, statusPill } from '../ui.js';

mountScenes({ core: { labels: [...document.querySelectorAll('.orbit-label')] } });

const list = document.querySelector('[data-list]');
const phones = document.querySelector('[data-phones]');

async function render() {
  const { projects } = await loadVisibleProjects();
  const tools = projects.filter(p => p._branch === 'tools').length;
  document.querySelectorAll('[data-count="tools"]').forEach(el => { if (tools) el.textContent = `${tools} projet${tools > 1 ? 's' : ''}`; });

  const featured = projects.slice(0, 6);
  if (!featured.length) {
    list.innerHTML = '<li class="empty"><h3>Les projets arrivent.</h3><p>Aucun projet n\'est publié pour le moment.</p></li>';
    phones.innerHTML = '';
    return;
  }
  list.innerHTML = featured.map((p, i) => `<li>
    <a class="sc-item" href="${projectUrl(p.id)}" data-i="${i}">
      <span class="sc-item__n">${String(i + 1).padStart(2, '0')}</span>
      <span class="sc-item__body">
        <span class="sc-item__top"><span class="sc-item__type">${esc(p.type || 'Projet')}</span>${statusPill(p)}</span>
        <span class="sc-item__name">${esc(p.name)}</span>
        <span class="sc-item__desc">${esc(p.description)}</span>
      </span>
      <span class="sc-item__arr" aria-hidden="true">→</span>
    </a></li>`).join('');

  phones.innerHTML = featured.map((p, i) => {
    const shots = shotsOf(p);
    const set = [shots[1] || shots[0], shots[0], shots[2] || shots[0]];
    return `<div class="phoneset${i === 0 ? ' is-active' : ''}" data-set="${i}">
      ${phone(p, set[0], { cls: 'phone--l' })}${phone(p, set[1], { cls: 'phone--c', eager: i === 0 })}${phone(p, set[2], { cls: 'phone--r' })}
    </div>`;
  }).join('');

  const items = [...list.querySelectorAll('.sc-item')];
  const sets = [...phones.querySelectorAll('.phoneset')];
  const activate = i => {
    items.forEach((el, k) => el.classList.toggle('is-active', k === i));
    sets.forEach((el, k) => el.classList.toggle('is-active', k === i));
  };
  activate(0);
  items.forEach((el, i) => { el.addEventListener('pointerenter', () => activate(i)); el.addEventListener('focus', () => activate(i)); });
  // Au défilement (utile sur mobile), le projet au centre de l'écran devient actif.
  const io = new IntersectionObserver(entries => entries.forEach(e => e.isIntersecting && activate(Number(e.target.dataset.i))), { rootMargin: '-45% 0px -45% 0px' });
  items.forEach(el => io.observe(el));
  observeReveals(list);
}

render();
watchProjects(render);
