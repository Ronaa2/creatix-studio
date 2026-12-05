import { mountScenes, observeReveals } from '../site.js';
import { loadVisibleProjects, watchProjects } from '../data.js';
import { projectRow, hoverPreview } from '../ui.js';

mountScenes();

const CAPTIONS = [
  'La matière brute : des milliers de points, sans structure.',
  'Un algorithme leur donne une forme, une trajectoire.',
  'Reliés entre eux, ils deviennent un réseau qui apprend.'
];
const cap = document.querySelector('[data-morph-cap]');
const stage = document.querySelector('[data-scene="lab"]');
stage?.addEventListener('morph', e => { if (cap) cap.textContent = CAPTIONS[e.detail] || ''; });
// Sans WebGL ou en mouvement réduit, les boutons changent tout de même la légende.
document.querySelectorAll('[data-morph]').forEach((b, i) => b.addEventListener('click', () => {
  if (cap) cap.textContent = CAPTIONS[i];
  document.querySelectorAll('[data-morph]').forEach((x, k) => x.setAttribute('aria-pressed', String(k === i)));
}));

const list = document.querySelector('[data-lab]');
async function render() {
  const { projects } = await loadVisibleProjects();
  const lab = projects.filter(p => p._branch === 'lab');
  list.innerHTML = lab.length
    ? lab.map(projectRow).join('')
    : `<li class="empty"><h3>Les premières expériences publiques arrivent.</h3>
        <p>Aucun projet n'est encore publié dans le Lab. Les travaux en cours seront partagés ici dès qu'ils seront présentables.</p>
        <a class="link" href="/tools.html">En attendant, découvrir Creatix Tools →</a></li>`;
  observeReveals(list);
}
hoverPreview(list);
render();
watchProjects(render);
