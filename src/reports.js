import { usageByMeter } from './aggregate.js';

export function table(headings, rows) {
  const all = [headings, ...rows].map((row) => row.map(String));
  const widths = headings.map((_, i) => Math.max(...all.map((row) => row[i].length)));
  return all.map((row) => row.map((cell, i) => cell.padEnd(widths[i])).join('  ').trimEnd()).join('\n');
}

// Report name -> function taking the trusted readings and returning text.
export const REPORTS = {
  usage(readings) {
    return table(
      ['Meter', 'Site', 'From', 'To', 'kWh'],
      usageByMeter(readings).map((u) => [u.meter, u.site, u.from, u.to, u.used]),
    );
  },
};
