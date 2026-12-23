let xlsxReady = null;

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = src;
    s.onload = resolve;
    s.onerror = () => { s.remove(); reject(new Error(src)); };
    document.head.append(s);
  });
}
function loadXlsx() {
  if (window.XLSX) return Promise.resolve();
  if (!xlsxReady) {
    xlsxReady = loadScript("https://cdn.jsdelivr.net/npm/xlsx-js-style@1.2.0/dist/xlsx.bundle.js")
      .catch(() => loadScript("https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"))
      .catch(e => { xlsxReady = null; throw e; });
  }
  return xlsxReady;
}
async function withXlsx(run) {
  try { await loadXlsx(); } catch (e) { toast(t().xlsxFail); return; }
  await run();
}

function downloadTemplate() {
  return withXlsx(() => {
    const wb = XLSX.utils.book_new();
    const rows = [[t().name], ...t().namesPh.split("\n").map(n => [n])];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), "People");
    XLSX.writeFile(wb, "people_template.xlsx");
  });
}

function importPeople(file) {
  return withXlsx(async () => {
    const tt = t();
    try {
      const wb = XLSX.read(new Uint8Array(await file.arrayBuffer()), { type: "array" });
      const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1 });
      const isHeader = v => ["name", "names", "full name", "اسم", "الاسم", "الأسماء"].includes(cleanName(v).toLowerCase());
      const found = rows.length ? [...rows[0]].findIndex(isHeader) : -1;
      const known = new Set(state.people.map(p => p.name.trim().toLowerCase()));
      let n = 0;
      rows.slice(found >= 0 ? 1 : 0).forEach(row => {
        const name = cleanName(row[Math.max(0, found)]);
        if (!name || known.has(name.toLowerCase())) return;
        known.add(name.toLowerCase());
        state.people.push(newPerson(name));
        n++;
      });
      commit();
      toast(n ? fill(tt.imported, { n }) : tt.importNone);
    } catch (e) { toast(tt.importFail); }
  });
}

const XL = {
  ink: "FF27313A", soft: "FF66727C", head: "FF3A4751", band: "FFF3F6F7", total: "FFE3E9EC", line: "FFD8DFE3", white: "FFFFFFFF",
  money: "#,##0.00", pct: "0.00%", int: "#,##0", dec: "0.0000", date: "dd/mm/yyyy", year: "0"
};
const xlDate = v => {
  const d = v instanceof Date ? v : E.parse(v);
  return d ? { v: d.getTime() / E.DAY + 25569, z: "date" } : "";
};

function sheet(o) {
  const rtl = state.lang === "ar";
  const ws = {}, nc = o.head.length;
  const at = (r, c) => XLSX.utils.encode_cell({ r, c });
  const edge = { style: "thin", color: { rgb: XL.line } };
  const border = { top: edge, bottom: edge, left: edge, right: edge };
  const start = rtl ? "right" : "left";
  const text = (v, font, extra) => ({ t: "s", v: String(v), s: { font: { name: "Calibri", sz: 11, color: { rgb: XL.ink }, ...font }, alignment: { horizontal: start, vertical: "center", readingOrder: rtl ? 2 : 1 }, ...extra } });
  const put = (r, c, raw, bg, bold) => {
    const x = raw && typeof raw === "object" ? raw : { v: raw };
    const v = x.v === undefined || x.v === null ? "" : x.v;
    const cell = text(v, { bold: !!(bold || x.bold) }, { border, fill: { patternType: "solid", fgColor: { rgb: bg } } });
    if (typeof v === "number") {
      cell.t = "n";
      cell.v = v;
      cell.z = XL[x.z || o.kinds[c]] || "General";
      cell.s.numFmt = cell.z;
      cell.s.alignment.horizontal = rtl ? "left" : "right";
      if (x.f) cell.f = x.f;
    }
    ws[at(r, c)] = cell;
  };
  ws[at(0, 0)] = text(o.title, { sz: 16 });
  ws[at(1, 0)] = text(o.sub, { sz: 10, color: { rgb: XL.soft } });
  o.head.forEach((h, c) => { ws[at(3, c)] = text(h, { bold: true, color: { rgb: XL.white } }, { border, fill: { patternType: "solid", fgColor: { rgb: XL.head } } }); });
  o.rows.forEach((row, i) => { for (let c = 0; c < nc; c++) put(4 + i, c, row[c], i % 2 ? XL.band : XL.white, false); });
  let last = 3 + o.rows.length;
  if (o.sum && o.rows.length) {
    last++;
    for (let c = 0; c < nc; c++) {
      let raw = c === o.labelCol ? t().total : "";
      if (o.sum.includes(c)) {
        const col = XLSX.utils.encode_col(c);
        const v = o.rows.reduce((s, row) => s + (typeof row[c] === "object" && row[c] ? row[c].v : Number(row[c]) || 0), 0);
        raw = { v: o.kinds[c] === "money" ? E.cents(v) : v, f: `SUM(${col}5:${col}${last})` };
      }
      put(last, c, raw, XL.total, true);
    }
  }
  ws["!ref"] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: Math.max(3, last), c: nc - 1 } });
  ws["!merges"] = [0, 1].map(r => ({ s: { r, c: 0 }, e: { r, c: nc - 1 } }));
  ws["!cols"] = o.widths.map(wch => ({ wch }));
  ws["!rows"] = [{ hpt: 28 }, { hpt: 18 }, { hpt: 6 }, { hpt: 24 }];
  if (o.filter && o.rows.length) ws["!autofilter"] = { ref: XLSX.utils.encode_range({ s: { r: 3, c: 0 }, e: { r: 3 + o.rows.length, c: nc - 1 } }) };
  return ws;
}

function buildWorkbook(m) {
  const tt = t(), T = m.totals;
  const wb = XLSX.utils.book_new();
  wb.Workbook = { Views: [{ RTL: state.lang === "ar" }] };
  wb.Props = { Title: tt.reportTitle, Author: state.meta.by || tt.title };
  const st = E.stats(m.results);
  const sub = [`${tt.issued} ${issuedText()}`, state.meta.subject, state.meta.ref, currency()].filter(Boolean).join(" · ");
  const add = (name, o) => XLSX.utils.book_append_sheet(wb, sheet({ sub, ...o }), name.slice(0, 31));
  const M = v => ({ v, z: "money" }), P = v => ({ v: v / 100, z: "pct" }), N = v => ({ v, z: "int" });
  const kv = { head: [tt.item, tt.value], kinds: ["text", "money"], widths: [38, 48] };

  const summary = [];
  if (state.meta.subject) summary.push([tt.metaSubject, state.meta.subject]);
  if (state.meta.ref) summary.push([tt.metaRef, state.meta.ref]);
  if (state.meta.by) summary.push([tt.metaBy, state.meta.by]);
  summary.push([tt.shortage, M(T.shortage)], [tt.expenses, M(T.expenses)], [tt.ret, M(T.ret)], [{ v: tt.grand, bold: true }, { ...M(T.grand), bold: true }], [tt.inWords, amountInWords(T.grand, state.lang, state.currency)], [tt.casesCount, N(st.active.length)], [tt.peopleCount, N(m.people.length)]);
  if (m.people.length) summary.push([tt.perPerson, M(m.shares[m.shares.length - 1])]);
  summary.push([tt.roi, P(st.roi)], [tt.annual, P(st.annual)], [tt.avgRate, P(st.rate)], [tt.compoundGain, M(E.cents(T.ret - T.simple))]);
  if (state.meta.notes) summary.push([tt.metaNotes, state.meta.notes]);
  reportChecks(m).forEach(c => summary.push([tt.s_checks, c.text]));
  add(tt.summarySheet, { ...kv, title: tt.reportTitle, rows: summary });

  const end = 5 + st.active.length;
  add(tt.s_cases, {
    title: tt.s_cases, filter: true, labelCol: 1, sum: [3, 5, 6, 15, 16, 17],
    head: ["#", tt.name, tt.principal, tt.shortage, tt.expenseRate, tt.expenses, tt.base, tt.start, tt.end, tt.countFrom, tt.countTo, tt.days, tt.months, tt.rateSource, tt.customValue, tt.ret, tt.due, tt.share],
    kinds: ["int", "text", "money", "money", "pct", "money", "money", "date", "date", "date", "date", "int", "dec", "text", "pct", "money", "money", "pct"],
    widths: [5, 26, 16, 16, 12, 16, 16, 13, 13, 13, 13, 8, 10, 12, 12, 16, 17, 10],
    rows: st.active.map((r, i) => {
      const n = 5 + i;
      const c = state.cases.find(x => x.id === r.id);
      return [i + 1, titleOf(r), r.principal, r.includedShortage, r.expenseRate / 100, r.includedExpenses, { v: r.base, f: `D${n}+F${n}` }, xlDate(r.start), xlDate(r.end), xlDate(r.from), xlDate(r.to), r.days, r.factor * 12, r.custom ? tt.sourceCustom : tt.sourceTable, r.custom ? E.num(c.customRate) / 100 : "", r.returnTotal, { v: r.due, f: `G${n}+P${n}` }, { v: T.grand ? r.due / T.grand : 0, f: `IF(Q$${end}=0,0,Q${n}/Q$${end})` }];
    })
  });

  const detail = [];
  st.active.forEach(r => {
    r.segments.forEach(s => detail.push([titleOf(r), s.year, xlDate(s.from), xlDate(s.to), s.days, s.opening, s.baseRate === null ? "" : s.baseRate / 100, s.margin / 100, s.rate / 100, s.factor, s.value, s.closing]));
    if (r.adjustment) detail.push([titleOf(r), tt.adjustment, "", "", "", "", "", "", "", "", r.adjustment, ""]);
  });
  add(tt.detailSheet, {
    title: tt.s_ledger, sub: tt.ledgerNote, filter: true, labelCol: 0, sum: [10], rows: detail,
    head: [tt.name, tt.year, tt.countFrom, tt.countTo, tt.days, tt.opening, tt.bankRate, tt.margin, tt.rate, tt.factor, tt.ret, tt.closing],
    kinds: ["text", "year", "date", "date", "int", "money", "pct", "pct", "pct", "dec", "money", "money"],
    widths: [26, 13, 13, 13, 8, 17, 11, 11, 11, 10, 16, 17]
  });

  const years = m.years.map(y => [y.year, y.cases, y.rate / 100, y.opening, y.value]);
  if (T.adjustment) years.push([tt.adjustment, "", "", "", T.adjustment]);
  add(tt.yearSheet, { title: tt.s_years, labelCol: 0, sum: [4], rows: years, head: [tt.year, tt.casesCount, tt.rate, tt.opening, tt.ret], kinds: ["year", "int", "pct", "money", "money"], widths: [14, 14, 12, 18, 18] });

  add(tt.s_people, { title: tt.s_people, labelCol: 1, sum: [2], rows: m.people.map((p, i) => [i + 1, p.name.trim(), m.shares[i], ""]), head: ["#", tt.name, tt.personShare, tt.signature], kinds: ["int", "text", "money", "text"], widths: [6, 34, 18, 30] });

  const cmp = E.compare(state.cases, m.cfg);
  const compared = cmp.modes.map(x => [tt["m_" + x.mode] + (x.current ? ` (${tt.currentRule})` : ""), x.grand, E.cents(x.grand - T.grand)]);
  compared.push([state.compounding ? tt.withoutCompound : tt.withCompound, cmp.otherCompounding, E.cents(cmp.otherCompounding - T.grand)]);
  if (!m.results.some(r => r.missingYears.length)) [1, 3, 6].forEach(n => {
    const d = E.delay(state.cases, m.cfg, n);
    compared.push([`${tt.delayCompare}: ${tt["delay" + n]}`, d.grand, E.cents(d.grand - T.grand)]);
  });
  add(tt.compareSheet, { title: tt.s_sensitivity, rows: compared, head: [tt.item, tt.total, tt.difference], kinds: ["text", "money", "money"], widths: [44, 18, 18] });

  const rates = Object.keys(state.rates).filter(y => !basisRows(m).some(([k]) => k === `${tt.bankRate} ${y}`)).map(y => [`${tt.bankRate} ${y}`, E.isBlank(state.rates[y]) ? "" : `${state.rates[y]}%`]);
  add(tt.basisSheet, { ...kv, title: tt.s_basis, rows: [...basisRows(m), ...rates] });
  return wb;
}

function exportExcel(confirmed) {
  const m = model();
  const missing = [...new Set(m.results.flatMap(r => r.missingYears))].sort();
  if (missing.length && !confirmed) {
    $("#exportWarnBody").textContent = fill(t().exportWarnBody, { y: listJoin(missing) });
    $("#exportWarn").showModal();
    return Promise.resolve();
  }
  return withXlsx(() => {
    XLSX.writeFile(buildWorkbook(m), `quick_return_${E.today()}.xlsx`);
    toast(t().exported);
  });
}
