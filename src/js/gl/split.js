// Zwei Projekte, ein schräger Schnitt. Beide Hälften bestehen aus Scheiben, die von außen einfahren und an der Schräge
// aufeinandertreffen. Die Schnittkante leuchtet auf der einen Seite cyan, auf der anderen magenta.
// Koordinaten: „längs“ läuft die Scheibe entlang, „quer“ von Scheibe zu Scheibe. Breite Bilder: Scheiben liegen, hochkant: sie stehen.
import { InstancedBufferGeometry, InstancedBufferAttribute, BoxGeometry, ShaderMaterial, Mesh, Texture, DataTexture, SRGBColorSpace, LinearMipmapLinearFilter, Vector2, Vector4, MathUtils } from 'three';
import { CYAN, MAGENTA } from './env.js';
import { CEIL, EXPOSURE } from './post.js';

const { damp, lerp, clamp } = MathUtils;
const MAX = 22; // Scheiben je Hälfte
const quint = x => { x = clamp(x, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); };

const vertexShader = `
attribute vec2 aBar;
uniform float uN, uAcross, uBase, uSlope, uGap, uOuter, uTall, uDepth, uGather, uLeave, uOnly; uniform float uShift[${MAX}];
varying vec2 vP; varying float vD, vSide, vFace, vBack, vU, vLine;
float ease(float x){ x = clamp(x, 0., 1.); return x * x * x * (x * (x * 6. - 15.) + 10.); }
void main(){
  float s = aBar.y * 2. - 1., cell = 2. * uAcross / uN, u = (aBar.x + .5) / uN;
  float c = uAcross - (aBar.x + .5 - position.y) * cell;
  float seam = uBase + uShift[int(aBar.x)] + uSlope * c;
  bool inner = s < 0. ? position.x > 0. : position.x < 0.;
  float a = inner ? seam + s * uGap * .5 : s * uOuter;
  vP = uTall > .5 ? vec2(c, -a) : vec2(a, c);
  vD = abs(a - seam) - uGap * .5; vSide = aBar.y; vBack = .5 - position.z; vU = u; vLine = position.y;
  vFace = normal.z > .5 ? 0. : (abs(normal.x) > .5 && inner ? 1. : 2.);
  // Einfahren: jede Scheibe von ihrer Seite, die oberste zuerst. Verlassen: beide Hälften gleiten entlang der Schräge auseinander.
  a += s * ease(uGather * 1.7 - (1. - u) * .7) * uOuter * 1.3;
  float glide = s * uLeave * uAcross * 2.4; c -= glide; a -= glide * uSlope;
  float z = (position.z - .5) * uDepth + uLeave * 1.4;
  bool off = aBar.x > uN - .5 || (uOnly > -.5 && abs(uOnly - aBar.y) > .5);
  gl_Position = off ? vec4(2., 2., 2., 1.) : projectionMatrix * modelViewMatrix * vec4(uTall > .5 ? vec3(c, -a, z) : vec3(a, c, z), 1.);
}`;

const fragmentShader = `
uniform sampler2D uA0, uA1, uB0, uB1; uniform vec4 uRectA, uRectB, uLight; uniform vec2 uClipA, uClipB, uSwap, uBright; uniform vec3 uTintA, uTintB; uniform float uSpan, uHead;
varying vec2 vP; varying float vD, vSide, vFace, vBack, vU, vLine;
// Bilder sollen aussehen wie die Website: Die Belichtung aus post.js wird vorab herausgerechnet.
vec3 shown(vec3 c){ float peak = max(c.r, max(c.g, c.b)), p = min(peak, ${(CEIL * 0.79).toFixed(3)});
  return c * (peak > 1e-4 ? -log(1. - p / ${CEIL.toFixed(2)}) * ${(CEIL / EXPOSURE).toFixed(4)} / peak : 1.); }
void main(){
  bool first = vSide < .5; vec3 tint = first ? uTintA : uTintB;
  float bright = first ? uBright.x : uBright.y, calm = mix(.22, 1., smoothstep(uHead + .3, uHead - .1, vP.y)); // hinter der Menüleiste gedämpft
  if (vFace > 1.5) { gl_FragColor = vec4(tint * .1, 1.); return; }
  if (vFace > .5) { gl_FragColor = vec4(tint * mix(1.05, .1, sqrt(max(vBack, 0.))) * bright * calm, 1.); return; } // die Schnittfläche
  vec4 r = first ? uRectA : uRectB; vec2 clip = first ? uClipA : uClipB;
  vec2 q = clamp(vec2((vP.x - r.x) / r.z, (r.y - vP.y) / r.w), .002, .998);
  float swap = first ? uSwap.x : uSwap.y, part = fract(swap); bool turned = mod(floor(swap), 2.) > .5;
  vec3 one = first ? texture2D(uA0, q).rgb * uLight.x : texture2D(uB0, q).rgb * uLight.z;
  vec3 two = first ? texture2D(uA1, q).rgb * uLight.y : texture2D(uB1, q).rgb * uLight.w;
  float edge = clamp(part * 1.6 - (1. - vU) * .6, 0., 1.) * 1.02, along = vD / uSpan; // das nächste Bild wächst Scheibe für Scheibe aus dem Schnitt
  vec3 image = (along < edge) != turned ? two : one;
  float near = exp(-vD * .85), cut = smoothstep(.46, .5, abs(vLine));
  image = shown(image * bright) * mix(vec3(1.), tint * 1.25, near * .6) * (1. - cut * (.12 + near * .5));
  image = mix(image, tint * .9 * bright, exp(-abs(along - edge) * 110.) * step(.001, part) * .6);
  vec3 body = vec3(.0022, .0026, .0034) + calm * tint * (near * .05 + exp(-vD * 7.) * .16) * (1. - cut * .75) * bright;
  float inside = step(vP.y, clip.x) * step(clip.y, vP.y);
  vec3 col = mix(body, image, inside);
  col = mix(tint * bright * calm, col, smoothstep(.022, .034, vD)); // feine Leuchtkante, auch dort sichtbar, wo man die Schnittfläche nicht sieht
  gl_FragColor = vec4(col, 1.);
}`;

export function createSplit() {
  const box = new BoxGeometry(1, 1, 1), g = new InstancedBufferGeometry();
  g.index = box.index; g.attributes.position = box.attributes.position; g.attributes.normal = box.attributes.normal;
  const data = new Float32Array(MAX * 4);
  for (let i = 0; i < MAX * 2; i++) { data[i * 2] = i % MAX; data[i * 2 + 1] = i < MAX ? 0 : 1; }
  g.setAttribute('aBar', new InstancedBufferAttribute(data, 2)); g.instanceCount = MAX * 2;
  const dark = () => { const t = new DataTexture(new Uint8Array([10, 11, 13, 255]), 1, 1); t.needsUpdate = true; return t; };
  const value = x => ({ value: x }), shift = new Float32Array(MAX);
  const u = {
    uN: value(MAX), uAcross: value(1), uBase: value(0), uSlope: value(0), uGap: value(0.13), uOuter: value(5), uTall: value(0), uDepth: value(1.5), uGather: value(0), uLeave: value(0), uOnly: value(-1), uShift: value(shift),
    uA0: value(dark()), uA1: value(dark()), uB0: value(dark()), uB1: value(dark()), uRectA: value(new Vector4(0, 0, 1, 1)), uRectB: value(new Vector4(0, 0, 1, 1)), uClipA: value(new Vector2()), uClipB: value(new Vector2()),
    uLight: value(new Vector4(1, 1, 1, 1)), uSwap: value(new Vector2()), uBright: value(new Vector2(1, 1)), uTintA: value(CYAN.clone()), uTintB: value(MAGENTA.clone()), uSpan: value(8), uHead: value(99),
  };
  const mesh = new Mesh(g, new ShaderMaterial({ uniforms: u, vertexShader, fragmentShader })); mesh.frustumCulled = false;
  const calm = new Float32Array(MAX);
  let clock = 0;

  /** Wann die Bilder einer Hälfte wechseln: 6 s stehen, in 1,8 s weiter. */
  const turn = t => { const step = Math.max(0, t) / 7.8; return Math.floor(step) + quint((step % 1 - 6 / 7.8) * 7.8 / 1.8); };

  /**
   * gather 1 = Scheiben draußen, 0 = geschlossen · leave 0..1 = Hälften gleiten auseinander
   * lean = Verschiebung des Schnitts · focus −1 keine, 0 erste, 1 zweite Hälfte · pointer = { along, across } oder null
   */
  function update(dt, time, { gather = 0, leave = 0, lean = 0, focus = -1, pointer = null }) {
    if (gather > 0.5) clock = 0; else clock += dt;
    const n = u.uN.value, cell = 2 * u.uAcross.value / n;
    for (let i = 0; i < n; i++) {
      const c = u.uAcross.value - (i + 0.5) * cell; let goal = lean, rate = 5;
      if (pointer) { // Die Scheiben am Zeiger reagieren zuerst und weichen ein wenig aus
        const far = Math.abs(c - pointer.across), side = pointer.along - (u.uBase.value + u.uSlope.value * c + calm[i]);
        goal -= Math.sign(side) * 0.26 * Math.exp(-((far / 0.75) ** 2)) * Math.exp(-((side / 1.1) ** 2)); rate = lerp(8, 3.2, clamp(far / 4, 0, 1));
      }
      calm[i] = damp(calm[i], goal, rate, dt); shift[i] = calm[i] + Math.sin(i * 0.85 - time * 1.1) * 0.035;
    }
    u.uGather.value = gather; u.uLeave.value = leave;
    u.uSwap.value.set(turn(clock - 1.5), turn(clock - 5.4));
    for (const [axis, i] of [['x', 0], ['y', 1]]) u.uBright.value[axis] = damp(u.uBright.value[axis], focus < 0 ? 0.92 : focus === i ? 1 : 0.42, 5, dt);
  }
  function setImage(slot, image, light, renderer) {
    const tex = new Texture(image); tex.flipY = false; tex.colorSpace = SRGBColorSpace; tex.minFilter = LinearMipmapLinearFilter; tex.anisotropy = 8; tex.needsUpdate = true;
    renderer.initTexture(tex); u[slot].value = tex; u.uLight.value[{ uA0: 'x', uA1: 'y', uB0: 'z', uB1: 'w' }[slot]] = light;
  }
  return { group: mesh, uniforms: u, update, setImage };
}

/** Lädt Bilder nacheinander und außerhalb des Hauptfadens entpackt, damit kein Übergang stockt. */
export async function loadImages(renderer, split, jobs) {
  for (const { slots, src, light } of jobs) {
    try {
      const image = await createImageBitmap(await (await fetch(src)).blob());
      for (const slot of slots) split.setImage(slot, image, light, renderer);
    } catch (err) { console.warn('Projektbild fehlt:', src, err); }
    await new Promise(r => setTimeout(r, 60));
  }
}
