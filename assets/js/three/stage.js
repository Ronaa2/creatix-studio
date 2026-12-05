// Socle commun des scènes Three.js : rendu, redimensionnement, pause hors écran,
// niveaux de qualité, pointeur lissé et progression de défilement.
import * as THREE from '../../vendor/three.module.min.js';

export { THREE };

export const NOISE_GLSL = /* glsl */`
vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;}
vec4 mod289(vec4 x){return x-floor(x*(1./289.))*289.;}
vec4 permute(vec4 x){return mod289(((x*34.)+1.)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1./6.,1./3.);const vec4 D=vec4(0.,.5,1.,2.);
  vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
  float n_=.142857142857;vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.*x_);
  vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.+1.;vec4 s1=floor(b1)*2.+1.;vec4 sh=-step(h,vec4(0.));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.);m=m*m;
  return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`;

export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp01 = v => Math.min(1, Math.max(0, v));
export const smooth = t => t * t * (3 - 2 * t);

/** Texture ronde douce, utilisée pour les halos. */
export function glowTexture(size = 128) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(.25, 'rgba(255,255,255,.45)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, size, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createStage(container, { tier = 'high', fov = 35, z = 6, alpha = true } = {}) {
  const low = tier !== 'high';
  const reduced = tier === 'static';
  const renderer = new THREE.WebGLRenderer({ antialias: !low, alpha, powerPreference: low ? 'low-power' : 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  let dprCap = low ? 1.25 : 1.75;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
  container.prepend(renderer.domElement);
  renderer.domElement.setAttribute('aria-hidden', 'true');

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov, 1, .1, 200);
  camera.position.set(0, 0, z);

  const pointer = { x: 0, y: 0, sx: 0, sy: 0, clientX: -9999, clientY: -9999, inside: false, active: false };
  const state = { width: 1, height: 1, aspect: 1, scroll: 0, time: 0, delta: 0, visible: true, running: false };
  const frames = new Set();
  const resizers = new Set();
  const clock = new THREE.Clock();
  let raf = 0, slowFrames = 0, sampled = 0;

  function resize() {
    const r = container.getBoundingClientRect();
    state.width = Math.max(1, r.width); state.height = Math.max(1, r.height);
    state.aspect = state.width / state.height;
    renderer.setSize(state.width, state.height, false);
    camera.aspect = state.aspect; camera.updateProjectionMatrix();
    resizers.forEach(fn => fn(state));
    if (!state.running) render();
  }

  function updateScroll() {
    const r = container.getBoundingClientRect();
    state.scroll = clamp01(-r.top / Math.max(1, r.height));
  }

  function render() { renderer.render(scene, camera); }

  function tick() {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(clock.getDelta(), 1 / 20);
    state.delta = dt; state.time += dt;
    pointer.sx = lerp(pointer.sx, pointer.x, 1 - Math.pow(.0015, dt));
    pointer.sy = lerp(pointer.sy, pointer.y, 1 - Math.pow(.0015, dt));
    frames.forEach(fn => fn(state, pointer));
    render();
    // Garde-fou performance : si l'appareil peine, on réduit la résolution.
    if (sampled < 240) {
      sampled++;
      if (dt > 1 / 38) slowFrames++;
      if (sampled === 240 && slowFrames > 90 && dprCap > 1) {
        dprCap = 1; renderer.setPixelRatio(1); resize();
      }
    }
  }

  function start() {
    if (reduced || state.running || !state.visible || document.hidden) return;
    state.running = true; clock.getDelta(); raf = requestAnimationFrame(tick);
  }
  function stop() { state.running = false; cancelAnimationFrame(raf); }

  const ro = new ResizeObserver(resize); ro.observe(container);
  const io = new IntersectionObserver(([e]) => { state.visible = e.isIntersecting; state.visible ? start() : stop(); }, { rootMargin: '120px' });
  io.observe(container);
  const onVis = () => (document.hidden ? stop() : start());
  document.addEventListener('visibilitychange', onVis);
  const onScroll = () => updateScroll();
  addEventListener('scroll', onScroll, { passive: true });
  const onMove = e => {
    pointer.x = (e.clientX / innerWidth) * 2 - 1;
    pointer.y = -((e.clientY / innerHeight) * 2 - 1);
    pointer.clientX = e.clientX; pointer.clientY = e.clientY;
    const r = container.getBoundingClientRect();
    pointer.inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
  };
  if (!reduced) addEventListener('pointermove', onMove, { passive: true });

  /** Coordonnées normalisées (-1..1) du pointeur relativement au canvas. */
  function localNDC(target = new THREE.Vector2()) {
    const r = container.getBoundingClientRect();
    return target.set(((pointer.clientX - r.left) / r.width) * 2 - 1, -((pointer.clientY - r.top) / r.height) * 2 + 1);
  }

  updateScroll();
  resize();

  return {
    THREE, renderer, scene, camera, pointer, state, tier, low, reduced, container,
    onFrame: fn => frames.add(fn),
    onResize: fn => { resizers.add(fn); fn(state); },
    render, start, stop, localNDC,
    ready() { container.classList.add('is-ready'); render(); start(); },
    dispose() {
      stop(); ro.disconnect(); io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      removeEventListener('scroll', onScroll); removeEventListener('pointermove', onMove);
      renderer.dispose(); renderer.domElement.remove();
    }
  };
}
