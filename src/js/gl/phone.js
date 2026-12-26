// objelis: aus einer Punktwolke werden 20 Schnitte, aus den Schnitten ein CAD-Modell (71,5 × 146,7 × 7,8 mm).
import { Group, Mesh, Points, BufferGeometry, BufferAttribute, ShaderMaterial, AdditiveBlending, CylinderGeometry, TorusGeometry, LineSegments, LineBasicMaterial, PlaneGeometry, MathUtils, Vector3, DoubleSide } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';
import { buildSlices, lacquer } from './solids.js';
import { CYAN, MAGENTA } from './env.js';

const { clamp, smoothstep, lerp } = MathUtils;
const ease = x => { const c = clamp(x, 0, 1); return c * c * c * (c * (c * 6 - 15) + 10); };

export function createPhone({ height = 4.2, points = 16000 } = {}) {
  const unit = height / 146.7;
  const depth = 7.8 * unit;
  const { slices, width } = buildSlices('phone', { height, depth, bevel: 0.05, gap: 0.012, segments: 4 });
  const glow = { value: 1 };
  const material = lacquer({ glow, depth, rough: 0.22, crown: [0.16, 0.5] });
  const group = new Group();
  const n = slices.length;

  // Kamera-Insel sitzt auf den oberen Schnitten der Rückseite.
  const lens = (x, y) => {
    const parts = [
      new CylinderGeometry(0.27, 0.27, 0.07, 64), new CylinderGeometry(0.2, 0.2, 0.1, 64),
    ].map((g, i) => { g.rotateX(Math.PI / 2); g.translate(x, y, depth / 2 + 0.03 + i * 0.02); return g; });
    const ring = new TorusGeometry(0.255, 0.022, 16, 64); ring.translate(x, y, depth / 2 + 0.066); parts.push(ring);
    return parts.map(g => { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); return q; });
  };
  const lensY = height / 2 - 0.52;
  const lensGeo = mergeGeometries([...lens(-width / 2 + 0.52, lensY), ...lens(-width / 2 + 1.0, lensY - 0.5)]);
  const lenses = new Mesh(lensGeo, material);
  group.add(lenses);

  const parts = slices.map((s, i) => { const mesh = new Mesh(s.geometry, material); mesh.position.y = s.y; group.add(mesh); return { mesh, y: s.y, i }; });

  // Punktwolke von der Oberfläche der fertigen Form
  const whole = mergeGeometries([...slices.map(s => { const g = s.geometry.clone(); g.translate(0, s.y, 0); return g; }), lensGeo]);
  const sampler = new MeshSurfaceSampler(new Mesh(whole)).build();
  const pos = new Float32Array(points * 3); const rnd = new Float32Array(points * 3); const v = new Vector3();
  for (let i = 0; i < points; i++) { sampler.sample(v); v.toArray(pos, i * 3); for (let k = 0; k < 3; k++) rnd[i * 3 + k] = Math.random(); }
  const pg = new BufferGeometry(); pg.setAttribute('position', new BufferAttribute(pos, 3)); pg.setAttribute('aRnd', new BufferAttribute(rnd, 3));
  const pu = { uTime: { value: 0 }, uIn: { value: 0 }, uOut: { value: 0 }, uScan: { value: -9 }, uSize: { value: 2 }, uCyan: { value: CYAN }, uMagenta: { value: MAGENTA }, uH: { value: height } };
  const cloud = new Points(pg, new ShaderMaterial({ uniforms: pu, transparent: true, depthWrite: false, blending: AdditiveBlending,
    vertexShader: `attribute vec3 aRnd; uniform float uTime, uIn, uOut, uScan, uSize, uH; uniform vec3 uCyan, uMagenta; varying vec3 vC; varying float vA;
void main(){
  float k = clamp(uIn * 1.9 - aRnd.x * .9, 0., 1.); k = 1. - pow(1. - k, 3.);
  vec3 far = position + (aRnd - .5) * vec3(11., 9., 10.);
  vec3 p = mix(far, position, k);
  p += (aRnd.yzx - .5) * .035 * (1. - uOut) + vec3(sin(uTime * 1.3 + aRnd.x * 30.), cos(uTime * 1.1 + aRnd.y * 30.), 0.) * .008;
  float near = exp(-pow((position.y - uScan) * 5., 2.));
  float gone = smoothstep(uScan - .05, uScan + .4, position.y) ;
  vA = k * (1. - uOut) * (.8 + near * .35) * mix(1., .12 + near, gone);
  vC = mix(uCyan, uMagenta, near);
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  gl_PointSize = uSize * (1. + near * .7) * (.6 + aRnd.z * .9) * (10. / -mv.z);
  gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec3 vC; varying float vA; void main(){ float d = length(gl_PointCoord - .5); float a = smoothstep(.5, .12, d); gl_FragColor = vec4(vC * a * vA, a * vA); }` }));
  group.add(cloud);

  // Laserebene
  const plane = new Mesh(new PlaneGeometry(width * 2.1, 2.6), new ShaderMaterial({ uniforms: { uC: { value: MAGENTA }, uA: { value: 0 } }, transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending,
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform vec3 uC; uniform float uA; varying vec2 vU; void main(){ vec2 q = abs(vU - .5) * 2.; float e = max(smoothstep(.985, 1., q.x), smoothstep(.985, 1., q.y)); float f = (1. - smoothstep(.2, 1., length(q))) * .10 + e * .4; vec2 g = abs(fract(vU * vec2(24., 14.)) - .5); f += smoothstep(.47, .5, max(g.x, g.y)) * .09; gl_FragColor = vec4(uC * f * uA, f * uA); }' }));
  plane.rotation.x = -Math.PI / 2;
  group.add(plane);

  // Maßlinien
  const off = 0.34; const w2 = width / 2, h2 = height / 2, t = 0.09;
  const seg = [
    [w2 + off, -h2, 0, w2 + off, h2, 0], [w2 + off - t, -h2, 0, w2 + off + t, -h2, 0], [w2 + off - t, h2, 0, w2 + off + t, h2, 0],
    [-w2, -h2 - off, 0, w2, -h2 - off, 0], [-w2, -h2 - off - t, 0, -w2, -h2 - off + t, 0], [w2, -h2 - off - t, 0, w2, -h2 - off + t, 0],
    [-w2 - 0.2, h2, -depth / 2, -w2 - 0.2, h2, depth / 2], [-w2 - 0.2 - t, h2, -depth / 2, -w2 - 0.2 + t, h2, -depth / 2], [-w2 - 0.2 - t, h2, depth / 2, -w2 - 0.2 + t, h2, depth / 2],
  ].flat();
  const lg = new BufferGeometry(); lg.setAttribute('position', new BufferAttribute(new Float32Array(seg), 3));
  const lineMat = new LineBasicMaterial({ color: CYAN, transparent: true, opacity: 0 });
  const lines = new LineSegments(lg, lineMat);
  group.add(lines);
  const anchors = [new Vector3(w2 + off, 0, 0), new Vector3(0, -h2 - off, 0), new Vector3(-w2 - 0.72, h2, 0)];

  /** p 0..1: 0–.3 Punktwolke · .3–.66 Scan und Schnitte · .66–1 Modell */
  function update(t, p) {
    pu.uTime.value = t; material.userData.uniforms.uTime.value = t;
    pu.uIn.value = clamp(p / 0.24, 0, 1);
    const scan = clamp((p - 0.28) / 0.36, 0, 1);
    const y = lerp(height / 2 + 0.25, -height / 2 - 0.25, scan);
    pu.uScan.value = scan > 0 && scan < 1 ? y : scan >= 1 ? -99 : 99;
    pu.uOut.value = ease((p - 0.62) / 0.12);
    plane.position.y = y;
    plane.material.uniforms.uA.value = smoothstep(scan, 0, 0.04) * (1 - smoothstep(scan, 0.95, 1));
    const join = ease((p - 0.7) / 0.16);
    glow.value = lerp(1.7, 0.9, join);
    for (const s of parts) {
      const born = clamp((s.y + height / 40 - y) / 0.5, 0, 1); // Schnitt erscheint, sobald die Laserebene ihn passiert hat
      const b = ease(born);
      s.mesh.visible = b > 0.001;
      const c = (s.i - (n - 1) / 2);
      s.mesh.position.y = s.y + c * 0.036 * (1 - join) * b;
      s.mesh.scale.set(lerp(1.35, 1, b), lerp(0.05, 1, b), lerp(1.8, 1, b));
      s.mesh.rotation.y = (1 - b) * 0.8 + Math.sin(s.i * 0.7) * 0.05 * (1 - join);
    }
    const lj = ease((p - 0.78) / 0.1);
    lenses.visible = lj > 0.001; lenses.scale.setScalar(1); lenses.position.z = (1 - lj) * 1.6;
    lineMat.opacity = ease((p - 0.9) / 0.06);
    return { dims: lineMat.opacity, join };
  }
  return { group, update, anchors, setPointSize: v => { pu.uSize.value = v; } };
}
