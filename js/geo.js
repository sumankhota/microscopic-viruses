/* Geometry helpers for the virus models. Pure functions, no DOM. */
import * as THREE from 'three';

const { Vector2, Vector3, BufferGeometry, Float32BufferAttribute } = THREE;
const Y = new Vector3(0, 1, 0);
export const TAU = Math.PI * 2;
/** Default camera direction for every specimen (azimuth 0.25 rad, a little above). */
export const VIEW = new Vector3(0.235, 0.3, 0.92).normalize();

/** Deterministic random numbers (mulberry32). */
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** n evenly spread unit directions (Fibonacci sphere). */
export function fib(n, jitter = 0, seed = 1) {
  const r = rng(seed), out = [], g = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < n; i++) {
    const y = 1 - 2 * (i + 0.5) / n, rr = Math.sqrt(1 - y * y), t = g * i;
    const v = new Vector3(Math.cos(t) * rr, y, Math.sin(t) * rr);
    if (jitter) v.add(new Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(jitter)).normalize();
    out.push(v);
  }
  return out;
}

/** Concatenate geometries into one non-indexed geometry (position + normal). */
export function merge(geos) {
  const list = geos.filter(Boolean).map((g) => {
    const ng = g.index ? g.toNonIndexed() : g;
    if (!ng.attributes.normal) ng.computeVertexNormals();
    return ng;
  });
  let n = 0;
  for (const g of list) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
  let o = 0;
  for (const g of list) {
    pos.set(g.attributes.position.array, o * 3);
    nor.set(g.attributes.normal.array, o * 3);
    o += g.attributes.position.count;
  }
  const out = new BufferGeometry();
  out.setAttribute('position', new Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new Float32BufferAttribute(nor, 3));
  out.computeBoundingSphere();
  out.computeBoundingBox();
  return out;
}

/** Copy of geo (built along +Y from y=0) standing on pos, pointing along dir. */
export function orient(geo, pos, dir, spin = 0, scale = 1) {
  const g = geo.clone();
  if (spin) g.rotateY(spin);
  if (scale !== 1) g.scale(scale, scale, scale);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, dir.clone().normalize()));
  g.translate(pos.x, pos.y, pos.z);
  return g;
}

/** Azimuth around the Y axis, in the LatheGeometry convention (0 = +Z, PI/2 = +X). */
export const az = (p) => Math.atan2(p.x, p.z);
/** Is p inside the cut wedge [a0, a1] (azimuth), widened by margin radians? */
export function inWedge(p, cut, margin = 0) {
  if (!cut) return false;
  const mid = (cut[0] + cut[1]) / 2, half = (cut[1] - cut[0]) / 2;
  const a = az(p), d = Math.atan2(Math.sin(a - mid), Math.cos(a - mid));
  return Math.abs(d) < half + margin;
}

/** Closed 2D profile of a spherical shell: outer arc bottom to top, inner arc back down. */
export function sphereProfile(R, t, n = 28, squash = 1) {
  const out = [];
  for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + Math.PI * i / n; out.push(new Vector2(Math.max(0, R * Math.cos(a)), R * Math.sin(a) * squash)); }
  for (let i = n; i >= 0; i--) { const a = -Math.PI / 2 + Math.PI * i / n; out.push(new Vector2(Math.max(0, (R - t) * Math.cos(a)), (R - t) * Math.sin(a) * squash)); }
  return out;
}

/** Closed profile from a radius function of latitude (for lumpy, egg-like envelopes). */
export function blobProfile(rho, t, n = 36, squash = 1) {
  const out = [];
  for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + Math.PI * i / n, r = rho(a); out.push(new Vector2(Math.max(0, r * Math.cos(a)), r * Math.sin(a) * squash)); }
  for (let i = n; i >= 0; i--) { const a = -Math.PI / 2 + Math.PI * i / n, r = rho(a) - t; out.push(new Vector2(Math.max(0, r * Math.cos(a)), r * Math.sin(a) * squash)); }
  return out;
}

/**
 * A solid shell of revolution around Y from a closed profile. With cut = [a0, a1] the wedge of
 * azimuths a0..a1 is removed and both cut faces are capped, so it reads as a sectioned solid.
 */
export function shell(profile, { seg = 72, cut = null } = {}) {
  const pts = profile.map((p) => p.clone());
  pts.push(profile[0].clone());
  if (!cut) return new THREE.LatheGeometry(pts, seg);
  const [a0, a1] = cut, len = TAU - (a1 - a0);
  const lathe = new THREE.LatheGeometry(pts, Math.max(8, Math.round(seg * len / TAU)), a1, len);
  const shape = new THREE.Shape(profile.map((p) => new Vector2(p.x, p.y)));
  const capA = new THREE.ShapeGeometry(shape); capA.rotateY(a1 - Math.PI / 2);
  const capB = new THREE.ShapeGeometry(shape); capB.rotateY(a0 - Math.PI / 2);
  return merge([lathe, capA, capB]);
}

/** Point on the outer surface of a revolution profile fn(lat) at (lat, azimuth). */
export function onRevolution(rho, lat, a, squash = 1) {
  const r = rho(lat);
  return new Vector3(r * Math.cos(lat) * Math.sin(a), r * Math.sin(lat) * squash, r * Math.cos(lat) * Math.cos(a));
}

/** A curve that coils around a base curve (helical nucleocapsids, RNA segments). */
export class CoilCurve extends THREE.Curve {
  constructor(base, rad, turns, samples = 600, phase = 0) {
    super();
    this.base = base; this.turns = turns; this.n = samples; this.phase = phase;
    this.radFn = typeof rad === 'function' ? rad : () => rad;
    this.fr = base.computeFrenetFrames(samples, false);
  }
  getPoint(t, target = new Vector3()) {
    const i = Math.min(this.n, Math.max(0, Math.round(t * this.n)));
    const c = this.base.getPointAt(Math.min(1, Math.max(0, t)));
    const N = this.fr.normals[i], B = this.fr.binormals[i];
    const a = this.phase + t * this.turns * TAU, r = this.radFn(t);
    return target.copy(c).addScaledVector(N, Math.cos(a) * r).addScaledVector(B, Math.sin(a) * r);
  }
}

/** A smooth random strand that wanders inside a sphere of radius rMax. */
export function tangle(seed, n, rMax, step, start = null) {
  const r = rng(seed), pts = [];
  let p = start ? start.clone() : new Vector3((r() - 0.5) * rMax * 0.4, (r() - 0.5) * rMax * 0.4, (r() - 0.5) * rMax * 0.4);
  const d = new Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize();
  for (let i = 0; i < n; i++) {
    pts.push(p.clone());
    d.add(new Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(1.0)).normalize();
    let next = p.clone().addScaledVector(d, step);
    if (next.length() > rMax) {
      d.addScaledVector(p.clone().normalize(), -1.4).normalize();
      next = p.clone().addScaledVector(d, step);
      if (next.length() > rMax) next.setLength(rMax * 0.94);
    }
    p = next;
  }
  return new THREE.CatmullRomCurve3(pts, false, 'centripetal');
}

/**
 * A thick tube shell swept along a planar curve in the XY plane, with rounded closed ends.
 * Angle phi runs around the tube: phi = PI/2 faces +Z. cut = [p0, p1] removes that range of phi
 * and caps the two cut faces.
 */
export function sweepShell(curve, { R = 0.2, t = 0.03, nT = 240, nP = 40, cut = null, endRound = 0.06 } = {}) {
  const Z = new Vector3(0, 0, 1);
  const rad = (u, inner) => {
    const e = Math.min(u, 1 - u), k = e < endRound ? Math.sqrt(Math.max(0, 1 - (1 - e / endRound) ** 2)) : 1;
    return Math.max(0.0005, (inner ? R - t : R) * k);
  };
  const p0 = cut ? cut[1] : 0, len = cut ? TAU - (cut[1] - cut[0]) : TAU;
  const P = (u, phi, inner) => {
    const c = curve.getPointAt(u), T = curve.getTangentAt(u);
    const N = new Vector3().crossVectors(Z, T).normalize();
    const r = rad(u, inner);
    return c.addScaledVector(N, Math.cos(phi) * r).addScaledVector(Z, Math.sin(phi) * r);
  };
  const pos = [];
  const quad = (a, b, c, d) => { pos.push(...a.toArray(), ...b.toArray(), ...c.toArray(), ...a.toArray(), ...c.toArray(), ...d.toArray()); };
  const cols = nP;
  for (let i = 0; i < nT; i++) {
    const u0 = i / nT, u1 = (i + 1) / nT;
    for (let j = 0; j < cols; j++) {
      const f0 = p0 + len * j / cols, f1 = p0 + len * (j + 1) / cols;
      // outer, wound so the face normal points away from the axis
      quad(P(u0, f0, false), P(u0, f1, false), P(u1, f1, false), P(u1, f0, false));
      // inner, wound the other way
      quad(P(u0, f0, true), P(u1, f0, true), P(u1, f1, true), P(u0, f1, true));
    }
    if (cut) {
      for (const f of [p0, p0 + len]) quad(P(u0, f, false), P(u1, f, false), P(u1, f, true), P(u0, f, true));
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

/** Points on the outer surface of a sweepShell, with outward normals. */
export function sweepPoint(curve, u, phi, R) {
  const Z = new Vector3(0, 0, 1);
  const c = curve.getPointAt(u), T = curve.getTangentAt(u);
  const N = new Vector3().crossVectors(Z, T).normalize();
  const n = N.clone().multiplyScalar(Math.cos(phi)).addScaledVector(Z, Math.sin(phi)).normalize();
  return { p: c.addScaledVector(n, R), n };
}

/** A thick triangular plate (one icosahedron facet), shrunk toward its centre by gap. */
export function facetPlate(a, b, c, thick = 0.08, gap = 0.97) {
  const m = a.clone().add(b).add(c).multiplyScalar(1 / 3);
  const n = new Vector3().subVectors(b, a).cross(new Vector3().subVectors(c, a)).normalize();
  if (n.dot(m) < 0) n.negate();
  const s = (v) => m.clone().lerp(v, gap);
  const A = s(a), Bv = s(b), C = s(c);
  const A2 = A.clone().addScaledVector(n, -thick).lerp(m.clone().addScaledVector(n, -thick), 0.06);
  const B2 = Bv.clone().addScaledVector(n, -thick).lerp(m.clone().addScaledVector(n, -thick), 0.06);
  const C2 = C.clone().addScaledVector(n, -thick).lerp(m.clone().addScaledVector(n, -thick), 0.06);
  const tri = [];
  const t3 = (p, q, r) => tri.push(...p.toArray(), ...q.toArray(), ...r.toArray());
  // top (outward) and bottom
  const top = new Vector3().subVectors(Bv, A).cross(new Vector3().subVectors(C, A));
  if (top.dot(n) > 0) t3(A, Bv, C); else t3(A, C, Bv);
  if (top.dot(n) > 0) t3(A2, C2, B2); else t3(A2, B2, C2);
  for (const [p, q, p2, q2] of [[A, Bv, A2, B2], [Bv, C, B2, C2], [C, A, C2, A2]]) { t3(p, p2, q2); t3(p, q2, q); }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(tri, 3));
  g.computeVertexNormals();
  return { geo: g, centre: m, normal: n };
}

/** Unique vertices and faces of a unit icosahedron, optionally rotated. */
export function icosa(R = 1, quat = null) {
  const g = new THREE.IcosahedronGeometry(R, 0);
  const p = g.attributes.position, faces = [], verts = [];
  const key = (v) => v.toArray().map((x) => x.toFixed(4)).join(',');
  const idx = new Map();
  for (let i = 0; i < p.count; i += 3) {
    const f = [];
    for (let k = 0; k < 3; k++) {
      const v = new Vector3().fromBufferAttribute(p, i + k);
      if (quat) v.applyQuaternion(quat);
      const kk = key(v);
      if (!idx.has(kk)) { idx.set(kk, verts.length); verts.push(v); }
      f.push(idx.get(kk));
    }
    faces.push(f);
  }
  const edges = [];
  for (let i = 0; i < verts.length; i++) for (let j = i + 1; j < verts.length; j++) {
    if (verts[i].distanceTo(verts[j]) < R * 1.1) edges.push([i, j]);
  }
  return { verts, faces, edges };
}
