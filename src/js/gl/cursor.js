// Ein großer Mauszeiger aus 20 Scheiben: das eine Zeichen, das jeder mit Software verbindet. Die Maus verdreht die Scheiben,
// ein Klick drückt sie zusammen, beim Weiterblättern fliegt die Kamera hindurch.
import { Group, Mesh, MathUtils } from 'three';
import { buildSlices, lacquer } from './solids.js';

const { damp, lerp, smoothstep, clamp } = MathUtils;

export function createCursor({ height = 4.1 } = {}) {
  const depth = 1.25;
  const built = buildSlices('cursor', { height, depth, bevel: 0.022, gap: 0.03 });
  const glow = { value: 1 };
  const material = lacquer({ glow, depth });
  const group = new Group();
  const n = built.slices.length;
  const parts = built.slices.map((s, i) => {
    const mesh = new Mesh(s.geometry, material);
    mesh.position.y = s.y;
    group.add(mesh);
    const seed = Math.sin(i * 91.7) * 43758.5453;
    return { mesh, y: s.y, i, rot: 0, off: 0, rnd: (seed - Math.floor(seed)) * 2 - 1 };
  });

  /**
   * open 0..1: Scheiben ziehen auseinander · part: Lücke in der Mitte für die Kamera
   * gather 0..1: 1 = Scheiben liegen weit draußen, 0 = zusammengesetzt · twist: Verdrehung durch die Maus · press 0..1: gedrückt
   */
  function update(dt, t, { open = 0, part = 0, gather = 0, twist = 0, stretch = 0, press = 0 }) {
    material.userData.uniforms.uTime.value = t;
    glow.value = 1.3 + open * 1.2 + gather * 1.2 + stretch * 1.4;
    for (const s of parts) {
      const c = (s.i - (n - 1) / 2) / ((n - 1) / 2); // −1 unten … +1 oben
      // Jede Scheibe folgt etwas träger als die darunter: der Zeiger windet sich wie eine Feder.
      const target = twist * (0.35 + 0.65 * ((c + 1) / 2)) + Math.sin(t * 0.55 + c * 1.7) * 0.035;
      s.rot = Math.abs(s.rot - target) < 4e-4 ? target : damp(s.rot, target, 7 - s.i * 0.22, dt);
      const late = clamp(gather * 1.6 - (1 - Math.abs(c)) * 0.6, 0, 1);
      const g = late * late * (3 - 2 * late);
      s.mesh.position.y = s.y * (1 - press * 0.1) + c * open * 3.4 + Math.sign(c) * part * 0.34;
      s.mesh.position.x = s.rnd * g * 7.5 + s.rnd * open * 0.5;
      s.mesh.position.z = g * (s.rnd * 5 + 1.5);
      s.mesh.rotation.y = s.rot + c * open * 1.15 * (1 - stretch) + s.rnd * g * 2.6;
      s.mesh.rotation.z = s.rnd * g * 0.5;
      const k = lerp(1, 0.6, g);
      s.mesh.scale.set(k * (1 + stretch * 0.6), k, k * (1 + stretch * 9)); // beim Durchflug werden die Schnitte zu Lichtbahnen
    }
  }
  return { group, update, height, width: built.width, material, smoothstep };
}
