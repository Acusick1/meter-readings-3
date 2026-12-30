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

/** Units used per site (the sum of its meters' usage), biggest first. */
export function usageBySite(readings) {
  const totals = new Map();
  for (const u of usageByMeter(readings)) {
    totals.set(u.site, (totals.get(u.site) ?? 0) + u.used);
  }
  return [...totals]
    .map(([site, used]) => ({ site, used: round(used) }))
    .sort((a, b) => b.used - a.used || a.site.localeCompare(b.site));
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

/** The latest month (YYYY-MM) with any reading. */
export function latestMonth(readings) {
  return readings.reduce((max, r) => (r.date > max ? r.date : max), '').slice(0, 7);
}

/** Meters with no reading in `latest` (YYYY-MM), by default the readings' latest month. */
export function missingInLatestMonth(readings, latest = latestMonth(readings)) {
  return [...byMeter(readings)]
    .map(([meter, list]) => ({ meter, site: list.at(-1).site, lastRead: list.at(-1).date }))
    .filter((m) => !m.lastRead.startsWith(latest))
    .sort((a, b) => a.meter.localeCompare(b.meter));
}

/**
 * Meters whose latest interval used more than twice as much per day as all
 * their earlier intervals together. Needs at least three readings.
 */
export function spikingMeters(readings) {
  return [...byMeter(readings)]
    .filter(([, list]) => list.length >= 3)
    .map(([meter, list]) => {
      const [first, previous, last] = [list[0], list.at(-2), list.at(-1)];
      return {
        meter,
        site: last.site,
        earlier: perDay(first, previous),
        latest: perDay(previous, last),
      };
    })
    .filter((m) => m.latest > 2 * m.earlier)
    .map((m) => ({ ...m, earlier: round(m.earlier), latest: round(m.latest) }))
    .sort((a, b) => a.meter.localeCompare(b.meter));
}

function perDay(from, to) {
  return (to.reading - from.reading) / daysBetween(from.date, to.date);
}

function daysBetween(from, to) {
  return (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000;
}
