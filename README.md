# Quick Return · العائد السريع

Bilingual (Arabic RTL, English LTR) calculator for returns on shortage cases, split equally between people. It runs entirely in the browser.

## Entry points
- `index.html`: the app (Cases, People, Report)
- `tests.html`: engine tests, run by opening the page

## Structure
- `js/engine.js`: calculation, dates, parsing, comparisons. No DOM access.
- `js/i18n.js`: Arabic and English text, plural forms, amounts in words
- `js/app.js`: state, storage, cases, people, settings, calendar, pearl
- `js/report.js`: report, checks, printing, text summary
- `js/export.js`: Excel export and people import. The Excel library loads only when needed.
- `css/app.css`: light, dark and print styles
- `images/icon.svg`: app icon

## Calculation
- Return = opening balance × rate × factor, per calendar year. Rate = yearly rate + margin, or the case's custom rate.
- Day rules: 15-day, actual days, inclusive months, first working day of next month.
- Rounding: at the end, each year, or never. "Never" still posts to the cent, because amounts are payable.
- With rounding at the end, the difference between yearly figures and the rounded return is shown as a rounding line.
- A year without a rate counts as 0% and is flagged. Delay projections use the latest known rate and say so.
- Average applied rate is weighted by balance and time.

## Report
Total and amount in words, composition, key figures, checks, cases, timeline, return by year, effect of a delay or another day rule, yearly detail, split with signature column in print, basis of calculation. Subject, reference, author and notes are editable. Output: print or PDF, Excel (7 sheets with formulas), plain-text summary.

## Identity
The pearl: the core is the base amount and each layer is one year of return, with area proportional to value. Each year keeps the same colour across the app.

## Storage
`localStorage` key `roiX.v1`, compatible with data and backups from version 1. The report fields are stored in `meta`. Unreadable data is copied to `roiX.v1.unreadable`, not discarded.

## Next steps
- Confirm the default yearly rates against the official source
- Optional weighted split between people
