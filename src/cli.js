import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { parseCsv } from './parse.js';
import { checkSequence, dropDuplicates } from './validate.js';
import { REPORTS } from './reports.js';

const { values, positionals } = parseArgs({
  options: { report: { type: 'string', default: 'usage' } },
  allowPositionals: true,
});

const [file] = positionals;
const report = REPORTS[values.report];

if (!file || !report) {
  console.error(`usage: node src/cli.js <file.csv> [--report ${Object.keys(REPORTS).join('|')}]`);
  process.exit(2);
}

const { readings, errors } = parseCsv(readFileSync(file, 'utf8'));
const { unique, conflicts } = dropDuplicates(readings);
const { good, flagged } = checkSequence(unique);

for (const e of errors) console.error(`line ${e.row}: ${e.problem}`);
for (const f of flagged) {
  console.error(`${f.meter} ${f.date}: ${f.reading} is lower than ${f.previous}`);
}

for (const c of conflicts) {
  console.error(`${c.meter} ${c.date}: conflicting reading ${c.reading}`);
}

console.log(report(good));
console.error(`${good.length} readings used, ${errors.length + flagged.length + conflicts.length} held back`);
