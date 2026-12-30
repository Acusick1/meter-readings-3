# meter-readings

Checks the monthly meter readings before they go to billing, and works out how
much each meter used.

## Usage

    node src/cli.js readings.csv
    node src/cli.js readings.csv --report usage

The file is CSV with a header: `meter,site,date,reading`. Dates are
`YYYY-MM-DD`, readings are the cumulative figure on the dial (kWh).

Rows that don't parse are reported on stderr and skipped. A reading lower than
the one before it for the same meter is flagged and left out of the totals.

Two different readings for one meter on the same day are both held back.

## Tests

    npm test
