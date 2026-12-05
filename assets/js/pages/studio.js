import { mountScenes } from '../site.js';
import { loadVisibleProjects, loadSettings } from '../data.js';

mountScenes();

loadVisibleProjects().then(({ projects }) => {
  document.querySelectorAll('[data-count-all]').forEach(el => { el.textContent = String(projects.length); });
});

// Images d'identité gérées dans l'administration (table site_settings).
loadSettings().then(s => {
  if (!s) return;
  if (s.profile_image) {
    const img = document.querySelector('[data-profile] img');
    if (img) { img.src = s.profile_image; img.alt = 'Photo de profil Creatix Studio'; }
  }
  if (s.banner_image) {
    const fig = document.querySelector('[data-banner]');
    if (fig) { fig.querySelector('img').src = s.banner_image; fig.hidden = false; }
  }
});
