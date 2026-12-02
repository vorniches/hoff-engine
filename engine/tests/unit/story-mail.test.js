import test from 'node:test';
import assert from 'node:assert/strict';
import { createEnvelopes } from '../../src/story/street-props.js';

test('spilled envelopes travel out of the box at full size and settle on the same spot after a seek', () => {
  const prop = createEnvelopes({ max: 20, spill: true, seed: 22 });
  const sheets = prop.root.children;
  const state = { releaseAt: 3, ground: () => 0.1 };
  const sample = t => {
    prop.update(state, t);
    return sheets.map(sheet => sheet.position.clone());
  };
  const start = sample(3);
  assert.ok(start.every(p => p.y > 1 && p.z < 0.15));
  let previous = start;
  for (let frame = 1; frame <= 72; frame++) {
    const current = sample(3 + frame / 24);
    for (const [i, p] of current.entries()) {
      assert.ok(p.distanceTo(previous[i]) < 0.2);
      assert.ok(sheets[i].visible && sheets[i].scale.toArray().every(n => n === 1));
      if (p.y < 0.8) assert.ok(p.z > 0.54);
    }
    previous = current;
  }
  assert.ok(previous.every(p => p.y >= 0.1 && p.y < 0.12));
  assert.deepEqual(sample(3), start);
  assert.deepEqual(sample(7), previous);
});
