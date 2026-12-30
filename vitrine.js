import * as THREE from './lib/three.module.js';
import { toCreasedNormals } from './lib/BufferGeometryUtils.js';
import { OrbitControls } from './lib/OrbitControls.js';
const $ = s => document.querySelector(s), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

document.querySelectorAll('.steps i').forEach(e => { for (let k = 0; k < 9; k++) { const b = document.createElement('b'); if (k < e.dataset.n) b.className = 'on'; e.append(b); } });

const files = {};
/** Lit un modèle allégé par outils/modeles.py */
const get = (n, tries = 3) => fetch(`./modeles/${n}.bin`).then(r => { if (!r.ok) throw new Error(n); return r.arrayBuffer(); }).catch(e => { if (tries < 2) throw e; return new Promise(ok => setTimeout(ok, 700)).then(() => get(n, tries - 1)); });
const load = n => files[n] ||= get(n).then(b => {
  const d = new DataView(b), out = []; let o = 4;
  for (let i = d.getUint32(0, true); i--;) {
    const nv = d.getUint32(o, true), nt = d.getUint32(o + 4, true); o += 8;
    const p = new Float32Array(new Int16Array(b, o, nv * 3)).map(x => x / 100); o += Math.ceil(nv * 6 / 4) * 4;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(b, o, nt * 3), 1)); o += nt * 12;
    out.push(toCreasedNormals(g, .6));
  }
  return out;
}).catch(e => { delete files[n]; throw e; });

function scene(el, dark) {
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(devicePixelRatio, 1.75)); r.localClippingEnabled = true; r.toneMapping = THREE.ACESFilmicToneMapping; el.append(r.domElement);
  const s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 1, 6000), pivot = new THREE.Group(); s.add(pivot);
  s.add(new THREE.HemisphereLight(0xffffff, dark ? 0x101214 : 0x70777c, dark ? .9 : 2.4));
  const k = new THREE.DirectionalLight(0xffffff, dark ? 4.5 : 3.4); k.position.set(-2, 3, 2.4); s.add(k);
  const rim = new THREE.DirectionalLight(0xdfe8ee, dark ? 5 : 1); rim.position.set(3, 1.2, -2.5); s.add(rim);
  const cut = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
  let visible = true; new IntersectionObserver(e => visible = e[0].isIntersecting).observe(el);
  return { r, s, cam, pivot, cut, seen: () => visible && !document.hidden };
}
const TINT = { vase: [0xd9dcde], engrenage: [0x3a4045], support: [0x7d858a], plaque: [0x24282b, 0xf2f3f4] };
const look = (n, i, cut) => new THREE.MeshStandardMaterial({ color: TINT[n][i], roughness: .52, metalness: n === 'engrenage' ? .35 : .08, side: THREE.DoubleSide, clippingPlanes: [cut] });
async function put(st, n) {
  const parts = await load(n), box = new THREE.Box3(), g = new THREE.Group(); g.rotation.x = -Math.PI / 2;
  parts.forEach((p, i) => { const m = new THREE.Mesh(p, look(n, i, st.cut)); p.computeBoundingBox(); box.union(p.boundingBox); g.add(m); });
  const c = box.getCenter(new THREE.Vector3()), z = box.getSize(new THREE.Vector3());
  g.position.set(-c.x, 0, c.y); st.pivot.children.forEach(o => o.traverse(x => x.material?.dispose())); st.pivot.clear(); st.pivot.add(g);
  return { g, w: z.x, d: z.y, h: z.z, R: z.length() / 2 };
}
const ease = t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;

/* ---------- Accueil : le vase s'imprime couche par couche ---------- */
async function hero() {
  const el = $('#hero'), st = scene(el, true), m = await put(st, 'vase'), { cam, r, s, pivot, cut } = st;
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(118, 118, 3, 96), new THREE.MeshStandardMaterial({ color: 0x1c1f21, roughness: .75, metalness: .4 })); plate.position.y = -1.6; s.add(plate);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(67, .55, 6, 120), new THREE.MeshBasicMaterial({ color: 0xffffff })); ring.rotation.x = Math.PI / 2; s.add(ring);
  const head = new THREE.Mesh(new THREE.ConeGeometry(5, 13, 24), new THREE.MeshStandardMaterial({ color: 0xcfd4d7, metalness: .8, roughness: .3 })); head.rotation.x = Math.PI; s.add(head);
  const total = Math.round(m.h / .2), label = $('#layer');
  function size() {
    const w = el.clientWidth, h = el.clientHeight, wide = w > 1000; r.setSize(w, h); cam.aspect = w / h;
    const dist = wide ? 640 : 860; cam.position.set(0, 190, dist); cam.lookAt(0, wide ? 100 : 28, 0);
    cam.setViewOffset(w, h, wide ? -w * (w / h < 1.5 ? .27 : .23) : 0, 0, w, h); cam.updateProjectionMatrix();
  }
  new ResizeObserver(size).observe(el); size();
  const T = 9000, V = {}; let t = calm ? T + 3000 : 0, last = performance.now(), done = false;
  r.setAnimationLoop(now => {
    const dt = Math.min(now - last, 50); last = now; if (!st.seen()) return; t += dt;
    const k = Math.min(t / T, 1), y = ease(k) * m.h, printing = k < 1;
    cut.constant = printing ? y : 1e4;
    ring.visible = head.visible = printing; ring.position.y = y; const a = t * .011; head.position.set(Math.cos(a) * 67, y + 7, Math.sin(a) * 67);
    if (!calm) pivot.rotation.y += dt * .00016;
    if (!done) { label.textContent = printing ? `Couche ${Math.round(k && y / .2)} sur ${total}` : `${total} couches`; done = !printing; }
    r.render(s, cam); if (calm && done) r.setAnimationLoop(now2 => { if (r.domElement.width !== V.w) { V.w = r.domElement.width; r.render(s, cam); } });
  });
}

/* ---------- Modèles à faire tourner ---------- */
async function gallery() {
  const el = $('#show'), st = scene(el, false), { cam, r, s, cut, pivot } = st; let m, t = 0, last = performance.now(), dirty = true, turn = !calm, seq = 0;
  const ctl = new OrbitControls(cam, r.domElement); ctl.enableZoom = false; ctl.enablePan = false; ctl.enableDamping = true; ctl.maxPolarAngle = 1.7; r.domElement.style.touchAction = 'pan-y'; ctl.addEventListener('start', () => turn = false);
  const frame = () => { const w = el.clientWidth, h = el.clientHeight; r.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); if (!m) return; const d = m.R / Math.sin(cam.fov * Math.PI / 360) / Math.min(1, cam.aspect) * 1.12; ctl.target.set(0, m.h / 2, 0); cam.position.set(d * .35, m.h / 2 + d * .36, d * .87); ctl.update(); };
  new ResizeObserver(frame).observe(el);
  async function pick(n) {
    const me = ++seq; document.querySelectorAll('.pick button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === n));
    await load(n); if (me !== seq) return;
    m = await put(st, n); t = calm ? 1e5 : 0; pivot.rotation.y = 0; turn = !calm; frame();
    $('#dims').textContent = [m.w, m.d, m.h].map(v => Math.round(v)).join(' x ') + ' mm';
  }
  document.querySelectorAll('.pick button').forEach(b => b.onclick = () => pick(b.dataset.m).catch(() => { $('#dims').textContent = 'Ce modèle ne se charge pas.'; }));
  const first = pick('vase').catch(() => { $('#dims').textContent = 'Ce modèle ne se charge pas.'; });
  r.setAnimationLoop(now => { const dt = Math.min(now - last, 50); last = now; if (!st.seen() || !m) return; t += dt; cut.constant = t < 1800 ? ease(t / 1800) * m.h : 1e4; if (turn) pivot.rotation.y += dt * .00025; ctl.update(); r.render(s, cam); });
  await first;
}
hero().catch(e => { console.error(e); $('.caption').hidden = true; });
new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { o.disconnect(); gallery().catch(console.error); } }, { rootMargin: '500px' }).observe($('#show'));
