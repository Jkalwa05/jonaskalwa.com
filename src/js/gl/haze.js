// Farbiger Dunst hinter allen Objekten: gibt dem schwarzen Raum Tiefe, ohne Bilder oder Lack zu verschleiern.
import { Mesh, PlaneGeometry, ShaderMaterial, Vector3 } from 'three';

export function createHaze() {
  const uniforms = { uC: { value: new Vector3() }, uM: { value: new Vector3() }, uAspect: { value: 1.6 }, uTight: { value: 1.1 } };
  const mesh = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ uniforms, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = vec4(position.xy, 1., 1.); }',
    fragmentShader: `varying vec2 vP; uniform vec3 uC, uM; uniform float uAspect, uTight;
void main(){ vec2 s = vec2(uAspect, 1.); vec2 a = (vP - uC.xy) * s, b = (vP - uM.xy) * s;
  gl_FragColor = vec4(vec3(0., .78, 1.) * exp(-dot(a, a) * uTight) * uC.z + vec3(1., .02, .34) * exp(-dot(b, b) * uTight) * uM.z, 1.); }` }));
  mesh.frustumCulled = false; mesh.renderOrder = -100;
  /** values: Ort (−1 bis 1) und Stärke für Cyan, dann für Magenta */
  const set = (values, aspect) => { uniforms.uC.value.fromArray(values, 0); uniforms.uM.value.fromArray(values, 3); uniforms.uAspect.value = Math.max(aspect, 0.8); uniforms.uTight.value = aspect < 1 ? 2.6 : 1.1; };
  return { mesh, set };
}
