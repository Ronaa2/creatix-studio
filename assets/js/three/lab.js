// Creatix Lab — un nuage de particules qui se reconfigure entre trois « expériences » :
// sphère (donnée brute), nœud (algorithme), réseau (intelligence). Le pointeur perturbe la matière.
import { createStage, NOISE_GLSL, lerp, clamp01 } from './stage.js';

const VERT = /* glsl */`
attribute vec3 aB; attribute vec3 aC; attribute float aSeed;
uniform vec3 uW; uniform float uTime; uniform vec3 uMouse; uniform float uPR; uniform float uForce;
varying float vGlow; varying float vSeed;
${NOISE_GLSL}
void main(){
  vec3 p = position*uW.x + aB*uW.y + aC*uW.z;
  float n = snoise(p*.6 + uTime*.15 + aSeed);
  p += normalize(p+.001)*n*.12;
  vec3 d = p - uMouse; float dist = length(d);
  float push = exp(-dist*dist*1.6)*uForce;
  p += normalize(d+.0001)*push*.9;
  vec4 mv = modelViewMatrix*vec4(p,1.);
  gl_Position = projectionMatrix*mv;
  vGlow = push + smoothstep(.55,1.,n);
  vSeed = aSeed;
  gl_PointSize = (1.4 + aSeed*2.2 + push*3.)*uPR*(9./-mv.z);
}`;
const FRAG = /* glsl */`
uniform vec3 uA; uniform vec3 uB; varying float vGlow; varying float vSeed;
void main(){
  float d = length(gl_PointCoord-.5); if(d>.5) discard;
  float a = smoothstep(.5,.0,d);
  vec3 c = mix(uA, uB, vSeed) + vGlow*.6;
  gl_FragColor = vec4(c, a*(.55+vGlow*.45));
}`;

function sphere(i, n) { const y = 1 - (i / (n - 1)) * 2, r = Math.sqrt(1 - y * y), t = i * 2.399963; return [Math.cos(t) * r * 1.7, y * 1.7, Math.sin(t) * r * 1.7]; }
function knot(i, n) {
  const t = (i / n) * Math.PI * 2 * 1, p = 2, q = 3, tube = .32;
  const u = t * 1, r = .9 + .42 * Math.cos(q * u);
  const cx = r * Math.cos(p * u), cy = r * Math.sin(p * u), cz = .42 * Math.sin(q * u);
  const a = Math.random() * Math.PI * 2, rr = tube * Math.sqrt(Math.random());
  return [cx * 1.25 + Math.cos(a) * rr, cy * 1.25 + Math.sin(a) * rr, cz * 1.25 + Math.sin(a * 1.7) * rr];
}

export default function labScene(container, { tier }) {
  const stage = createStage(container, { tier, fov: 38, z: 6.2 });
  const { THREE, scene, camera, state, pointer, low } = stage;
  const N = low ? 7000 : 18000;

  // Réseau : grappes reliées (évoque un réseau de neurones)
  const hubs = Array.from({ length: 14 }, () => new THREE.Vector3().randomDirection().multiplyScalar(.6 + Math.random() * 1.3));
  const A = new Float32Array(N * 3), B = new Float32Array(N * 3), C = new Float32Array(N * 3), S = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    A.set(sphere(i, N), i * 3);
    B.set(knot(i, N), i * 3);
    const h1 = hubs[i % hubs.length], h2 = hubs[(i * 7 + 3) % hubs.length];
    const v = Math.random() < .55 ? h1.clone().lerp(h2, Math.random()) : h1.clone().add(new THREE.Vector3().randomDirection().multiplyScalar(Math.random() * .22));
    C.set([v.x, v.y, v.z], i * 3);
    S[i] = Math.random();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(A, 3));
  geo.setAttribute('aB', new THREE.BufferAttribute(B, 3));
  geo.setAttribute('aC', new THREE.BufferAttribute(C, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(S, 1));
  const mat = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uW: { value: new THREE.Vector3(1, 0, 0) }, uTime: { value: 0 }, uMouse: { value: new THREE.Vector3(99, 99, 99) }, uPR: { value: stage.renderer.getPixelRatio() }, uForce: { value: 0 }, uA: { value: new THREE.Color('#d77bff') }, uB: { value: new THREE.Color('#6b8cff') } }
  });
  const cloud = new THREE.Points(geo, mat);
  const group = new THREE.Group(); group.add(cloud); scene.add(group);

  // Arêtes du réseau, visibles en mode « réseau »
  const lp = [];
  hubs.forEach((h, i) => hubs.forEach((k, j) => { if (j > i && h.distanceTo(k) < 1.5) lp.push(h.x, h.y, h.z, k.x, k.y, k.z); }));
  const lgeo = new THREE.BufferGeometry(); lgeo.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
  const lmat = new THREE.LineBasicMaterial({ color: '#d77bff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending });
  group.add(new THREE.LineSegments(lgeo, lmat));

  let target = 0, auto = true, lastSwitch = 0;
  const w = new THREE.Vector3(1, 0, 0), goal = new THREE.Vector3();
  const buttons = [...document.querySelectorAll('[data-morph]')];
  const select = (i, manual) => {
    target = i; lastSwitch = state.time; if (manual) auto = false;
    buttons.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
    container.dispatchEvent(new CustomEvent('morph', { detail: i }));
  };
  buttons.forEach((b, i) => b.addEventListener('click', () => select(i, true)));
  select(0);

  let baseX = 0;
  stage.onResize(s => { baseX = s.aspect > 1.2 ? 1.5 : 0; camera.position.z = s.aspect > 1.2 ? 6.2 : 7.6; mat.uniforms.uPR.value = stage.renderer.getPixelRatio(); });

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3();
  stage.onFrame((s, p) => {
    if (auto && s.time - lastSwitch > 6) select((target + 1) % 3);
    goal.set(target === 0 ? 1 : 0, target === 1 ? 1 : 0, target === 2 ? 1 : 0);
    w.lerp(goal, 1 - Math.pow(.02, s.delta));
    mat.uniforms.uW.value.copy(w);
    mat.uniforms.uTime.value = s.time;
    lmat.opacity = w.z * .35;
    group.position.x = lerp(group.position.x, baseX, .05);
    group.rotation.y += s.delta * .12;
    group.rotation.x = p.sy * .25;
    group.position.y = clamp01(s.scroll) * .8;
    if (p.inside) {
      stage.localNDC(ndc); ray.setFromCamera(ndc, camera);
      if (ray.ray.intersectPlane(plane, hit)) { group.worldToLocal(hit); mat.uniforms.uMouse.value.lerp(hit, .2); }
      mat.uniforms.uForce.value = lerp(mat.uniforms.uForce.value, 1, .06);
    } else mat.uniforms.uForce.value = lerp(mat.uniforms.uForce.value, 0, .04);
  });
  stage.ready();
  return stage;
}
