(function (root) {
"use strict";

const VERSION = "quick_return_2_0_0";
const MODES = ["commercial15", "actualActual", "inclusiveMonths", "nextWorkingMonth"];
const DAY = 86400000;

const at = (y, m, d) => new Date(Date.UTC(y, m, d));
const Y = d => d.getUTCFullYear();
const M = d => d.getUTCMonth();
const D = d => d.getUTCDate();
const addDays = (d, n) => new Date(d.getTime() + n * DAY);
const pad = n => String(n).padStart(2, "0");
const iso = d => `${Y(d)}-${pad(M(d) + 1)}-${pad(D(d))}`;
const daysInMonth = (y, m) => D(at(y, m + 1, 0));
const daysInYear = y => (at(y + 1, 0, 1) - at(y, 0, 1)) / DAY;
const daysBetween = (a, b) => Math.max(0, Math.round((b - a) / DAY) + 1);

function latin(v) {
  return String(v == null ? "" : v)
    .replace(/[\u0660-\u0669]/g, c => c.charCodeAt(0) - 0x660)
    .replace(/[\u06F0-\u06F9]/g, c => c.charCodeAt(0) - 0x6F0)
    .replace(/\u066B/g, ".")
    .replace(/[\u066C\u060C]/g, ",");
}

function num(v) {
  if (typeof v === "number") return Number.isFinite(v) ? v : 0;
  const n = Number(latin(v).replace(/[,\s]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

function roundTo(v, scale) {
  const n = Number(v) || 0;
  const r = Math.round(Math.abs(n) * scale + 1e-6) / scale;
  return n < 0 ? -r : r;
}
const unit = v => roundTo(v, 1);
const cents = v => roundTo(v, 100);

function parse(v) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || "");
  if (!m) return null;
  const y = +m[1], mo = +m[2], d = +m[3];
  if (y < 1900 || y > 2100) return null;
  const dt = at(y, mo - 1, d);
  return Y(dt) === y && M(dt) === mo - 1 && D(dt) === d ? dt : null;
}

function today() {
  const n = new Date();
  return `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`;
}

function addMonths(d, n, keepMonthEnd) {
  const total = Y(d) * 12 + M(d) + n;
  const y = Math.floor(total / 12), m = total - y * 12;
  const last = daysInMonth(y, m);
  const wasEnd = D(d) === daysInMonth(Y(d), M(d));
  return at(y, m, keepMonthEnd && wasEnd ? last : Math.min(D(d), last));
}

function duration(from, to) {
  if (!from || !to || from > to) return null;
  const end = addDays(to, 1);
  let n = (Y(end) - Y(from)) * 12 + M(end) - M(from);
  if (addMonths(from, n) > end) n--;
  const d = Math.round((end - addMonths(from, n)) / DAY);
  return { y: Math.floor(n / 12), m: n % 12, d };
}

function calendarOf(cfg) {
  const weekend = new Set(cfg.weekend || []);
  const holidays = new Set(cfg.holidays || []);
  const works = d => !weekend.has(d.getUTCDay()) && !holidays.has(iso(d));
  const seek = (d, step) => {
    let cur = d;
    for (let i = 0; i < 366 && !works(cur); i++) cur = addDays(cur, step);
    return cur;
  };
  return { next: d => seek(d, 1), prev: d => seek(d, -1) };
}

function effectiveRange(start, end, cfg) {
  if (cfg.accrual === "commercial15") {
    return {
      from: at(Y(start), M(start) + (D(start) > 15 ? 1 : 0), 1),
      to: at(Y(end), M(end) + (D(end) >= 15 ? 1 : 0), 0)
    };
  }
  if (cfg.accrual === "nextWorkingMonth") {
    const cal = calendarOf(cfg);
    const firstWorking = cal.next(at(Y(start), M(start), 1));
    const lastWorking = cal.prev(at(Y(end), M(end) + 1, 0));
    return {
      from: +start === +firstWorking ? start : cal.next(at(Y(start), M(start) + 1, 1)),
      to: +end === +lastWorking ? end : cal.prev(at(Y(end), M(end), 0))
    };
  }
  return { from: start, to: end };
}

function split(from, to, mode) {
  const out = [];
  if (from > to) return out;
  for (let y = Y(from); y <= Y(to); y++) {
    const a = y === Y(from) ? from : at(y, 0, 1);
    const b = y === Y(to) ? to : at(y, 11, 31);
    const days = daysBetween(a, b);
    const factor = mode === "actualActual" ? days / daysInYear(y) : (M(b) - M(a) + 1) / 12;
    out.push({ year: y, from: a, to: b, days, factor });
  }
  return out;
}

const isBlank = v => v === undefined || v === null || String(v).trim() === "";

function tableRate(year, cfg) {
  if (!isBlank(cfg.rates[year])) return num(cfg.rates[year]);
  if (!cfg.carryRates) return null;
  const known = Object.keys(cfg.rates).map(Number).filter(y => y < year && !isBlank(cfg.rates[y]));
  return known.length ? num(cfg.rates[Math.max(...known)]) : null;
}

function computeCase(c, cfg) {
  const shortage = cents(Math.max(0, num(c.shortage)));
  const expenseRate = Math.max(0, num(c.expenseRate));
  const rawExpense = shortage * expenseRate / 100;
  const expenseValue = cfg.roundExpenses ? unit(rawExpense) : cents(rawExpense);
  const base = cents((c.includeShortage ? shortage : 0) + (c.includeExpenses ? expenseValue : 0));
  let principal = 0;
  if (c.investEnabled) {
    if (c.investOn !== "expenses") principal += shortage;
    if (c.investOn !== "shortage") principal += expenseValue;
    principal = cents(principal);
  }
  const active = shortage > 0 && !!(c.includeShortage || c.includeExpenses || principal > 0);
  const start = parse(c.start), end = parse(c.end);
  const validDates = !!(start && end && start <= end);
  const accrues = active && principal > 0;
  const issues = [];
  const missingYears = [];
  const segments = [];
  const perYear = cfg.rounding === "perYear";
  const margin = num(cfg.margin);
  let running = principal, raw = 0, posted = 0, simple = 0;

  if (accrues && !validDates) issues.push(start && end ? "reversed" : "dates");
  if (accrues && c.customRateEnabled && isBlank(c.customRate)) issues.push("customRate");
  if (accrues && validDates) {
    const range = effectiveRange(start, end, cfg);
    const parts = split(range.from, range.to, cfg.accrual);
    if (!parts.length) issues.push("collapsed");
    for (const s of parts) {
      let baseRate, added;
      if (c.customRateEnabled) {
        baseRate = num(c.customRate);
        added = c.customRateIncludeMargin ? margin : 0;
      } else {
        baseRate = tableRate(s.year, cfg);
        added = margin;
        if (baseRate === null) { missingYears.push(s.year); added = 0; }
      }
      const rate = (baseRate || 0) + added;
      const opening = running;
      const earned = opening * rate / 100 * s.factor;
      const plain = principal * rate / 100 * s.factor;
      let value;
      if (perYear) {
        value = unit(earned);
        posted += value;
        simple += unit(plain);
        if (cfg.compounding) running += value;
      } else {
        raw += earned;
        const next = cents(raw);
        value = cents(next - posted);
        posted = next;
        simple += plain;
        if (cfg.compounding) running += earned;
      }
      segments.push({
        year: s.year, from: s.from, to: s.to, days: s.days, factor: s.factor,
        baseRate, margin: added, rate, weight: opening * s.factor,
        opening: cents(opening), value, closing: cents(running)
      });
    }
    if (missingYears.length) issues.push("missingRate");
  }

  const final = cfg.rounding === "final";
  const returnTotal = final ? unit(raw) : cents(posted);
  const simpleTotal = final ? unit(simple) : cents(simple);
  return {
    id: c.id, name: String(c.name || "").trim(), start: c.start, end: c.end,
    shortage, expenseRate, expenseValue, base, principal, active, validDates, issues, missingYears, segments,
    includedShortage: active && c.includeShortage ? shortage : 0,
    includedExpenses: active && c.includeExpenses ? expenseValue : 0,
    custom: !!c.customRateEnabled,
    from: segments.length ? segments[0].from : null,
    to: segments.length ? segments[segments.length - 1].to : null,
    days: segments.reduce((s, x) => s + x.days, 0),
    factor: segments.reduce((s, x) => s + x.factor, 0),
    returnTotal, simpleTotal,
    adjustment: cents(returnTotal - posted),
    due: active ? cents(base + returnTotal) : 0
  };
}

function createRunner() {
  let cfgKey = "", memo = new Map();
  return function (cases, cfg) {
    const key = JSON.stringify(cfg);
    const previous = key === cfgKey ? memo : new Map();
    const next = new Map();
    const out = cases.map(c => {
      const k = JSON.stringify(c);
      const r = previous.get(k) || computeCase(c, cfg);
      next.set(k, r);
      return r;
    });
    cfgKey = key;
    memo = next;
    return out;
  };
}

function totals(results) {
  const active = results.filter(r => r.active);
  const sum = f => cents(active.reduce((s, r) => s + f(r), 0));
  return {
    shortage: sum(r => r.includedShortage),
    expenses: sum(r => r.includedExpenses),
    base: sum(r => r.base),
    ret: sum(r => r.returnTotal),
    simple: sum(r => r.simpleTotal),
    adjustment: sum(r => r.adjustment),
    grand: sum(r => r.due)
  };
}

function byYear(results) {
  const map = new Map();
  results.forEach(r => r.segments.forEach(s => {
    const a = map.get(s.year) || { year: s.year, value: 0, opening: 0, weight: 0, weighted: 0, cases: 0 };
    a.value += s.value;
    a.opening += s.opening;
    a.weight += s.weight;
    a.weighted += s.weight * s.rate;
    a.cases++;
    map.set(s.year, a);
  }));
  return [...map.values()].sort((a, b) => a.year - b.year).map(a => ({
    year: a.year, cases: a.cases, value: cents(a.value), opening: cents(a.opening),
    rate: a.weight ? a.weighted / a.weight : 0
  }));
}

function stats(results) {
  const active = results.filter(r => r.active);
  const accrued = active.filter(r => r.segments.length);
  const starts = active.filter(r => parse(r.start)).map(r => r.start).sort();
  const ends = active.filter(r => parse(r.end)).map(r => r.end).sort();
  const sum = (list, f) => list.reduce((s, r) => s + f(r), 0);
  const segs = accrued.flatMap(r => r.segments);
  const ret = sum(accrued, r => r.returnTotal);
  const principal = sum(accrued, r => r.principal);
  const principalYears = sum(accrued, r => r.principal * r.factor);
  const weight = sum(segs, s => s.weight);
  return {
    active,
    from: starts[0] || "",
    to: ends[ends.length - 1] || "",
    principal: cents(principal),
    roi: principal ? ret / principal * 100 : 0,
    annual: principalYears ? ret / principalYears * 100 : 0,
    rate: weight ? sum(segs, s => s.weight * s.rate) / weight : 0,
    avgDays: accrued.length ? sum(accrued, r => r.days) / accrued.length : 0,
    excluded: results.filter(r => !r.active && (r.shortage > 0 || r.name)).length
  };
}

function allocate(total, n) {
  if (!(n > 0)) return [];
  const all = Math.round(cents(total) * 100);
  const each = Math.floor(all / n);
  const extra = all - each * n;
  return Array.from({ length: n }, (_, i) => (each + (i < extra ? 1 : 0)) / 100);
}

function delay(cases, cfg, months) {
  const settings = Object.assign({}, cfg, { carryRates: true });
  const carried = new Set();
  const shifted = cases.map(c => {
    const end = parse(c.end);
    return end ? Object.assign({}, c, { end: iso(addMonths(end, months, true)) }) : c;
  });
  const results = shifted.map(c => computeCase(c, settings));
  results.forEach(r => { if (!r.custom) r.segments.forEach(s => { if (isBlank(cfg.rates[s.year])) carried.add(s.year); }); });
  return { months, grand: totals(results).grand, carried: [...carried] };
}

function compare(cases, cfg) {
  const run = patch => {
    const settings = Object.assign({}, cfg, patch);
    return totals(cases.map(c => computeCase(c, settings))).grand;
  };
  return {
    modes: MODES.map(mode => ({ mode, current: mode === cfg.accrual, grand: run({ accrual: mode }) })),
    otherCompounding: run({ compounding: !cfg.compounding })
  };
}

function extractDates(text) {
  const src = latin(text);
  const re = /(^|\D)(?:(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})|(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4}|\d{2})|(\d{8}))(?!\d)/g;
  const out = [];
  let m;
  while ((m = re.exec(src))) {
    let v = "";
    if (m[2]) v = `${m[2]}-${pad(m[3])}-${pad(m[4])}`;
    else if (m[5]) v = `${fullYear(m[7])}-${pad(m[6])}-${pad(m[5])}`;
    else {
      const s = m[8];
      const ymd = `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6)}`;
      v = parse(ymd) ? ymd : `${s.slice(4)}-${s.slice(2, 4)}-${s.slice(0, 2)}`;
    }
    if (parse(v)) out.push(v);
  }
  return out;
}

function fullYear(y) {
  const n = Number(y);
  if (String(y).length > 2) return String(y);
  return String(n < 50 ? 2000 + n : 1900 + n);
}

function splitCsv(line) {
  const out = [];
  let cur = "", quoted = false;
  for (const ch of line) {
    if (ch === '"') quoted = !quoted;
    else if (ch === "," && !quoted) { out.push(cur); cur = ""; }
    else cur += ch;
  }
  out.push(cur);
  return out;
}

function parseRows(text) {
  const rows = [];
  let skipped = 0;
  String(text || "").split(/\r?\n/).forEach((source, i) => {
    const line = latin(source).trim();
    if (!line) return;
    const sep = ["\t", ";", "|"].find(s => line.includes(s));
    const cols = (sep ? line.split(sep) : splitCsv(line)).map(s => s.trim());
    while (!sep && /^\D*\d{1,3}(,\d{3})*$/.test(cols[1] || "") && /^\d{3}(\.\d+)?$/.test(cols[2] || "")) {
      cols.splice(1, 2, cols[1] + "," + cols[2]);
    }
    const amountText = (cols[1] || "").replace(/[^0-9.\-]/g, "").replace(/^\.+|\.+$/g, "");
    const amount = Number(amountText);
    if (!cols[0] || !amountText || !(amount > 0)) {
      if (i > 0 || /\d/.test(line)) skipped++;
      return;
    }
    const first = extractDates(cols[2] || "");
    const second = extractDates(cols[3] || "");
    rows.push({ name: cols[0], amount: amountText, start: first[0] || "", end: second[0] || first[1] || "" });
  });
  return { rows, skipped };
}

function rateHash(rates, margin) {
  const payload = JSON.stringify({ r: Object.keys(rates).map(Number).sort((a, b) => a - b).map(y => [y, num(rates[y])]), m: num(margin) });
  let h = 0x811c9dc5;
  for (let i = 0; i < payload.length; i++) {
    h ^= payload.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

root.RoiEngine = {
  VERSION, MODES, DAY, latin, num, unit, cents, parse, iso, at, today, addMonths, daysInMonth, duration,
  effectiveRange, computeCase, createRunner, totals, byYear, stats, allocate, delay, compare,
  extractDates, fullYear, parseRows, rateHash, isBlank
};
})(typeof window !== "undefined" ? window : globalThis);
