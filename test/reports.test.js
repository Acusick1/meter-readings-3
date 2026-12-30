import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runReport } from '../src/reports.js';

const r = (meter, site, date, reading) => ({ meter, site, date, reading });

test('sites report totals each site, biggest first', () => {
  const text = runReport('sites', [
    r('M1', 'Depot', '2026-10-01', 100),
    r('M1', 'Depot', '2026-11-01', 130),
    r('M2', 'Depot', '2026-10-01', 0),
    r('M2', 'Depot', '2026-11-01', 20),
    r('M3', 'Office', '2026-10-01', 500),
    r('M3', 'Office', '2026-11-01', 600),
  ]);
  assert.equal(text, ['Site    kWh', 'Office  100', 'Depot   50'].join('\n'));
});
