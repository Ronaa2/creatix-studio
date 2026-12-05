// Creatix Services — un chantier en cours : une structure filaire qui se construit
// segment par segment sans jamais être achevée (la branche est en préparation).
import { createStage, lerp, clamp01 } from './stage.js';

const VERT = /* glsl */`
attribute float aOrder; varying float vOrder; varying vec3 vPos;
void main(){ vOrder = aOrder; vPos = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
const FRAG = /* glsl */`
uniform float uProgress; uniform vec3 uCol; uniform vec3 uHot; uniform float uTime;
varying float vOrder;
void main(){
  float d = uProgress - vOrder;
  if(d < 0.) {
    // Plan de construction : pointillés très discrets
    if(mod(gl_FragCoord.x + gl_FragCoord.y, 7.) > 1.5) discard;
    gl_FragColor = vec4(uCol, .07); return;
  }
  float hot = exp(-d*38.);
  vec3 c = mix(uCol, uHot, hot);
  gl_FragColor = vec4(c, .32 + hot*.68);
}`;

export default function scaffoldScene(container, { tier }) {
  const stage = createStage(container, { tier, fov: 34, z: 11 });
  const { THREE, scene, camera, low } = stage;
  const n = low ? 4 : 5, s = 1, half = (n * s) / 2;
  const pos = [], order = [];
  // Segments d'une structure en treillis ; l'ordre de construction monte du sol vers le haut.
  const push = (a, b) => {
    pos.push(...a, ...b);
    const o = ((a[1] + b[1]) / 2 + half) / (n * s) + Math.random() * .08;
    order.push(o, o);
  };
  for (let x = 0; x <= n; x++) for (let y = 0; y <= n; y++) for (let z = 0; z <= n; z++) {
    const P = [x * s - half, y * s - half, z * s - half];
    const edge = (x === 0 || x === n) + (z === 0 || z === n);
    if (x < n && (y === 0 || edge > 0 || y % 2 === 0)) push(P, [P[0] + s, P[1], P[2]]);
    if (z < n && (y === 0 || edge > 0 || y % 2 === 0)) push(P, [P[0], P[1], P[2] + s]);
    if (y < n && edge > 0) push(P, [P[0], P[1] + s, P[2]]);
    if (y < n && x < n && edge > 0 && (x + y) % 2 === 0 && (z === 0 || z === n)) push(P, [P[0] + s, P[1] + s, P[2]]);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('aOrder', new THREE.Float32BufferAttribute(order, 1));
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uProgress: { value: 0 }, uCol: { value: new THREE.Color('#ffb547') }, uHot: { value: new THREE.Color('#fff2d6') }, uTime: { value: 0 } } });
  const frame = new THREE.LineSegments(geo, mat);
  const group = new THREE.Group(); group.add(frame); scene.add(group);

  // Sol : grille technique
  const floor = new THREE.GridHelper(18, 36, '#ffb547', '#2a2117');
  floor.material.transparent = true; floor.material.opacity = .18; floor.position.y = -half - .02; group.add(floor);

  // Point de « soudure » qui parcourt le front de construction
  const spark = new THREE.Mesh(new THREE.SphereGeometry(.05, 12, 12), new THREE.MeshBasicMaterial({ color: '#fff2d6' }));
  group.add(spark);

  let progress = 0, baseX = 0;
  stage.onResize(st => { baseX = st.aspect > 1.2 ? 2.4 : 0; camera.position.z = st.aspect > 1.2 ? 11 : 15; camera.position.y = st.aspect > 1.2 ? 2 : 3; camera.lookAt(0, 0, 0); });

  stage.onFrame((st, p) => {
    // Le chantier avance doucement avec le temps et le défilement, mais plafonne à ~78 % : il n'est pas terminé.
    const goal = Math.min(.78, .3 + (st.time % 30) / 30 * .25 + st.scroll * .6);
    progress = lerp(progress, goal, .03);
    mat.uniforms.uProgress.value = progress;
    group.position.x = lerp(group.position.x, baseX, .05);
    group.rotation.y = st.time * .07 + p.sx * .3;
    group.rotation.x = p.sy * .08;
    const a = st.time * 2.4;
    spark.position.set(Math.cos(a) * half, progress * n * s - half, Math.sin(a * .7) * half);
    spark.scale.setScalar(1 + Math.sin(st.time * 20) * .4);
  });
  if (stage.reduced) { progress = .7; mat.uniforms.uProgress.value = .7; }
  stage.ready();
  return stage;
}
