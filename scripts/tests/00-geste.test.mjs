import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createWheelGesture } from '../../src/js/gesture.js';

/** Trackpad-Wisch: schneller Anstieg, dann rund eine Sekunde Nachlauf. Gibt Zahl der erkannten Gesten und die Endzeit zurück. */
function swipe(push, { peak = 100, dir = 1, start = 0, decay = 0.94 } = {}) {
  const values = [0.05, 0.2, 0.5, 0.8, 1]; for (let v = 0.95; v * peak > 1; v *= decay) values.push(v);
  let count = 0, t = start;
  for (const v of values) { count += push(dir * Math.max(1, Math.round(v * peak)), t); t += 16; }
  return { count, end: t };
}

test('ein Wisch zählt genau einmal, egal wie kräftig', () => {
  for (const peak of [10, 30, 100, 300, 900]) assert.equal(swipe(createWheelGesture(), { peak }).count, 1, `Stärke ${peak}`);
});
test('Rückwärts ergibt -1', () => assert.equal(swipe(createWheelGesture(), { dir: -1 }).count, -1));
test('ein zweiter Wisch in den Nachlauf des ersten hinein zählt als eigener', () => {
  const push = createWheelGesture();
  const values = [5, 40, 90, 100]; for (let v = 90; v > 25; v *= 0.95) values.push(v);
  let n = 0, t = 0; for (const v of values) { n += push(v, t); t += 16; }
  assert.equal(n + swipe(push, { start: t }).count, 2);
});
test('jede Mausrad-Raste nach einer Pause zählt einmal', () => {
  const push = createWheelGesture(); let n = 0;
  for (let i = 0; i < 5; i++) n += push(120, i * 400);
  assert.equal(n, 5);
});
test('winziges Zittern löst nichts aus', () => { const push = createWheelGesture(); assert.equal(push(3, 0) + push(4, 16) + push(2, 32), 0); });
