// Creatix Studio — accès aux données Supabase (lecture publique, sécurisée par RLS).
// Réutilise la configuration existante de supabase-config.js : mêmes tables, même clé publishable.

const cfg = window.CREATIX_SUPABASE || {};
const SUPABASE_JS = 'https://esm.sh/@supabase/supabase-js@2';

// Secours hors ligne uniquement : ce sont les projets réels déjà présents dans l'ancien site,
// utilisés si Supabase est momentanément injoignable. Supabase reste la source de vérité.
export const FALLBACK_PROJECTS = [
  { id: 'timood', name: 'Timood', type: 'APPLICATION MOBILE', description: "Une expérience mobile centrée sur le suivi et l'expression de l'humeur.", details: "Timood explore une façon simple et visuelle de suivre son humeur au fil du temps. Le projet met l'accent sur une interface accessible, des interactions intuitives et une expérience mobile agréable.", status: 'Bientôt fini', visible: true, image: '', screenshots: [], links: [], sort_order: 1 },
  { id: 'spingo', name: 'SpinGO', type: 'APPLICATION MOBILE', description: 'Une roue interactive pensée autour du jeu et du partage.', details: 'SpinGO transforme une roue de tirage en une expérience ludique et personnalisable. Le projet rassemble des mécaniques de jeu, des récompenses et des options de partage.', status: 'Bientôt fini', visible: true, image: '', screenshots: [], links: [], sort_order: 2 },
  { id: 'homespace', name: 'HomeSpace', type: 'PLATEFORME FAMILIALE', description: 'Un espace numérique pour organiser et partager la vie de famille.', details: 'HomeSpace imagine un espace commun pour centraliser les échanges, les tâches, les albums et les informations utiles à la vie familiale.', status: 'En développement', visible: true, image: '', screenshots: [], links: [], sort_order: 3 },
  { id: 'waterly', name: 'Waterly', type: 'APPLICATION MOBILE', description: "Un compagnon de suivi d'hydratation au quotidien.", details: "Waterly accompagne le suivi de l'hydratation avec des objectifs, des statistiques et une interface visuelle pensée pour encourager une routine régulière.", status: 'En développement', visible: true, image: '', screenshots: [], links: [], sort_order: 4 }
];

let clientPromise = null;
export function getClient() {
  if (!cfg.url || !cfg.publishableKey) return Promise.resolve(null);
  if (!clientPromise) {
    clientPromise = import(SUPABASE_JS)
      .then(({ createClient }) => createClient(cfg.url, cfg.publishableKey))
      .catch(err => { console.warn('supabase-js indisponible, lecture REST directe.', err?.message || err); return null; });
  }
  return clientPromise;
}

// Lecture REST directe (même endpoint que scripts/generate-seo.mjs) si la librairie ne charge pas.
async function rest(table, params) {
  const url = new URL(`/rest/v1/${table}`, cfg.url);
  Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  const res = await fetch(url, { headers: { apikey: cfg.publishableKey, Accept: 'application/json' } });
  if (!res.ok) throw new Error(`${table} : HTTP ${res.status}`);
  return res.json();
}

const timeout = (ms) => new Promise((_, rej) => setTimeout(() => rej(new Error('délai dépassé')), ms));

let projectsPromise = null;
/** Retourne { projects, source } — source vaut 'supabase' ou 'fallback'. */
export function loadProjects() {
  if (projectsPromise) return projectsPromise;
  projectsPromise = (async () => {
    if (!cfg.url) return { projects: FALLBACK_PROJECTS, source: 'fallback' };
    try {
      const sb = await Promise.race([getClient(), timeout(6000)]).catch(() => null);
      let data;
      if (sb) {
        // select('*') : on lit toutes les colonnes existantes (logo, links, screenshots…) sans en supposer de nouvelles.
        const res = await Promise.race([sb.from('projects').select('*').order('sort_order', { ascending: true }), timeout(8000)]);
        if (res.error) throw res.error;
        data = res.data;
      } else {
        data = await Promise.race([rest('projects', { select: '*', order: 'sort_order.asc' }), timeout(8000)]);
      }
      return { projects: (data || []).map(normalize), source: 'supabase' };
    } catch (err) {
      console.error('Supabase projects :', err?.message || err);
      return { projects: FALLBACK_PROJECTS.map(normalize), source: 'fallback' };
    }
  })();
  return projectsPromise;
}

export async function loadVisibleProjects() {
  const { projects, source } = await loadProjects();
  return { projects: projects.filter(p => p.visible), source };
}

export async function loadSettings() {
  if (!cfg.url) return null;
  try {
    const sb = await Promise.race([getClient(), timeout(6000)]).catch(() => null);
    if (sb) {
      const { data, error } = await sb.from('site_settings').select('profile_image,banner_image').eq('id', 'main').maybeSingle();
      if (error) throw error;
      return data;
    }
    const rows = await rest('site_settings', { select: 'profile_image,banner_image', id: 'eq.main' });
    return rows?.[0] || null;
  } catch (err) {
    console.warn('Supabase site_settings :', err?.message || err);
    return null;
  }
}

/** Abonnement temps réel (facultatif) : relance callback quand la table projects change. */
export async function watchProjects(callback) {
  const sb = await getClient();
  if (!sb?.channel) return;
  sb.channel('public-projects-v14')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'projects' }, () => { projectsPromise = null; callback(); })
    .subscribe();
}

/* ---------- Normalisation & helpers ---------- */

export const BRANCHES = {
  tools: { key: 'tools', name: 'Creatix Tools', short: 'Tools', page: 'tools.html', cls: 'br-tools' },
  lab: { key: 'lab', name: 'Creatix Lab', short: 'Lab', page: 'lab.html', cls: 'br-lab' },
  services: { key: 'services', name: 'Creatix Services', short: 'Services', page: 'services.html', cls: 'br-services' },
  infinityplay: { key: 'infinityplay', name: 'InfinityPlay', short: 'InfinityPlay', page: 'infinityplay.html', cls: 'br-ip' }
};

/**
 * Branche d'un projet. Aucune colonne n'existe aujourd'hui pour cela : on déduit la branche du champ
 * « Catégorie / type » saisi dans l'admin. Si une colonne `branch` est ajoutée plus tard, elle est prioritaire.
 */
export function branchOf(p) {
  const explicit = String(p.branch || p.category || '').toLowerCase().trim();
  if (explicit) {
    if (/lab/.test(explicit)) return 'lab';
    if (/service/.test(explicit)) return 'services';
    if (/infinity|game|jeu/.test(explicit)) return 'infinityplay';
    if (/tool|outil/.test(explicit)) return 'tools';
  }
  const t = String(p.type || '').toLowerCase();
  if (/infinity|gaming|jeu vid[ée]o|\bgame\b|\bjeu\b/.test(t)) return 'infinityplay';
  if (/\blab\b|\bia\b|\bai\b|intelligence|exp[ée]riment|recherche|prototype|iot|r&d|robot|algorithm|machine/.test(t)) return 'lab';
  if (/service|prestation|accompagnement|client/.test(t)) return 'services';
  return 'tools';
}

export function statusInfo(status) {
  const s = String(status || '').toLowerCase();
  if (s.includes('bientôt') || s.includes('bientot')) return { cls: 'st-soon', label: status, step: 2 };
  if (s.includes('termin')) return { cls: 'st-done', label: status, step: 3 };
  if (s.includes('pause')) return { cls: 'st-paused', label: status, step: 1 };
  return { cls: 'st-progress', label: status || 'En développement', step: 1 };
}

export function shotsOf(p) {
  if (Array.isArray(p.screenshots) && p.screenshots.length) return p.screenshots.filter(Boolean);
  return p.image ? [p.image] : [];
}

export function linksOf(p) {
  return (Array.isArray(p.links) ? p.links : []).filter(l => {
    try { return /^https?:$/.test(new URL(l.url).protocol); } catch { return false; }
  });
}

function normalize(p) {
  return { ...p, visible: p.visible !== false, _branch: branchOf(p) };
}

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** URL racine du site, valable depuis / comme depuis /projets/<id>/ (pages SEO générées). */
export const SITE_ROOT = new URL('../../', import.meta.url).href;
export const projectUrl = id => `${SITE_ROOT}projet.html?id=${encodeURIComponent(id)}`;
