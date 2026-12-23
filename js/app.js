const E = RoiEngine;
const STORE_KEY = "roiX.v1";
const DEFAULT_RATES = { 2017: 15.25, 2018: 16.25, 2019: 17.25, 2020: 12.75, 2021: 8.75, 2022: 8.75, 2023: 16.75, 2024: 19.75, 2025: 27.75, 2026: 20.5 };
const CHEVRON = '<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>';
const CROSS = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>';
const CAL_ICON = '<svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="15" rx="4"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>';

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const esc = v => String(v == null ? "" : v).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const t = () => I18N[state.lang];
const fill = (text, vars) => text.replace(/\{(\w+)\}/g, (m, k) => vars[k] === undefined ? m : vars[k]);
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const uid = () => "id" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const newPerson = name => ({ id: uid(), name: name || "" });
const newCase = () => ({
  id: uid(), name: "", shortage: "", expenseRate: "", includeShortage: true, includeExpenses: false,
  investEnabled: true, investOn: "shortage", start: "", end: "",
  customRateEnabled: false, customRate: "", customRateIncludeMargin: false
});
const freshState = () => ({
  lang: "ar", theme: "light", rounding: "final", compounding: true, roundExpenses: false, accrual: "commercial15",
  placeholderName: "", weekend: [5, 6], holidays: [], currency: "EGP", rates: { ...DEFAULT_RATES }, rateMargin: 2,
  cases: [newCase()], people: [], activeTab: "cases", meta: { subject: "", ref: "", by: "", notes: "" }
});

let state = freshState();
let openCase = null;
let selected = new Set();
let saveTimer = 0;
let frame = 0;
const dirtyCases = new Set();
const runCases = E.createRunner();

function normalize(s) {
  const d = freshState();
  const out = { ...d, ...s };
  const oneOf = (key, list) => { if (!list.includes(out[key])) out[key] = d[key]; };
  oneOf("lang", ["ar", "en"]);
  oneOf("theme", ["light", "dark"]);
  oneOf("rounding", ["final", "perYear", "none"]);
  oneOf("accrual", E.MODES);
  oneOf("activeTab", ["cases", "people", "report"]);
  out.weekend = Array.isArray(s.weekend) && s.weekend.length < 7 && s.weekend.every(x => Number.isInteger(x) && x >= 0 && x < 7) ? s.weekend : d.weekend;
  out.holidays = Array.isArray(s.holidays) ? s.holidays.filter(h => E.parse(h)) : [];
  const years = Object.keys(s.rates || {}).filter(y => /^\d{4}$/.test(y));
  out.rates = years.length ? Object.fromEntries(years.map(y => [y, E.isBlank(s.rates[y]) ? "" : E.num(s.rates[y])])) : d.rates;
  out.rateMargin = E.isBlank(s.rateMargin) ? d.rateMargin : E.num(s.rateMargin);
  const seen = new Set();
  const withId = x => {
    const ok = /^[\w-]+$/.test(x.id || "") && !seen.has(x.id);
    const id = ok ? x.id : uid();
    seen.add(id);
    return { ...x, id };
  };
  const objects = list => Array.isArray(list) ? list.filter(x => x && typeof x === "object") : [];
  out.cases = objects(s.cases).map(c => withId({ ...newCase(), ...c, id: c.id }));
  out.people = objects(s.people).map(p => withId({ id: p.id, name: String(p.name || "") }));
  out.currency = String(out.currency || "EGP").slice(0, 6);
  out.placeholderName = String(out.placeholderName || "");
  out.meta = Object.fromEntries(Object.keys(d.meta).map(k => [k, String((s.meta && s.meta[k]) || "")]));
  return out;
}

const storageWorks = (() => {
  try { localStorage.setItem("roiX.probe", "1"); localStorage.removeItem("roiX.probe"); return true; } catch (e) { return false; }
})();

function saveNow() {
  clearTimeout(saveTimer);
  saveTimer = 0;
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { toast(t().saveOff); }
}
function save() {
  if (!storageWorks) return;
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveNow, 250);
}
function load() {
  if (!storageWorks) return;
  const raw = localStorage.getItem(STORE_KEY);
  if (!raw) return;
  try {
    const s = JSON.parse(raw);
    if (s && typeof s === "object") state = normalize(s);
  } catch (e) {
    localStorage.setItem(STORE_KEY + ".unreadable", raw);
  }
}

function config() {
  return {
    accrual: state.accrual, rounding: state.rounding, compounding: !!state.compounding, roundExpenses: !!state.roundExpenses,
    margin: state.rateMargin, weekend: state.weekend, holidays: state.holidays, rates: state.rates
  };
}
function model() {
  const cfg = config();
  const results = runCases(state.cases, cfg);
  const totals = E.totals(results);
  const people = state.people.filter(p => p.name.trim());
  return { cfg, results, totals, years: E.byYear(results), people, shares: E.allocate(totals.grand, people.length) };
}

const plain = v => E.num(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
function money(v) {
  const [a, b] = plain(v).split(".");
  return `<span class="money">${a}<i>.${b}</i></span>`;
}
function currency() {
  const c = state.currency.trim() || "EGP";
  return state.lang === "ar" && c.toUpperCase() === "EGP" ? "ج.م" : c;
}
const moneyCur = v => `${money(v)}<span class="cur">${esc(currency())}</span>`;
const pct = (v, digits = 2) => `<span class="money">${v.toFixed(digits)}%</span>`;
function dateText(v) {
  const s = v instanceof Date ? E.iso(v) : v;
  return s ? s.split("-").reverse().join("/") : "";
}
const dateHTML = v => `<span class="money">${dateText(v) || "?"}</span>`;
const rangeHTML = (a, b) => `${dateHTML(a)} – ${dateHTML(b)}`;
function durationText(d) {
  if (!d) return "";
  const parts = [["y", "year"], ["m", "month"], ["d", "day"]].filter(([k]) => d[k]).map(([k, kind]) => countOf(d[k], kind, state.lang));
  return parts.join(state.lang === "ar" ? " و" : ", ");
}
const tone = year => `--c:var(--n${year % 6})`;
const caseTitle = (c, i) => String(c.name || "").trim() || fill(t().caseN, { n: i + 1 });
function issueText(r, code) {
  return fill(t()["iss_" + code], { y: r.missingYears.join(state.lang === "ar" ? "، " : ", ") });
}
function grouped(v) {
  const s = String(v == null ? "" : v);
  const [a, ...rest] = s.split(".");
  return a.replace(/\B(?=(\d{3})+(?!\d))/g, ",") + (rest.length ? "." + rest.join("") : "");
}

function buildDefs() {
  const tones = ["core", "n0", "n1", "n2", "n3", "n4", "n5"];
  $("#pearlDefs").innerHTML = tones.map(n => `<radialGradient id="g-${n}" cx=".36" cy=".28" r=".82">
<stop offset="0" style="stop-color:color-mix(in oklab,var(--${n}) 30%,var(--hi))"/>
<stop offset=".62" style="stop-color:var(--${n})"/>
<stop offset="1" style="stop-color:color-mix(in oklab,var(--${n}) 72%,var(--lo))"/></radialGradient>`).join("");
}

function drawPearl(host, m) {
  let svg = $("svg", host);
  if (!svg) {
    host.innerHTML = '<svg viewBox="-160 -160 320 320" aria-hidden="true"></svg>';
    svg = $("svg", host);
  }
  const R = 150;
  const base = Math.max(0, m.totals.base);
  const years = m.years.filter(y => y.value > 0);
  const total = base + years.reduce((s, y) => s + y.value, 0);
  let sum = base;
  const shells = [{ key: "core", r: total ? R * Math.sqrt(base / total) : R * .56, fill: "core", value: base }];
  years.forEach(y => {
    sum += y.value;
    shells.push({ key: y.year, r: R * Math.sqrt(sum / total), fill: "n" + (y.year % 6), value: y.value });
  });
  host.style.setProperty("--pr", total ? 1 : .56);
  while (svg.children.length > shells.length) svg.firstElementChild.remove();
  while (svg.children.length < shells.length) {
    const c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    c.setAttribute("r", "1");
    c.style.transform = "translate(0px,0px) scale(0)";
    svg.prepend(c);
  }
  svg.getBoundingClientRect();
  const nodes = [...svg.children].reverse();
  shells.forEach((s, i) => {
    const c = nodes[i];
    c.setAttribute("fill", `url(#g-${s.fill})`);
    c.dataset.layer = s.key;
    c.dataset.value = s.value;
    c.style.transform = `translate(0px,${((R - s.r) * .16).toFixed(2)}px) scale(${s.r.toFixed(2)})`;
  });
}

function countTo(el, value) {
  cancelAnimationFrame(el._raf);
  const from = el._shown === undefined ? value : el._shown;
  if (from === value || calm()) {
    el._shown = value;
    el.innerHTML = moneyCur(value);
    return;
  }
  const began = performance.now();
  const step = now => {
    const p = Math.min(1, (now - began) / 600);
    el._shown = p < 1 ? from + (value - from) * (1 - Math.pow(1 - p, 4)) : value;
    el.innerHTML = moneyCur(el._shown);
    if (p < 1) el._raf = requestAnimationFrame(step);
  };
  el._raf = requestAnimationFrame(step);
}

function renderStage(m) {
  const tt = t();
  drawPearl($("#stagePearl"), m);
  countTo($("#stageTotal"), m.totals.grand);
  $("#pearlNote").textContent = m.years.length ? tt.pearlHint : tt.pearlEmpty;
  const rows = [[tt.shortage, m.totals.shortage]];
  if (m.totals.expenses) rows.push([tt.expenses, m.totals.expenses]);
  rows.push([tt.ret, m.totals.ret]);
  if (m.people.length) rows.push([tt.perPerson, m.shares[m.shares.length - 1]]);
  $("#stageSplit").innerHTML = rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${money(v)}</dd>`).join("");
  $("#stageLayers").innerHTML = m.years.map(y => `<li style="${tone(y.year)}"><span class="dot"></span>${y.year} ${money(y.value)}</li>`).join("");
}

function headHTML(c, i, r) {
  const tt = t();
  let sub = tt.noDates, warn = false;
  if (r.issues.length) { sub = esc(issueText(r, r.issues[0])); warn = true; }
  else if (c.start || c.end) sub = rangeHTML(c.start, c.end);
  return `<span class="n">${i + 1}</span><span><b>${esc(caseTitle(c, i))}</b><small${warn ? ' class="warn"' : ""}>${sub}</small></span><span class="amt">${money(r.due)}</span>${CHEVRON}`;
}

function outcomeHTML(r) {
  const tt = t();
  const issues = r.issues.map(x => `<p class="issue">${esc(issueText(r, x))}</p>`).join("");
  if (!r.segments.length) return issues;
  const strip = r.segments.map(s => `<span style="${tone(s.year)};flex:${s.factor.toFixed(4)}" title="${s.year}: ${plain(s.value)}"></span>`).join("");
  return `${issues}<div class="facts"><span>${esc(tt.countedPeriod)}: <b>${rangeHTML(r.from, r.to)}</b></span><span>${esc(durationText(E.duration(r.from, r.to)))}</span></div>
<div class="strip">${strip}</div>
<div class="facts"><span>${esc(tt.base)} <b>${money(r.base)}</b></span><span>${esc(tt.ret)} <b>${money(r.returnTotal)}</b></span><span>${esc(tt.due)} <b>${money(r.due)}</b></span></div>`;
}

function dateField(c, key) {
  const tt = t();
  const [y, m, d] = c[key] ? c[key].split("-") : ["", "", ""];
  const seg = (k, len, ph, v, label) => `<input type="text" inputmode="numeric" maxlength="${len}" placeholder="${ph}" value="${v}" data-seg="${k}" data-in="seg" aria-label="${esc(tt[key])}, ${esc(label)}">`;
  return `<div class="field"><span class="lab">${esc(tt[key])}</span><div class="control date" data-date="${key}">
${seg("d", 2, "dd", d, countKind("day"))}<span>/</span>${seg("m", 2, "mm", m, countKind("month"))}<span>/</span>${seg("y", 4, "yyyy", y, countKind("year"))}
<button type="button" class="iconBtn" data-act="calendar" data-k="${c.id}:cal-${key}" title="${esc(tt.openCalendar)}" aria-label="${esc(tt.openCalendar)}: ${esc(tt[key])}">${CAL_ICON}</button></div></div>`;
}
const countKind = kind => COUNT_FORMS[kind][state.lang][0];

function bodyHTML(c, i, r) {
  const tt = t();
  const id = c.id;
  const tick = (key, label) => `<label class="tick"><input type="checkbox" data-ch="caseFlag" data-key="${key}" data-k="${id}:${key}"${c[key] ? " checked" : ""}><span>${esc(label)}</span></label>`;
  const basis = (value, label) => `<label><input type="radio" name="basis-${id}" value="${value}" data-ch="basis" data-k="${id}:basis-${value}"${c.investOn === value ? " checked" : ""}><span>${esc(label)}</span></label>`;
  const chip = (act, label) => `<button type="button" class="chip" data-act="${act}" data-k="${id}:${act}">${esc(label)}</button>`;
  return `<div class="caseBody">
<div class="fields">
<div class="field wide"><label for="name-${id}">${esc(tt.caseName)}</label><div class="control"><input id="name-${id}" type="text" value="${esc(c.name)}" data-in="caseText" data-key="name" data-k="${id}:name" autocomplete="off"></div></div>
<div class="field"><label for="amt-${id}">${esc(tt.amount)}</label><div class="control"><input id="amt-${id}" type="text" dir="ltr" inputmode="decimal" value="${esc(grouped(c.shortage))}" data-in="caseNumber" data-key="shortage" data-group data-k="${id}:shortage" autocomplete="off"><span class="affix">${esc(currency())}</span></div></div>
<div class="field"><label for="exp-${id}">${esc(tt.expenseRate)}</label><div class="control"><input id="exp-${id}" type="text" dir="ltr" inputmode="decimal" value="${esc(c.expenseRate)}" data-in="caseNumber" data-key="expenseRate" data-k="${id}:expenseRate" autocomplete="off"><span class="affix">%</span></div></div>
${dateField(c, "start")}${dateField(c, "end")}
</div>
<div class="chips">${chip("settleToday", tt.settleToday)}${chip("settleMonthEnd", tt.settleMonthEnd)}${i ? chip("samePrev", tt.sameAsPrev) : ""}${chip("swap", tt.swap)}</div>
<div class="optRow" role="group" aria-label="${esc(tt.includes)}"><span class="lab">${esc(tt.includes)}</span>${tick("includeShortage", tt.incShortage)}${tick("includeExpenses", tt.incExpenses)}${tick("investEnabled", tt.incReturn)}</div>
${c.investEnabled ? `<div class="optRow" role="radiogroup" aria-label="${esc(tt.basis)}"><span class="lab">${esc(tt.basis)}</span><div class="seg">${basis("shortage", tt.onShortage)}${basis("expenses", tt.onExpenses)}${basis("both", tt.onBoth)}</div></div>
<div class="optRow">${tick("customRateEnabled", tt.customRate)}${c.customRateEnabled ? `<div class="control small"><input type="text" dir="ltr" inputmode="decimal" value="${esc(c.customRate)}" data-in="caseNumber" data-key="customRate" data-k="${id}:customRate" aria-label="${esc(tt.customValue)}"><span class="affix">%</span></div>${tick("customRateIncludeMargin", tt.customMargin)}` : ""}</div>` : ""}
<div class="outcome">${outcomeHTML(r)}</div>
<div class="caseFoot"><button type="button" class="btn quiet" data-act="duplicate" data-k="${id}:dup">${esc(tt.duplicate)}</button><button type="button" class="btn quiet" data-act="removeCase">${esc(tt.remove)}</button></div>
</div>`;
}

function keepFocus(render) {
  const key = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.k : "";
  render();
  if (!key) return;
  const el = $$("[data-k]").find(x => x.dataset.k === key);
  if (el) el.focus({ preventScroll: true });
}

function renderCases(m) {
  const tt = t();
  const list = $("#casesList");
  if (!state.cases.length) {
    list.innerHTML = `<div class="empty"><h3>${esc(tt.emptyCases)}</h3><p>${esc(tt.emptyCasesHint)}</p><button type="button" class="btn" data-act="addCase">${esc(tt.addCase)}</button></div>`;
    return;
  }
  keepFocus(() => {
    list.innerHTML = state.cases.map((c, i) => {
      const open = c.id === openCase;
      return `<article class="case${open ? " open" : ""}" data-id="${c.id}"><button type="button" class="caseToggle" data-act="toggleCase" data-k="${c.id}:head" aria-expanded="${open}">${headHTML(c, i, m.results[i])}</button>${open ? bodyHTML(c, i, m.results[i]) : ""}</article>`;
    }).join("");
  });
}

function patchCase(id, m) {
  const i = state.cases.findIndex(c => c.id === id);
  const card = $(`.case[data-id="${id}"]`);
  if (i < 0 || !card) return;
  $(".caseToggle", card).innerHTML = headHTML(state.cases[i], i, m.results[i]);
  const out = $(".outcome", card);
  if (out) out.innerHTML = outcomeHTML(m.results[i]);
}

function renderPeople() {
  const tt = t();
  const q = $("#peopleSearch").value.trim().toLowerCase();
  $("#peopleBar").hidden = !state.people.length;
  $("#batchPrefix").value = state.placeholderName || tt.placeholderPrefix;
  const list = $("#peopleList");
  if (!state.people.length) {
    list.innerHTML = `<div class="empty"><h3>${esc(tt.emptyPeople)}</h3><p>${esc(tt.emptyPeopleHint)}</p></div>`;
    return;
  }
  keepFocus(() => {
    list.innerHTML = `<div class="people">${state.people.map((p, i) => q && !p.name.toLowerCase().includes(q) ? "" : `<div class="person" data-id="${p.id}">
<input type="checkbox" data-ch="pickPerson"${selected.has(p.id) ? " checked" : ""} aria-label="${esc(p.name || tt.personPh)}"><span class="n">${i + 1}</span>
<input type="text" value="${esc(p.name)}" placeholder="${esc(tt.personPh)}" data-in="personName" data-k="p:${p.id}" aria-label="${esc(tt.personPh)} ${i + 1}" autocomplete="off"><span class="flag">${esc(tt.dupe)}</span>
<button type="button" class="iconBtn" data-act="removePerson" title="${esc(tt.remove)}" aria-label="${esc(tt.remove)} ${esc(p.name)}">${CROSS}</button></div>`).join("")}</div>`;
  });
  markDuplicates();
  syncSelection();
}

function duplicateNames() {
  const seen = new Map();
  state.people.forEach(p => {
    const k = p.name.trim().toLowerCase();
    if (k) seen.set(k, (seen.get(k) || 0) + 1);
  });
  return new Set([...seen].filter(([, n]) => n > 1).map(([k]) => k));
}
function markDuplicates() {
  const dupes = duplicateNames();
  $$(".person").forEach(row => row.classList.toggle("dupe", dupes.has($("input[type=text]", row).value.trim().toLowerCase())));
}
function syncSelection() {
  const ids = new Set(state.people.map(p => p.id));
  selected.forEach(id => { if (!ids.has(id)) selected.delete(id); });
  const all = $("#selectAll");
  all.checked = selected.size > 0 && selected.size === state.people.length;
  all.indeterminate = selected.size > 0 && selected.size < state.people.length;
  const btn = $("#removeSelected");
  btn.hidden = !selected.size;
  btn.textContent = fill(t().removeSelected, { n: selected.size });
}

function renderSettings() {
  const tt = t();
  const body = $("#settingsBody");
  const toggle = (key, label, sub) => `<label class="set"><span>${esc(label)}<small>${esc(sub)}</small></span><input type="checkbox" role="switch" class="switch" data-ch="setFlag" data-key="${key}" data-k="s:${key}"${state[key] ? " checked" : ""}></label>`;
  const round = (v, label) => `<label><input type="radio" name="rounding" value="${v}" data-ch="setValue" data-key="rounding" data-k="s:r-${v}"${state.rounding === v ? " checked" : ""}><span>${esc(label)}</span></label>`;
  const years = Object.keys(state.rates).map(Number).sort((a, b) => a - b);
  const top = body.scrollTop;
  keepFocus(() => {
    body.innerHTML = `<section class="group"><h3>${esc(tt.calc)}</h3>
${toggle("compounding", tt.compound, tt.compoundSub)}
<div class="set stack"><span>${esc(tt.rounding)}<small>${esc(tt.roundingSub)}</small></span><div class="seg" role="radiogroup" aria-label="${esc(tt.rounding)}">${round("final", tt.rFinal)}${round("perYear", tt.rPerYear)}${round("none", tt.rNone)}</div></div>
${toggle("roundExpenses", tt.roundExpenses, tt.roundExpensesSub)}</section>
<section class="group"><h3>${esc(tt.dayRule)}</h3>
${E.MODES.map(v => `<label class="rule"><input type="radio" name="accrual" value="${v}" data-ch="setValue" data-key="accrual" data-k="s:a-${v}"${state.accrual === v ? " checked" : ""}><span>${esc(tt["m_" + v])}<small>${esc(tt["m_" + v + "_s"])}</small></span></label>`).join("")}
${state.accrual === "nextWorkingMonth" ? `<div class="set stack"><span>${esc(tt.weekend)}</span><div class="row">${tt.dayNames.map((n, i) => `<label class="tick"><input type="checkbox" data-ch="weekend" value="${i}" data-k="s:w-${i}"${state.weekend.includes(i) ? " checked" : ""}><span>${esc(n)}</span></label>`).join("")}</div></div>
<label class="field"><span>${esc(tt.holidays)}<small class="hint"> ${esc(tt.holidaysSub)}</small></span><textarea rows="3" dir="ltr" data-ch="holidays" data-k="s:h" placeholder="25/01/2026">${state.holidays.map(dateText).join("\n")}</textarea></label>` : ""}</section>
<section class="group"><h3>${esc(tt.rates)}</h3><small>${esc(tt.ratesSub)}</small>
<div class="set"><label for="margin">${esc(tt.margin)}<small>${esc(tt.marginSub)}</small></label><div class="control small"><input id="margin" type="text" dir="ltr" inputmode="decimal" value="${esc(state.rateMargin)}" data-in="signed" data-ch="margin" data-k="s:margin"><span class="affix">%</span></div></div>
<div class="rates">${years.map(y => `<div class="control${E.isBlank(state.rates[y]) ? " missing" : ""}"><label class="affix" for="rate-${y}">${y}</label><input id="rate-${y}" type="text" dir="ltr" inputmode="decimal" value="${esc(state.rates[y])}" data-in="unsigned" data-ch="rate" data-year="${y}" data-k="s:rate-${y}"><span class="affix">%</span><button type="button" class="iconBtn" data-act="removeYear" data-year="${y}" title="${esc(tt.removeYear)}" aria-label="${esc(tt.removeYear)} ${y}">${CROSS}</button></div>`).join("")}</div>
<div><button type="button" class="btn" data-act="addYear" data-k="s:addYear">${esc(tt.addYear)}</button></div></section>
<section class="group"><h3>${esc(tt.data)}</h3><small>${esc(storageWorks ? tt.saved : tt.saveOff)}</small>
<div class="set"><label for="currency">${esc(tt.currency)}<small>${esc(tt.currencySub)}</small></label><div class="control small"><input id="currency" type="text" maxlength="6" value="${esc(state.currency)}" data-in="currency" data-k="s:currency"></div></div>
<div class="set"><span>${esc(tt.backup)}<small>${esc(tt.backupSub)}</small></span><div class="row"><button type="button" class="btn" data-act="backupSave">${esc(tt.backupSave)}</button><button type="button" class="btn" data-act="backupPick">${esc(tt.backupRestore)}</button></div></div>
<div class="set"><span>${esc(tt.reset)}<small>${esc(tt.resetSub)}</small></span><button type="button" class="btn" data-act="reset">${esc(tt.reset)}</button></div></section>`;
  });
  body.scrollTop = top;
}

function renderView() {
  const m = model();
  if (state.activeTab === "report") renderReport(m);
  else {
    renderStage(m);
    if (state.activeTab === "cases") renderCases(m);
    else renderPeople();
  }
}
function paintShell() {
  const tt = t();
  document.documentElement.lang = state.lang;
  document.documentElement.dir = state.lang === "ar" ? "rtl" : "ltr";
  document.documentElement.dataset.theme = state.theme;
  document.title = tt.title;
  $("meta[name=theme-color]").content = state.theme === "dark" ? "#141b20" : "#f1f4f5";
  document.body.dataset.view = state.activeTab;
  $$("[data-t]").forEach(el => { el.textContent = tt[el.dataset.t]; });
  $$("[data-ph]").forEach(el => { el.placeholder = tt[el.dataset.ph]; });
  $$("[data-tip]").forEach(el => { el.title = tt[el.dataset.tip]; el.setAttribute("aria-label", tt[el.dataset.tip]); });
  $$(".tabs button").forEach(b => { if (b.dataset.tab === state.activeTab) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
}
function paintAll() {
  closeCalendar();
  paintShell();
  renderView();
  if ($("#settings").open) renderSettings();
}
function commit() { save(); renderView(); }

function touchCase(id) {
  save();
  dirtyCases.add(id);
  if (frame) return;
  frame = requestAnimationFrame(() => {
    frame = 0;
    const m = model();
    dirtyCases.forEach(x => patchCase(x, m));
    dirtyCases.clear();
    renderStage(m);
  });
}

function setTab(tab) {
  closeCalendar();
  const go = () => { state.activeTab = tab; paintShell(); renderView(); scrollTo(0, 0); };
  if (document.startViewTransition && !calm()) document.startViewTransition(go);
  else go();
  save();
}

function toast(text, undo) {
  const host = $("#toasts");
  while (host.children.length > 2) host.firstElementChild.remove();
  const el = document.createElement("div");
  el.className = "toast";
  const span = document.createElement("span");
  span.textContent = text;
  el.append(span);
  if (undo) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = t().undo;
    b.onclick = () => { undo(); el.remove(); };
    el.append(b);
  }
  host.append(el);
  setTimeout(() => el.remove(), undo ? 7000 : 3200);
}

function removeFrom(key, test, text) {
  const removed = [];
  state[key].forEach((item, index) => { if (test(item)) removed.push({ item, index }); });
  if (!removed.length) return;
  state[key] = state[key].filter(x => !test(x));
  commit();
  toast(text, () => {
    removed.forEach(({ item, index }) => state[key].splice(Math.min(index, state[key].length), 0, item));
    commit();
  });
}

function replaceState(next, text) {
  const previous = state, wasOpen = openCase;
  state = next;
  openCase = state.cases.length === 1 ? state.cases[0].id : null;
  selected = new Set();
  saveNow();
  paintAll();
  toast(text, () => { state = previous; openCase = wasOpen; saveNow(); paintAll(); });
}

function cleanNumber(el, signed) {
  let v = E.latin(el.value).replace(/[^0-9.\-]/g, "").replace(signed ? /(?!^)-/g : /-/g, "");
  const p = v.split(".");
  if (p.length > 2) v = p[0] + "." + p.slice(1).join("");
  if (v !== el.value) {
    const pos = Math.max(0, el.selectionStart - (el.value.length - v.length));
    el.value = v;
    el.setSelectionRange(pos, pos);
  }
  return v;
}
const cleanName = v => String(v == null ? "" : v).replace(/[\u0000-\u001f\s]+/g, " ").trim().slice(0, 80);
const caseOf = el => state.cases.find(c => c.id === el.closest("[data-id]").dataset.id);

function revealCase(id, field) {
  openCase = id;
  renderView();
  const card = $(`.case[data-id="${id}"]`);
  if (!card) return;
  const top = card.getBoundingClientRect().top + scrollY - 90;
  scrollTo({ top, behavior: calm() ? "auto" : "smooth" });
  const input = field ? $(`[data-key="${field}"]`, card) : null;
  if (input) input.focus({ preventScroll: true });
}

function setDate(id, key, iso, wrap) {
  const c = state.cases.find(x => x.id === id);
  if (!c) return;
  if (wrap && iso) {
    const [y, m, d] = iso.split("-");
    $("[data-seg=y]", wrap).value = y;
    $("[data-seg=m]", wrap).value = m;
    $("[data-seg=d]", wrap).value = d;
    wrap.classList.remove("invalid");
  }
  if (c[key] === iso) return;
  c[key] = iso;
  touchCase(id);
}
function readDate(wrap, finished) {
  const get = k => $(`[data-seg=${k}]`, wrap).value;
  const d = get("d"), m = get("m");
  let y = get("y");
  if (!finished && (d.length < 2 || m.length < 2 || y.length < 4)) return;
  if (finished && y.length === 2) y = E.fullYear(y);
  const id = wrap.closest("[data-id]").dataset.id, key = wrap.dataset.date;
  const complete = d && m && y.length === 4;
  const iso = complete ? `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}` : "";
  const valid = !!E.parse(iso);
  wrap.classList.toggle("invalid", !!complete && !valid);
  setDate(id, key, valid ? iso : "", valid ? wrap : null);
}
function moveSegment(el, step) {
  const order = ["d", "m", "y"];
  const next = $(`[data-seg=${order[order.indexOf(el.dataset.seg) + step]}]`, el.parentElement);
  if (next) { next.focus(); next.select(); }
}

let cal = null;
function openCalendar(anchor) {
  const wrap = anchor.closest("[data-date]");
  const id = wrap.closest("[data-id]").dataset.id;
  const key = wrap.dataset.date;
  const value = state.cases.find(c => c.id === id)[key];
  const shown = E.parse(value) || E.parse(E.today());
  cal = { anchor, wrap, id, key, value, y: shown.getUTCFullYear(), m: shown.getUTCMonth() };
  renderCalendar();
  ($("#calendar .sel") || $("#calendar .now") || $("#calendar .calGrid button")).focus();
}
function closeCalendar(refocus) {
  if (!cal) return;
  const { anchor } = cal;
  cal = null;
  $("#calendar").hidden = true;
  if (refocus && anchor.isConnected) anchor.focus();
}
function renderCalendar() {
  const tt = t();
  const box = $("#calendar");
  const now = E.today();
  const offset = E.at(cal.y, cal.m, 1).getUTCDay();
  const days = Array.from({ length: E.daysInMonth(cal.y, cal.m) }, (_, i) => {
    const iso = E.iso(E.at(cal.y, cal.m, i + 1));
    const cls = [iso === now ? "now" : "", iso === cal.value ? "sel" : ""].join(" ").trim();
    return `<button type="button" data-act="calPick" data-iso="${iso}" class="${cls}" aria-label="${dateText(iso)}"${iso === cal.value ? ' aria-pressed="true"' : ""}${i ? "" : ` style="grid-column:${offset + 1}"`}>${i + 1}</button>`;
  }).join("");
  box.setAttribute("aria-label", tt[cal.key]);
  box.innerHTML = `<div class="calHead"><button type="button" class="iconBtn" data-act="calMove" data-step="-1" aria-label="${esc(tt.prevMonth)}"><svg viewBox="0 0 24 24"><path d="M14 6l-6 6 6 6"/></svg></button><b>${esc(tt.monthNames[cal.m])}</b><input type="text" inputmode="numeric" maxlength="4" value="${cal.y}" data-ch="calYear" aria-label="${esc(tt.yearLabel)}"><button type="button" class="iconBtn" data-act="calMove" data-step="1" aria-label="${esc(tt.nextMonth)}"><svg viewBox="0 0 24 24"><path d="M10 6l6 6-6 6"/></svg></button></div>
<div class="calGrid">${tt.dow.map(d => `<span aria-hidden="true">${d}</span>`).join("")}${days}</div>
<div class="row end"><button type="button" class="btn quiet" data-act="calPick" data-iso="${now}">${esc(tt.today)}</button></div>`;
  box.hidden = false;
  placeCalendar();
}
function placeCalendar() {
  if (!cal) return;
  if (!cal.wrap.isConnected) { closeCalendar(); return; }
  const box = $("#calendar");
  const r = cal.wrap.getBoundingClientRect();
  const left = state.lang === "ar" ? r.right - box.offsetWidth : r.left;
  const below = r.bottom + 8;
  const top = below + box.offsetHeight + 10 > innerHeight ? r.top - box.offsetHeight - 8 : below;
  box.style.left = Math.max(10, Math.min(left, innerWidth - box.offsetWidth - 10)) + "px";
  box.style.top = Math.max(10, Math.min(top, innerHeight - box.offsetHeight - 10)) + "px";
}
function shiftCalendar(step) {
  const d = E.at(cal.y, cal.m + step, 1);
  const y = d.getUTCFullYear();
  if (y < 1900 || y > 2100) return;
  cal.y = y;
  cal.m = d.getUTCMonth();
  renderCalendar();
}

function download(name, content, type) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); }
  catch (e) {
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.append(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }
  toast(t().copied);
}

const actions = {
  tab: el => setTab(el.dataset.tab),
  goCases: () => setTab("cases"),
  lang() { state.lang = state.lang === "ar" ? "en" : "ar"; save(); paintAll(); },
  theme() { state.theme = state.theme === "dark" ? "light" : "dark"; save(); paintShell(); },
  settings() { renderSettings(); $("#settings").showModal(); },
  closeDialog: el => el.closest("dialog").close(),
  togglePanel(el) {
    const panel = $("#" + el.dataset.panel);
    panel.hidden = !panel.hidden;
    if (!panel.hidden) $("textarea", panel).focus();
  },
  addCase() {
    const c = newCase();
    const last = state.cases[state.cases.length - 1];
    if (last) ["expenseRate", "includeShortage", "includeExpenses", "investEnabled", "investOn"].forEach(k => { c[k] = last[k]; });
    state.cases.push(c);
    save();
    revealCase(c.id, "name");
  },
  toggleCase(el) {
    const id = caseOf(el).id;
    openCase = openCase === id ? null : id;
    closeCalendar();
    renderView();
  },
  duplicate(el) {
    const c = caseOf(el);
    const copy = { ...c, id: uid(), name: `${c.name} ${t().copySuffix}`.trim() };
    state.cases.splice(state.cases.indexOf(c) + 1, 0, copy);
    save();
    revealCase(copy.id, "name");
    toast(t().duplicated);
  },
  removeCase(el) { const id = caseOf(el).id; removeFrom("cases", c => c.id === id, t().caseRemoved); },
  settleToday(el) { caseOf(el).end = E.today(); commit(); },
  settleMonthEnd(el) {
    const [y, m] = E.today().split("-").map(Number);
    caseOf(el).end = E.iso(E.at(y, m, 0));
    commit();
  },
  samePrev(el) {
    const c = caseOf(el), prev = state.cases[state.cases.indexOf(c) - 1];
    c.start = prev.start;
    c.end = prev.end;
    commit();
  },
  swap(el) { const c = caseOf(el); [c.start, c.end] = [c.end, c.start]; commit(); },
  applyPasteCases() {
    const area = $("#pasteCasesArea");
    const { rows, skipped } = E.parseRows(area.value);
    if (!rows.length) { toast(t().pasteCasesInvalid); return; }
    if (state.cases.length === 1 && !state.cases[0].name && !state.cases[0].shortage && !state.cases[0].start) state.cases = [];
    rows.forEach(r => state.cases.push({ ...newCase(), name: cleanName(r.name), shortage: r.amount, start: r.start, end: r.end }));
    area.value = "";
    $("#pasteCases").hidden = true;
    openCase = null;
    commit();
    toast(fill(t().casesAdded, { n: rows.length }) + (skipped ? ". " + fill(t().rowsSkipped, { n: skipped }) : ""));
  },
  calendar(el) { if (cal && cal.anchor === el) closeCalendar(); else openCalendar(el); },
  calMove(el) { const step = Number(el.dataset.step); shiftCalendar(step); $(`#calendar [data-step="${step}"]`).focus(); },
  calPick(el) { const { id, key, wrap } = cal; closeCalendar(true); setDate(id, key, el.dataset.iso, wrap); },
  addPerson() {
    $("#peopleSearch").value = "";
    state.people.push(newPerson());
    commit();
    const inputs = $$(".person input[type=text]");
    inputs[inputs.length - 1].focus();
  },
  addMany() {
    const prefix = state.placeholderName.trim() || t().placeholderPrefix;
    const n = Math.min(300, Math.max(1, parseInt($("#batchCount").value, 10) || 1));
    const used = state.people.map(p => placeholderNumber(p.name, prefix)).filter(Boolean);
    const first = used.length ? Math.max(...used) + 1 : 1;
    for (let i = 0; i < n; i++) state.people.push(newPerson(`${prefix} ${first + i}`));
    commit();
    toast(t().peopleAdded);
  },
  applyPasteNames() {
    const area = $("#pasteNamesArea");
    const names = area.value.split(/\r?\n/).map(cleanName).filter(Boolean);
    if (!names.length) return;
    const prefix = state.placeholderName.trim() || t().placeholderPrefix;
    const slots = state.people.filter(p => !p.name.trim() || placeholderNumber(p.name, prefix));
    names.forEach((name, i) => { if (slots[i]) slots[i].name = name; else state.people.push(newPerson(name)); });
    area.value = "";
    $("#pasteNames").hidden = true;
    commit();
    toast(t().namesAdded);
  },
  pickPeopleFile: () => $("#peopleFile").click(),
  template: () => downloadTemplate(),
  removePerson(el) { const id = el.closest("[data-id]").dataset.id; removeFrom("people", p => p.id === id, t().peopleRemoved); },
  removeSelected() { const ids = new Set(selected); removeFrom("people", p => ids.has(p.id), t().peopleRemoved); },
  clearPeople: () => removeFrom("people", () => true, t().peopleRemoved),
  addYear() {
    const years = Object.keys(state.rates).map(Number);
    const last = years.length ? Math.max(...years) : new Date().getFullYear() - 1;
    if (last >= 2100) return;
    state.rates[last + 1] = "";
    commit();
    renderSettings();
    $(`#rate-${last + 1}`).focus();
  },
  removeYear(el) {
    const y = el.dataset.year, value = state.rates[y];
    delete state.rates[y];
    commit();
    renderSettings();
    toast(t().yearRemoved, () => { state.rates[y] = value; commit(); if ($("#settings").open) renderSettings(); });
  },
  backupSave() { download(`quick_return_backup_${E.today()}.json`, JSON.stringify({ app: E.VERSION, savedAt: new Date().toISOString(), state }, null, 1), "application/json"); },
  backupPick: () => $("#backupFile").click(),
  reset(el) {
    if (!el.classList.contains("armed")) {
      el.classList.add("armed");
      el.textContent = t().confirmAgain;
      setTimeout(() => { if (el.isConnected) { el.classList.remove("armed"); el.textContent = t().reset; } }, 3500);
      return;
    }
    $("#settings").close();
    replaceState({ ...freshState(), lang: state.lang, theme: state.theme }, t().resetDone);
  },
  print: () => window.print(),
  excel: () => exportExcel(false),
  exportAnyway() { $("#exportWarn").close(); exportExcel(true); },
  copySummary: () => copyText(summaryText(model())),
  copyList() { const m = model(); copyText(m.people.map((p, i) => `${p.name.trim()}\t${m.shares[i].toFixed(2)}`).join("\n")); },
  openAll: () => $$("#report details").forEach(d => { d.open = true; }),
  closeAll: () => $$("#report details").forEach(d => { d.open = false; }),
  fixCase(el) { state.activeTab = "cases"; save(); paintShell(); revealCase(el.dataset.case); }
};

function placeholderNumber(name, prefix) {
  const s = name.trim();
  if (!s.startsWith(prefix + " ")) return 0;
  const rest = s.slice(prefix.length + 1);
  return /^\d+$/.test(rest) ? Number(rest) : 0;
}

const inputs = {
  caseText(el) { const c = caseOf(el); c[el.dataset.key] = el.value; touchCase(c.id); },
  caseNumber(el) { const c = caseOf(el); c[el.dataset.key] = cleanNumber(el); touchCase(c.id); },
  seg(el) {
    const v = E.latin(el.value).replace(/\D/g, "").slice(0, el.maxLength);
    if (v !== el.value) el.value = v;
    const k = el.dataset.seg;
    const early = v.length === 1 && ((k === "d" && +v > 3) || (k === "m" && +v > 1));
    if (early) el.value = "0" + v;
    readDate(el.closest("[data-date]"), false);
    if (k !== "y" && (early || v.length === 2)) moveSegment(el, 1);
  },
  personName(el) {
    state.people.find(p => p.id === el.closest("[data-id]").dataset.id).name = el.value;
    save();
    markDuplicates();
    renderStage(model());
  },
  prefix(el) { state.placeholderName = el.value; save(); },
  digits(el) { el.value = E.latin(el.value).replace(/\D/g, ""); },
  search: () => renderPeople(),
  signed: el => { cleanNumber(el, true); },
  unsigned: el => { cleanNumber(el); },
  currency(el) { state.currency = el.value; commit(); },
  meta(el) { state.meta[el.dataset.key] = el.value; save(); }
};

const changes = {
  caseFlag(el) { const c = caseOf(el); c[el.dataset.key] = el.checked; commit(); },
  basis(el) { caseOf(el).investOn = el.value; commit(); },
  pickPerson(el) { const id = el.closest("[data-id]").dataset.id; if (el.checked) selected.add(id); else selected.delete(id); syncSelection(); },
  selectAll(el) { selected = new Set(el.checked ? state.people.map(p => p.id) : []); renderPeople(); },
  setFlag(el) { state[el.dataset.key] = el.checked; commit(); },
  setValue(el) { state[el.dataset.key] = el.value; commit(); renderSettings(); },
  weekend(el) {
    const day = Number(el.value);
    if (el.checked && state.weekend.length >= 6) { el.checked = false; toast(t().weekendBlocked); return; }
    state.weekend = el.checked ? [...state.weekend, day] : state.weekend.filter(d => d !== day);
    commit();
  },
  holidays(el) {
    const lines = el.value.split(/\r?\n/).filter(l => l.trim());
    const dates = lines.map(l => E.extractDates(l)[0]);
    const bad = dates.filter(d => !d).length;
    state.holidays = [...new Set(dates.filter(Boolean))].sort();
    commit();
    if (bad) toast(fill(t().holidaysSkipped, { n: bad }));
    else el.value = state.holidays.map(dateText).join("\n");
  },
  margin(el) { state.rateMargin = E.num(el.value); commit(); },
  rate(el) {
    state.rates[el.dataset.year] = E.isBlank(el.value) ? "" : E.num(el.value);
    el.closest(".control").classList.toggle("missing", E.isBlank(el.value));
    commit();
  },
  calYear(el) {
    const y = Number(E.latin(el.value));
    if (y >= 1900 && y <= 2100) cal.y = y;
    renderCalendar();
  }
};

document.addEventListener("click", e => {
  const el = e.target.closest("[data-act]");
  if (el) actions[el.dataset.act](el);
  else if (e.target.tagName === "DIALOG") e.target.close();
});
document.addEventListener("input", e => { const f = inputs[e.target.dataset.in]; if (f) f(e.target); });
document.addEventListener("change", e => {
  const f = changes[e.target.dataset.ch];
  if (f) f(e.target);
});
document.addEventListener("focusin", e => {
  const el = e.target;
  if (el.dataset.group !== undefined) el.value = el.value.replace(/,/g, "");
  if (el.dataset.seg) el.select();
});
document.addEventListener("focusout", e => {
  const el = e.target;
  if (el.dataset.group !== undefined) el.value = grouped(el.value);
  if (el.dataset.seg && el.isConnected && !el.parentElement.contains(e.relatedTarget)) readDate(el.parentElement, true);
});
document.addEventListener("paste", e => {
  const wrap = e.target.closest && e.target.closest("[data-date]");
  if (!wrap) return;
  const dates = E.extractDates(e.clipboardData.getData("text"));
  if (!dates.length) return;
  e.preventDefault();
  const id = wrap.closest("[data-id]").dataset.id;
  setDate(id, wrap.dataset.date, dates[0], wrap);
  if (dates[1] && wrap.dataset.date === "start") {
    setDate(id, "end", dates[1], $("[data-date=end]", wrap.closest(".case")));
    toast(t().datesFilled);
  }
});
document.addEventListener("keydown", e => {
  const el = e.target;
  if (cal && e.key === "Escape") { closeCalendar(true); return; }
  if (cal && el.dataset.act === "calPick" && el.closest(".calGrid")) {
    const side = state.lang === "ar" ? -1 : 1;
    const step = { ArrowRight: side, ArrowLeft: -side, ArrowDown: 7, ArrowUp: -7 }[e.key];
    if (!step) return;
    e.preventDefault();
    const d = new Date(E.parse(el.dataset.iso).getTime() + step * E.DAY);
    if (d.getUTCFullYear() < 1900 || d.getUTCFullYear() > 2100) return;
    cal.y = d.getUTCFullYear();
    cal.m = d.getUTCMonth();
    renderCalendar();
    $(`#calendar .calGrid [data-iso="${E.iso(d)}"]`).focus();
    return;
  }
  if (el.dataset.seg) {
    if (e.key === "Backspace" && !el.value) { e.preventDefault(); moveSegment(el, -1); }
    else if (["/", "-", "."].includes(e.key)) { e.preventDefault(); if (el.value) moveSegment(el, 1); }
    else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      const k = el.dataset.seg;
      const [min, max] = { d: [1, 31], m: [1, 12], y: [1900, 2100] }[k];
      let v = el.value ? Number(el.value) + (e.key === "ArrowUp" ? 1 : -1) : k === "y" ? new Date().getFullYear() : 1;
      if (v > max) v = k === "y" ? max : min;
      if (v < min) v = k === "y" ? min : max;
      el.value = String(v).padStart(k === "y" ? 4 : 2, "0");
      readDate(el.parentElement, false);
    }
    return;
  }
  if (e.key === "Enter" && (el.id === "batchCount" || el.id === "batchPrefix")) actions.addMany();
  if (e.key === "Enter" && el.dataset.in === "personName") {
    const all = $$(".person input[type=text]");
    const next = all[all.indexOf(el) + 1];
    if (next) next.focus();
    else if (el.value.trim()) actions.addPerson();
  }
});
document.addEventListener("pointerdown", e => {
  if (cal && !e.target.closest("#calendar") && !cal.wrap.contains(e.target)) closeCalendar();
});
document.addEventListener("pointermove", e => {
  const host = e.target.closest && e.target.closest(".pearl");
  if (!host) return;
  const r = host.getBoundingClientRect();
  host.style.setProperty("--lx", 22 + (e.clientX - r.left) / r.width * 40 + "%");
  host.style.setProperty("--ly", 16 + (e.clientY - r.top) / r.height * 40 + "%");
}, { passive: true });
document.addEventListener("pointerover", e => {
  const layer = e.target.dataset && e.target.dataset.layer;
  $$(".pearl.lit").forEach(p => { p.classList.remove("lit"); $$(".on", p).forEach(c => c.classList.remove("on")); });
  if (layer) {
    e.target.classList.add("on");
    e.target.closest(".pearl").classList.add("lit");
  }
  const note = $("#pearlNote");
  const text = layer ? `${layer === "core" ? t().pearlCore : layer}: ${plain(e.target.dataset.value)}` : $("#stageLayers").children.length ? t().pearlHint : t().pearlEmpty;
  if (note.textContent !== text) note.textContent = text;
});
addEventListener("scroll", placeCalendar, { passive: true });
addEventListener("resize", placeCalendar);
addEventListener("pagehide", () => { if (saveTimer) saveNow(); });
document.addEventListener("visibilitychange", () => { if (document.hidden && saveTimer) saveNow(); });
addEventListener("storage", e => {
  if (e.key !== STORE_KEY || !e.newValue || saveTimer) return;
  try {
    state = { ...normalize(JSON.parse(e.newValue)), activeTab: state.activeTab, lang: state.lang, theme: state.theme };
    paintAll();
  } catch (err) { console.warn("Ignored unreadable data from another tab"); }
});

document.addEventListener("DOMContentLoaded", () => {
  load();
  if (state.cases.length === 1) openCase = state.cases[0].id;
  buildDefs();
  $("#peopleFile").addEventListener("change", function () { if (this.files[0]) importPeople(this.files[0]); this.value = ""; });
  $("#backupFile").addEventListener("change", async function () {
    const file = this.files[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!data.state || !Array.isArray(data.state.cases)) throw new Error("shape");
      $("#settings").close();
      replaceState(normalize(data.state), I18N[state.lang].backupOk);
    } catch (e) { toast(t().backupFail); }
    this.value = "";
  });
  paintAll();
});
