const openLedgers = new Set();

function issuedText() {
  return new Date().toLocaleDateString(state.lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", { year: "numeric", month: "long", day: "numeric" });
}
const signedMoney = v => `<span class="money">${v > 0 ? "+" : v < 0 ? "−" : ""}${plain(Math.abs(v))}</span>`;
const share = (v, total) => pct(total ? v / total * 100 : 0, 1);
const listJoin = list => list.join(state.lang === "ar" ? "، " : ", ");
const titleOf = r => caseTitle(r, state.cases.findIndex(c => c.id === r.id));

function reportChecks(m) {
  const tt = t();
  const out = [];
  const sum = list => E.cents(list.reduce((s, x) => s + x, 0));
  const years = E.cents(sum(m.years.map(y => y.value)) + m.totals.adjustment);
  const foots = E.cents(m.totals.base + m.totals.ret) === m.totals.grand && years === m.totals.ret && (!m.people.length || sum(m.shares) === m.totals.grand);
  out.push({ level: foots ? "ok" : "bad", text: foots ? tt.chk_foot : tt.chk_footBad });
  const active = m.results.filter(r => r.active);
  const flagged = active.filter(r => r.issues.length);
  flagged.forEach(r => out.push({ level: "warn", text: `${titleOf(r)}: ${r.issues.map(x => issueText(r, x)).join(". ")}`, id: r.id }));
  if (active.length && !flagged.length) out.push({ level: "ok", text: tt.chk_clean });
  const now = E.today();
  active.filter(r => r.segments.length && r.end > now).forEach(r => out.push({ level: "warn", text: `${titleOf(r)}: ${tt.chk_future}`, id: r.id }));
  const excluded = m.results.filter(r => !r.active && (r.shortage > 0 || r.name || r.start || r.end)).length;
  if (excluded) out.push({ level: "warn", text: fill(tt.chk_excluded, { n: excluded }) });
  const unnamed = state.people.length - m.people.length;
  if (unnamed) out.push({ level: "warn", text: fill(tt.chk_unnamed, { n: unnamed }) });
  const dupes = duplicateNames();
  if (dupes.size) {
    const names = [...dupes].map(k => state.people.find(p => p.name.trim().toLowerCase() === k).name.trim());
    out.push({ level: "warn", text: fill(tt.chk_dupes, { names: listJoin(names) }) });
  }
  return out;
}

function basisRows(m) {
  const tt = t();
  const round = { final: tt.rFinal, perYear: tt.rPerYear, none: tt.rNone }[state.rounding];
  const flag = v => v ? tt.on : tt.off;
  const rows = [
    [tt.dayRule, tt["m_" + state.accrual]],
    [tt.compound, flag(state.compounding)],
    [tt.rounding, round],
    [tt.roundExpenses, flag(state.roundExpenses)],
    [tt.margin, `${state.rateMargin}%`],
    [tt.currency, currency()]
  ];
  if (state.accrual === "nextWorkingMonth") {
    rows.push([tt.weekend, listJoin([...state.weekend].sort().map(d => tt.dayNames[d]))]);
    if (state.holidays.length) rows.push([tt.holidays, listJoin(state.holidays.map(dateText))]);
  }
  rows.push([tt.engine, E.VERSION], [tt.rateHash, E.rateHash(state.rates, state.rateMargin)]);
  const used = [...new Set(m.results.filter(r => !r.custom).flatMap(r => r.segments.map(s => s.year)))].sort();
  used.forEach(y => rows.push([`${tt.bankRate} ${y}`, E.isBlank(state.rates[y]) ? "0%" : `${state.rates[y]}%`]));
  return rows;
}

function storyHTML(m, st) {
  const tt = t();
  const b = v => `<b>${v}</b>`;
  const withDates = m.totals.ret > 0 && st.from && st.to;
  const vars = {
    cases: b(countOf(st.active.length, "case", state.lang)), base: b(money(m.totals.base)), ret: b(money(m.totals.ret)),
    from: b(dateHTML(st.from)), to: b(dateHTML(st.to))
  };
  let text = fill(withDates ? tt.narrative : tt.narrativeNoDates, vars);
  if (m.people.length) text += fill(tt.narrativeSplit, { grand: b(money(m.totals.grand)), people: b(countOf(m.people.length, "person", state.lang)), share: b(money(m.shares[m.shares.length - 1])) });
  return text;
}

function timelineHTML(active) {
  const tt = t();
  const rows = active.filter(r => r.validDates);
  if (!rows.length) return "";
  const stamps = rows.flatMap(r => [E.parse(r.start), E.parse(r.end), r.from, r.to]).filter(Boolean).map(Number);
  const lo = Math.min(...stamps), span = Math.max(...stamps) + E.DAY - lo;
  const pos = d => (Number(d) - lo) / span * 100;
  const box = (a, b) => `inset-inline-start:${pos(a).toFixed(3)}%;width:${((Number(b) + E.DAY - Number(a)) / span * 100).toFixed(3)}%`;
  const firstYear = new Date(lo).getUTCFullYear(), lastYear = new Date(lo + span - E.DAY).getUTCFullYear();
  const every = Math.ceil((lastYear - firstYear + 1) / 8);
  const ticks = [];
  for (let y = firstYear + 1; y <= lastYear; y += every) {
    const p = pos(E.at(y, 0, 1));
    if (p < 93) ticks.push(`<span style="inset-inline-start:${p.toFixed(3)}%">${y}</span>`);
  }
  return `<section class="sec"><div class="secHead"><h3>${esc(tt.s_timeline)}</h3></div><p class="hint">${esc(tt.timelineNote)}</p>
<div class="time"><span></span><div class="axis">${ticks.join("")}</div>
${rows.map(r => `<span class="nm">${esc(titleOf(r))}</span><div class="track">${r.segments.map(s => `<span class="thick" style="${tone(s.year)};${box(s.from, s.to)}" title="${s.year}: ${plain(s.value)}"></span>`).join("")}<span class="thin" style="${box(E.parse(r.start), E.parse(r.end))}" title="${dateText(r.start)} – ${dateText(r.end)}"></span></div>`).join("")}</div></section>`;
}

function sensitivityHTML(m) {
  const tt = t();
  const grand = m.totals.grand;
  const cmp = E.compare(state.cases, m.cfg);
  const row = (label, value, current) => `<tr${current ? ' class="cur"' : ""}><td>${esc(label)}${current ? ` (${esc(tt.currentRule)})` : ""}</td><td class="r">${money(value)}</td><td class="r">${current ? "" : signedMoney(E.cents(value - grand))}</td></tr>`;
  const head = `<thead><tr><th></th><th class="r">${esc(tt.total)}</th><th class="r">${esc(tt.difference)}</th></tr></thead>`;
  const rules = cmp.modes.map(x => row(tt["m_" + x.mode], x.grand, x.current)).join("") + row(state.compounding ? tt.withoutCompound : tt.withCompound, cmp.otherCompounding);
  const blocked = m.results.some(r => r.missingYears.length);
  const delays = blocked ? [] : [1, 3, 6].map(n => E.delay(state.cases, m.cfg, n));
  const carried = [...new Set(delays.flatMap(d => d.carried))].sort();
  return `<section class="sec"><div class="secHead"><h3>${esc(tt.s_sensitivity)}</h3></div><div class="two">
<div><h4>${esc(tt.delayCompare)}</h4>${blocked ? `<p class="hint">${esc(tt.delayBlocked)}</p>` : `<table>${head}<tbody>${delays.map(d => row(tt["delay" + d.months], d.grand)).join("")}</tbody></table>${carried.length ? `<p class="hint">${esc(fill(tt.carryNote, { y: listJoin(carried) }))}</p>` : ""}`}</div>
<div><h4>${esc(tt.ruleCompare)}</h4><table>${head}<tbody>${rules}</tbody></table></div></div></section>`;
}

function ledgerHTML(r) {
  const tt = t();
  const body = r.segments.length ? `<div class="scroll"><table><thead><tr><th>${esc(tt.year)}</th><th>${esc(tt.period)}</th><th class="r">${esc(tt.days)}</th><th class="r">${esc(tt.opening)}</th><th class="r">${esc(tt.rate)}</th><th class="r">${esc(tt.factor)}</th><th class="r">${esc(tt.ret)}</th><th class="r">${esc(tt.closing)}</th></tr></thead>
<tbody>${r.segments.map(s => `<tr style="${tone(s.year)}"><td><span class="yr"><span class="dot"></span>${s.year}</span></td><td>${rangeHTML(s.from, s.to)}</td><td class="r">${s.days}</td><td class="r">${money(s.opening)}</td><td class="r">${pct(s.rate)}</td><td class="r">${s.factor.toFixed(4)}</td><td class="r">${money(s.value)}</td><td class="r">${money(s.closing)}</td></tr>`).join("")}
${r.adjustment ? `<tr><td colspan="6">${esc(tt.adjustment)}</td><td class="r">${signedMoney(r.adjustment)}</td><td></td></tr>` : ""}</tbody>
<tfoot><tr><td colspan="6">${esc(tt.total)}</td><td class="r">${money(r.returnTotal)}</td><td></td></tr></tfoot></table></div>` : `<p class="hint scroll">${esc(tt.noReturn)}</p>`;
  return `<details data-ledger="${r.id}"${openLedgers.has(r.id) ? " open" : ""}><summary><b>${esc(titleOf(r))}</b><span>${money(r.returnTotal)}</span></summary>${body}</details>`;
}

function renderReport(m) {
  const tt = t();
  const host = $("#report");
  const st = E.stats(m.results);
  if (!st.active.length) {
    host.innerHTML = `<div class="empty"><h3>${esc(tt.emptyReport)}</h3><p>${esc(tt.emptyReportHint)}</p><button type="button" class="btn" data-act="goCases">${esc(tt.goCases)}</button></div>`;
    return;
  }
  const T = m.totals;
  const cell = (k, v) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`;
  const part = (k, v) => `<div><dt>${esc(k)}</dt><dd>${money(v)}<small>${share(v, T.grand)}</small></dd></div>`;
  const metaInput = (key, label) => `<label>${esc(label)}<input type="text" placeholder=" " value="${esc(state.meta[key])}" data-in="meta" data-key="${key}"></label>`;
  const avgDays = st.avgDays ? durationText(E.duration(E.at(2001, 0, 1), new Date(+E.at(2001, 0, 1) + (Math.round(st.avgDays) - 1) * E.DAY))) : "0";
  const maxYear = Math.max(...m.years.map(y => y.value), 1);
  host.innerHTML = `
<div class="docHead"><div><h2>${esc(tt.reportTitle)}</h2><p>${esc(tt.issued)} ${esc(issuedText())}</p></div>
<div class="row noPrint"><button type="button" class="btn" data-act="copySummary">${esc(tt.copySummary)}</button><button type="button" class="btn" data-act="excel">${esc(tt.exportExcel)}</button><button type="button" class="btn primary" data-act="print">${esc(tt.print)}</button></div></div>
<div class="meta">${metaInput("subject", tt.metaSubject)}${metaInput("ref", tt.metaRef)}${metaInput("by", tt.metaBy)}
<label class="wide">${esc(tt.metaNotes)}<textarea rows="1" placeholder="${esc(tt.metaNotesPh)}" data-in="meta" data-key="notes">${esc(state.meta.notes)}</textarea></label></div>

<div class="hero"><div class="pearl" id="reportPearl"></div><div>
<p class="label">${esc(tt.grand)}</p><p class="total">${moneyCur(T.grand)}</p>
<p class="words">${esc(amountInWords(T.grand, state.lang, state.currency))}</p>
<p class="story">${storyHTML(m, st)}</p>
<dl class="parts">${part(tt.shortage, T.shortage)}${T.expenses ? part(tt.expenses, T.expenses) : ""}${part(tt.ret, T.ret)}</dl></div></div>

<dl class="figures">
${cell(tt.roi, pct(st.roi))}${cell(tt.annual, pct(st.annual))}${cell(tt.avgRate, pct(st.rate))}
${cell(tt.compoundGain, money(E.cents(T.ret - T.simple)))}${cell(tt.avgPeriod, esc(avgDays))}${cell(tt.avgDue, money(T.grand / st.active.length))}</dl>

<section class="sec"><div class="secHead"><h3>${esc(tt.s_checks)}</h3></div><ul class="checks">${reportChecks(m).map(c => `<li class="${c.level}"><span>${esc(c.text)}</span>${c.id ? `<button type="button" class="noPrint" data-act="fixCase" data-case="${c.id}">${esc(tt.fix)}</button>` : ""}</li>`).join("")}</ul></section>

<section class="sec"><div class="secHead"><h3>${esc(tt.s_cases)}</h3></div><div class="scroll"><table><thead><tr><th>${esc(tt.name)}</th><th>${esc(tt.period)}</th><th class="r">${esc(tt.shortage)}</th><th class="r">${esc(tt.expenses)}</th><th class="r">${esc(tt.ret)}</th><th class="r">${esc(tt.due)}</th><th class="r">${esc(tt.share)}</th></tr></thead>
<tbody>${st.active.map(r => `<tr><td class="name">${esc(titleOf(r))}</td><td>${r.start || r.end ? rangeHTML(r.start, r.end) : esc(tt.noDates)}</td><td class="r">${money(r.includedShortage)}</td><td class="r">${money(r.includedExpenses)}</td><td class="r">${money(r.returnTotal)}</td><td class="r">${money(r.due)}</td><td class="r">${share(r.due, T.grand)}</td></tr>`).join("")}</tbody>
<tfoot><tr><td colspan="2">${esc(tt.total)}</td><td class="r">${money(T.shortage)}</td><td class="r">${money(T.expenses)}</td><td class="r">${money(T.ret)}</td><td class="r">${money(T.grand)}</td><td class="r">${share(T.grand, T.grand)}</td></tr></tfoot></table></div></section>

${timelineHTML(st.active)}

${m.years.length ? `<section class="sec"><div class="secHead"><h3>${esc(tt.s_years)}</h3></div><div class="scroll"><table><thead><tr><th>${esc(tt.year)}</th><th></th><th class="r">${esc(tt.casesCount)}</th><th class="r">${esc(tt.rate)}</th><th class="r">${esc(tt.ret)}</th><th class="r">${esc(tt.share)}</th></tr></thead>
<tbody>${m.years.map(y => `<tr style="${tone(y.year)}"><td>${y.year}</td><td class="barCell"><span style="width:${(Math.max(0, y.value) / maxYear * 100).toFixed(2)}%"></span></td><td class="r">${y.cases}</td><td class="r">${pct(y.rate)}</td><td class="r">${money(y.value)}</td><td class="r">${share(y.value, T.ret)}</td></tr>`).join("")}
${T.adjustment ? `<tr><td colspan="4">${esc(tt.adjustment)}</td><td class="r">${signedMoney(T.adjustment)}</td><td></td></tr>` : ""}</tbody>
<tfoot><tr><td colspan="4">${esc(tt.total)}</td><td class="r">${money(T.ret)}</td><td></td></tr></tfoot></table></div></section>` : ""}

${m.years.length ? sensitivityHTML(m) : ""}

<section class="sec"><div class="secHead"><h3>${esc(tt.s_ledger)}</h3><div class="row noPrint"><button type="button" class="btn quiet" data-act="openAll">${esc(tt.expandAll)}</button><button type="button" class="btn quiet" data-act="closeAll">${esc(tt.collapseAll)}</button></div></div><p class="hint">${esc(tt.ledgerNote)}</p>${st.active.map(ledgerHTML).join("")}</section>

<section class="sec"><div class="secHead"><h3>${esc(tt.s_people)}</h3>${m.people.length ? `<button type="button" class="btn quiet noPrint" data-act="copyList">${esc(tt.copyList)}</button>` : ""}</div>
${m.people.length ? `<table><thead><tr><th>#</th><th>${esc(tt.name)}</th><th class="r">${esc(tt.personShare)}</th><th class="printOnly">${esc(tt.signature)}</th></tr></thead><tbody>${m.people.map((p, i) => `<tr><td>${i + 1}</td><td class="name">${esc(p.name.trim())}</td><td class="r">${money(m.shares[i])}</td><td class="printOnly sign"></td></tr>`).join("")}</tbody><tfoot><tr><td></td><td>${esc(tt.total)}</td><td class="r">${money(T.grand)}</td><td class="printOnly"></td></tr></tfoot></table>${m.shares[0] !== m.shares[m.shares.length - 1] ? `<p class="hint">${esc(tt.remainder)}</p>` : ""}` : `<p class="hint">${esc(tt.noPeople)}</p>`}</section>

<section class="sec"><div class="secHead"><h3>${esc(tt.s_basis)}</h3></div><dl class="basis">${basisRows(m).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd><bdi>${esc(v)}</bdi></dd></div>`).join("")}</dl></section>
<div class="printOnly signs"><p>${esc(tt.prepared)}</p><p>${esc(tt.reviewed)}</p><p>${esc(tt.approved)}</p></div>`;
  drawPearl($("#reportPearl"), m);
}

function summaryText(m) {
  const tt = t();
  const cur = currency();
  const line = (k, v) => `${k}: ${plain(v)} ${cur}`;
  const out = [tt.reportTitle];
  if (state.meta.subject) out.push(`${tt.metaSubject}: ${state.meta.subject}`);
  if (state.meta.ref) out.push(`${tt.metaRef}: ${state.meta.ref}`);
  out.push("", line(tt.shortage, m.totals.shortage));
  if (m.totals.expenses) out.push(line(tt.expenses, m.totals.expenses));
  out.push(line(tt.ret, m.totals.ret), line(tt.grand, m.totals.grand), amountInWords(m.totals.grand, state.lang, state.currency), "");
  m.results.filter(r => r.active).forEach(r => out.push(`${titleOf(r)}${r.start && r.end ? ` (${dateText(r.start)} – ${dateText(r.end)})` : ""}: ${plain(r.due)}`));
  if (m.people.length) out.push("", `${tt.peopleCount}: ${m.people.length}`, line(tt.perPerson, m.shares[m.shares.length - 1]));
  return out.join("\n");
}

document.addEventListener("toggle", e => {
  const id = e.target.dataset && e.target.dataset.ledger;
  if (!id || printing) return;
  if (e.target.open) openLedgers.add(id); else openLedgers.delete(id);
}, true);

let printing = false;
addEventListener("beforeprint", () => {
  printing = true;
  if (state.activeTab !== "report") renderReport(model());
  $$("#report details").forEach(d => { d.open = true; });
});
addEventListener("afterprint", () => {
  $$("#report details").forEach(d => { d.open = openLedgers.has(d.dataset.ledger); });
  setTimeout(() => { printing = false; }, 100);
});
