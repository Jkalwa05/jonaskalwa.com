// Gemeinsamer Zustand zwischen Seite und 3D-Bühne. t ist die Szene: 0 = erste, 1 = zweite, dazwischen läuft der Übergang.
export const state = { pointer: { x: 0, y: 0 }, off: false, t: 0 };
export const root = document.documentElement;
export const glOn = () => root.classList.contains('gl');
export const glPossible = () => root.classList.contains('gl-ok');
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (x, a, b) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const lerp = (a, b, t) => a + (b - a) * t;
