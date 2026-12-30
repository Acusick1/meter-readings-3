import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { parseCsv } from './parse.js';
import { checkSequence, dropDuplicates } from './validate.js';
import { FORMATS, REPORT_NAMES, runReport } from './reports.js';
import { latestMonth } from './aggregate.js';

const usage = `usage: node src/cli.js <file.csv> [--report ${REPORT_NAMES.join('|')}] [--site <name>] [--format ${Object.keys(FORMATS).join('|')}]`;

let args;
try {
  args = parseArgs({
    options: {
      report: { type: 'string', default: 'usage' },
      site: { type: 'string' },
      format: { type: 'string', default: 'table' },
    },
    allowPositionals: true,
  });
} catch {
  console.error(usage);
  process.exit(2);
}
const { values, positionals } = args;

const [file] = positionals;
if (!file || !REPORT_NAMES.includes(values.report) || !Object.hasOwn(FORMATS, values.format)) {
  console.error(usage);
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

const options = { site: values.site, format: values.format, latestMonth: latestMonth(readings) };
console.log(runReport(values.report, good, options));
console.error(`${good.length} readings used, ${errors.length + flagged.length + conflicts.length} held back`);
