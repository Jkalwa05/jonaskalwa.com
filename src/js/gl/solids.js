// Baut aus den vorberechneten 20 Schnitten (cuts.json) gefaste Körper.
import { Shape, ExtrudeGeometry, MeshPhysicalMaterial, Color } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import data from './cuts.json';
import { CYAN, MAGENTA } from './env.js';

/** Zieht einen Umriss gleichmäßig nach innen, damit zwischen den Scheiben eine echte Fuge bleibt. */
function shrinkY(points, gap) {
  const ys = points.map(p => p[1]); const a = Math.min(...ys); const b = Math.max(...ys); const c = (a + b) / 2; const k = (b - a - gap) / (b - a);
  return points.map(([x, y]) => [x, c + (y - c) * k]);
}

/**
 * @returns {{ slices: {geometry, y}[], height, width, unit }} Maße in Szeneneinheiten, Mitte im Ursprung.
 */
export function buildSlices(name, { height, depth, bevel, gap, segments = 3 }) {
  const src = data[name];
  const unit = height / (src.h[1] - src.h[0]);
  const cx = (src.w[0] + src.w[1]) / 2; const cy = (src.h[0] + src.h[1]) / 2;
  const slices = src.cuts.map((polys, i) => {
    const step = (src.h[1] - src.h[0]) / src.cuts.length;
    const mid = src.h[0] + step * (i + 0.5);
    const parts = polys.map(poly => {
      const pts = shrinkY(poly, gap / unit);
      const s = new Shape();
      pts.forEach(([x, y], n) => s[n ? 'lineTo' : 'moveTo']((x - cx) * unit, (y - mid) * unit));
      s.closePath();
      const g = new ExtrudeGeometry(s, { depth: depth - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: segments, steps: 1 });
      g.translate(0, 0, -(depth - bevel * 2) / 2);
      return g;
    });
    return { geometry: parts.length > 1 ? mergeGeometries(parts) : parts[0], y: (mid - cy) * unit };
  });
  return { slices, height, width: (src.w[1] - src.w[0]) * unit, unit };
}

/** Klavierlack mit leuchtenden Schnittflächen: oben Cyan, unten Magenta. */
export function lacquer({ glow, depth, rough = 0.2, crown = [0.2, 1.5] }) {
  const m = new MeshPhysicalMaterial({ color: new Color(0.045, 0.046, 0.052), metalness: 1, roughness: rough, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1 });
  m.defines = { ...m.defines, CROWN_X: crown[0].toFixed(3), CROWN_Y: crown[1].toFixed(3) };
  m.userData.uniforms = { uGlow: glow, uCyan: { value: CYAN }, uMagenta: { value: MAGENTA }, uDepth: { value: depth }, uTime: { value: 0 } };
  m.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, m.userData.uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLocal; varying vec3 vLocalN; varying vec3 vBx; varying vec3 vBy;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLocal = position; vLocalN = normal; vBx = normalMatrix * vec3(1., 0., 0.); vBy = normalMatrix * vec3(0., 1., 0.);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vLocal; varying vec3 vLocalN; varying vec3 vBx; varying vec3 vBy;
uniform float uGlow; uniform float uDepth; uniform float uTime; uniform vec3 uCyan; uniform vec3 uMagenta;`)
      // Die Flächen sind minimal gewölbt, dadurch laufen die Lichter über das ganze Objekt statt je Fläche stehenzubleiben.
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
float facing = 1. - smoothstep(.5, .9, abs(vLocalN.y));
normal = normalize(normal + (vBx * vLocal.x * CROWN_X + vBy * vLocal.y * CROWN_Y) * facing);`)
      .replace('#include <clearcoat_normal_fragment_maps>', '#include <clearcoat_normal_fragment_maps>\nclearcoatNormal = normal;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
{
  float cut = smoothstep(.86, .99, abs(vLocalN.y));
  vec3 tone = vLocalN.y > 0. ? uCyan : uMagenta;
  // Feine Messlinien wie beim Scan, die langsam durch die Schnittfläche wandern.
  float z = vLocal.z / uDepth + .5;
  float w = fwidth(vLocal.x * 9.) * 1.2;
  float grid = smoothstep(w, 0., abs(fract(vLocal.x * 9. + uTime * .08) - .5) - .012);
  float edge = pow(clamp(abs(z - .5) * 2., 0., 1.), 6.);
  float body = .10 + .55 * edge + .5 * grid;
  totalEmissiveRadiance += tone * cut * body * uGlow;
}`);
  };
  return m;
}
