// Große Wörter, die im Raum hinter den Objekten stehen. Reine Dekoration, der Text steht zusätzlich im HTML.
import { Mesh, PlaneGeometry, ShaderMaterial, CanvasTexture, LinearMipmapLinearFilter } from 'three';

export function createWord(text) {
  const c = document.createElement('canvas'), g = c.getContext('2d');
  const size = 700, font = `400 ${size}px "Kalwa Display", "Helvetica Neue", Helvetica, Arial, sans-serif`;
  g.font = font; if ('letterSpacing' in g) g.letterSpacing = `${-size * 0.015}px`;
  const m = g.measureText(text), k = Math.min(1, 4000 / m.width);
  const up = m.actualBoundingBoxAscent, down = m.actualBoundingBoxDescent, pad = 8;
  c.width = Math.ceil((m.width + pad * 2) * k); c.height = Math.ceil((up + down + pad * 2) * k);
  g.scale(k, k); g.font = font; if ('letterSpacing' in g) g.letterSpacing = `${-size * 0.015}px`; g.fillStyle = '#fff'; g.fillText(text, pad, up + pad);
  const tex = new CanvasTexture(c); tex.minFilter = LinearMipmapLinearFilter; tex.anisotropy = 8;
  const uniforms = { uMap: { value: tex }, uOn: { value: 0 }, uTone: { value: 0.98 } };
  const mesh = new Mesh(new PlaneGeometry(1, c.height / c.width), new ShaderMaterial({ uniforms, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    // Das Wort steigt hinter einer unsichtbaren Kante hoch und verlässt das Bild auf dieselbe Weise: keine Farbe, kein Zerfallen.
    fragmentShader: 'uniform sampler2D uMap; uniform float uOn, uTone; varying vec2 vU; void main(){ float y = vU.y + 1. - uOn; if (y < 0. || y > 1.) discard; gl_FragColor = vec4(vec3(uTone), texture2D(uMap, vec2(vU.x, y)).a); }' }));
  mesh.renderOrder = -1; mesh.visible = false;
  /** on: 0 verborgen, 1 da, 2 nach oben verschwunden */
  const show = (on, width, x, y, z) => { mesh.visible = on > 0.002 && on < 1.998; uniforms.uOn.value = on; mesh.scale.setScalar(width); mesh.position.set(x, y, z); };
  return { mesh, show, ratio: c.height / c.width };
}
