import {
  missingInLatestMonth,
  monthlyUsage,
  spikingMeters,
  usageByMeter,
  usageBySite,
} from './aggregate.js';

export function table(headings, rows) {
  const all = [headings, ...rows].map((row) => row.map(String));
  const widths = headings.map((_, i) => Math.max(...all.map((row) => row[i].length)));
  return all.map((row) => row.map((cell, i) => cell.padEnd(widths[i])).join('  ').trimEnd()).join('\n');
}

export function csv(headings, rows) {
  const cell = (value) => {
    const text = String(value);
    return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
  };
  return [headings, ...rows].map((row) => row.map(cell).join(',')).join('\n');
}

export const FORMATS = { table, csv };

// Each report: its headings, the items it finds in the trusted readings (each
// with a `site`), and how one item becomes a row.
const BUILDERS = {
  usage: {
    headings: ['Meter', 'Site', 'From', 'To', 'kWh'],
    items: usageByMeter,
    row: (u) => [u.meter, u.site, u.from, u.to, u.used],
  },
  sites: {
    headings: ['Site', 'kWh'],
    items: usageBySite,
    row: (s) => [s.site, s.used],
  },
  monthly: {
    headings: ['Meter', 'Site', 'Month', 'kWh'],
    items: monthlyUsage,
    row: (m) => [m.meter, m.site, m.month, m.used],
  },
  missing: {
    headings: ['Meter', 'Site', 'Last read'],
    items: (readings, { latestMonth }) => missingInLatestMonth(readings, latestMonth),
    row: (m) => [m.meter, m.site, m.lastRead],
  },
  spikes: {
    headings: ['Meter', 'Site', 'Earlier kWh/day', 'Latest kWh/day'],
    items: spikingMeters,
    row: (m) => [m.meter, m.site, m.earlier, m.latest],
  },
};

export const REPORT_NAMES = Object.keys(BUILDERS);

/**
 * Run a report and render it as text.
 *
 * - `site` keeps only that site's items. It filters what the report found, not
 *   the readings, so `missing` still judges against the whole file.
 * - `format` is a key of FORMATS.
 * - `latestMonth` (YYYY-MM) is the latest month in the file, held-back rows
 *   included. It defaults to the latest month of `readings`.
 */
export function runReport(name, readings, { site, format = 'table', latestMonth } = {}) {
  const { headings, items, row } = BUILDERS[name];
  const found = items(readings, { latestMonth });
  const kept = site === undefined ? found : found.filter((item) => item.site === site);
  return FORMATS[format](headings, kept.map(row));
}
