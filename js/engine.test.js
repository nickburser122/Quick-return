(function () {
"use strict";
const E = RoiEngine;
let passed = 0;
const failures = [];
const list = document.getElementById("results");

function check(name, actual, expected) {
  const a = JSON.stringify(actual), b = JSON.stringify(expected);
  const ok = a === b;
  if (ok) passed++;
  else failures.push(`${name}: got ${a}, expected ${b}`);
  const li = document.createElement("li");
  li.textContent = `${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `  got ${a}, expected ${b}`}`;
  list.appendChild(li);
}

const cfg = p => Object.assign({
  accrual: "actualActual", rounding: "final", compounding: true, roundExpenses: false, margin: 2,
  weekend: [5, 6], holidays: [], rates: { 2023: 16.75, 2024: 19.75, 2025: 27.75, 2026: 20.5 }
}, p);
const kase = p => Object.assign({
  id: "a", name: "A", shortage: "100000", expenseRate: "10", includeShortage: true, includeExpenses: false,
  investEnabled: true, investOn: "shortage", start: "2024-01-01", end: "2024-12-31",
  customRateEnabled: false, customRate: "", customRateIncludeMargin: false
}, p);
const ret = (c, s) => E.computeCase(kase(c), cfg(s)).returnTotal;
const two = { end: "2025-12-31" };

check("full leap year accrues exactly one year", ret({}), 21750);
check("two years compounded, rounded at the end", ret(two), 57971);
check("two years compounded, rounded each year", ret(two, { rounding: "perYear" }), 57971);
check("two years compounded, kept to the cent", ret(two, { rounding: "none" }), 57970.63);
check("two years without compounding", ret(two, { compounding: false }), 51500);
check("15-day rule keeps both edge months", ret({ start: "2024-01-15", end: "2024-03-15" }, { accrual: "commercial15" }), 5438);
check("15-day rule drops both edge months", ret({ start: "2024-01-16", end: "2024-03-14" }, { accrual: "commercial15" }), 1813);
check("inclusive months count both touched months", ret({ start: "2024-01-31", end: "2024-02-01" }, { accrual: "inclusiveMonths" }), 3625);
check("actual days use a 366-day year", ret({ start: "2024-02-01", end: "2024-02-29" }, { rounding: "none" }), 1723.36);
check("working-day rule starts next month", E.iso(E.effectiveRange(E.parse("2024-01-10"), E.parse("2024-04-30"), cfg({ accrual: "nextWorkingMonth" })).from), "2024-02-01");
check("working-day rule keeps an exact last working day", E.iso(E.effectiveRange(E.parse("2024-01-10"), E.parse("2024-04-30"), cfg({ accrual: "nextWorkingMonth" })).to), "2024-04-30");
check("custom rate ignores margin unless asked", ret({ customRateEnabled: true, customRate: "10" }), 10000);
check("custom rate with margin", ret({ customRateEnabled: true, customRate: "10", customRateIncludeMargin: true }), 12000);
check("return on expenses only", ret({ investOn: "expenses" }), 2175);
check("return on both", ret({ investOn: "both" }), 23925);
check("Arabic digits are read as numbers", ret({ shortage: "١٠٠٬٠٠٠" }), 21750);

const adj = E.computeCase(kase(two), cfg());
check("yearly values plus rounding equal the return", E.cents(adj.segments.reduce((s, x) => s + x.value, 0) + adj.adjustment), adj.returnTotal);
check("opening plus return equals closing", adj.segments.every(s => E.cents(s.opening + s.value) === s.closing), true);
check("missing rate is flagged", E.computeCase(kase({ end: "2027-02-01", start: "2026-12-01" }), cfg()).missingYears, [2027]);
check("blank custom rate is flagged", E.computeCase(kase({ customRateEnabled: true }), cfg()).issues, ["customRate"]);
check("missing dates are flagged", E.computeCase(kase({ end: "" }), cfg()).issues, ["dates"]);
check("reversed dates are flagged", E.computeCase(kase({ end: "2023-01-01" }), cfg()).issues, ["reversed"]);
check("a period too short for the rule is flagged", E.computeCase(kase({ start: "2024-01-20", end: "2024-01-28" }), cfg({ accrual: "commercial15" })).issues, ["collapsed"]);

check("full year reads as one year", E.duration(E.parse("2024-01-01"), E.parse("2024-12-31")), { y: 1, m: 0, d: 0 });
check("full month reads as one month", E.duration(E.parse("2024-02-01"), E.parse("2024-02-29")), { y: 0, m: 1, d: 0 });
check("month-end start never goes negative", E.duration(E.parse("2023-01-31"), E.parse("2023-02-28")), { y: 0, m: 1, d: 1 });
check("shares add up to the cent", E.allocate(100, 3), [33.34, 33.33, 33.33]);
check("month-end settlement stays month-end when delayed", E.iso(E.addMonths(E.parse("2024-02-29"), 1, true)), "2024-03-31");

check("one ISO date gives one date", E.extractDates("2024-01-05"), ["2024-01-05"]);
check("two ISO dates give two dates", E.extractDates("2024-01-05 2024-06-30"), ["2024-01-05", "2024-06-30"]);
check("day-first dates", E.extractDates("5/1/2024 - 30/06/24"), ["2024-01-05", "2024-06-30"]);
check("eight-digit dates both ways", E.extractDates("20240105 30062024"), ["2024-01-05", "2024-06-30"]);
check("Arabic-digit dates", E.extractDates("٢٠٢٤/٠١/٠٥"), ["2024-01-05"]);
check("pasted rows keep thousands and skip headers", E.parseRows("Name,Amount\nAli,10,000,2024-01-05,2024-06-30\nbad row"), {
  rows: [{ name: "Ali", amount: "10000", start: "2024-01-05", end: "2024-06-30" }], skipped: 1
});

const pool = [kase({}), kase({ id: "b", shortage: "3333.33", start: "2023-05-09", end: "2026-03-02", includeExpenses: true, investOn: "both" }), kase({ id: "c", shortage: "71.07", start: "2023-02-28", end: "2025-07-19" })];
E.MODES.forEach(accrual => ["final", "perYear", "none"].forEach(rounding => {
  const rs = pool.map(c => E.computeCase(c, cfg({ accrual, rounding })));
  const sum = E.totals(rs);
  const years = E.cents(E.byYear(rs).reduce((s, y) => s + y.value, 0) + sum.adjustment);
  const people = E.cents(E.allocate(sum.grand, 7).reduce((s, x) => s + x, 0));
  check(`report foots: ${accrual} / ${rounding}`, [E.cents(sum.base + sum.ret), years, people], [sum.grand, sum.ret, sum.grand]);
}));

if (window.I18N) {
  const ar = Object.keys(I18N.ar), en = Object.keys(I18N.en);
  check("both languages have the same text keys", ar.filter(k => !en.includes(k)).concat(en.filter(k => !ar.includes(k))), []);
}
check("amount in words, English", amountInWords(1234.5, "en", "EGP"), "One thousand two hundred thirty-four Egyptian pounds and fifty piastres only");
check("amount in words, Arabic", amountInWords(2200, "ar", "EGP"), "فقط ألفان ومائتا جنيه مصري لا غير");

const summary = `${passed} passed, ${failures.length} failed`;
document.getElementById("summary").textContent = summary;
console.log(summary);
failures.forEach(f => console.error(f));
})();
