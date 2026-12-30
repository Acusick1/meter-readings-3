import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const cli = new URL('../src/cli.js', import.meta.url).pathname;

function run(...args) {
  const dir = mkdtempSync(join(tmpdir(), 'meter-readings-'));
  const file = join(dir, 'readings.csv');
  writeFileSync(
    file,
    [
      'meter,site,date,reading',
      'M1,Depot,2026-11-01,0',
      'M1,Depot,2026-12-01,10',
      'M2,Office,2026-11-01,0',
      'M2,Office,2026-12-01,20',
    ].join('\n'),
  );
  return spawnSync(process.execPath, [cli, file, ...args], { encoding: 'utf8' });
}

test('picks the report, site and format from the flags', () => {
  const { status, stdout } = run('--report', 'sites', '--site', 'Office', '--format', 'csv');
  assert.equal(status, 0);
  assert.equal(stdout, 'Site,kWh\nOffice,20\n');
});

test('table is the default format', () => {
  assert.equal(run('--report', 'sites').stdout, 'Site    kWh\nOffice  20\nDepot   10\n');
});

test('rejects an unknown format', () => {
  const { status, stderr } = run('--format', 'xml');
  assert.equal(status, 2);
  assert.match(stderr, /--format table\|csv/);
});
