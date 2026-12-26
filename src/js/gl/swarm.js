// Ein Schwarm aus gefasten Blöcken, der sich in drei Leistungen verwandelt:
// 0 Staub · 1 Website · 2 Software (Datenfeld) · 3 Automatisierung (Durcheinander wird Ordnung) · 4 Staub · 5 Ring um das Porträt · 6 Jahreszahl · 7 Staub
import { Group, InstancedBufferGeometry, InstancedBufferAttribute, Mesh, MeshStandardMaterial, Color, DataTexture, FloatType, RGBAFormat, NearestFilter, Vector3 } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { CYAN, MAGENTA } from './env.js';

/** Browserfenster aus Blöcken: [x, y, z, Breite, Höhe, Tiefe, Leuchten]. Leuchten: 0 aus, 1 Cyan, 2 Magenta, 3 Weiß. */
function websiteBoxes() {
  const out = [];
  const W = 6.2, H = 4.0;
  const tile = (x, y, w, h, nx, ny, z, depth, glow = () => 0, lift = () => 0) => {
    const cw = w / nx, ch = h / ny;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const u = (i + 0.5) / nx, v = (j + 0.5) / ny;
      out.push([x + (i + 0.5) * cw, y - (j + 0.5) * ch, z + lift(u, v), cw - 0.022, ch - 0.022, depth, glow(u, v, i, j)]);
    }
  };
  // Rahmen und Kopfleiste
  tile(-W / 2, H / 2, W, 0.36, 26, 1, 0.02, 0.2);
  [2, 3, 1].forEach((g, i) => out.push([-W / 2 + 0.2 + i * 0.2, H / 2 - 0.18, 0.17, 0.1, 0.1, 0.1, g]));
  tile(-1.3, H / 2 - 0.1, 2.6, 0.16, 10, 1, 0.18, 0.08);
  // Rückwand
  tile(-W / 2, H / 2 - 0.4, W, H - 0.4, 16, 10, -0.16, 0.08);
  // Überschrift, Text, Knopf
  tile(-2.8, 1.25, 2.3, 0.3, 11, 1, 0.12, 0.26, () => 3);
  tile(-2.8, 0.88, 1.75, 0.3, 8, 1, 0.12, 0.26, () => 3);
  [2.2, 2.35, 1.5].forEach((w, i) => tile(-2.8, 0.42 - i * 0.17, w, 0.09, Math.round(w * 5), 1, 0.06, 0.1));
  tile(-2.8, -0.2, 0.95, 0.3, 5, 1, 0.2, 0.28, () => 1);
  tile(-1.75, -0.2, 0.95, 0.3, 5, 1, 0.12, 0.14);
  // Bild als Relief
  const relief = (u, v) => 0.5 * Math.exp(-((u - 0.62) ** 2 + (v - 0.42) ** 2) * 9) + 0.22 * Math.exp(-((u - 0.2) ** 2 + (v - 0.8) ** 2) * 14);
  tile(0.1, 1.28, 2.75, 1.86, 17, 12, 0.1, 0.34, (u, v) => (relief(u, v) > 0.43 ? 2 : 0), relief);
  // Drei Karten
  for (let c = 0; c < 3; c++) {
    tile(-2.8 + c * 1.92, -0.86, 1.8, 0.62, 9, 3, 0.08 + c * 0.05, 0.2, (u, v, i, j) => (c === 1 && j === 0 ? 1 : 0), (u, v) => 0.05 * Math.sin((u + c) * 5));
    tile(-2.8 + c * 1.92, -1.54, 1.3, 0.09, 6, 1, 0.08, 0.1, () => 3);
    tile(-2.8 + c * 1.92, -1.7, 1.6, 0.07, 8, 1, 0.06, 0.08);
  }
  return out;
}

/** Zerlegt ein Wort in ein Raster aus höchstens max Blöcken: [x, y, Kantenlänge, Leuchten], 7 Einheiten breit. */
function wordCells(text, max) {
  const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true });
  for (let rows = 34; rows > 8; rows--) {
    const font = `400 ${rows * 1.36}px "Kalwa Display", "Helvetica Neue", Helvetica, Arial, sans-serif`; g.font = font;
    const cols = Math.ceil(g.measureText(text).width); c.width = cols; c.height = rows; g.font = font; g.fillText(text, 0, rows);
    const d = g.getImageData(0, 0, cols, rows).data, out = [], s = 7 / cols, last = g.measureText(text.slice(0, -1)).width;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (d[(y * cols + x) * 4 + 3] > 120) out.push([(x + 0.5) * s - 3.5, (rows / 2 - y - 0.5) * s, s, x >= last ? 2 : 1]);
    if (out.length <= max) return out;
  }
  return [];
}

export function createSwarm({ side = 32 } = {}) {
  const site = websiteBoxes();
  const count = Math.max(side * side, site.length);
  const base = new RoundedBoxGeometry(1, 1, 1, 2, 0.08);
  const geo = new InstancedBufferGeometry();
  geo.index = base.index;
  for (const k of ['position', 'normal']) geo.setAttribute(k, base.attributes[k]);
  geo.instanceCount = count;
  const ids = new Float32Array(count); const rnd = new Float32Array(count * 4);
  let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < count; i++) { ids[i] = i; for (let k = 0; k < 4; k++) rnd[i * 4 + k] = r(); }
  geo.setAttribute('aId', new InstancedBufferAttribute(ids, 1));
  geo.setAttribute('aRnd', new InstancedBufferAttribute(rnd, 4));

  const digits = wordCells('2027', count);
  const data = new Float32Array(count * 3 * 4);
  for (let i = 0; i < count; i++) {
    const b = site[i];
    data.set(b ? [b[0], b[1], b[2], b[6]] : [0, 0, -0.2, 0], i * 4);
    data.set(b ? [b[3], b[4], b[5], 1] : [0, 0, 0, 0], (count + i) * 4);
    data.set(digits[i] || [0, 0, 0, 0], (count * 2 + i) * 4);
  }
  const tex = new DataTexture(data, count, 3, RGBAFormat, FloatType);
  tex.minFilter = tex.magFilter = NearestFilter; tex.needsUpdate = true;

  const uniforms = { uTime: { value: 0 }, uShape: { value: 0 }, uSide: { value: side }, uCount: { value: count }, uSite: { value: tex }, uCyan: { value: CYAN }, uMagenta: { value: MAGENTA }, uPointer: { value: new Vector3(99, 99, 0) }, uFade: { value: 1 }, uSideFree: { value: 1 } };
  const material = new MeshStandardMaterial({ color: new Color(0.05, 0.051, 0.058), metalness: 1, roughness: 0.24, envMapIntensity: 1.05 });
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>
attribute float aId; attribute vec4 aRnd;
uniform float uTime, uShape, uSide, uCount, uFade, uSideFree; uniform sampler2D uSite; uniform vec3 uPointer;
varying float vCy; varying float vMg; varying float vWh;
mat3 rotAxis(vec3 a, float t){ float c = cos(t), s = sin(t), o = 1. - c; a = normalize(a);
  return mat3(o*a.x*a.x+c, o*a.x*a.y+a.z*s, o*a.z*a.x-a.y*s, o*a.x*a.y-a.z*s, o*a.y*a.y+c, o*a.y*a.z+a.x*s, o*a.z*a.x+a.y*s, o*a.y*a.z-a.x*s, o*a.z*a.z+c); }
struct Block { vec3 p; vec3 s; vec3 g; float spin; };
// Drehung schwingt in festen Grenzen. Liefe sie endlos weiter, würden die Blöcke beim Umbau immer schneller wirbeln und flackern.
float wobble(float speed, float range){ return (aRnd.x - .5) * range + sin(uTime * speed * (.6 + aRnd.w * .8) + aRnd.y * 6.28) * .9; }
Block dust(float dir){
  Block b;
  b.p = (aRnd.xyz - .5) * vec3(21., 13., 15.) + vec3(0., 0., -1.5);
  b.p += vec3(sin(uTime * .16 + aRnd.w * 40.), cos(uTime * .13 + aRnd.x * 40.), sin(uTime * .1 + aRnd.y * 40.)) * .5;
  b.p.y += dir * 2.;
  // Links steht der Text: dort bleibt der Raum leer. Schmale Bildschirme bekommen kleinere Blöcke.
  float keep = step(.3, aRnd.w);
  b.s = vec3(mix(.035, .24, pow(aRnd.z, 3.))) * keep * mix(.55, smoothstep(-.6, 2.6, b.p.x), uSideFree);
  b.g = vec3(step(.955, aRnd.x), step(.955, aRnd.y), 0.) * 1.4;
  b.spin = wobble(.5, 3.);
  return b;
}
Block website(){
  Block b;
  vec4 a = texture2D(uSite, vec2((aId + .5) / uCount, 1. / 6.));
  vec4 c = texture2D(uSite, vec2((aId + .5) / uCount, .5));
  b.p = a.xyz; b.s = c.xyz;
  float d = length(b.p.xy - uPointer.xy);
  b.p.z += exp(-d * d * 1.4) * .55 + sin(uTime * .9 + b.p.x * 1.1 + b.p.y * .8) * .035;
  b.g = vec3(a.w == 1. ? 1.05 : 0., a.w == 2. ? 1.0 : 0., a.w == 3. ? .5 : 0.);
  b.spin = 0.;
  return b;
}
Block software(){
  Block b;
  float on = step(aId, uSide * uSide - 1.);
  vec2 q = vec2(mod(aId, uSide), floor(aId / uSide)) / (uSide - 1.) - .5;
  float cell = 6.4 / uSide;
  float w1 = sin(q.x * 7. + uTime * .7) * cos(q.y * 6. - uTime * .5);
  float w2 = sin((q.x + q.y) * 11. - uTime * .9);
  float peak = exp(-dot(q - vec2(.16, -.1), q - vec2(.16, -.1)) * 14.);
  float d = length(q * 6.4 - vec2(uPointer.x, -uPointer.y));
  float h = .16 + .5 * pow(.5 + .5 * w1, 2.) + .18 * (.5 + .5 * w2) + peak * 1.5 + exp(-d * d * 1.2) * .7;
  b.p = vec3(q.x * 6.4, h * .5 - .75, q.y * 6.4);
  b.s = vec3(cell * .84, h, cell * .84) * on;
  float top = smoothstep(1.05, 1.7, h);
  float row = step(abs(q.y * (uSide - 1.) - floor(uSide * .18)), .6);
  b.g = vec3(top * 1.05, row * 1.0 * (1. - top), 0.);
  b.spin = 0.;
  return b;
}
Block automation(){
  Block b;
  float lanes = 6.; float layers = 5.;
  float lane = mod(aId, lanes), layer = mod(floor(aId / lanes), layers);
  float t = fract(floor(aId / (lanes * layers)) / ceil(uCount / (lanes * layers)) + uTime * .028);
  float order = smoothstep(.26, .42, t);
  float x = mix(-3.1, 6.3, t);
  vec3 chaos = (aRnd.xyz - .5) * vec3(1.1, 5.2, 5.);
  chaos.yz *= mix(1., .2, smoothstep(.04, .33, t));
  vec3 tidy = vec3(0., (lane - (lanes - 1.) * .5) * .46, (layer - (layers - 1.) * .5) * .46);
  b.p = vec3(x, 0., 0.) + mix(chaos, tidy, order);
  b.s = mix(vec3(.12 + aRnd.w * .22), vec3(.27, .34, .34), order);
  float ends = smoothstep(0., .07, t) * mix(smoothstep(.76, .68, t), smoothstep(1., .94, t), uSideFree);
  b.s *= ends;
  float gate = exp(-pow((t - .345) * 24., 2.));
  b.g = vec3(order * step(.66, aRnd.y) * 1. + gate * .5, (1. - order) * step(.84, aRnd.x) * 1.1, 0.);
  b.spin = (1. - order) * wobble(.7, 3.4);
  return b;
}
Block ring(){
  Block b;
  float a = aRnd.x * 6.2832 + uTime * (.05 + aRnd.w * .05);
  float r = 1. + pow(aRnd.y, 2.) * .3;
  b.p = vec3(cos(a) * r, sin(a) * r, (aRnd.z - .5) * .5 + sin(a * 3. + uTime * .5) * .05);
  b.s = vec3(mix(.01, .07, pow(aRnd.w, 3.)));
  b.g = vec3(step(.86, aRnd.z), step(.86, aRnd.w) * step(aRnd.z, .86), 0.) * .8;
  b.spin = wobble(.6, 3.);
  return b;
}
Block digits(){
  Block b;
  vec4 a = texture2D(uSite, vec2((aId + .5) / uCount, 5. / 6.));
  if (uSideFree < .5) { float low = step(0., a.x); a.x += mix(1.75, -1.75, low); a.y += mix(1.35, -1.35, low); } // hochkant: 20 über 27
  float d = length(a.xy - uPointer.xy);
  float wave = sin(uTime * .8 + a.x * 1.3 + a.y * .7);
  b.p = vec3(a.xy, wave * .05 + exp(-d * d * 1.6) * .5);
  b.s = vec3(a.z * .88, a.z * .88, .5) * step(.001, a.z);
  b.g = vec3(a.w == 1. ? .75 + .12 * wave : 0., a.w == 2. ? 1.05 : 0., 0.);
  b.spin = 0.;
  return b;
}
Block pick(float k){ if (k < .5) return dust(-1.); if (k < 1.5) return website(); if (k < 2.5) return software(); if (k < 3.5) return automation(); if (k < 4.5) return dust(1.); if (k < 5.5) return ring(); if (k < 6.5) return digits(); return dust(1.); }
`)
      .replace('#include <beginnormal_vertex>', `
float ka = floor(uShape); float kb = min(ka + 1., 7.);
float raw = uShape - ka;
// Jeder Block startet leicht versetzt; unterwegs macht der Schwarm einen Bogen.
float m = clamp(raw * 1.7 - aRnd.w * .7, 0., 1.); m = m * m * m * (m * (m * 6. - 15.) + 10.);
Block A = pick(ka); Block B = pick(kb);
vec3 bp = mix(A.p, B.p, m); vec3 bs = mix(A.s, B.s, m) * uFade; vec3 bg = mix(A.g, B.g, m);
float arc = sin(m * 3.14159);
// Unterwegs werden die Blöcke kleiner und dunkler: So wirkt der Umbau leicht, und kein Bildfeld flackert.
bs *= 1. - .5 * arc; bg *= 1. - .6 * arc;
bp += arc * vec3(sin(aRnd.x * 40.) * 1.1, cos(aRnd.y * 40.) * 1.1, 1.2 + aRnd.z * 2.6);
float spin = mix(A.spin, B.spin, m) + arc * (aRnd.x * 1.6 - .8);
if (A.spin != 0. && B.spin == 0.) spin = A.spin * (1. - m) + arc * .9;
mat3 R = rotAxis(aRnd.xyz - .5 + vec3(.01), spin);
vec3 objectNormal = normalize(R * normal + vec3(bp.x * .12, bp.y * .1, 0.) * step(.5, abs(normal.z)) * (1. - abs(spin) / (abs(spin) + 1.)));
vCy = bg.x; vMg = bg.y; vWh = bg.z;`)
      .replace('#include <begin_vertex>', `
float rad = min(.018, min(bs.x, min(bs.y, bs.z)) * .24);
vec3 corner = sign(position) * max(bs * .5 - rad, 0.) + normal * rad;
vec3 transformed = R * corner + bp;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vCy; varying float vMg; varying float vWh; uniform vec3 uCyan; uniform vec3 uMagenta;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uCyan * vCy + uMagenta * vMg + vec3(.92, .95, 1.) * vWh;')
      // Spitzlichter auf einzelnen Blöcken bleiben unter der Blendgrenze
      .replace('#include <opaque_fragment>', 'outgoingLight *= min(1., .6 / max(dot(outgoingLight, vec3(.2126, .7152, .0722)), 1e-4));\n#include <opaque_fragment>');
  };
  const mesh = new Mesh(geo, material);
  mesh.frustumCulled = false;
  const group = new Group();
  group.add(mesh);
  return { group, uniforms, count, material };
}
