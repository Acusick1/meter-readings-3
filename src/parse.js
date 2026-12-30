const COLUMNS = ['meter', 'site', 'date', 'reading'];

export function parseCsv(text) {
  const [header, ...lines] = text.trim().split(/\r?\n/);
  if (header?.trim() !== COLUMNS.join(',')) {
    throw new Error(`expected header ${COLUMNS.join(',')}`);
  }

  const readings = [];
  const errors = [];

  lines.forEach((line, i) => {
    const row = i + 2; // line number in the file
    const [meter, site, date, value] = line.split(',').map((cell) => cell.trim());
    const reading = Number(value);

    if (!meter || !site) errors.push({ row, problem: 'missing meter or site' });
    else if (!isDate(date)) errors.push({ row, problem: `bad date "${date}"` });
    else if (!value || !Number.isFinite(reading) || reading < 0) {
      errors.push({ row, problem: `bad reading "${value ?? ''}"` });
    } else readings.push({ meter, site, date, reading });
  });

  return { readings, errors };
}

function isDate(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text ?? '')) return false;
  const date = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text);
}
