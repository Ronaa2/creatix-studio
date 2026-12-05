// Gabarits partagés (en-tête, menu, pied de page, <head>) des pages publiques Creatix Studio.
// Utilisés par scripts/build-pages.mjs (pages statiques) et scripts/generate-seo.mjs (pages projet).
// Les chemins sont absolus (/...) : le site est servi à la racine de creatix-studio.fr (CNAME).

export const NAV = [
  { id: 'studio', href: '/studio.html', label: 'Studio', desc: 'Identité & vision' },
  { id: 'services', href: '/services.html', label: 'Services', desc: 'En préparation', dot: '#ffb547' },
  { id: 'tools', href: '/tools.html', label: 'Tools', desc: 'Applications & outils', dot: '#4fe0e6' },
  { id: 'lab', href: '/lab.html', label: 'Lab', desc: 'IA & expérimentations', dot: '#d77bff' },
  { id: 'projets', href: '/projets.html', label: 'Projets', desc: 'Toutes les réalisations' }
];

export const MARK = `<img class="logo__img" src="/assets/logo-creatix.png" alt="" width="34" height="34">`;

export function head({ title, description, path = '/', image = 'https://creatix-studio.fr/assets/logo-creatix.png', extraFonts = '', themeColor = '#05060a', jsonld = '' }) {
  const url = `https://creatix-studio.fr${path}`;
  return `<meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="theme-color" content="${themeColor}">
  <title>${title}</title>
  <meta name="description" content="${description}">
  <link rel="canonical" href="${url}">
  <meta name="robots" content="index,follow,max-image-preview:large">
  <meta property="og:site_name" content="Creatix Studio">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${url}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:image" content="${image}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${title}">
  <meta name="twitter:description" content="${description}">
  <meta name="twitter:image" content="${image}">
  <link rel="icon" type="image/png" sizes="128x128" href="/assets/favicon.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&family=Space+Grotesk:wght@400;500;600${extraFonts}&display=swap">
  <link rel="modulepreload" href="/assets/js/site.js">
  <link rel="stylesheet" href="/assets/css/creatix.css?v=15">
  <link rel="stylesheet" href="/assets/css/pages.css?v=15">${jsonld ? `\n  <script type="application/ld+json">${jsonld}</script>` : ''}`;
}

export function header(page) {
  const links = NAV.map(n => `<a href="${n.href}"${n.id === page ? ' aria-current="page"' : ''}>${n.dot ? `<i style="background:${n.dot}"></i>` : ''}${n.label}</a>`).join('\n        ');
  const items = [{ id: 'home', href: '/', label: 'Accueil', desc: 'Creatix Studio' }, ...NAV, { id: 'infinityplay', href: '/infinityplay.html', label: 'InfinityPlay', desc: 'Univers gaming indépendant' }, { id: 'contact', href: '/contact.html', label: 'Contact', desc: 'Écrire au studio' }];
  return `<a class="skip" href="#main">Aller au contenu</a>
  <header class="hdr">
    <div class="hdr__in">
      <a class="logo" href="/" aria-label="Creatix Studio — accueil">${MARK}<span class="logo__txt">Creatix<span>Studio</span></span></a>
      <nav class="nav" aria-label="Navigation principale">
        ${links}
        <span class="nav__sep" aria-hidden="true"></span>
        <a class="nav__ip" href="/infinityplay.html"${page === 'infinityplay' ? ' aria-current="page"' : ''}><img src="/assets/logo-infinityplay.png" alt="" width="18" height="18">InfinityPlay</a>
      </nav>
      <a class="btn btn--sm hdr__cta" href="/contact.html">Contact <span class="arr" aria-hidden="true">→</span></a>
      <button class="burger" type="button" aria-label="Ouvrir le menu" aria-expanded="false" aria-controls="menu"><span></span><span></span></button>
    </div>
  </header>
  <div class="menu" id="menu">
    <ul class="menu__list">
      ${items.map((n, i) => `<li><a href="${n.href}"${n.id === page ? ' aria-current="page"' : ''}><small>${String(i).padStart(2, '0')}</small>${n.label}<em>${n.desc}</em></a></li>`).join('\n      ')}
    </ul>
    <div class="menu__foot"><a href="mailto:ronaapages@gmail.com">ronaapages@gmail.com</a><a href="https://www.instagram.com/creatix_studio.fr/" target="_blank" rel="noopener noreferrer">Instagram</a><a href="https://youtube.com/@creatixstudiofr" target="_blank" rel="noopener noreferrer">YouTube</a></div>
  </div>`;
}

export function footer() {
  return `<footer class="ftr">
    <div class="wrap">
      <div class="ftr__top">
        <div>
          <p class="ftr__claim">Le numérique prend forme.</p>
          <a class="ftr__mail link" href="mailto:ronaapages@gmail.com">ronaapages@gmail.com</a>
        </div>
        <div>
          <h4>Écosystème</h4>
          <ul><li><a href="/services.html">Creatix Services</a></li><li><a href="/tools.html">Creatix Tools</a></li><li><a href="/lab.html">Creatix Lab</a></li><li><a href="/infinityplay.html">InfinityPlay</a></li></ul>
        </div>
        <div>
          <h4>Studio</h4>
          <ul><li><a href="/studio.html">Identité &amp; vision</a></li><li><a href="/projets.html">Projets</a></li><li><a href="/contact.html">Contact</a></li></ul>
        </div>
        <div>
          <h4>Suivre</h4>
          <ul>
            <li><a class="ftr__social" href="https://www.instagram.com/creatix_studio.fr/" target="_blank" rel="noopener noreferrer"><img src="/assets/instagram-icon.png" alt="" width="18" height="18" loading="lazy">Instagram</a></li>
            <li><a class="ftr__social" href="https://youtube.com/@creatixstudiofr" target="_blank" rel="noopener noreferrer"><img src="/assets/youtube-icon.png" alt="" width="18" height="18" loading="lazy">YouTube</a></li>
            <li><a href="https://infinityplay.itch.io/" target="_blank" rel="noopener noreferrer">InfinityPlay sur itch.io ↗</a></li>
          </ul>
        </div>
      </div>
      <div class="ftr__big" aria-hidden="true">Creatix</div>
      <div class="ftr__bottom"><span>© <span data-year>2026</span> Creatix Studio. Tous droits réservés.</span><span>Conçu et développé par Creatix Studio.</span></div>
    </div>
  </footer>`;
}
