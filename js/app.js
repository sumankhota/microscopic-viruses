/* Microscopic Viruses: the atlas page. Rendering follows the Inkworks kit (toon parts, ink feature
   edges, constant-pixel silhouette outlines, flat light, no shadows), adapted from a cycle-driven
   machine to a gallery of still specimens with occlusion-aware callouts. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { SPECIMENS } from './specimens.js';
import { VIEW } from './geo.js';

const INK = new THREE.Color('#2a251f');
const HL = '#c4583c';
const FOV = 28;
const VIEW_DIR = VIEW.clone();
const $ = (s) => document.querySelector(s);
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const pad2 = (n) => String(n).padStart(2, '0');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ------------------------------------------------------------ ink kit */
const ramp = new THREE.DataTexture(new Uint8Array([150, 150, 150, 255, 205, 205, 205, 255, 255, 255, 255, 255]), 3, 1);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
const toon = (hex) => new THREE.MeshToonMaterial({ color: hex, gradientMap: ramp, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
const lineMat = new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.8 });
const decoMat = new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.45 });
const outlineMat = new THREE.ShaderMaterial({
  uniforms: { uColor: { value: INK.clone() }, uPx: { value: 0.002 } },
  vertexShader: `uniform float uPx; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vec3 n = normalize(normalMatrix * normal); mv.xyz += n * uPx * max(-mv.z, 0.1); gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `uniform vec3 uColor; void main(){ gl_FragColor = vec4(uColor, 1.0); }`,
  side: THREE.BackSide,
});
const pxToU = (px, h) => px * 2 * Math.tan(FOV * Math.PI / 360) / Math.max(1, h);

function inkPart(geo, mat, { edges = 30, outline = true } = {}) {
  const g = new THREE.Group();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData.pick = true;
  g.add(mesh);
  if (edges) g.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, edges), lineMat));
  if (outline) g.add(new THREE.Mesh(geo, outlineMat));
  return { group: g, mesh };
}

/* ------------------------------------------------------------ model building */
const models = new Map();
function buildModel(spec) {
  if (models.has(spec.id)) return models.get(spec.id);
  const root = new THREE.Group();
  if (spec.rot) root.rotation.set(...spec.rot);
  const parts = spec.parts.map((p, i) => ({ i, name: p.name, base: new THREE.Color(p.color), mat: toon(p.color), objs: [], aim: new THREE.Vector3() }));
  const extra = { objs: [] };
  const target = (i) => (i >= 0 ? parts[i] : extra);
  const B = {
    add(i, geo, mode = 'both', opts = {}) {
      const t = target(i), mat = i >= 0 ? t.mat : toon(opts.color || '#d9d3c4');
      const { group, mesh } = inkPart(geo, mat, opts);
      mesh.userData.part = i;
      group.userData.mode = mode;
      t.objs.push({ group, mesh, mode });
      root.add(group);
    },
    pair(i, fn, opts = {}) { B.add(i, fn(null), 'full', opts); B.add(i, fn([...(this.W || [-0.3, 1.4])]) , 'cut', opts); },
    lines(fn) {
      for (const [mode, c] of [['full', null], ['cut', true]]) {
        const l = new THREE.LineSegments(fn(c), decoMat); l.userData.mode = mode; root.add(l); extra.objs.push({ group: l, mode });
      }
    },
    aim(i, v) { parts[i].aim.copy(v); },
    W: [-0.3, 1.4],
  };
  // pair() passes the default wedge; models that need their own wedge ignore the argument value and use their own.
  B.pair = (i, fn, opts = {}) => { B.add(i, fn(null), 'full', opts); B.add(i, fn([0.0, 1.75]), 'cut', opts); };
  spec.build(B);
  root.updateMatrixWorld(true);
  // candidate anchor points per part and mode, sampled from the geometry, nearest the aim first
  for (const p of parts) {
    p.cands = {};
    for (const mode of ['cut', 'full']) {
      const pts = [];
      for (const o of p.objs) {
        if (o.mode !== 'both' && o.mode !== mode) continue;
        // triangle centroids, never vertices: a ray aimed at a shared vertex or edge can slip through
        const g = o.mesh.geometry, pos = g.attributes.position, idx = g.index;
        const nTri = idx ? idx.count / 3 : pos.count / 3, step = Math.max(1, Math.floor(nTri / 1500));
        const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
        for (let t = 0; t < nTri; t += step) {
          const ia = idx ? idx.getX(t * 3) : t * 3, ib = idx ? idx.getX(t * 3 + 1) : t * 3 + 1, ic = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
          a.fromBufferAttribute(pos, ia); b.fromBufferAttribute(pos, ib); c.fromBufferAttribute(pos, ic);
          const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
          if (n.lengthSq() < 1e-12) continue;
          pts.push({ p: a.clone().add(b).add(c).multiplyScalar(1 / 3), n: n.normalize() });
        }
      }
      pts.sort((a, b) => a.p.distanceToSquared(p.aim) - b.p.distanceToSquared(p.aim));
      p.cands[mode] = pts;
    }
  }
  const box = new THREE.Box3();
  root.traverse((o) => { if (o.isMesh && o.userData.pick && o.parent.userData.mode !== 'cut') box.expandByObject(o); });
  const sphere = new THREE.Sphere(box.getCenter(new THREE.Vector3()), 0);
  const tmp = new THREE.Vector3();
  root.traverse((o) => {
    if (!(o.isMesh && o.userData.pick && o.parent.userData.mode !== 'cut')) return;
    const pos = o.geometry.attributes.position, st = Math.max(1, Math.floor(pos.count / 4000));
    for (let k = 0; k < pos.count; k += st) sphere.radius = Math.max(sphere.radius, tmp.fromBufferAttribute(pos, k).applyMatrix4(o.matrixWorld).distanceTo(sphere.center));
  });
  const m = { spec, root, parts, extra, sphere };
  models.set(spec.id, m);
  return m;
}
function applyMode(m, cut) {
  m.root.traverse((o) => { const md = o.userData.mode; if (md) o.visible = md === 'both' || (cut ? md === 'cut' : md === 'full'); });
  m.pick = [];
  m.root.traverse((o) => { if (o.isMesh && o.userData.pick && o.parent.visible) m.pick.push(o); });
}

/* ------------------------------------------------------------ state */
const params = new URLSearchParams(location.search);
const findSpec = (id) => SPECIMENS.findIndex((s) => s.id === id || s.id.replace(/-/g, '') === String(id || '').toLowerCase().replace(/[^a-z0-9]/g, ''));
const S = {
  idx: Math.max(0, findSpec(params.get('v') || location.hash.slice(1))),
  cut: params.get('cut') !== '0',
  labels: params.get('labels') !== '0',
  rotate: params.get('rotate') === '1',
  tab: params.get('tab') === 'illness' ? 'illness' : 'anatomy',
  sel: -1,
  model: null,
  vis: [],
};
const initialPart = parseInt(params.get('part') || '0', 10) - 1;

/* ------------------------------------------------------------ renderer */
const canvas = $('#gl'), stage = $('#stage');
let renderer = null;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
} catch (e) { $('#nogl').hidden = false; }
const scene = new THREE.Scene();
scene.add(new THREE.HemisphereLight(0xffffff, 0x9a8f7c, 1.55));
const sun = new THREE.DirectionalLight(0xffffff, 2.1); sun.position.set(4, 8, 6); scene.add(sun);
const camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 100);
scene.add(camera);
let controls = null;
if (renderer) {
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = 0.09; controls.enablePan = false;
  controls.rotateSpeed = 0.8; controls.zoomSpeed = 0.8; controls.autoRotateSpeed = 1.4;
}
const size = { w: 1, h: 1, compact: false };
let fitDist = 6;
function resize() {
  const r = stage.getBoundingClientRect();
  size.w = Math.max(1, r.width); size.h = Math.max(1, r.height); size.compact = window.innerWidth <= 1000;
  if (renderer) { renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setSize(size.w, size.h, false); }
  camera.aspect = size.w / size.h; camera.updateProjectionMatrix();
  outlineMat.uniforms.uPx.value = pxToU(size.compact ? 1.1 : 1.35, size.h);
  computeFit();
}
function computeFit() {
  if (!S.model) return;
  const R = S.model.sphere.radius, t = Math.tan(FOV * Math.PI / 360);
  const side = size.compact ? 30 : 200, top = size.compact ? 70 : 96;
  const halfH = Math.max(80, size.h / 2 - Math.max(30, top * 0.55)), halfW = Math.max(80, size.w / 2 - side);
  const px = Math.min(halfH, halfW) * (size.compact ? 0.86 : 0.9);
  fitDist = R * (size.h / 2) / (t * px);
  if (controls) { controls.minDistance = fitDist * 0.45; controls.maxDistance = fitDist * 2.4; }
}
let tween = null;
function home(animated) {
  const c = S.model.sphere.center.clone();
  const to = c.clone().addScaledVector(VIEW_DIR, fitDist);
  if (!animated || !controls) { camera.position.copy(to); if (controls) { controls.target.copy(c); controls.update(); } else camera.lookAt(c); tween = null; return; }
  tween = { t0: performance.now(), dur: 650, fromP: camera.position.clone(), fromT: controls.target.clone(), toP: to, toT: c };
}

/* ------------------------------------------------------------ DOM: index, chips, panel */
const thumbs = new Map();
function buildIndex() {
  const list = $('#specList'), chips = $('#specChips');
  SPECIMENS.forEach((s, i) => {
    const li = el('li');
    const b = el('button', null, `<span class="no">${pad2(i + 1)}</span><img class="th" alt="" data-th="${s.id}"><span><span class="nm">${esc(s.name)}</span><span class="ds">${esc(s.disease)}</span></span>`);
    b.dataset.spec = s.id; b.addEventListener('click', () => go(i));
    li.appendChild(b); list.appendChild(li);
    const c = el('button', null, `<img alt="" data-th="${s.id}"><span class="no">${pad2(i + 1)}</span>${esc(s.name)}`);
    c.setAttribute('role', 'tab'); c.dataset.spec = s.id; c.addEventListener('click', () => go(i));
    chips.appendChild(c);
  });
  document.querySelectorAll('img[data-th]').forEach((im) => { im.src = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=='; });
}
function renderPanel() {
  const s = SPECIMENS[S.idx];
  const a = $('#anatomy');
  a.innerHTML = `<p class="intro">${esc(s.intro)}</p>
    <dl class="facts"><div><dt>Family</dt><dd><i>${esc(s.family)}</i></dd></div><div><dt>Envelope</dt><dd>${esc(s.envelope)}</dd></div>
    <div><dt>Genome</dt><dd>${esc(s.genome)}</dd></div><div><dt>Real size</dt><dd>${esc(s.size)}</dd></div></dl>
    <div class="subhead parts"><span>Part index</span><span>${s.parts.length} labelled</span></div>
    <div class="rows">${s.parts.map((p, i) => `<div class="row" data-i="${i}"><button aria-expanded="false"><span class="n">${i + 1}</span><span>${esc(p.name)}</span><span class="st"></span></button><p class="fn">${esc(p.fn)}</p></div>`).join('')}</div>
    <p class="small">Schematic model, drawn for clarity: shapes, colours and counts are simplified and not to scale. Shape in short: ${esc(s.shape.toLowerCase())}.</p>`;
  a.querySelectorAll('.row > button').forEach((b) => b.addEventListener('click', () => { const i = +b.parentElement.dataset.i; select(S.sel === i ? -1 : i, 'row'); }));
  const il = s.illness;
  $('#illness').innerHTML = `<div class="ill">
    <div class="vd"><div><div class="k">Virus</div><div class="v">${esc(s.name)}</div><div class="alt"><i>${esc(s.family)}</i></div></div>
      <div class="arrow">&rarr;</div>
      <div class="dis"><div class="k">Causes the disease</div><div class="v">${esc(il.disease)}</div><div class="alt">${esc(il.alt)}</div></div></div>
    <p class="spread">${esc(il.spread)}</p>
    <div class="subhead"><span>Common symptoms</span></div><ul class="sx">${il.symptoms.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
    <div class="subhead"><span>Possible complications</span></div><ul class="cx">${il.complications.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
    <div class="src"><div class="subhead" style="margin-top:0"><span>Sources</span></div>${il.sources.map((x) => `<a href="${esc(x.url)}" target="_blank" rel="noopener"><span class="badge">${esc(x.org)}</span>${esc(x.title)}</a>`).join('')}</div>
    <p class="small">A plain-language summary for learning, not medical advice. If you are worried about symptoms, contact a health professional.</p></div>`;
  const pc = $('#partChips');
  pc.innerHTML = s.parts.map((p, i) => `<button data-i="${i}"><b>${i + 1}</b>${esc(p.name)}</button>`).join('');
  pc.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { const i = +b.dataset.i; select(S.sel === i ? -1 : i, 'chip'); }));
  $('#specName').textContent = s.name;
  $('#specFamily').textContent = s.family;
  $('#fig').textContent = `Plate ${pad2(S.idx + 1)} of 10`;
  document.title = `${s.name} · Microscopic Viruses`;
  document.querySelectorAll('[data-spec]').forEach((b) => {
    const on = b.dataset.spec === s.id;
    if (b.parentElement.id === 'specChips') b.setAttribute('aria-selected', on); else b.setAttribute('aria-current', on);
  });
  const chip = document.querySelector(`#specChips [data-spec="${s.id}"]`);
  if (chip && size.compact) { const p = chip.parentElement; p.scrollTo({ left: chip.offsetLeft - 8, behavior: 'auto' }); }
  setTab(S.tab, true);
}
function setTab(t, quiet) {
  S.tab = t;
  $('#anatomy').hidden = t !== 'anatomy'; $('#illness').hidden = t !== 'illness';
  $('#tabAnatomy').setAttribute('aria-selected', t === 'anatomy'); $('#tabIllness').setAttribute('aria-selected', t === 'illness');
  if (!quiet) syncUrl();
}
function syncUrl() {
  const q = new URLSearchParams();
  q.set('v', SPECIMENS[S.idx].id);
  if (S.tab === 'illness') q.set('tab', 'illness');
  if (S.sel >= 0) q.set('part', S.sel + 1);
  try { history.replaceState(null, '', `${location.pathname}?${q}`); } catch (e) { /* file:// */ }
}

/* ------------------------------------------------------------ callouts */
const marks = $('#marks'), leaders = $('#leaders');
let callEls = [];
function buildCallouts() {
  marks.innerHTML = ''; leaders.innerHTML = '';
  callEls = S.model.parts.map((p, i) => {
    const mk = el('button', 'mk off', String(i + 1)); mk.setAttribute('aria-label', `${i + 1}: ${p.name}`);
    const tag = el('button', 'tag off', `<b>${i + 1}</b>${esc(p.name)}`);
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path'); path.setAttribute('class', 'off');
    mk.addEventListener('click', () => select(i, 'marker'));
    tag.addEventListener('click', () => select(i, 'marker'));
    marks.appendChild(tag); marks.appendChild(mk); leaders.appendChild(path);
    return { mk, tag, path, prev: null, anchor: null, visible: false, w: 0 };
  });
}
const ray = new THREE.Raycaster();
const _v = new THREE.Vector3(), _d = new THREE.Vector3(), _n = new THREE.Vector3(), _n2 = new THREE.Vector3(), _cam = new THREE.Vector3();
const normalM = new THREE.Matrix3();
function testPoint(m, i, local) {
  const wp = _v.copy(local).applyMatrix4(m.root.matrixWorld);
  _d.subVectors(wp, _cam); const dist = _d.length(); _d.multiplyScalar(1 / dist);
  ray.set(_cam, _d); ray.near = 0; ray.far = dist + 0.03;
  const hits = ray.intersectObjects(m.pick, false);
  if (!hits.length) return null;
  const h = hits[0];
  if (h.object.userData.part !== i || !h.face) return null;
  // reject grazing hits on a silhouette edge: the anchor must sit on a face that looks at the camera
  const fn = _n.copy(h.face.normal).applyMatrix3(normalM).normalize();
  if (Math.abs(fn.dot(_d)) < 0.3) return null;
  return h.point.clone();
}
function resolveAnchors() {
  const m = S.model; _cam.copy(camera.position);
  normalM.getNormalMatrix(m.root.matrixWorld);
  const inv = new THREE.Matrix4().copy(m.root.matrixWorld).invert();
  const mode = S.cut ? 'cut' : 'full';
  m.parts.forEach((p, i) => {
    const c = callEls[i];
    let hit = null;
    if (c.prev) hit = testPoint(m, i, c.prev);
    if (!hit) {
      // nearest-to-aim candidates first, then a sparse sweep over the whole part
      const list = p.cands[mode], order = [];
      for (let k = 0; k < Math.min(24, list.length); k++) order.push(k);
      const stride = Math.max(1, Math.floor(list.length / 90));
      for (let k = 24; k < list.length; k += stride) order.push(k);
      let tests = 0;
      for (const k of order) {
        const cand = list[k];
        const wp = _v.copy(cand.p).applyMatrix4(m.root.matrixWorld);
        const n = _n2.copy(cand.n).applyMatrix3(normalM).normalize();
        if (Math.abs(n.dot(_d.subVectors(_cam, wp).normalize())) < 0.3) continue;
        hit = testPoint(m, i, cand.p);
        if (hit || ++tests > 110) break;
      }
    }
    if (hit) { c.prev = hit.clone().applyMatrix4(inv); c.anchor = hit; c.visible = true; } else { c.prev = null; c.anchor = null; c.visible = false; }
  });
}
let lastCamKey = '';
function layoutCallouts(force) {
  const m = S.model; if (!m || !renderer) return;
  camera.updateMatrixWorld(); m.root.updateMatrixWorld();
  const key = camera.matrixWorld.elements.map((x) => x.toFixed(4)).join(',') + S.cut + size.w + size.h;
  if (force || key !== lastCamKey) { resolveAnchors(); lastCamKey = key; }
  const W = size.w, H = size.h;
  const ctr = m.sphere.center.clone().applyMatrix4(m.root.matrixWorld).project(camera);
  const cx = (ctr.x + 1) / 2 * W, cy = (1 - ctr.y) / 2 * H;
  const dist = camera.position.distanceTo(m.sphere.center);
  const rr = m.sphere.radius / (dist * Math.tan(FOV * Math.PI / 360)) * (H / 2);
  const pts = [];
  callEls.forEach((c, i) => {
    let ok = S.labels && c.visible;
    let x = 0, y = 0;
    if (ok) {
      const p = c.anchor.clone().project(camera);
      x = (p.x + 1) / 2 * W; y = (1 - p.y) / 2 * H;
      if (p.z > 1 || x < 4 || x > W - 4 || y < 4 || y > H - 4) ok = false;
    }
    c.shown = ok; c.x = x; c.y = y;
    c.mk.classList.toggle('off', !ok); c.mk.classList.toggle('sel', S.sel === i);
    c.tag.classList.toggle('sel', S.sel === i);
    if (ok) { c.mk.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; pts.push(c); }
  });
  if (size.compact) {
    callEls.forEach((c) => { c.tag.classList.add('off'); c.path.setAttribute('class', 'off'); });
    return;
  }
  // two columns either side of the specimen, pushed apart so tags never pile up
  const top = 118, bot = H - 34, gap = 36;
  const sides = { L: [], R: [] };
  for (const c of pts) (c.x < cx ? sides.L : sides.R).push(c);
  if (!sides.L.length && sides.R.length > 2) sides.L.push(sides.R.sort((a, b) => a.x - b.x).shift());
  if (!sides.R.length && sides.L.length > 2) sides.R.push(sides.L.sort((a, b) => b.x - a.x).shift());
  for (const [k, arr] of Object.entries(sides)) {
    arr.sort((a, b) => a.y - b.y);
    const ys = arr.map((c) => Math.min(bot, Math.max(top, c.y)));
    for (let j = 1; j < ys.length; j++) ys[j] = Math.max(ys[j], ys[j - 1] + gap);
    for (let j = ys.length - 1; j >= 0; j--) { if (ys[j] > bot - (ys.length - 1 - j) * gap) ys[j] = bot - (ys.length - 1 - j) * gap; if (j < ys.length - 1) ys[j] = Math.min(ys[j], ys[j + 1] - gap); }
    arr.forEach((c, j) => {
      if (!c.w) c.w = c.tag.offsetWidth || 150;
      const ty = Math.max(top - 20, ys[j]);
      let tx;
      if (k === 'L') { const edge = Math.min(cx - rr - 26, c.x - 46); tx = Math.max(10, edge - c.w); }
      else { const edge = Math.max(cx + rr + 26, c.x + 46); tx = Math.min(W - 10 - c.w, edge); }
      c.tag.style.transform = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) translateY(-50%)`;
      c.tag.classList.remove('off');
      const sx = k === 'L' ? tx + c.w : tx, elbow = k === 'L' ? sx + 14 : sx - 14;
      const dx = c.x - elbow, dy = c.y - ty, dd = Math.hypot(dx, dy) || 1;
      const ex = c.x - dx / dd * 11, ey = c.y - dy / dd * 11;     // stop at the marker's rim
      c.path.setAttribute('d', `M${sx.toFixed(1)} ${ty.toFixed(1)} H${elbow.toFixed(1)} L${ex.toFixed(1)} ${ey.toFixed(1)}`);
      c.path.setAttribute('class', S.sel === callEls.indexOf(c) ? 'sel' : '');
    });
  }
  callEls.forEach((c) => { if (!c.shown) { c.tag.classList.add('off'); c.path.setAttribute('class', 'off'); } });
  updateStatus();
}
function updateStatus() {
  document.querySelectorAll('#anatomy .row').forEach((r) => {
    const i = +r.dataset.i, c = callEls[i];
    r.querySelector('.st').textContent = c && !c.visible ? 'hidden in this view' : '';
  });
  document.querySelectorAll('#partChips button').forEach((b) => { const c = callEls[+b.dataset.i]; b.classList.toggle('hid', !!c && !c.visible); });
}

/* ------------------------------------------------------------ selection */
function select(i, via) {
  S.sel = i;
  const m = S.model;
  m.parts.forEach((p, k) => p.mat.color.copy(k === i ? new THREE.Color(HL) : p.base));
  document.querySelectorAll('#anatomy .row').forEach((r) => { const on = +r.dataset.i === i; r.classList.toggle('sel', on); r.querySelector('button').setAttribute('aria-expanded', on); });
  document.querySelectorAll('#partChips button').forEach((b) => b.classList.toggle('sel', +b.dataset.i === i));
  const s = SPECIMENS[S.idx], d = $('#partDetail');
  if (i >= 0) {
    d.innerHTML = `<strong>${i + 1}. ${esc(s.parts[i].name)}.</strong> ${esc(s.parts[i].fn)}${callEls[i] && !callEls[i].visible ? ' <i>(Hidden in this view: turn on Cutaway or orbit to see it.)</i>' : ''}`;
    if (via === 'marker' || via === 'chip' || via === 'pick') setTab('anatomy', true);
    const row = document.querySelector(`#anatomy .row[data-i="${i}"]`);
    if (row && !size.compact && via !== 'row') row.scrollIntoView({ block: 'nearest' });
  } else d.innerHTML = '';
  layoutCallouts(true);
  syncUrl();
}

/* ------------------------------------------------------------ specimen switching */
function go(i, { keepUrl = false } = {}) {
  S.idx = (i + SPECIMENS.length) % SPECIMENS.length;
  if (S.model) scene.remove(S.model.root);
  S.model = buildModel(SPECIMENS[S.idx]);
  scene.add(S.model.root);
  applyMode(S.model, S.cut);
  S.sel = -1;
  S.model.parts.forEach((p) => p.mat.color.copy(p.base));
  renderPanel();
  buildCallouts();
  computeFit();
  home(false);
  select(-1);
  if (!keepUrl) syncUrl();
}
function setCut(on) {
  S.cut = on; $('#tCut').setAttribute('aria-pressed', on);
  $('#viewName').textContent = on ? 'Sectional view' : 'Exterior view';
  applyMode(S.model, on); callEls.forEach((c) => { c.prev = null; });
  layoutCallouts(true);
  if (S.sel >= 0) select(S.sel, 'keep');
}

/* ------------------------------------------------------------ thumbnails (rendered from the real models) */
let thumbR = null;
function makeThumb(i) {
  const s = SPECIMENS[i];
  try {
    if (!thumbR) {
      const c = document.createElement('canvas'); c.width = c.height = 112;
      thumbR = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true });
      thumbR.setClearColor(0x000000, 0); thumbR.outputColorSpace = THREE.SRGBColorSpace; thumbR.setSize(112, 112, false);
    }
    const m = buildModel(s), wasCurrent = S.model === m;
    const sc = new THREE.Scene();
    sc.add(new THREE.HemisphereLight(0xffffff, 0x9a8f7c, 1.55)); const l = new THREE.DirectionalLight(0xffffff, 2.1); l.position.set(4, 8, 6); sc.add(l);
    const cam = new THREE.PerspectiveCamera(FOV, 1, 0.05, 100);
    const d = m.sphere.radius / Math.sin(FOV * Math.PI / 360) * 1.02;
    cam.position.copy(m.sphere.center).addScaledVector(VIEW_DIR, d); cam.lookAt(m.sphere.center);
    const prevU = outlineMat.uniforms.uPx.value;
    outlineMat.uniforms.uPx.value = pxToU(1.0, 112);
    const prevVis = []; m.root.traverse((o) => prevVis.push(o.visible));
    applyMode(m, true);
    const parent = m.root.parent; sc.add(m.root);
    const cols = m.parts.map((p) => p.mat.color.clone()); m.parts.forEach((p) => p.mat.color.copy(p.base));
    thumbR.render(sc, cam);
    m.parts.forEach((p, k) => p.mat.color.copy(cols[k]));
    sc.remove(m.root); if (parent) parent.add(m.root);
    let k = 0; m.root.traverse((o) => { o.visible = prevVis[k++]; });
    if (wasCurrent) applyMode(m, S.cut);
    outlineMat.uniforms.uPx.value = prevU;
    const url = thumbR.domElement.toDataURL('image/png');
    thumbs.set(s.id, url);
    document.querySelectorAll(`img[data-th="${s.id}"]`).forEach((im) => { im.src = url; });
  } catch (e) { /* thumbnails are decoration */ }
}
function thumbQueue() {
  let k = 0;
  const order = [S.idx, ...SPECIMENS.map((_, i) => i).filter((i) => i !== S.idx)];
  const next = () => { if (k >= order.length) { window.__atlasThumbs = true; return; } makeThumb(order[k++]); setTimeout(next, 30); };
  setTimeout(next, 120);
}

/* ------------------------------------------------------------ input */
function bindUI() {
  $('#tCut').addEventListener('click', () => setCut(!S.cut));
  $('#tLabels').addEventListener('click', () => { S.labels = !S.labels; $('#tLabels').setAttribute('aria-pressed', S.labels); layoutCallouts(true); });
  $('#tRotate').addEventListener('click', () => { S.rotate = !S.rotate; $('#tRotate').setAttribute('aria-pressed', S.rotate); if (controls) controls.autoRotate = S.rotate; });
  $('#reset').addEventListener('click', () => { home(true); });
  const zoom = (k) => { if (!controls) return; const t = controls.target, d = camera.position.clone().sub(t); const nd = THREE.MathUtils.clamp(d.length() * k, controls.minDistance, controls.maxDistance); tween = { t0: performance.now(), dur: 300, fromP: camera.position.clone(), fromT: t.clone(), toP: t.clone().addScaledVector(d.normalize(), nd), toT: t.clone() }; };
  $('#zIn').addEventListener('click', () => zoom(0.8));
  $('#zOut').addEventListener('click', () => zoom(1.25));
  $('#tabAnatomy').addEventListener('click', () => setTab('anatomy'));
  $('#tabIllness').addEventListener('click', () => setTab('illness'));
  const onResize = () => { const before = size.w + 'x' + size.h; resize(); callEls.forEach((c) => { c.w = 0; }); if (before !== size.w + 'x' + size.h && S.model && !tween) home(false); layoutCallouts(true); };
  window.addEventListener('resize', onResize);
  if (window.ResizeObserver) new ResizeObserver(onResize).observe(stage);
  window.addEventListener('hashchange', () => { const i = findSpec(location.hash.slice(1)); if (i >= 0) go(i); });
  window.addEventListener('keydown', (e) => {
    if (e.target.closest && e.target.closest('input,select,textarea')) return;
    if (e.key === 'ArrowDown' && e.altKey) go(S.idx + 1);
    if (e.key === 'ArrowUp' && e.altKey) go(S.idx - 1);
  });
  // click on the model itself selects the part under the pointer
  let down = null;
  canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; if (tween) tween = null; });
  canvas.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) { down = null; return; }
    down = null;
    const r = canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera); ray.near = 0; ray.far = 100;
    const h = ray.intersectObjects(S.model.pick, false)[0];
    if (h && h.object.userData.part >= 0) select(h.object.userData.part, 'pick');
  });
}

/* ------------------------------------------------------------ loop */
function frame(now) {
  requestAnimationFrame(frame);
  if (!renderer) return;
  if (tween) {
    const k = Math.min(1, (performance.now() - tween.t0) / tween.dur), e = k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
    camera.position.lerpVectors(tween.fromP, tween.toP, e); controls.target.lerpVectors(tween.fromT, tween.toT, e);
    if (k >= 1) tween = null;
  }
  controls.update();
  renderer.render(scene, camera);
  layoutCallouts(false);
}

/* ------------------------------------------------------------ boot */
buildIndex();
bindUI();
resize();
$('#tCut').setAttribute('aria-pressed', S.cut); $('#tLabels').setAttribute('aria-pressed', S.labels); $('#tRotate').setAttribute('aria-pressed', S.rotate);
$('#viewName').textContent = S.cut ? 'Sectional view' : 'Exterior view';
go(S.idx, { keepUrl: true });
if (controls) controls.autoRotate = S.rotate;
if (initialPart >= 0 && initialPart < S.model.parts.length) select(initialPart, 'url');
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { resize(); callEls.forEach((c) => { c.w = 0; }); layoutCallouts(true); });
requestAnimationFrame(frame);
if (renderer) thumbQueue();

window.__atlas = {
  S, SPECIMENS, go, select, setCut, setTab, home, camera, THREE, size, layout: () => { resize(); layoutCallouts(true); },
  info: () => callEls.map((c, i) => ({ i, name: S.model.parts[i].name, visible: c.visible, shown: !!c.shown, x: c.x, y: c.y, sel: S.sel === i })),
  /** for tests: which part is actually drawn under each shown marker (screen-space pick) */
  probe: () => { layoutCallouts(true); return callEls.map((c, i) => {
    if (!c.shown) return { i, shown: false };
    const ndc = new THREE.Vector2(c.x / size.w * 2 - 1, -(c.y / size.h) * 2 + 1);
    ray.setFromCamera(ndc, camera); ray.near = 0; ray.far = 100;
    const h = ray.intersectObjects(S.model.pick, false)[0];
    return { i, shown: true, hitPart: h ? h.object.userData.part : null, onSurface: h ? +h.point.distanceTo(c.anchor).toFixed(5) : null };
  }); },
  debug: (i) => { layoutCallouts(true); const c = callEls[i]; const d = c.anchor.clone().sub(camera.position); const dist = d.length(); ray.set(camera.position.clone(), d.normalize()); ray.near = 0; ray.far = 100;
    return { dist, cam: camera.position.toArray(), anchor: c.anchor.toArray(), hits: ray.intersectObjects(S.model.pick, false).slice(0, 4).map((h) => [h.object.userData.part, +h.distance.toFixed(4)]) }; },
  /** for tests: fraction of canvas pixels the model covers (rendered now, read back at once) */
  coverage: () => { renderer.render(scene, camera); const gl = renderer.getContext(); const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight; const px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); let n = 0; for (let k = 3; k < px.length; k += 16) if (px[k] > 0) n++; return n / (px.length / 16); },
  highlighted: () => S.model.parts.map((p) => '#' + p.mat.color.getHexString()),
  ready: true,
};
