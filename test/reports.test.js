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

test('monthly report: last reading in the month minus the last one before it', () => {
  const text = runReport('monthly', [
    r('M1', 'Depot', '2026-10-05', 100),
    r('M1', 'Depot', '2026-10-20', 110),
    r('M1', 'Depot', '2026-11-03', 125),
    r('M1', 'Depot', '2026-11-28', 140),
    r('M1', 'Depot', '2027-01-10', 150.5),
  ]);
  assert.equal(
    text,
    [
      'Meter  Site   Month    kWh',
      'M1     Depot  2026-10  10',
      'M1     Depot  2026-11  30',
      'M1     Depot  2027-01  10.5',
    ].join('\n'),
  );
});

test('missing report lists meters not read in the latest month, with their last read date', () => {
  const text = runReport('missing', [
    r('M1', 'Depot', '2026-11-30', 100),
    r('M1', 'Depot', '2026-12-01', 110),
    r('M2', 'Depot', '2026-10-31', 5),
    r('M2', 'Depot', '2026-11-15', 7),
    r('M3', 'Office', '2026-09-01', 1),
  ]);
  assert.equal(
    text,
    ['Meter  Site    Last read', 'M2     Depot   2026-11-15', 'M3     Office  2026-09-01'].join('\n'),
  );
});

test('spikes report: latest daily use more than double the earlier average', () => {
  const text = runReport('spikes', [
    // 20 kWh over 20 days, then 15 kWh in 5 days: 1/day -> 3/day.
    r('M1', 'Depot', '2026-11-01', 0),
    r('M1', 'Depot', '2026-11-11', 10),
    r('M1', 'Depot', '2026-11-21', 20),
    r('M1', 'Depot', '2026-11-26', 35),
    // Exactly double is not a spike: 1/day -> 2/day.
    r('M2', 'Depot', '2026-11-01', 0),
    r('M2', 'Depot', '2026-11-11', 10),
    r('M2', 'Depot', '2026-11-16', 20),
    // Too few readings to judge.
    r('M3', 'Depot', '2026-11-01', 0),
    r('M3', 'Depot', '2026-11-02', 100),
  ]);
  assert.equal(
    text,
    ['Meter  Site   Earlier kWh/day  Latest kWh/day', 'M1     Depot  1                3'].join('\n'),
  );
});

test('site option keeps only that site', () => {
  const readings = [
    r('M1', 'Depot', '2026-11-01', 0),
    r('M1', 'Depot', '2026-12-01', 10),
    r('M2', 'Office', '2026-11-01', 0),
    r('M2', 'Office', '2026-12-01', 20),
  ];
  assert.equal(runReport('sites', readings, { site: 'Depot' }), ['Site   kWh', 'Depot  10'].join('\n'));
  assert.equal(
    runReport('usage', readings, { site: 'Office' }),
    ['Meter  Site    From        To          kWh', 'M2     Office  2026-11-01  2026-12-01  20'].join('\n'),
  );
});

test('missing report still uses the latest month of the whole file when filtered by site', () => {
  const readings = [
    r('M1', 'Depot', '2026-11-01', 0),
    r('M2', 'Office', '2026-12-01', 0),
    r('M3', 'Office', '2026-10-01', 0),
  ];
  assert.equal(
    runReport('missing', readings, { site: 'Depot' }),
    ['Meter  Site   Last read', 'M1     Depot  2026-11-01'].join('\n'),
  );
});

test('csv format gives a header row and comma-separated values, quoting where needed', () => {
  const readings = [
    r('M1', 'Depot "North"', '2026-11-01', 0),
    r('M1', 'Depot "North"', '2026-12-01', 12.5),
  ];
  assert.equal(
    runReport('usage', readings, { format: 'csv' }),
    ['Meter,Site,From,To,kWh', 'M1,"Depot ""North""",2026-11-01,2026-12-01,12.5'].join('\n'),
  );
});
