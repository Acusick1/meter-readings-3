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
