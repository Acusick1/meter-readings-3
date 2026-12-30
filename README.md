# meter-readings

Checks the monthly meter readings before they go to billing, and works out how
much each meter used.

## Usage

    node src/cli.js readings.csv
    node src/cli.js readings.csv --report sites
    node src/cli.js readings.csv --report monthly --site Depot --format csv

`--report` picks the report (default `usage`):

- `usage`: kWh per meter between its first and last reading.
- `sites`: Total kWh per site (the sum of its meters' usage), biggest first.
- `monthly`: kWh per meter per calendar month: the last reading in the month minus the last reading before it, or minus the month's first reading if there is none earlier.
- `missing`: Meters with no reading in the latest month that appears in the file, and the date each was last read.
- `spikes`: Meters whose latest interval used more than twice as many kWh per day as all their earlier intervals together. Meters with fewer than three readings are skipped.

Any report takes:

- `--site <name>` to show only that site's rows. `missing` still takes "the
  latest month" from the whole file.
- `--format csv` for CSV instead of the aligned table (`--format table`, the
  default).

Reports only use readings that pass the checks below.

The file is CSV with a header: `meter,site,date,reading`. Dates are
`YYYY-MM-DD`, readings are the cumulative figure on the dial (kWh).

Rows that don't parse are reported on stderr and skipped. A reading lower than
the one before it for the same meter is flagged and left out of the totals.

Two different readings for one meter on the same day are both held back.

## Tests

    npm test
