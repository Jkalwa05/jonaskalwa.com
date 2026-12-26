// Eine Leinwand für die ganze Seite. Auf der Startseite bestimmt state.t (die Szene) das Bild, auf Unterseiten der Abschnitt mit data-gl.
import { WebGLRenderer, Scene, PerspectiveCamera, MathUtils, Vector3, NoToneMapping, LinearSRGBColorSpace } from 'three';
import { studioEnvironment } from './env.js';
import { createCursor } from './cursor.js';
import { createSwarm } from './swarm.js';
import { createPhone } from './phone.js';
import { createSplit, loadImages } from './split.js';
import { createWord } from './words.js';
import { createHaze } from './haze.js';
import { createPost } from './post.js';

const { clamp, lerp, damp } = MathUtils;
const smooth = (x, a, b) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const quint = (x, a, b) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); };
const CAM_Z = 11.5;
const VIEW = 2 * Math.tan(MathUtils.degToRad(13)) * CAM_Z; // sichtbare Höhe in Szeneneinheiten
const FLIGHT = 0.7; // Anteil des ersten Übergangs, den der Flug durch den Zeiger braucht
const SHEET = 1.6; // Seitenverhältnis der Website-Bilder

// Regie: für jede Form Neigung, Drehung, Größe, Platz (Anteil der halben Bildbreite), Höhe. Breite Bilder und schmale getrennt.
const POSE = {
  wide: [[0, 0, 1, 0, 0], [0.1, -0.46, 0.9, 0.34, 0.46], [0.42, 0.7, 1.4, 0.05, -1.84], [0.16, -0.2, 0.9, 0.12, 0.5], [0, 0, 1, 0, 0], [0, 0, 1, 0, 0], [0.05, -0.1, 1, 0, 0.6], [0, 0, 1, 0, 0]],
  tall: [[0, 0, 1, 0, 0], [0.1, -0.42, 0.4, 0, 0.85], [0.5, 0.7, 0.46, 0, 0.72], [0.14, -0.35, 0.36, -0.1, 0.85], [0, 0, 1, 0, 0], [0, 0, 1, 0, 0], [0.05, -0.1, 1, 0, 0.62], [0, 0, 1, 0, 0]],
  solo: [[0, 0, 1, 0, 0], [0.1, -0.4, 0.74, 0, 0], [0.5, 0.7, 0.54, 0, 0], [0.16, -0.4, 0.52, -0.2, 0], [0, 0, 1, 0, 0], [0, 0, 1, 0, 0], [0.05, -0.1, 1, 0, 0], [0, 0, 1, 0, 0]],
};
// Dunst je Szene der Startseite: Ort und Stärke für Cyan, dann für Magenta.
const HAZE = [
  [0.2, 0.2, 0.0315, 0.9, -0.3, 0.0315], [0.1, 0.6, 0.0315, 0.9, 0.1, 0.021], [-0.1, -0.4, 0.021, 0.9, -0.3, 0.0315], [0.7, 0.1, 0.0357, -0.3, 0.2, 0.0147],
  [-0.3, 0.2, 0.021, 0.3, -0.2, 0.021], [0.2, -0.5, 0.021, 0.55, 0.1, 0.0357], [-0.9, 0.3, 0.0252, 0, -0.3, 0.0252], [-0.4, 0.3, 0.0315, 0.8, 0.3, 0.0315],
  [-0.8, 0.6, 0.0168, 0, 0.4, 0.0168],
];

export async function startStage({ state, scenes }) {
  const canvas = document.createElement('canvas');
  canvas.className = 'stage'; canvas.setAttribute('aria-hidden', 'true');
  const renderer = new WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance', failIfMajorPerformanceCaveat: false });
  renderer.toneMapping = NoToneMapping;
  renderer.outputColorSpace = LinearSRGBColorSpace; // Farbraum und Belichtung macht der letzte Durchgang selbst
  renderer.setClearColor(0x000000, 1);
  renderer.autoClear = false;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const pinned = /[?&]gl=max/.test(location.search);
  const solo = /[?&]still/.test(location.search); // Standbilder rendern: Objekt mittig, siehe scripts/render-stills.mjs

  await document.fonts?.load('400 100px "Kalwa Display"').catch(() => {}); // Wörter und Jahreszahl werden daraus gezeichnet
  const scene = new Scene();
  const camera = new PerspectiveCamera(26, 1, 0.05, 80);
  camera.position.z = CAM_Z;
  scene.environment = studioEnvironment(renderer);

  // Nur bauen, was auf dieser Seite vorkommt.
  const parts = scenes ? [] : [...document.querySelectorAll('[data-gl]')].map(el => ({ el, kind: el.dataset.gl }));
  const has = (...names) => (scenes ? names.some(n => n in scenes) : parts.some(p => names.includes(p.kind)));
  const cursor = has('cursor-hero', 'cursor-broken') ? createCursor() : null;
  const swarm = has('swarm') ? createSwarm({ side: coarse ? 28 : 36 }) : null;
  const phone = has('phone', 'phone-auto') ? createPhone({ points: coarse ? 9000 : 18000 }) : null;
  const split = has('split', 'split-ps', 'split-ak') ? createSplit() : null;
  const objects = [cursor, swarm, phone, split].filter(Boolean);
  for (const o of objects) { o.group.visible = false; scene.add(o.group); }
  const mist = createHaze(); scene.add(mist.mesh);
  const words = scenes && !solo ? { objelis: createWord('objelis') } : {};
  for (const word of Object.values(words)) scene.add(word.mesh);

  let w = 1, h = 1, wide = true, half = 4, quality = 1;
  const maxRatio = Math.min(devicePixelRatio || 1, coarse ? 1.75 : 2);
  const ratio = () => { // höchstens echtes 4K, danach Anpassung an die gemessene Bildrate
    const cap = Math.sqrt(8.4e6 / (w * h));
    return Math.max(0.6, Math.min(maxRatio, cap) * quality);
  };
  let post = null;
  function resize() {
    w = innerWidth; h = canvas.clientHeight || innerHeight;
    renderer.setPixelRatio(ratio()); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    wide = w / h > 0.95 && !solo;
    half = Math.tan(MathUtils.degToRad(13)) * CAM_Z * camera.aspect;
    post?.resize(w, h, renderer.getPixelRatio());
    phone?.setPointSize(2.9 * renderer.getPixelRatio() * (h / 900));
  }
  document.body.prepend(canvas);
  resize();
  post = createPost(renderer, scene, camera, { bloom: true });
  resize();
  let rt = 0;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(resize, 60); });

  // Alles einmal sichtbar übersetzen, damit später kein Übergang stockt.
  for (const o of objects) o.group.visible = true;
  for (const word of Object.values(words)) word.mesh.visible = true;
  if (phone) phone.update(0, 0.5);
  await renderer.compileAsync(scene, camera);
  post.render(0, { dim: 0 }); // lädt auch alle Geometrien in den Grafikspeicher
  for (const o of objects) o.group.visible = false;
  if (split) {
    const dev = w * renderer.getPixelRatio(), size = coarse ? 1600 : dev >= 2600 ? 3840 : dev >= 1700 ? 2560 : 1600;
    const ps = ['polarstahl-start', 'polarstahl-konfigurator'], ak = ['ak-start', 'ak-leistungen'];
    const names = has('split-ps') ? [...ps, ...ps] : has('split-ak') ? [...ak, ...ak] : [...ps, ...ak], jobs = new Map();
    if (has('split-ps')) split.uniforms.uTintB.value.copy(split.uniforms.uTintA.value); // auf der Projektseite behält jedes Projekt seine Farbe
    if (has('split-ak')) split.uniforms.uTintA.value.copy(split.uniforms.uTintB.value);
    // Dunkle Fotos dürfen strahlen, weiße Seiten werden zurückgenommen, damit sie im schwarzen Raum nicht blenden.
    ['uA0', 'uB0', 'uA1', 'uB1'].forEach(slot => { const n = names[{ uA0: 0, uA1: 1, uB0: 2, uB1: 3 }[slot]], src = `/assets/${n}-${size}.webp`; if (!jobs.has(src)) jobs.set(src, { src, light: n === 'polarstahl-start' ? 1 : 0.5, slots: [] }); jobs.get(src).slots.push(slot); });
    loadImages(renderer, split, [...jobs.values()]);
  }

  const ptr = { x: 0, y: 0 };
  let dt = 0, env = 1, time = 0, last = performance.now(), intro = 1, age = 0, scan = 0, clean = false;
  const v = new Vector3();
  const dims = [...document.querySelectorAll('[data-dim]')];

  // Bildrate beobachten und Auflösung nachregeln
  let times = [], warm = 0;
  function watch(ms) {
    if (pinned || document.hidden || ms > 250) return;
    if (warm++ < 40) return;
    times.push(ms);
    if (times.length < 50) return;
    // Median statt Mittelwert: ein einzelner Ladevorgang darf die Auflösung nicht senken.
    const typical = times.sort((a, b) => a - b)[25]; times = [];
    if (typical > 20.5 && quality > 0.42) { quality *= 0.82; if (quality < 0.6) post.glow.enabled = false; resize(); warm = 10; }
  }

  const mode = () => (solo ? 'solo' : wide ? 'wide' : 'tall');
  /** Weicher Verlauf durch Stützpunkte [[Szene, Wert], …] */
  const key = (t, points) => {
    if (t <= points[0][0]) return points[0][1];
    for (let i = 1; i < points.length; i++) if (t < points[i][0]) return lerp(points[i - 1][1], points[i][1], smooth(t, points[i - 1][0], points[i][0]));
    return points[points.length - 1][1];
  };
  const pose = (g, x, y, z, scale, rx, ry, rz = 0) => { g.visible = true; g.position.set(x, y, z); g.scale.setScalar(scale); g.rotation.set(rx, ry, rz); };

  /** Handy-Scan: q 0..1 von der Punktwolke bis zum Modell */
  function drawPhone(q, { x = half * 0.48, y = 0, scale = Math.min(0.8, half / 3.9), turn = 0, strength = 1 } = {}) {
    const g = phone.group, { dims: label, join } = phone.update(time, q);
    env = lerp(1.1, 0.95, join);
    if (solo) { x = 0; scale = 0.98; } else if (!wide) { x = 0; y += 0.95; scale = 0.44; }
    pose(g, x, y, 0, scale, 0.08 + ptr.y * 0.08, lerp(-0.5 - Math.PI, -0.5, quint(q, 0.1, 0.92)) + ptr.x * 0.16 + turn, wide ? 0.07 : 0);
    g.updateMatrixWorld();
    dims.forEach((d, i) => {
      v.copy(phone.anchors[i]).applyMatrix4(g.matrixWorld).project(camera);
      d.style.transform = `translate3d(${((v.x + 1) / 2 * w).toFixed(1)}px,${((1 - v.y) / 2 * h).toFixed(1)}px,0)`;
      d.style.opacity = label * strength;
    });
  }
  let press = 0, held = false; // Die Seite klickt mit: drückt jemand die Maus, drückt sich auch der große Zeiger zusammen
  addEventListener('pointerdown', () => { held = true; }); for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => { held = false; });
  function drawCursor({ gather = 0, y = 0, open = 0 }) {
    const beat = time % 6; press = damp(press, held || (beat > 4.6 && beat < 4.85) ? 1 : 0, held ? 14 : 8, dt); // von selbst klickt er alle 6 Sekunden
    pose(cursor.group, wide ? half * 0.47 : 0, (solo ? 0 : wide ? -0.14 : 0.95) + y, 0, solo ? 0.92 : wide ? Math.min(1.05, half / 3.7) : Math.min(0.5, half / 2.5), 0.05 + ptr.y * 0.07, -0.55 + ptr.x * 0.14);
    cursor.update(dt, time, { open, gather, press, twist: ptr.x * 0.5 });
  }
  const ringAt = document.querySelector('[data-ring]'), yearAt = document.querySelector('[data-year]');
  /** Rechteck eines HTML-Elements in Einheiten der 3D-Welt: Mitte, halbe Breite, halbe Höhe */
  const box = el => { const b = el.getBoundingClientRect(), u = VIEW / h; return { x: (b.left + b.width / 2 - w / 2) * u, y: (h / 2 - b.top - b.height / 2) * u, w: b.width / 2 * u, h: b.height / 2 * u }; };
  function drawSwarm(shape, fade) {
    const list = POSE[mode()], i = Math.min(6, Math.floor(shape)), f = smooth(shape - i, 0, 1), g = swarm.group;
    const fit = n => (n === 0 || n === 4 || n === 7 ? 1 : solo ? 1 : wide ? Math.min(1, half / 4.1) : Math.min(1, half / 1.25));
    const p = [i, i + 1].map(n => {
      const [rx, ry, size, x, y] = list[n];
      if (n === 5 && ringAt) { const b = box(ringAt); return [0, 0, b.w * 1.09, b.x, b.y]; } // der Ring liegt genau um das Porträt
      if (n === 6 && yearAt) { const b = box(yearAt), [bw, bh] = wide ? [7.3, 2.9] : [3.9, 5.5]; return [rx, ry, Math.min(b.w * 2 / bw, b.h * 2 / bh), b.x, b.y]; } // die Zahl füllt ihre Lücke im Satz
      return [rx, ry, size * fit(n), x * half, y];
    });
    const at = n => lerp(p[0][n], p[1][n], f), still = i === 5 && f === 0;
    pose(g, at(3), at(4), 0, at(2), at(0) + (still ? 0 : ptr.y * 0.08), at(1) + (still ? 0 : ptr.x * 0.1));
    const u = swarm.uniforms;
    u.uSideFree.value = wide ? 1 : 0; u.uShape.value = Math.min(shape, 6.999); u.uTime.value = time; u.uFade.value = fade;
    u.uPointer.value.set(coarse ? 99 : (ptr.x * half - g.position.x) / g.scale.x, coarse ? 99 : (-ptr.y * half / camera.aspect - g.position.y) / g.scale.x, 0);
  }
  /** Schräger Schnitt zwischen zwei Projekten. page = Kopf einer Projektseite: nur eine Hälfte, daneben steht der Text. */
  const copies = [...document.querySelectorAll('[data-half]')];
  let focus = -1;
  copies.forEach((el, i) => { const a = el.querySelector('a'), layer = el.closest('.layer'), on = v => () => { focus = v; layer.dataset.focus = v; }; for (const [name, v] of [['pointerenter', i], ['pointerleave', -1], ['focus', i], ['blur', -1]]) a.addEventListener(name, e => { if (e.pointerType !== 'touch') on(v)(); }); });
  function drawSplit({ gather, leave = 0, page = null, y = 0 }) {
    const U = split.uniforms, W = 2 * half, V = VIEW, px = V / h, up = V / 2, tall = !wide, bars = tall ? 12 : 20;
    U.uTall.value = tall ? 1 : 0; U.uOnly.value = page ? (tall ? 0 : 1) : -1; U.uOuter.value = (tall ? up : half) * 1.25; U.uSpan.value = U.uOuter.value * 1.7; U.uHead.value = up - 84 * px;
    U.uN.value = bars + 2; U.uAcross.value = (tall ? half : up) * (bars + 2) / bars; // je eine Scheibe Reserve außerhalb des Bildes
    U.uDepth.value = tall ? 0.8 : 1.5; U.uGap.value = tall ? 0.09 : 0.13;
    let base = 0;
    if (tall) {
      U.uSlope.value = -0.07 * V / half;
      const at = page ? page.querySelector('.copy') : null;
      base = 0.035 * V;
      if (page) base = -(up - (at.getBoundingClientRect().top - page.getBoundingClientRect().top - 28) * px + 0.07 * V);
      const top = page ? up - 84 * px : up - (copies[0].getBoundingClientRect().bottom + 20) * px, foot = page ? -up : up - (copies[1].getBoundingClientRect().top - 20) * px;
      const high = Math.max(top + base + 0.08 * V, W / SHEET), low = Math.max(-0.06 * V - foot, W * 1.12 / SHEET);
      U.uClipA.value.set(top, -99); U.uRectA.value.set(-half, top, high * SHEET, high);
      U.uClipB.value.set(99, foot); U.uRectB.value.set(-half - 0.08 * W, -0.06 * V, low * SHEET, low);
    } else {
      const row = V / bars, ends = page ? [3, 17] : [7, 18]; base = page ? -0.01 * W : 0;
      U.uSlope.value = 0.24 * W / V;
      const tallA = Math.max(0.68 * W / SHEET, 11 * row), tallB = Math.max((page ? 0.66 : 0.565) * W / SHEET, (ends[1] - ends[0]) * row);
      U.uClipA.value.set(up - 2 * row, up - 13 * row); U.uRectA.value.set(-half, up - 2 * row, tallA * SHEET, tallA);
      U.uClipB.value.set(up - ends[0] * row, up - ends[1] * row); U.uRectB.value.set((page ? -0.05 : -0.065) * W, up - ends[0] * row, tallB * SHEET, tallB);
    }
    U.uBase.value = base;
    const live = !coarse && state.pointer.x + state.pointer.y !== 0;
    split.update(dt, time, { gather, leave, focus: page ? -1 : focus, lean: page || focus < 0 || tall ? 0 : (focus ? -0.07 : 0.035) * W, pointer: live ? (tall ? { along: ptr.y * up, across: ptr.x * half } : { along: ptr.x * half, across: -ptr.y * up }) : null });
    split.group.visible = true; split.group.position.y = y;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const raw = now - last; last = now;
    if (document.hidden || state.off) return;
    dt = Math.min(raw / 1000, 1 / 30);
    time += dt;
    ptr.x = damp(ptr.x, state.pointer.x, 3, dt); ptr.y = damp(ptr.y, state.pointer.y, 3, dt);
    if (Math.abs(ptr.x - state.pointer.x) < 0.002) ptr.x = state.pointer.x; if (Math.abs(ptr.y - state.pointer.y) < 0.002) ptr.y = state.pointer.y;
    intro = Math.max(0, intro - dt / 2); age += dt;

    let dim = 1, camZ = CAM_Z, fov = 26, roll = 0, sway = 1, show = true, haze = [0, 0, 0, 0, 0, 0]; env = 1;
    for (const o of objects) o.group.visible = false;

    if (scenes) {
      const T = state.t, S = scenes;
      const wt = T - S.split, pt = T - S.phone, rt = T - S.ring, yt = T - S.year;
      if (T < FLIGHT) {
        // Auftakt und Flug durch die Schnitte. Sobald der Zeiger hinter der Kamera liegt, sind die Blöcke schon da.
        const p = T / FLIGHT, tuck = smooth(p, 0.1, 0.55);
        drawCursor({ gather: quint(intro, 0, 1) });
        const g = cursor.group; g.position.multiplyScalar(1 - tuck); g.scale.setScalar(lerp(g.scale.x, 1, tuck)); g.rotation.set(g.rotation.x * (1 - tuck), lerp(g.rotation.y, 0.25, tuck), 0);
        cursor.update(0, time, { open: smooth(p, 0.04, 0.6) * 0.92, part: quint(p, 0.16, 0.62), gather: quint(intro, 0, 1), twist: ptr.x * 0.45 * (1 - tuck), stretch: quint(p, 0.4, 0.8) });
        camZ = lerp(CAM_Z, -5.5, quint(p, 0.08, 1.02)); fov = lerp(lerp(26, 70, quint(p, 0.2, 0.7)), 26, smooth(p, 0.72, 1)); roll = smooth(p, 0.3, 0.65) * 0.5 * (1 - smooth(p, 0.65, 1)); sway = 1 - tuck;
        if (p > 0.5) { drawSwarm(0, smooth(p, 0.5, 0.8)); swarm.group.position.z = camZ - CAM_Z; }
      }
      const enter = clamp((T - FLIGHT) / (1 - FLIGHT), 0, 1);
      if (enter > 0 && wt < -0.45) { drawSwarm(T < 1 ? enter : T, 1 - smooth(wt, -0.95, -0.45)); if (T < 1) sway = smooth(enter, 0, 0.7); }
      if (wt > -0.9 && wt < 0.8) { drawSplit({ gather: 1 - smooth(wt, -0.88, -0.04), leave: quint(wt, 0, 0.78) }); sway *= 0.6; }
      if (pt > -0.72 && pt < 0.6) {
        // Kommt als Punktwolke an, dann läuft die Laserebene einmal hindurch und das vermessene Modell bleibt stehen.
        if (Math.abs(pt) < 0.25) scan = Math.min(1, scan + dt / 6);
        const away = smooth(pt, 0, 0.6);
        drawPhone(solo ? 0.46 : 0.12 * smooth(pt, -0.72, 0) + 0.88 * scan, { y: away * 6.5, turn: away * 1.4, strength: 1 - smooth(Math.abs(pt), 0, 0.15) });
      } else { scan = 0; dims.forEach(d => { d.style.opacity = 0; }); }
      if (rt > -1) {
        drawSwarm(rt < 0 ? 4 + smooth(rt, -0.92, -0.1) : 5 + clamp(rt, 0, 1), smooth(rt, -1, -0.72) * (1 - smooth(yt, 0.25, 0.85)));
        if (rt < 1) sway = Math.abs(rt);
        dim = 1 - smooth(yt, 0, 1) * 0.6; // hinter der Fußzeile; die Ziffern gehen ganz, sonst stehen ihre Kanten darüber
      }
      if (!solo) {
        const full = 2 * half * 1.19; // sichtbare Breite in der Tiefe der Wörter
        words.objelis.show(smooth(pt, -0.6, 0) + smooth(pt, 0, 0.5), full * (wide ? 0.64 : 0.93), wide ? -full * 0.15 : 0, wide ? 0.55 : -1.05, -2.2);
        const a = HAZE[Math.floor(T)] || HAZE[8], b = HAZE[Math.min(8, Math.floor(T) + 1)], f = T % 1;
        haze = a.map((value, i) => lerp(value, b[i], f));
        if (!wide) { haze[1] = 0.8; haze[4] = -0.25; } // hochkant liegen die Farben übereinander statt nebeneinander
      }
    } else {
      show = false;
      for (const s of parts) {
        const r = s.el.getBoundingClientRect();
        if (r.bottom <= 0 || r.top >= h) continue;
        const y = -r.top / h * VIEW; show = true; // wandert mit der Seite
        dim = clamp(r.bottom / h * 1.4, 0, 1);
        haze = solo ? [0, 0, 0, 0, 0, 0] : [0.2, 0.2, 0.03 * dim, 0.9, -0.2, 0.026 * dim];
        if (s.kind === 'cursor-broken') drawCursor({ gather: 0.3 + Math.sin(time * 0.4) * 0.03, y, open: 0.12 });
        if (s.kind === 'phone-auto') drawPhone(clamp(0.1 + age * 0.2, 0, 1), { y });
        if (s.kind.startsWith('split-')) { drawSplit({ gather: 1 - smooth(age, 0, 1.7), page: s.el, y }); sway = 0.5; }
      }
    }

    if (!show && clean) return;
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    // Die Kamera folgt dem Zeiger ein wenig: Vorder- und Hintergrund verschieben sich gegeneinander, der Raum wird tief.
    camera.position.set(ptr.x * 0.45 * sway, -ptr.y * 0.25 * sway, camZ);
    if (sway && camZ > 5) { camera.lookAt(0, 0, 0); camera.rotateZ(roll); } else camera.rotation.set(0, 0, roll);
    scene.environmentIntensity = env;
    scene.environmentRotation.set(ptr.y * 0.1, ptr.x * 0.28 + Math.sin(time * 0.3) * 0.1, 0);
    if (show) { mist.set(haze, w / h); post.render(time, { dim }); watch(raw); } else { renderer.setRenderTarget(null); renderer.clear(); }
    clean = !show;
  }
  last = performance.now();
  requestAnimationFrame(frame);
  return { canvas, renderer, info: () => ({ quality, ratio: renderer.getPixelRatio(), w: canvas.width, h: canvas.height }) };
}
