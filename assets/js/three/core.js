// Accueil — Scène 3D maîtrisée et fidèle à Creatix Studio :
// le véritable logo Creatix intégré dans un monolithe 3D architectural (verre + titane),
// accompagné d'une vague filaire fluide (écho du logo) et de 3 orbites fines (Services, Tools, Lab).
// Positionnée strictement à droite sur desktop et en haut sur mobile pour ne jamais masquer le texte.
import { createStage, glowTexture, lerp, clamp01, smooth } from './stage.js';

export default function coreScene(container, { tier }) {
  const stage = createStage(container, { tier, fov: 30, z: 9.4 });
  const { THREE, scene, camera, low } = stage;

  // Éclairage studio maîtrisé (violet / bleu / cyan)
  scene.add(new THREE.HemisphereLight('#d6e2ff', '#060812', 1.25));
  const key = new THREE.DirectionalLight('#ffffff', 2.1);
  key.position.set(-4, 6, 8);
  scene.add(key);
  const rimCyan = new THREE.PointLight('#4fe0e6', 44, 24);
  rimCyan.position.set(5, -1, 4.5);
  scene.add(rimCyan);
  const rimViolet = new THREE.PointLight('#9b7bff', 44, 24);
  rimViolet.position.set(-2, 3, 4);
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

  const edgeMat = new THREE.MeshStandardMaterial({
    color: '#131726',
    roughness: .22,
    metalness: .78
  });
  const faceMat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: .26,
    metalness: .1,
    emissive: new THREE.Color('#27335c'),
    emissiveMap: tex,
    emissiveIntensity: .26
  });

  const slab = new THREE.Mesh(
    new THREE.BoxGeometry(2.35, 2.35, .18),
    [edgeMat, edgeMat, edgeMat, edgeMat, faceMat, faceMat]
  );
  emblem.add(slab);

  // Cadre lumineux principal + cadre de profondeur
  const frameMain = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(2.48, 2.48, .24)),
    new THREE.LineBasicMaterial({ color: '#78dcff', transparent: true, opacity: .68 })
  );
  emblem.add(frameMain);

  const frameBack = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(2.86, 2.86, .02)),
    new THREE.LineBasicMaterial({ color: '#9b7bff', transparent: true, opacity: .28 })
  );
  frameBack.position.z = -.34;
  emblem.add(frameBack);

  // Halo doux derrière le monolithe
  const glow = glowTexture();
  const backGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glow, color: '#5a8cff', transparent: true, opacity: .26,
    blending: THREE.AdditiveBlending, depthWrite: false
  }));
  backGlow.scale.set(5.4, 5.4, 1);
  backGlow.position.z = -.9;
  root.add(backGlow);

  // 2. Vague filaire fine en 3D (signature visuelle du logo Creatix)
  const waveLines = low ? 9 : 15;
  const waveSegs = low ? 42 : 70;
  const waveGroup = new THREE.Group();
  waveGroup.position.set(0, -.32, -.62);
  root.add(waveGroup);

  const waves = [];
  for (let l = 0; l < waveLines; l++) {
    const f = l / (waveLines - 1);
    const arr = new Float32Array((waveSegs + 1) * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    const col = new THREE.Color('#9b7bff').lerp(new THREE.Color('#4fe0e6'), f);
    const mat = new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: .12 + Math.sin(f * Math.PI) * .28 });
    waveGroup.add(new THREE.Line(geo, mat));
    waves.push({ geo, f });
  }

  // 3. Trois orbites fines et discrètes (Services, Tools, Lab)
  const ORBITS = [
    { color: '#ffb547', r: 1.88, tilt: [1.18, .18, .28], speed: .22, phase: .5 },  // Services
    { color: '#4fe0e6', r: 2.16, tilt: [1.38, -.12, -.24], speed: .16, phase: 2.6 }, // Tools
    { color: '#d77bff', r: 2.42, tilt: [1.02, .26, .08], speed: .12, phase: 4.5 }   // Lab
  ];
  const sats = ORBITS.map(o => {
    const g = new THREE.Group();
    g.rotation.set(...o.tilt);
    root.add(g);
    const pts = [];
    for (let k = 0; k <= 128; k++) {
      const a = (k / 128) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * o.r, Math.sin(a) * o.r, 0));
    }
    const ring = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: o.color, transparent: true, opacity: .22 })
    );
    g.add(ring);
    const node = new THREE.Mesh(
      new THREE.SphereGeometry(.058, 16, 16),
      new THREE.MeshBasicMaterial({ color: o.color })
    );
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glow, color: o.color, transparent: true, opacity: .7,
      blending: THREE.AdditiveBlending, depthWrite: false
    }));
    halo.scale.setScalar(.42);
    node.add(halo);
    g.add(node);
    return { ...o, node, angle: o.phase };
  });

  // 4. Particules fines en arrière-plan
  const N = low ? 110 : 240;
  const pPos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    pPos.set([(Math.random() - .5) * 14, (Math.random() - .5) * 7.5, (Math.random() - .5) * 6 - 2.2], i * 3);
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const dust = new THREE.Points(pGeo, new THREE.PointsMaterial({ color: '#b7c7ff', size: .03, transparent: true, opacity: .45 }));
  scene.add(dust);

  // Positionnement strict : zone droite sur desktop, zone haute sur mobile
  let baseX = 2.4, baseY = .48;
  stage.onResize(s => {
    const wide = s.aspect > 1.08;
    if (wide) {
      baseX = Math.min(2.65, 1.55 + (s.aspect - 1.08) * 1.65);
      baseY = .52;
      camera.position.z = 9.4;
      root.scale.setScalar(.86);
    } else {
      baseX = 0;
      baseY = 1.65;
      camera.position.z = 11.4;
      root.scale.setScalar(.62);
    }
    root.position.set(baseX, baseY, 0);
  });

  function updateWaves(t) {
    waves.forEach(({ geo, f }) => {
      const arr = geo.attributes.position.array;
      const zOff = (f - .5) * 1.8;
      for (let i = 0; i <= waveSegs; i++) {
        const u = (i / waveSegs) * 2 - 1;
        const x = u * 3.1;
        const env = Math.cos(u * Math.PI * .5);
        const y = (Math.sin(u * 3.1 + t * .75 + f * 2.2) * .42 + Math.cos(u * 1.8 - t * .45 + f * 3.0) * .26) * env;
        const z = zOff + Math.sin(u * 2.2 + t * .55 + f * 3.6) * .28;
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
    root.position.y = lerp(baseY, baseY + .75, sc);

    emblem.rotation.y = Math.sin(t * .42) * .24 + p.sx * .32;
    emblem.rotation.x = Math.cos(t * .34) * .07 - p.sy * .2;
    emblem.position.y = Math.sin(t * .85) * .09;
    frameBack.rotation.z = Math.sin(t * .28) * .06;

    sats.forEach(o => {
      o.angle += s.delta * o.speed;
      o.node.position.set(Math.cos(o.angle) * o.r, Math.sin(o.angle) * o.r, 0);
    });

    dust.rotation.y = t * .016;
  });

  updateWaves(0);
  sats.forEach(o => o.node.position.set(Math.cos(o.angle) * o.r, Math.sin(o.angle) * o.r, 0));
  stage.ready();
  return stage;
}
