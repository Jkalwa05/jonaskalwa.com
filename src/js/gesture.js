// Erkennt einzelne Wischgesten im Strom der wheel-Ereignisse. Trackpads senden nach dem Loslassen noch rund eine Sekunde
// auslaufende Werte; die gehören zur selben Geste. Neu ist eine Geste nach einer Pause oder wenn der Ausschlag wieder deutlich wächst.
export function createWheelGesture({ threshold = 24, pause = 160, minGap = 320 } = {}) {
  let last = -1e9, fired = -1e9, sum = 0, armed = true, low = Infinity, level = 0;
  /** @returns {-1|0|1} Richtung, sobald eine neue Geste erkannt ist, sonst 0 */
  return function push(delta, now) {
    const size = Math.abs(delta);
    if (now - last > pause) { armed = true; sum = 0; level = 0; low = Infinity; }
    last = now;
    level = level ? level * 0.6 + size * 0.4 : size;
    if (!armed) {
      // Während des Anstiegs gibt es noch keinen Tiefpunkt, sonst zählte ein kräftiger Wisch doppelt.
      if (now - fired <= minGap) { low = level; return 0; }
      low = Math.min(low, level);
      if (level > low * 2 + 10) { armed = true; sum = 0; }
      else return 0;
    }
    sum += delta;
    if (Math.abs(sum) < threshold) return 0;
    armed = false; fired = now; low = Infinity;
    const dir = Math.sign(sum); sum = 0;
    return dir;
  };
}
