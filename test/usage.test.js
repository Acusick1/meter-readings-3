import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkSequence } from '../src/validate.js';
import { usageByMeter } from '../src/aggregate.js';
import { runReport } from '../src/reports.js';

const r = (meter, date, reading) => ({ meter, site: 'Depot', date, reading });
const readings = [r('M1', '2026-12-01', 150), r('M1', '2026-11-01', 100), r('M1', '2026-11-15', 90)];

test('flags a reading that goes backwards', () => {
  const { good, flagged } = checkSequence(readings);
  assert.equal(good.length, 2);
  assert.equal(flagged[0].previous, 100);
});

test('usage is last minus first', () => {
  assert.equal(usageByMeter(checkSequence(readings).good)[0].used, 50);
});

test('usage report has a heading and a row per meter', () => {
  const lines = runReport('usage', [r('M1', '2026-11-01', 1), r('M2', '2026-11-01', 2)]).split('\n');
  assert.equal(lines.length, 3);
  assert.match(lines[0], /^Meter\s+Site/);
});
