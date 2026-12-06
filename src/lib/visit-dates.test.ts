import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { saudiDay, shiftDay, visitBounds } from './visit-dates';
test('from/to includes the entire selected day in Saudi time', () => {
  assert.deepEqual(visitBounds('2026-12-06', '2026-12-06'), { p_from: '2026-12-05T21:00:00.000Z', p_to: '2026-12-06T21:00:00.000Z' });
});
test('rejects reversed dates', () => {
  assert.throws(() => visitBounds('2026-12-07', '2026-12-06'));
});
test('all time omits bounds', () => { assert.deepEqual(visitBounds('', ''), {}); });
test('Saudi calendar boundaries do not depend on browser timezone', () => {
  assert.equal(saudiDay(new Date('2026-12-05T22:00:00Z')), '2026-12-06');
  assert.equal(shiftDay('2026-12-31', 1), '2027-01-01');
});
