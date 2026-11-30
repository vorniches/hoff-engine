import test from 'node:test';
import assert from 'node:assert/strict';
import { fitWords, takeSpans } from '../../src/story/voice.js';

const words = [{ text: 'and', start: 2.2, end: 2.5 }, { text: 'keeps', start: 2.6, end: 12.5 }];

test('a beat take span never runs past the end of the recording', () => {
  const [span] = takeSpans({ mode: 'beat', beat: 'keep', duration: 5.9 }, [{ id: 'keep', vo: 'and keeps' }], words);
  assert.equal(span.start, 2.2);
  assert.ok(Math.abs(span.end - 5.9) < 1e-9);
});

test('word times stretched past the take are squeezed into it; fitting ones are kept', () => {
  const fit = fitWords(words, 5.9);
  assert.equal(fit[0].start, 2.2);
  assert.ok(Math.abs(fit[1].end - 5.9) < 1e-9);
  assert.ok(fit[0].end < fit[1].start);
  assert.equal(fitWords(words, 13), words);
});
