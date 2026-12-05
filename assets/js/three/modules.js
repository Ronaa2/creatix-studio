// Creatix Tools — des modules (applications) qui s'assemblent en une grille ordonnée.
// Au défilement, les éléments dispersés se rangent ; au survol, le module visé se soulève.
import { createStage, lerp, clamp01, smooth } from './stage.js';

export default function modulesScene(container, { tier }) {
  const stage = createStage(container, { tier, fov: 30, z: 13 });
  const { THREE, scene, camera, state, low } = stage;

  scene.add(new THREE.HemisphereLight('#c4f8ff', '#0b1020', 1.8));
  const key = new THREE.DirectionalLight('#ffffff', 2.8); key.position.set(-4, 6, 8); scene.add(key);
  const rim = new THREE.PointLight('#4fe0e6', 55, 40); rim.position.set(5, -2, 6); scene.add(rim);

  const COLS = low ? 6 : 8, ROWS = low ? 4 : 5, COUNT = COLS * ROWS, GAP = 1.22;
  const geo = new THREE.BoxGeometry(1, 1, .16, 1, 1, 1);
  const mat = new THREE.MeshStandardMaterial({ color: '#1d2538', roughness: .28, metalness: .5 });
  const mesh = new THREE.InstancedMesh(geo, mat, COUNT);
  const accent = new THREE.Color('#4fe0e6'), base = new THREE.Color('#1d263b'), tmpC = new THREE.Color();
  const tiles = [];
  for (let i = 0; i < COUNT; i++) {
    const c = i % COLS, r = Math.floor(i / COLS);
    const home = new THREE.Vector3((c - (COLS - 1) / 2) * GAP, (r - (ROWS - 1) / 2) * GAP, 0);
    const scatter = new THREE.Vector3((Math.random() - .5) * 16, (Math.random() - .5) * 10, (Math.random() - .5) * 10 - 2);
    const lit = Math.random() < .2;
    tiles.push({ home, scatter, rot: new THREE.Euler(Math.random() * 3, Math.random() * 3, Math.random() * 3), lift: 0, lit, seed: Math.random() * 6 });
    mesh.setColorAt(i, lit ? accent : base);
  }
  const grid = new THREE.Group(); grid.add(mesh); scene.add(grid);

  // Liseré lumineux sous la grille
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(COLS * GAP + .4, ROWS * GAP + .4)), new THREE.LineBasicMaterial({ color: '#4fe0e6', transparent: true, opacity: 0 }));
  edges.position.z = -.2; grid.add(edges);

  const dummy = new THREE.Object3D(), ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let assembled = 0, hovered = -1, intro = 0;
  stage.onResize(s => { camera.position.z = s.aspect < 1 ? 13 + (1 - s.aspect) * 14 : 13; });

  stage.onFrame((s, p) => {
    intro = Math.min(1, intro + s.delta * .45);
    const goal = clamp01(.55 + s.scroll * 1.6) * smooth(intro);
    assembled = lerp(assembled, goal, .06);
    const a = smooth(assembled);
    grid.rotation.x = lerp(-.55, -.32, a) + p.sy * .08;
    grid.rotation.y = lerp(.5, .26, a) + p.sx * .12;
    grid.position.y = -s.scroll * 1.2;
    edges.material.opacity = a * .35;

    if (p.inside) {
      stage.localNDC(ndc); ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObject(mesh, false)[0];
      hovered = hit ? hit.instanceId : -1;
      container.style.cursor = hovered >= 0 ? 'pointer' : '';
    } else hovered = -1;

    tiles.forEach((t, i) => {
      t.lift = lerp(t.lift, i === hovered ? 1 : 0, .15);
      const float = Math.sin(s.time * .8 + t.seed) * .05;
      dummy.position.lerpVectors(t.scatter, t.home, a);
      dummy.position.z += t.lift * .7 + float * (1 - a * .6);
      dummy.rotation.set(t.rot.x * (1 - a), t.rot.y * (1 - a), t.rot.z * (1 - a));
      dummy.scale.setScalar(1 + t.lift * .08);
      dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix);
      tmpC.copy(t.lit ? accent : base).lerp(accent, t.lift * .8);
      mesh.setColorAt(i, tmpC);
    });
    mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true;
  });
  if (stage.reduced) { assembled = 1; intro = 1; }
  stage.ready();
  if (stage.reduced) { stage.state.time = 0; }
  return stage;
}
