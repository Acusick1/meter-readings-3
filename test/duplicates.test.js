import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dropDuplicates } from '../src/validate.js';

const r = (date, reading) => ({ meter: 'M1', site: 'Depot', date, reading });

test('collapses a repeat and holds back a disagreement', () => {
  const { unique, conflicts } = dropDuplicates([
    r('2026-11-01', 5),
    r('2026-11-01', 5),
    r('2026-12-01', 8),
    r('2026-12-01', 9),
  ]);
  assert.equal(unique.length, 1);
  assert.equal(conflicts.length, 2);
});
