// Data rules: shared data goes round, exclusive data stops, keys never repeat.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { businessKey, reusableIndex, uniqueIndex } from '../src/framework/data/allocation.ts';
import { textLines } from '../src/framework/data/parsers.ts';

test('shared data goes round on purpose; exclusive data stops loudly', () => {
  assert.equal(reusableIndex(10, 8), 2);
  assert.equal(uniqueIndex(299, 300), 299);
  assert.throws(() => uniqueIndex(300, 300), /ran out/);
});

test('each machine can get its own slice of the users', () => {
  assert.equal(uniqueIndex(0, 300, 100, 100), 100);
  assert.throws(() => uniqueIndex(100, 300, 100, 100), /ran out/);
});

test('generated keys differ across machines and scenarios', () => {
  assert.notEqual(businessKey('run1', 'a', 'checkout', 0), businessKey('run1', 'b', 'checkout', 0));
  assert.notEqual(businessKey('run1', 'a', 'checkout', 0), businessKey('run1', 'a', 'checkout_warmup', 0));
});

test('the text parser skips comments and blank lines', () => {
  assert.deepEqual(textLines('# comment\r\nhome\r\n\r\n audio '), ['home', 'audio']);
});
