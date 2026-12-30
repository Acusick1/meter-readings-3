import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCsv } from '../src/parse.js';

const file = (...rows) => ['meter,site,date,reading', ...rows].join('\n');

test('reads good rows', () => {
  const { readings, errors } = parseCsv(file('M1,Depot,2026-11-01,120.5'));
  assert.equal(errors.length, 0);
  assert.equal(readings[0].reading, 120.5);
});

test('reports impossible dates and empty readings by line', () => {
  const { errors } = parseCsv(file('M1,Depot,2026-02-30,1', 'M1,Depot,2026-11-01,'));
  assert.deepEqual(errors.map((e) => e.row), [2, 3]);
});

test('rejects a file with the wrong header', () => {
  assert.throws(() => parseCsv('a,b\n1,2'), /expected header/);
});
