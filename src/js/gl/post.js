// Nachbearbeitung: ein Hauch Bloom für Leuchtflächen, dann Belichtung mit fester Obergrenze und Korn gegen Streifen.
import { WebGLRenderTarget, HalfFloatType, Vector2 } from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

/** Hellster möglicher Wert je Kanal (linear). Alles darüber läuft weich dagegen, nichts wird weiß. */
export const CEIL = 0.8;
export const EXPOSURE = 1.15;

const Final = {
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uDim: { value: 1 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uTime, uDim; varying vec2 vUv;
#define CEIL ${CEIL.toFixed(2)}
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main(){
  vec3 col = texture2D(tDiffuse, vUv).rgb;
  // Feste Obergrenze: Der stärkste Kanal läuft weich gegen CEIL, der Farbton bleibt. So wird Cyan nie zu Weiß und nichts blendet.
  float peak = max(col.r, max(col.g, col.b));
  col *= CEIL * (1. - exp(-peak * ${EXPOSURE.toFixed(2)} / CEIL)) / max(peak, 1e-4);
  col *= uDim;
  col = mix(col * 12.92, 1.055 * pow(max(col, vec3(0.)), vec3(1. / 2.4)) - .055, step(.0031308, col));
  col += (hash(gl_FragCoord.xy + fract(uTime) * 61.) - .5) / 160.;
  gl_FragColor = vec4(max(col, vec3(0.)), 1.);
}`,
};

export function createPost(renderer, scene, camera, { bloom = true } = {}) {
  const size = renderer.getDrawingBufferSize(new Vector2());
  const target = new WebGLRenderTarget(size.x, size.y, { type: HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  const glow = new UnrealBloomPass(new Vector2(size.x, size.y), 0.2, 0.65, 1.15);
  glow.enabled = bloom;
  composer.addPass(glow);
  const final = new ShaderPass(Final);
  composer.addPass(final);
  return {
    render(t, { dim = 1 } = {}) {
      final.uniforms.uTime.value = t; final.uniforms.uDim.value = dim;
      composer.render();
    },
    resize(w, h, ratio) { composer.setPixelRatio(ratio); composer.setSize(w, h); },
    glow,
  };
}
