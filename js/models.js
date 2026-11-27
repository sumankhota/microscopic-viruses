/* Schematic 3D builders for the ten viruses. Each build(B) adds geometry to callout parts.
   B.add(i, geo, mode, opts)  i = callout index (or -1 for an unlabelled structure, opts.color)
   B.pair(i, fn, opts)        fn(cut) is called with the wedge (cutaway) and with null (closed)
   B.lines(geo, mode)          ink decoration lines
   B.aim(i, v)                 preferred anchor point for callout i (model coordinates)
   mode: 'both' | 'cut' (cutaway only) | 'full' (closed exterior only)
   All shapes are simplified and illustrative, not to scale. */
import * as THREE from 'three';
import { VIEW, fib, merge, orient, inWedge, sphereProfile, blobProfile, shell, onRevolution, CoilCurve, tangle, sweepShell, sweepPoint, facetPlate, icosa, rng, TAU } from './geo.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const Cyl = (rt, rb, h, s = 6, y0 = 0) => new THREE.CylinderGeometry(rt, rb, h, s).translate(0, y0 + h / 2, 0);
const Ball = (r, d = 1, at = null) => { const g = new THREE.IcosahedronGeometry(r, d); if (at) g.translate(at.x, at.y, at.z); return g; };
const beadsAlong = (curve, n, r, d = 1) => merge(Array.from({ length: n }, (_, k) => Ball(r, d, curve.getPointAt((k + 0.5) / n))));
const tube = (curve, seg, r, rs = 6) => new THREE.TubeGeometry(curve, seg, r, rs, false);
/** pick the direction from dirs closest to want */
const nearest = (dirs, want) => { const w = want.clone().normalize(); return dirs.reduce((b, d) => (d.dot(w) > b.dot(w) ? d : b), dirs[0]); };

// wedges: [a0, a1] azimuths removed in cutaway. The default camera sits at azimuth 0.25, so the
// far cut face (a1) is seen almost face-on as a section and the near one edge-on.
const W = [0.0, 1.75];
const widen = (w, k) => { const m = (w[0] + w[1]) / 2, h = (w[1] - w[0]) / 2 * k; return [m - h, m + h]; };

/* ---------------------------------------------------------------- SARS-CoV-2 */
export function sarsCov2(B) {
  const R = 1;
  const spike = merge([Cyl(0.026, 0.034, 0.17, 6), Cyl(0.1, 0.045, 0.16, 6, 0.16), Cyl(0.1, 0.1, 0.02, 6, 0.32)]);
  const dirs = fib(52, 0.18, 7);
  B.pair(0, (c) => merge(dirs.filter((d) => !inWedge(d, c, 0.14)).map((d, k) => orient(spike, d.clone().multiplyScalar(R - 0.02), d, k * 1.7))), { edges: 35 });
  B.pair(1, (c) => shell(sphereProfile(R, 0.06), { cut: c }));
  const bumps = fib(260, 0.3, 3);
  B.pair(1, (c) => merge(bumps.filter((d) => !inWedge(d, c, 0.05)).map((d) => Ball(0.026, 0, d.clone().multiplyScalar(R)))), { edges: false });
  const rna = tangle(11, 70, 0.74, 0.17);
  B.add(3, tube(rna, 900, 0.022), 'both', { edges: false });
  B.add(2, beadsAlong(rna, 44, 0.06), 'both', { edges: false });
  B.aim(0, nearest(dirs, V(-0.6, 0.75, 0.35)).clone().multiplyScalar(R + 0.33));
  B.aim(1, V(-0.82, -0.28, 0.48));
  B.aim(2, V(0.35, 0.3, 0.45));
  B.aim(3, V(0.25, -0.35, 0.45));
}

/* ---------------------------------------------------------------- Ebola */
export function ebola(B) {
  const pts = [[-0.95, -1.75], [-1.0, -0.95], [-0.9, -0.15], [-0.62, 0.58], [-0.15, 1.04], [0.45, 1.14], [0.95, 0.86], [1.12, 0.3], [0.88, -0.17], [0.42, -0.27]];
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, y]) => V(x, y + 0.25, 0)), false, 'centripetal');
  const R = 0.21, front = Math.PI / 2;
  const cutEnv = [front - 1.25, front + 1.25], cutMat = [front - 0.95, front + 0.95];
  B.pair(1, (c) => sweepShell(curve, { R, t: 0.025, nT: 210, nP: 30, cut: c ? cutEnv : null }));
  B.pair(2, (c) => sweepShell(curve, { R: R - 0.03, t: 0.022, nT: 210, nP: 30, cut: c ? cutMat : null }));
  const gp = merge([Cyl(0.011, 0.014, 0.05, 5), Cyl(0.034, 0.02, 0.04, 3, 0.045)]);
  const L = curve.getLength(), rings = Math.round(L / 0.085), per = 7, spikes = [];
  for (let i = 1; i < rings; i++) for (let j = 0; j < per; j++) {
    const u = i / rings, phi = (j + (i % 2) * 0.5) / per * TAU;
    if (u < 0.02 || u > 0.98) continue;
    spikes.push({ ...sweepPoint(curve, u, phi, R - 0.005), phi, u });
  }
  const inCut = (phi) => Math.abs(Math.atan2(Math.sin(phi - front), Math.cos(phi - front))) < 1.25 + 0.18;
  B.pair(0, (c) => merge(spikes.filter((s) => !(c && inCut(s.phi))).map((s, k) => orient(gp, s.p, s.n, k))), { edges: 35 });
  const coil = new CoilCurve(curve, (u) => 0.095 * Math.min(1, Math.min(u, 1 - u) / 0.05), Math.round(L / 0.05), 900);
  B.add(3, tube(coil, 2400, 0.028, 5), 'both', { edges: false });
  const sAim = spikes.reduce((b, s) => (s.p.x < b.p.x - 0.0 && s.p.y < -0.6 && s.n.z > -0.1 ? s : b), spikes[0]);
  B.aim(0, sAim.p.clone().addScaledVector(sAim.n, 0.08));
  B.aim(1, sweepPoint(curve, 0.18, Math.PI * 0.95, R).p);
  B.aim(2, sweepPoint(curve, 0.62, Math.PI * 0.12, R - 0.03).p);
  B.aim(3, curve.getPointAt(0.8));
}

/* ---------------------------------------------------------------- Influenza A */
export function influenza(B) {
  const R = 1;
  const ha = merge([Cyl(0.038, 0.03, 0.2, 3), Cyl(0.058, 0.044, 0.09, 3, 0.19)]);
  const na = merge([Cyl(0.013, 0.013, 0.22, 5), new THREE.BoxGeometry(0.12, 0.065, 0.12).translate(0, 0.25, 0)]);
  const dirs = fib(150, 0.2, 5);
  const isNA = (k) => k % 7 === 3;
  B.pair(0, (c) => merge(dirs.filter((d, k) => !isNA(k) && !inWedge(d, c, 0.12)).map((d, k) => orient(ha, d.clone().multiplyScalar(R - 0.01), d, k))), { edges: 35 });
  B.pair(1, (c) => merge(dirs.filter((d, k) => isNA(k) && !inWedge(d, c, 0.12)).map((d, k) => orient(na, d.clone().multiplyScalar(R - 0.01), d, k * 0.7))), { edges: 35 });
  B.pair(2, (c) => shell(sphereProfile(R, 0.05), { cut: c }));
  B.pair(2, (c) => shell(sphereProfile(R - 0.08, 0.05), { cut: c ? widen(W, 0.72) : null }));
  const segs = [], lens = [1.32, 1.28, 1.22, 1.06, 0.98, 0.9, 0.82, 0.74];
  const r = rng(4);
  lens.forEach((len, k) => {
    const a = (k - 1) / 7 * TAU, rr = k === 0 ? 0 : 0.27;
    const x = Math.sin(a) * rr, z = Math.cos(a) * rr, tilt = (r() - 0.5) * 0.25;
    const base = new THREE.LineCurve3(V(x - tilt, -len / 2 + 0.05, z), V(x + tilt, len / 2 + 0.05, z + tilt * 0.5));
    segs.push(tube(new CoilCurve(base, 0.04, Math.round(len / 0.075), 200, k), 260, 0.03, 5));
    segs.push(Ball(0.06, 1, V(x + tilt, len / 2 + 0.1, z + tilt * 0.5)));
  });
  B.add(3, merge(segs), 'both', { edges: false });
  B.aim(0, nearest(dirs.filter((d, k) => !isNA(k)), V(-0.55, 0.7, 0.45)).clone().multiplyScalar(R + 0.27));
  B.aim(1, nearest(dirs.filter((d, k) => isNA(k)), V(-0.45, -0.55, 0.7)).clone().multiplyScalar(R + 0.28));
  B.aim(2, V(-0.6, -0.65, 0.4));
  B.aim(3, V(0.2, 0.1, 0.4));
}

/* ---------------------------------------------------------------- Rabies */
export function rabies(B) {
  const R = 0.56, y0 = -1.2, yD = 0.62, t = 0.05;
  const bullet = (R, t, n = 16) => {
    const o = [V(0, y0, 0), V(R, y0, 0)];
    for (let i = 0; i <= 10; i++) o.push(V(R, y0 + (yD - y0) * i / 10, 0));
    for (let i = 1; i <= n; i++) { const a = Math.PI / 2 * i / n; o.push(V(R * Math.cos(a), yD + R * Math.sin(a), 0)); }
    const Ri = R - t, inn = [];
    for (let i = n; i >= 1; i--) { const a = Math.PI / 2 * i / n; inn.push(V(Ri * Math.cos(a), yD + Ri * Math.sin(a), 0)); }
    for (let i = 10; i >= 0; i--) inn.push(V(Ri, y0 + t + (yD - y0 - t) * i / 10, 0));
    inn.push(V(0, y0 + t, 0));
    return [...o, ...inn].map((v) => new THREE.Vector2(Math.max(0, v.x), v.y));
  };
  const cutE = [-0.65, 1.3], cutM = [-0.4, 1.05];
  B.pair(1, (c) => shell(bullet(R, t), { cut: c ? cutE : null, seg: 64 }));
  B.pair(2, (c) => shell(bullet(R - 0.065, 0.04), { cut: c ? cutM : null, seg: 64 }));
  const g = merge([Cyl(0.012, 0.015, 0.08, 5), Cyl(0.045, 0.028, 0.06, 3, 0.075)]);
  const sp = [];
  const rows = 17, per = 28;
  for (let i = 0; i < rows; i++) for (let j = 0; j < per; j++) {
    const a = (j + (i % 2) * 0.5) / per * TAU, y = y0 + 0.08 + (yD - y0 - 0.08) * i / (rows - 1);
    const n = V(Math.sin(a), 0, Math.cos(a));
    sp.push({ p: V(n.x * (R - 0.005), y, n.z * (R - 0.005)), n });
  }
  for (const d of fib(300, 0.1, 9)) if (d.y > 0.08) sp.push({ p: V(d.x * (R - 0.005), yD + d.y * (R - 0.005), d.z * (R - 0.005)), n: d });
  B.pair(0, (c) => merge(sp.filter((s) => !inWedge(s.n, c ? cutE : null, 0.13)).map((s, k) => orient(g, s.p, s.n, k))), { edges: 35 });
  const Rc = 0.33, ylo = y0 + 0.1, yhi = yD + 0.36;
  const axis = new THREE.LineCurve3(V(0, ylo, 0), V(0, yhi, 0));
  const radAt = (u) => { const y = ylo + (yhi - ylo) * u; return y <= yD ? Rc : Math.sqrt(Math.max(0.004, (R - 0.15) ** 2 - (y - yD) ** 2)) * (Rc / (R - 0.15)); };
  B.add(3, tube(new CoilCurve(axis, radAt, 30, 600), 1400, 0.042, 6), 'both', { edges: false });
  B.aim(0, V(-0.62, -0.5, 0.15));
  B.aim(1, V(-0.55, 0.1, -0.15));
  B.aim(2, V(0.45, -0.75, 0.25));
  B.aim(3, V(0.12, -0.2, 0.3));
}

/* ---------------------------------------------------------------- Dengue */
export function dengue(B) {
  const R = 1, ico = icosa(1);
  B.pair(0, (c) => shell(sphereProfile(R, 0.05), { cut: c }));
  const box = new THREE.BoxGeometry(0.46, 0.03, 0.13, 8, 1, 2);
  const rafts = [];
  for (const [i, j] of ico.edges) {
    const a = ico.verts[i], b = ico.verts[j];
    const m = a.clone().add(b).normalize(), e = b.clone().sub(a);
    e.addScaledVector(m, -e.dot(m)).normalize();
    const z = new THREE.Vector3().crossVectors(e, m).normalize();
    for (const [o, tw] of [[-0.155, 0.16], [0, -0.16], [0.155, 0.16]]) {
      const q = new THREE.Matrix4().makeBasis(e, m, z);
      const gg = box.clone().translate(0, 0, o).rotateY(tw).applyMatrix4(q).toNonIndexed();
      // bend the flat dimer onto the sphere so the rafts hug the surface like tiles
      const pa = gg.attributes.position, v = new THREE.Vector3();
      for (let k = 0; k < pa.count; k++) {
        v.fromBufferAttribute(pa, k);
        const h = v.dot(m);
        v.addScaledVector(m, R - h);
        v.normalize().multiplyScalar(R + 0.012 + h);
        pa.setXYZ(k, v.x, v.y, v.z);
      }
      gg.computeVertexNormals();
      rafts.push({ g: gg, ctr: m.clone().addScaledVector(z, o * 0.6) });
    }
  }
  B.pair(0, (c) => merge(rafts.filter((r) => !inWedge(r.ctr, c, 0.2)).map((r) => r.g)), { edges: 40 });
  B.pair(1, (c) => shell(sphereProfile(R - 0.1, 0.05), { cut: c ? widen(W, 0.75) : null }));
  B.pair(2, (c) => shell(sphereProfile(0.58, 0.07), { cut: c ? widen(W, 0.55) : null }));
  const rna = tangle(21, 46, 0.42, 0.13);
  B.add(3, tube(rna, 600, 0.026), 'both', { edges: false });
  B.aim(0, V(-0.65, 0.55, 0.5));
  B.aim(1, V(0.55, -0.55, 0.45));
  B.aim(2, V(0.3, 0.42, 0.25));
  B.aim(3, V(0.1, -0.05, 0.3));
}

/* ---------------------------------------------------------------- Measles */
export function measles(B) {
  const rho = (a) => 1 + 0.07 * Math.sin(3 * a + 0.6) + 0.05 * Math.cos(2 * a);
  const sq = 0.9;
  const cut = W;
  B.pair(2, (c) => shell(blobProfile(rho, 0.05, 40, sq), { cut: c }));
  B.pair(2, (c) => shell(blobProfile((a) => rho(a) - 0.075, 0.045, 40, sq), { cut: c ? widen(cut, 0.74) : null }));
  const H = merge([Cyl(0.012, 0.012, 0.17, 5), Ball(0.045, 1, V(0, 0.2, 0))]);
  const F = merge([Cyl(0.02, 0.02, 0.09, 5), Cyl(0.05, 0.022, 0.08, 6, 0.08)]);
  const r = rng(12), pts = [];
  for (const d of fib(230, 0.25, 12)) {
    const lat = Math.asin(d.y), a = Math.atan2(d.x, d.z);
    const p = onRevolution(rho, lat, a, sq);
    const n = p.clone().normalize();
    pts.push({ p: p.addScaledVector(n, -0.01), n, h: r() < 0.55 });
  }
  B.pair(0, (c) => merge(pts.filter((s) => s.h && !inWedge(s.p, c ? cut : null, 0.12)).map((s, k) => orient(H, s.p, s.n, k))), { edges: false });
  B.pair(1, (c) => merge(pts.filter((s) => !s.h && !inWedge(s.p, c ? cut : null, 0.12)).map((s, k) => orient(F, s.p, s.n, k))), { edges: 35 });
  const base = tangle(5, 90, 0.66, 0.16);
  const coil = new CoilCurve(base, 0.05, Math.round(base.getLength() / 0.045), 1200);
  B.add(3, tube(coil, 3600, 0.024, 5), 'both', { edges: false });
  const hp = pts.filter((s) => s.h).reduce((b, s) => (s.n.dot(V(-0.6, 0.7, 0.4).normalize()) > b.n.dot(V(-0.6, 0.7, 0.4).normalize()) ? s : b));
  const fp = pts.filter((s) => !s.h).reduce((b, s) => (s.n.dot(V(-0.8, -0.35, 0.5).normalize()) > b.n.dot(V(-0.8, -0.35, 0.5).normalize()) ? s : b));
  B.aim(0, hp.p.clone().addScaledVector(hp.n, 0.24));
  B.aim(1, fp.p.clone().addScaledVector(fp.n, 0.15));
  B.aim(2, V(0.7, -0.55, 0.5));
  B.aim(3, V(0.25, 0.25, 0.4));
}

/* ---------------------------------------------------------------- Adenovirus */
export function adenovirus(B) {
  const cam = VIEW.clone();
  // turn the icosahedron so one facet looks straight at the default camera
  const ico0 = icosa(1);
  const f0 = ico0.faces[0], n0 = ico0.verts[f0[0]].clone().add(ico0.verts[f0[1]]).add(ico0.verts[f0[2]]).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(n0, cam);
  const ico = icosa(1, q);
  const facets = ico.faces.map((f) => {
    const [a, b, c] = f.map((i) => ico.verts[i]);
    const plate = facetPlate(a, b, c, 0.075, 0.985);
    // hexon trimers drawn as a lattice of ink hexagons on each flat face (12 per face)
    const u = new THREE.Vector3().subVectors(b, a).normalize(), w = new THREE.Vector3().crossVectors(plate.normal, u);
    const segs = [];
    for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4 - i; j++) {
      const k = 4 - i - j;
      if (i === 4 || j === 4 || k === 4) continue;
      const p = a.clone().multiplyScalar(i / 4).addScaledVector(b, j / 4).addScaledVector(c, k / 4).lerp(plate.centre, 0.05).addScaledVector(plate.normal, 0.003);
      const hex = Array.from({ length: 7 }, (_, s) => { const t = s / 6 * TAU + Math.PI / 6; return p.clone().addScaledVector(u, Math.cos(t) * 0.112).addScaledVector(w, Math.sin(t) * 0.112); });
      for (let s = 0; s < 6; s++) segs.push(hex[s], hex[s + 1]);
    }
    return { geo: plate.geo, segs, open: plate.normal.dot(cam) > 0.6 };
  });
  B.pair(0, (c) => merge(facets.filter((f) => !(c && f.open)).map((f) => f.geo)), { edges: 40 });
  B.lines((c) => new THREE.BufferGeometry().setFromPoints(facets.filter((f) => !(c && f.open)).flatMap((f) => f.segs)));
  const penton = Cyl(0.13, 0.15, 0.08, 5);
  B.add(1, merge(ico.verts.map((v, k) => orient(penton, v.clone().multiplyScalar(0.955), v, 0))), 'both', { edges: 40 });
  const fiber = merge([Cyl(0.017, 0.017, 0.56, 5, 0.04), Ball(0.075, 1, V(0, 0.64, 0))]);
  B.add(2, merge(ico.verts.map((v) => orient(fiber, v.clone().multiplyScalar(0.99), v, 0))), 'both', { edges: false });
  const dna = tangle(8, 120, 0.64, 0.15);
  B.add(3, merge([tube(dna, 1600, 0.026), beadsAlong(dna, 60, 0.05)]), 'both', { edges: false });
  const pv = nearest(ico.verts, V(-0.5, 0.55, 0.6));
  const fv = nearest(ico.verts.filter((v) => v !== pv), V(-0.85, -0.3, 0.3));
  const hf = ico.faces.map((f) => f.map((i) => ico.verts[i])).map(([a, b, c]) => a.clone().add(b).add(c).multiplyScalar(1 / 3))
    .reduce((bst, m) => (m.clone().normalize().dot(V(-0.4, -0.6, 0.6).normalize()) > bst.clone().normalize().dot(V(-0.4, -0.6, 0.6).normalize()) ? m : bst));
  B.aim(0, hf);
  B.aim(1, pv.clone().multiplyScalar(1.03));
  B.aim(2, fv.clone().multiplyScalar(1.63));
  B.aim(3, cam.clone().multiplyScalar(0.3));
}

/* ---------------------------------------------------------------- Norovirus */
export function norovirus(B) {
  const R = 0.82;
  B.pair(1, (c) => shell(sphereProfile(R, 0.08), { cut: c }));
  const arch = new THREE.TorusGeometry(0.095, 0.045, 6, 10, Math.PI);
  const dirs = fib(90, 0.08, 2);
  B.pair(0, (c) => merge(dirs.filter((d) => !inWedge(d, c, 0.12)).map((d, k) => orient(arch, d.clone().multiplyScalar(R - 0.01), d, k * 2.1))), { edges: 50 });
  const rna = tangle(31, 44, 0.56, 0.13);
  B.add(2, merge([tube(rna, 600, 0.028), Ball(0.07, 1, rna.getPointAt(0))]), 'both', { edges: false });
  B.aim(0, nearest(dirs, V(-0.6, 0.6, 0.5)).clone().multiplyScalar(R + 0.12));
  B.aim(1, V(0.45, -0.5, 0.25));
  B.aim(2, V(0.15, 0.1, 0.3));
}

/* ---------------------------------------------------------------- Rotavirus A */
export function rotavirus(B) {
  const cutO = [-0.2, 1.95], cutM = widen(cutO, 0.72), cutI = widen(cutO, 0.45);
  B.pair(1, (c) => shell(sphereProfile(1, 0.07), { cut: c ? cutO : null }));
  const ring = fib(132, 0.1, 13);
  const loop = (d) => {
    const n = d.clone(), t = V(0, 1, 0).cross(n).normalize(); if (t.lengthSq() < 0.01) t.set(1, 0, 0);
    const b = n.clone().cross(t), pts = [];
    for (let k = 0; k <= 12; k++) { const a = k / 12 * TAU; pts.push(n.clone().multiplyScalar(1.002).addScaledVector(t, Math.cos(a) * 0.055).addScaledVector(b, Math.sin(a) * 0.055)); }
    const out = [];
    for (let k = 0; k < 12; k++) out.push(pts[k], pts[k + 1]);
    return out;
  };
  B.lines((c) => new THREE.BufferGeometry().setFromPoints(ring.filter((d) => !inWedge(d, c ? cutO : null, 0.06)).flatMap(loop)));
  const vp4 = merge([Cyl(0.02, 0.026, 0.2, 5), Ball(0.045, 0, V(0.035, 0.23, 0)), Ball(0.045, 0, V(-0.035, 0.23, 0))]);
  const sd = fib(60, 0.05, 6);
  B.pair(0, (c) => merge(sd.filter((d) => !inWedge(d, c ? cutO : null, 0.12)).map((d, k) => orient(vp4, d.clone().multiplyScalar(0.99), d, k))), { edges: 40 });
  B.pair(2, (c) => shell(sphereProfile(0.86, 0.09), { cut: c ? cutM : null }));
  const tri = Cyl(0.04, 0.045, 0.05, 3);
  B.pair(2, (c) => merge(fib(220, 0.06, 4).filter((d) => !inWedge(d, c ? cutM : null, 0.06)).map((d, k) => orient(tri, d.clone().multiplyScalar(0.85), d, k))), { edges: false });
  B.pair(3, (c) => shell(sphereProfile(0.66, 0.06), { cut: c ? cutI : null }));
  const segs = [];
  for (let k = 0; k < 11; k++) {
    const t = tangle(40 + k, 9, 0.5, 0.17);
    segs.push(tube(new CoilCurve(t, 0.018, Math.round(t.getLength() / 0.05), 200, k), 220, 0.015, 4));
  }
  B.add(3, merge(segs), 'both', { edges: false });
  B.aim(0, nearest(sd, V(-0.55, 0.75, 0.35)).clone().multiplyScalar(1.24));
  B.aim(1, V(-0.85, 0.3, 0.45));
  B.aim(2, V(Math.sin(cutO[0] + 0.12) * 0.86, -0.35, Math.cos(cutO[0] + 0.12) * 0.86));
  B.aim(3, V(Math.sin(cutO[1] - 0.25) * 0.66, 0.15, Math.cos(cutO[1] - 0.25) * 0.66));
}

/* ---------------------------------------------------------------- Hepatitis B */
export function hepatitisB(B) {
  const cutE = [-0.1, 1.85], cutC = [0.02, 1.7];
  B.pair(0, (c) => shell(sphereProfile(1, 0.07), { cut: c ? cutE : null }));
  const s = Cyl(0.04, 0.05, 0.07, 5);
  B.pair(0, (c) => merge(fib(170, 0.15, 3).filter((d) => !inWedge(d, c ? cutE : null, 0.08)).map((d, k) => orient(s, d.clone().multiplyScalar(0.99), d, k))), { edges: 35 });
  B.pair(1, (c) => shell(sphereProfile(0.68, 0.07), { cut: c ? cutC : null }));
  const sp = Cyl(0.022, 0.034, 0.1, 4);
  B.pair(1, (c) => merge(fib(120, 0.04, 8).filter((d) => !inWedge(d, c ? cutC : null, 0.1)).map((d, k) => orient(sp, d.clone().multiplyScalar(0.67), d, k))), { edges: 35 });
  const cam = VIEW.clone();
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), cam);
  const circle = (r, a0, a1, wob = 0) => new THREE.CatmullRomCurve3(Array.from({ length: 40 }, (_, k) => {
    const a = a0 + (a1 - a0) * k / (a1 - a0 > 6.2 ? 40 : 39); return V(Math.cos(a) * r, Math.sin(a) * r, Math.sin(a * 3) * wob).applyQuaternion(q);
  }), a1 - a0 > 6.2, 'centripetal');
  B.add(2, merge([tube(circle(0.34, 0, TAU, 0.03), 240, 0.024), tube(circle(0.4, 0.5, 0.5 + TAU * 0.72, 0.03), 200, 0.022)]), 'both', { edges: false });
  const pol = Ball(0.085, 1, V(Math.cos(0.4) * 0.38, Math.sin(0.4) * 0.38, 0).applyQuaternion(q));
  B.add(3, pol, 'both', { edges: false });
  B.aim(0, V(-0.75, 0.45, 0.5));
  B.aim(1, V(Math.sin(cutE[0] + 0.15) * 0.69, 0.3, Math.cos(cutE[0] + 0.15) * 0.69));
  B.aim(2, V(Math.cos(-0.7) * 0.34, Math.sin(-0.7) * 0.34, 0.02).applyQuaternion(q));
  B.aim(3, V(Math.cos(0.4) * 0.38, Math.sin(0.4) * 0.38, 0.06).applyQuaternion(q));
}
