// Studio — Scène 3D fidèle à l'identité Creatix Studio :
// le véritable logo Creatix intégré dans un monolithe 3D vitré & métallique,
// entouré d'une vague filaire fluide (écho direct au logo) et de prismes architecturaux.
import { createStage, lerp, clamp01, smooth } from './stage.js';

export default function studioLogoScene(container, { tier }) {
  const stage = createStage(container, { tier, fov: 32, z: 8.5 });
  const { THREE, scene, camera, low } = stage;

  // Éclairage studio violet / bleu / cyan (palette du logo)
  scene.add(new THREE.HemisphereLight('#c8d8ff', '#070810', 1.2));
  const key = new THREE.DirectionalLight('#ffffff', 2.2);
  key.position.set(-4, 5, 7);
  scene.add(key);
  const rimCyan = new THREE.PointLight('#4fe0e6', 45, 24);
  rimCyan.position.set(4.2, -1.5, 4);
  scene.add(rimCyan);
  const rimViolet = new THREE.PointLight('#9b7bff', 45, 24);
  rimViolet.position.set(-4.2, 2.2, 3.5);
  scene.add(rimViolet);

  const root = new THREE.Group();
  scene.add(root);

  // 1. Monolithe 3D portant le véritable logo Creatix Studio
  const emblem = new THREE.Group();
  root.add(emblem);

  const tex = new THREE.TextureLoader().load('/assets/logo-creatix.png', t => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = Math.min(8, stage.renderer.capabilities.getMaxAnisotropy());
    stage.render();
  });

  const slabMat = new THREE.MeshStandardMaterial({
    color: '#111524',
    roughness: .22,
    metalness: .72
  });
  const logoFaceMat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: .28,
    metalness: .12,
    emissive: new THREE.Color('#2a3566'),
    emissiveMap: tex,
    emissiveIntensity: .32
  });

  // Dalle centrale (bords métalliques + face avant/arrière avec le vrai logo)
  const slab = new THREE.Mesh(
    new THREE.BoxGeometry(2.55, 2.55, .18),
    [slabMat, slabMat, slabMat, slabMat, logoFaceMat, logoFaceMat]
  );
  emblem.add(slab);

  // Cadre lumineux fin autour du logo
  const frameGeo = new THREE.EdgesGeometry(new THREE.BoxGeometry(2.68, 2.68, .24));
  const frameMat = new THREE.LineBasicMaterial({ color: '#70d8ff', transparent: true, opacity: .65 });
  emblem.add(new THREE.LineSegments(frameGeo, frameMat));

  // Double cadre flottant en profondeur
  const haloFrame = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(3.05, 3.05, .02)),
    new THREE.LineBasicMaterial({ color: '#9b7bff', transparent: true, opacity: .28 })
  );
  haloFrame.position.z = -.32;
  emblem.add(haloFrame);

  // 2. Vague filaire fluide en 3D (référence directe à la vague du logo Creatix)
  const waveLines = low ? 12 : 20;
  const waveSegs = low ? 48 : 80;
  const waveGroup = new THREE.Group();
  waveGroup.position.set(0, -.35, -.6);
  root.add(waveGroup);

  const waves = [];
  for (let l = 0; l < waveLines; l++) {
    const f = l / (waveLines - 1);
    const positions = new Float32Array((waveSegs + 1) * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const col = new THREE.Color('#9b7bff').lerp(new THREE.Color('#4fe0e6'), f);
    const mat = new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: .14 + Math.sin(f * Math.PI) * .32 });
    const line = new THREE.Line(geo, mat);
    waveGroup.add(line);
    waves.push({ geo, f });
  }

  // 3. Prismes architecturaux translucides (écho discret aux bâtiments du logo)
  const pillars = new THREE.Group();
  root.add(pillars);
  const pillarDefs = [
    [-2.15, -.3, -.95, .36, 1.85, .36],
    [2.1, .15, -1.05, .42, 2.25, .42],
    [1.6, -.65, -1.4, .28, 1.35, .28]
  ];
  const pMat = new THREE.MeshStandardMaterial({ color: '#1b2440', roughness: .2, metalness: .65, transparent: true, opacity: .45 });
  const pEdge = new THREE.LineBasicMaterial({ color: '#5a8cff', transparent: true, opacity: .3 });
  pillarDefs.forEach(([x, y, z, w, h, d]) => {
    const g = new THREE.BoxGeometry(w, h, d);
    const m = new THREE.Mesh(g, pMat);
    m.position.set(x, y, z);
    m.add(new THREE.LineSegments(new THREE.EdgesGeometry(g), pEdge));
    pillars.add(m);
  });

  // Particules ambiantes
  const N = low ? 140 : 320;
  const pPos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    pPos.set([(Math.random() - .5) * 11, (Math.random() - .5) * 6.5, (Math.random() - .5) * 5 - 1.5], i * 3);
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const dust = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: '#9bb8ff', size: .035, transparent: true, opacity: .55 }));
  root.add(dust);

  let baseX = 0, baseY = .25;
  stage.onResize(s => {
    const wide = s.aspect > 1.15;
    baseX = wide ? Math.min(2.35, 1.45 + (s.aspect - 1.15) * 1.4) : 0;
    baseY = wide ? .38 : .85;
    camera.position.z = wide ? 8.8 : 11.2;
    emblem.scale.setScalar(wide ? .84 : .68);
    root.position.x = baseX;
    root.position.y = baseY;
  });

  function updateWaves(t) {
    waves.forEach(({ geo, f }) => {
      const arr = geo.attributes.position.array;
      const zOff = (f - .5) * 2.2;
      for (let i = 0; i <= waveSegs; i++) {
        const u = (i / waveSegs) * 2 - 1;
        const x = u * 3.8;
        const env = Math.cos(u * Math.PI * .5);
        const y = (Math.sin(u * 3.2 + t * .8 + f * 2.4) * .55 + Math.cos(u * 1.9 - t * .5 + f * 3.2) * .35) * env;
        const z = zOff + Math.sin(u * 2.4 + t * .6 + f * 4) * .35;
        arr[i * 3] = x; arr[i * 3 + 1] = y; arr[i * 3 + 2] = z;
      }
      geo.attributes.position.needsUpdate = true;
    });
  }

  stage.onFrame((s, p) => {
    const t = s.time;
    const sc = smooth(clamp01(s.scroll * 1.4));
    updateWaves(t);

    root.position.x = lerp(root.position.x, baseX, .08);
    root.position.y = lerp(baseY, baseY + .65, sc);

    emblem.rotation.y = Math.sin(t * .45) * .28 + p.sx * .42;
    emblem.rotation.x = Math.cos(t * .35) * .08 - p.sy * .28;
    emblem.position.y = Math.sin(t * .9) * .12;

    haloFrame.rotation.z = Math.sin(t * .3) * .08;
    pillars.rotation.y = p.sx * .15 + t * .03;
    dust.rotation.y = t * .02;
  });

  updateWaves(0);
  stage.ready();
  return stage;
}
