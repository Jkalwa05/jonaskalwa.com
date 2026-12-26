// Studio-Licht: schwarzer Raum, links eine Softbox in Cyan, rechts eine in Magenta, oben ein schmaler weißer Streifen.
// Die Lichter sind satt, aber nie grell: Die Obergrenze in post.js hält jeden Farbton unter Weiß.
import { Scene, Mesh, BoxGeometry, PlaneGeometry, MeshBasicMaterial, BackSide, DoubleSide, PMREMGenerator, Color, BufferAttribute } from 'three';

export const CYAN = new Color('#00e5ff');
export const MAGENTA = new Color('#ff0a9c');

export function studioEnvironment(renderer) {
  const scene = new Scene();
  const room = new Mesh(new BoxGeometry(20, 20, 20), new MeshBasicMaterial({ color: new Color(0.004, 0.004, 0.006), side: BackSide }));
  scene.add(room);
  // Jede Softbox läuft zu den Rändern weich aus, sonst wirken die Flächen wie aufgeklebt.
  const light = (color, power, w, h, pos, fall = 1.6) => {
    const g = new PlaneGeometry(w, h, 24, 24); const p = g.attributes.position; const c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const u = Math.abs(p.getX(i) / w * 2), v = Math.abs(p.getY(i) / h * 2);
      const k = Math.pow(Math.max(0, 1 - u * u), fall) * Math.pow(Math.max(0, 1 - v ** 4), 1) * power;
      c.set([color.r * k, color.g * k, color.b * k], i * 3);
    }
    g.setAttribute('color', new BufferAttribute(c, 3));
    const m = new Mesh(g, new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }));
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    scene.add(m);
  };
  const white = new Color(1, 1, 1);
  light(CYAN, 17, 5.2, 17, [-8.4, 0.5, 3.4]);
  light(CYAN, 11, 0.7, 15, [-3.6, 0, 9], 0.6);
  light(MAGENTA, 19, 5.6, 17, [8.6, -0.5, 1.4]);
  light(MAGENTA, 12, 0.8, 15, [4.9, 0, 8.4], 0.6);
  light(white, 6, 0.34, 11, [0.9, 0.5, 9.4], 0.4);
  light(white, 5, 12, 0.7, [0, 8.8, 3], 0.8);
  light(CYAN, 5, 9, 2, [-4, -9, 1]);
  light(MAGENTA, 6, 9, 2, [4, 9, -4]);
  light(CYAN, 10, 3, 13, [-7, 0, -7]);
  light(MAGENTA, 10, 3, 13, [7, 0, -7]);
  const pmrem = new PMREMGenerator(renderer);
  const target = pmrem.fromScene(scene, 0.012, 0.1, 60, { size: 512 });
  pmrem.dispose();
  scene.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); });
  return target.texture;
}
