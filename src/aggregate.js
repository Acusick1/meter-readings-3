import { byMeter } from './validate.js';

/** Units used per meter between its first and last reading. */
export function usageByMeter(readings) {
  return [...byMeter(readings)]
    .map(([meter, list]) => {
      const first = list[0];
      const last = list.at(-1);
      return {
        meter,
        site: last.site,
        from: first.date,
        to: last.date,
        used: round(last.reading - first.reading),
      };
    })
    .sort((a, b) => a.meter.localeCompare(b.meter));
}

export function round(value) {
  return Math.round(value * 100) / 100;
}

/**
 * Units used per meter per calendar month: the last reading in the month minus
 * the last reading before the month, or minus the month's first reading when
 * the meter has nothing earlier.
 */
export function monthlyUsage(readings) {
  const rows = [];
  for (const [meter, list] of [...byMeter(readings)].sort(([a], [b]) => a.localeCompare(b))) {
    let previous = list[0];
    for (let i = 0; i < list.length; i++) {
      const month = list[i].date.slice(0, 7);
      if (list[i + 1]?.date.startsWith(month)) continue; // not the month's last reading
      const last = list[i];
      rows.push({ meter, site: last.site, month, used: round(last.reading - previous.reading) });
      previous = last;
    }
  }
  return rows;
}

/** Meters with no reading in the latest month that has any reading at all. */
export function missingInLatestMonth(readings) {
  const latest = readings.reduce((max, r) => (r.date > max ? r.date : max), '').slice(0, 7);
  return [...byMeter(readings)]
    .map(([meter, list]) => ({ meter, site: list.at(-1).site, lastRead: list.at(-1).date }))
    .filter((m) => !m.lastRead.startsWith(latest))
    .sort((a, b) => a.meter.localeCompare(b.meter));
}
