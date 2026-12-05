// InfinityPlay — Scène 3D moderne inspirée du logo métallique argent/graphite :
// emblème 3D portant le véritable logo InfinityPlay, anneaux orbitaux en titane brossé
// et grille de perspective sobre en acier / bleu glacé.
import { createStage, lerp, clamp01, smooth } from './stage.js';

export default function infinityPlayScene(container, { tier }) {
  const stage = createStage(container, { tier, fov: 32, z: 8.6 });
  const { THREE, scene, camera, low } = stage;

  // Éclairage studio métal / argent / bleu glacé
  scene.add(new THREE.HemisphereLight('#dce6f5', '#06070c', 1.3));
  const key = new THREE.DirectionalLight('#ffffff', 2.4);
  key.position.set(-4, 6, 8);
  scene.add(key);
  const rimIce = new THREE.PointLight('#68c5ff', 42, 26);
  rimIce.position.set(4.5, 1.5, 4);
  scene.add(rimIce);
  const rimSilver = new THREE.PointLight('#cfd8e8', 30, 24);
  rimSilver.position.set(-4.5, -2, 3.5);
  scene.add(rimSilver);

  const root = new THREE.Group();
  scene.add(root);

  // 1. Emblème 3D avec le véritable logo InfinityPlay
  const emblem = new THREE.Group();
  root.add(emblem);

  const tex = new THREE.TextureLoader().load('/assets/logo-infinityplay.png?v=16', t => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(8, stage.renderer.capabilities.getMaxAnisotropy());
    stage.render();
  });

  const edgeMetal = new THREE.MeshStandardMaterial({
    color: '#1b202d',
    roughness: .24,
    metalness: .82
  });
  const logoMat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: .3,
    metalness: .22
  });

  const badge = new THREE.Mesh(
    new THREE.BoxGeometry(2.3, 2.3, .22),
    [edgeMetal, edgeMetal, edgeMetal, edgeMetal, logoMat, logoMat]
  );
  emblem.add(badge);

  // Cadre métallique fin + contour lumineux subtil
  const frame = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(2.44, 2.44, .28)),
    new THREE.LineBasicMaterial({ color: '#d6deec', transparent: true, opacity: .6 })
  );
  emblem.add(frame);

  // 2. Anneaux orbitaux en titane brossé (évoquant le nom InfinityPlay)
  const seg = low ? 72 : 140;
  const ringMat1 = new THREE.MeshStandardMaterial({ color: '#9ba6ba', roughness: .22, metalness: .88 });
  const ringMat2 = new THREE.MeshStandardMaterial({ color: '#68c5ff', roughness: .3, metalness: .65, emissive: '#1e5078', emissiveIntensity: .4 });

  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(2.05, .022, 16, seg), ringMat1);
  ring1.rotation.set(1.15, .35, 0);
  root.add(ring1);

  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.45, .014, 14, seg), ringMat2);
  ring2.rotation.set(1.42, -.48, .25);
  root.add(ring2);

  // 3. Grille de sol subtile en perspective (profondeur gaming high-tech)
  const grid = new THREE.GridHelper(28, 36, '#39465e', '#161b26');
  grid.position.set(0, -2.55, -2.5);
  grid.material.transparent = true;
  grid.material.opacity = .35;
  scene.add(grid);

  // Particules fines en suspension
  const N = low ? 120 : 280;
  const pts = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    pts.set([(Math.random() - .5) * 13, (Math.random() - .5) * 7, (Math.random() - .5) * 6 - 1.5], i * 3);
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
  const dust = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: '#a8bddb', size: .032, transparent: true, opacity: .55 }));
  scene.add(dust);

  let baseX = 0, baseY = .32;
  stage.onResize(s => {
    const wide = s.aspect > 1.08;
    baseX = wide ? Math.min(2.35, 1.45 + (s.aspect - 1.08) * 1.4) : 0;
    baseY = wide ? .36 : 1.55;
    camera.position.z = wide ? 9.2 : 11.4;
    emblem.scale.setScalar(wide ? .74 : .58);
    root.position.x = baseX;
    root.position.y = baseY;
  });

  stage.onFrame((s, p) => {
    const t = s.time;
    const sc = smooth(clamp01(s.scroll * 1.4));
    root.position.x = lerp(root.position.x, baseX, .08);
    root.position.y = lerp(baseY, baseY + .65, sc);

    emblem.rotation.y = Math.sin(t * .42) * .3 + p.sx * .42;
    emblem.rotation.x = Math.cos(t * .32) * .08 - p.sy * .25;
    emblem.position.y = Math.sin(t * .85) * .12;

    ring1.rotation.z = t * .14;
    ring2.rotation.z = -t * .1;
    dust.rotation.y = t * .018;
  });

  stage.ready();
  return stage;
}
