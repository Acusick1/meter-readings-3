import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const cli = new URL('../src/cli.js', import.meta.url).pathname;
const dir = mkdtempSync(join(tmpdir(), 'meter-readings-'));
after(() => rmSync(dir, { recursive: true, force: true }));

const twoSites = [
  'M1,Depot,2026-11-01,0',
  'M1,Depot,2026-12-01,10',
  'M2,Office,2026-11-01,0',
  'M2,Office,2026-12-01,20',
];

function run(rows, ...args) {
  const file = join(dir, 'readings.csv');
  writeFileSync(file, ['meter,site,date,reading', ...rows].join('\n'));
  return spawnSync(process.execPath, [cli, file, ...args], { encoding: 'utf8' });
}

test('picks the report, site and format from the flags', () => {
  const { status, stdout } = run(twoSites, '--report', 'sites', '--site', 'Office', '--format', 'csv');
  assert.equal(status, 0);
  assert.equal(stdout, 'Site,kWh\nOffice,20\n');
});

test('table is the default format', () => {
  assert.equal(run(twoSites, '--report', 'sites').stdout, 'Site    kWh\nOffice  20\nDepot   10\n');
});

test('rejects an unknown format', () => {
  const { status, stderr } = run(twoSites, '--format', 'xml');
  assert.equal(status, 2);
  assert.match(stderr, /--format table\|csv/);
});

test('a flag with no value gets the usage line, not a stack trace', () => {
  const { status, stderr } = run(twoSites, '--site');
  assert.equal(status, 2);
  assert.match(stderr, /^usage:/);
});

test('missing takes the latest month from every row in the file, held back or not', () => {
  const { stdout } = run(
    [
      'M1,Depot,2026-11-01,100',
      'M1,Depot,2026-12-01,110',
      'M1,Depot,2026-12-01,120', // conflicting, so both are held back
      'M2,Depot,2026-11-15,0',
    ],
    '--report',
    'missing',
  );
  assert.equal(stdout, 'Meter  Site   Last read\nM1     Depot  2026-11-01\nM2     Depot  2026-11-15\n');
});
