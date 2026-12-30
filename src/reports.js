import { missingInLatestMonth, monthlyUsage, round, spikes, usageByMeter } from './aggregate.js';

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

// Report name -> function taking the trusted readings and returning
// { headings, rows }.
const BUILDERS = {
  usage(readings) {
    return {
      headings: ['Meter', 'Site', 'From', 'To', 'kWh'],
      rows: usageByMeter(readings).map((u) => [u.meter, u.site, u.from, u.to, u.used]),
    };
  },

  sites(readings) {
    const totals = new Map();
    for (const u of usageByMeter(readings)) {
      totals.set(u.site, (totals.get(u.site) ?? 0) + u.used);
    }
    return {
      headings: ['Site', 'kWh'],
      rows: [...totals]
        .map(([site, used]) => [site, round(used)])
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])),
    };
  },

  monthly(readings) {
    return {
      headings: ['Meter', 'Site', 'Month', 'kWh'],
      rows: monthlyUsage(readings).map((m) => [m.meter, m.site, m.month, m.used]),
    };
  },

  missing(readings) {
    return {
      headings: ['Meter', 'Site', 'Last read'],
      rows: missingInLatestMonth(readings).map((m) => [m.meter, m.site, m.lastRead]),
    };
  },

  spikes(readings) {
    return {
      headings: ['Meter', 'Site', 'Earlier kWh/day', 'Latest kWh/day'],
      rows: spikes(readings).map((m) => [m.meter, m.site, m.earlier, m.latest]),
    };
  },
};

export const REPORT_NAMES = Object.keys(BUILDERS);

/**
 * Run a report and render it as text. `site` keeps only that site's rows; it
 * filters the finished rows rather than the readings, so a report like
 * `missing` still judges "latest month" against the whole file. `format` is
 * a key of FORMATS.
 */
export function runReport(name, readings, { site, format = 'table' } = {}) {
  const { headings, rows } = BUILDERS[name](readings);
  const siteColumn = headings.indexOf('Site');
  const kept = site === undefined ? rows : rows.filter((row) => row[siteColumn] === site);
  return FORMATS[format](headings, kept);
}

// Kept for callers that pick a report by name and want table text.
export const REPORTS = Object.fromEntries(
  REPORT_NAMES.map((name) => [name, (readings) => runReport(name, readings)]),
);
