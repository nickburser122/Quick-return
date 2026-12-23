const I18N = {
ar: {
  title: "العائد السريع", navCases: "الحالات", navPeople: "الأشخاص", navReport: "التقرير",
  settings: "الإعدادات", theme: "تبديل المظهر", fullApp: "التطبيق الكامل", language: "English", close: "إغلاق", done: "تم", cancel: "إلغاء", undo: "تراجع", confirmAgain: "اضغط للتأكيد", remove: "حذف", copied: "تم النسخ",
  grand: "الإجمالي المستحق", shortage: "العجز", expenses: "المصاريف الإدارية", ret: "العائد", perPerson: "نصيب الفرد", base: "الأساس", due: "المستحق",
  pearlHint: "كل طبقة تمثل عائد سنة، ومساحتها بقدر قيمتها", pearlEmpty: "تتكون اللؤلؤة طبقةً لكل سنة عائد", pearlCore: "الأساس",
  casesTitle: "حالات العجز", casesHint: "يُحسب العائد عن فترة كل عجز على حدة.", addCase: "إضافة حالة", pasteCases: "لصق حالات", newCase: "حالة جديدة", caseN: "حالة {n}",
  pasteCasesHint: "سطر لكل حالة: الاسم، قيمة العجز، تاريخ الاستلام، تاريخ التسوية. افصل بينها بفاصلة أو Tab أو الصقها من Excel. التاريخان اختياريان.",
  pasteCasesPh: "عهدة المخزن, 125000, 15/03/2023, 30/09/2025", pasteCasesInvalid: "لا يوجد سطر يحتوي على اسم وقيمة", casesAdded: "عدد الحالات المضافة: {n}", rowsSkipped: "أسطر لم تُقرأ: {n}",
  emptyCases: "لا توجد حالات", emptyCasesHint: "أضف حالة أو الصق قائمة من Excel.",
  caseName: "اسم الحالة", amount: "قيمة العجز", expenseRate: "نسبة المصاريف", start: "تاريخ الاستلام", end: "تاريخ التسوية",
  settleToday: "التسوية اليوم", settleMonthEnd: "نهاية هذا الشهر", sameAsPrev: "تواريخ الحالة السابقة", swap: "تبديل التاريخين", openCalendar: "فتح التقويم",
  includes: "يدخل في المستحق", incShortage: "العجز", incExpenses: "المصاريف الإدارية", incReturn: "العائد", basis: "يُحسب العائد على", onShortage: "العجز", onExpenses: "المصاريف", onBoth: "كليهما",
  customRate: "معدل خاص بهذه الحالة", customMargin: "إضافة الهامش إليه", customValue: "المعدل الخاص", duplicate: "نسخ", duplicated: "تم نسخ الحالة", copySuffix: "(نسخة)", caseRemoved: "تم حذف الحالة",
  countedPeriod: "الفترة المحتسبة", noDates: "بلا تواريخ", datesFilled: "تم إدخال التاريخين",
  iss_dates: "أدخل تاريخي الاستلام والتسوية لاحتساب العائد", iss_reversed: "تاريخ التسوية قبل تاريخ الاستلام", iss_collapsed: "الفترة أقصر من أن تُحتسب وفق قاعدة الأيام الحالية", iss_customRate: "المعدل الخاص فارغ، ويُحتسب 0%", iss_missingRate: "لا يوجد معدل لسنة {y}، ويُحتسب 0%",
  peopleTitle: "الأشخاص", peopleHint: "يُقسَّم الإجمالي عليهم بالتساوي حتى آخر قرش.", addPerson: "إضافة شخص", pasteNames: "لصق أسماء", importFile: "استيراد ملف", template: "تنزيل نموذج", addMany: "إضافة", placeholderPrefix: "شخص", countLabel: "العدد", prefixLabel: "بادئة الاسم",
  pasteNamesHint: "اسم في كل سطر. تحل الأسماء محل الأسماء المؤقتة أولًا.", namesPh: "أحمد حسن\nمنى يوسف", addNames: "إضافة الأسماء", personPh: "اسم الشخص", search: "بحث عن اسم", selectAll: "تحديد الكل", removeSelected: "حذف المحدد ({n})", clearAll: "مسح الكل",
  emptyPeople: "لا يوجد أشخاص", emptyPeopleHint: "أضف أسماء لتوزيع الإجمالي عليهم.", namesAdded: "تمت إضافة الأسماء", peopleAdded: "تمت إضافة الأشخاص", peopleRemoved: "تم الحذف", imported: "عدد الأسماء المستوردة: {n}", importNone: "لا توجد أسماء جديدة في الملف", importFail: "تعذّرت قراءة الملف. استخدم ملف xlsx أو csv والأسماء في العمود الأول.", dupe: "اسم مكرر",
  calc: "الاحتساب", compound: "عائد مركّب", compoundSub: "يُضاف عائد كل سنة إلى أصل السنة التالية", rounding: "تقريب العائد", roundingSub: "إلى أقرب وحدة صحيحة", rFinal: "الإجمالي", rPerYear: "كل سنة", rNone: "بدون", roundExpenses: "تقريب المصاريف", roundExpensesSub: "إلى أقرب وحدة قبل دخولها في الحساب",
  dayRule: "قاعدة احتساب الأيام",
  m_commercial15: "قاعدة 15 يومًا", m_commercial15_s: "الاستلام حتى يوم 15 يحتسب شهره كاملًا، والتسوية من يوم 15 تحتسب شهرها كاملًا", m_actualActual: "الأيام الفعلية", m_actualActual_s: "عدد الأيام مقسومًا على 365 أو 366", m_inclusiveMonths: "الأشهر الشاملة", m_inclusiveMonths_s: "كل شهر تمسه الفترة يُحتسب كاملًا", m_nextWorkingMonth: "أول يوم عمل من الشهر التالي", m_nextWorkingMonth_s: "لا يُحتسب شهر البداية أو النهاية إلا إذا وافق التاريخ أول أو آخر يوم عمل فيه",
  weekend: "أيام الراحة الأسبوعية", holidays: "العطلات الرسمية", holidaysSub: "تاريخ في كل سطر", weekendBlocked: "يجب أن يبقى يوم عمل واحد على الأقل", holidaysSkipped: "تواريخ لم تُقرأ: {n}",
  rates: "المعدلات السنوية", ratesSub: "سعر الائتمان والخصم للبنك المركزي. راجعها قبل الاعتماد.", margin: "الهامش المضاف", marginSub: "يُضاف إلى معدل كل سنة", addYear: "إضافة سنة", removeYear: "حذف السنة", yearRemoved: "تم حذف السنة",
  data: "البيانات", currency: "العملة", currencySub: "تظهر بجانب المبالغ", backup: "نسخة احتياطية", backupSub: "ملف JSON يضم كل البيانات والإعدادات", backupSave: "حفظ", backupRestore: "استعادة", backupOk: "تمت الاستعادة", backupFail: "الملف ليس نسخة احتياطية صالحة", reset: "إعادة الضبط", resetSub: "حذف كل الحالات والأشخاص والإعدادات", resetDone: "تمت إعادة الضبط", saved: "يُحفظ تلقائيًا على هذا الجهاز", saveOff: "التخزين غير متاح. احفظ نسخة احتياطية قبل الإغلاق.",
  reportTitle: "تقرير احتساب العائد", issued: "صدر في", print: "طباعة أو PDF", exportExcel: "تصدير Excel", copySummary: "نسخ الملخص",
  metaSubject: "الموضوع", metaRef: "رقم المرجع", metaBy: "إعداد", metaNotes: "ملاحظات", metaNotesPh: "أساس الاحتساب أو أي إيضاح يحتاجه القارئ",
  emptyReport: "لا يوجد ما يُحسب بعد", emptyReportHint: "أضف حالة بقيمة وتاريخين ليظهر التقرير.", goCases: "الذهاب إلى الحالات",
  narrative: "{cases} بأساس {base} أنتجت عائدًا قدره {ret} بين {from} و{to}.", narrativeNoDates: "{cases} بأساس {base} وبلا عائد محتسب.", narrativeSplit: " الإجمالي {grand} يُقسَّم على {people} بواقع {share} للفرد.",
  roi: "العائد إلى أصل المبلغ", avgRate: "متوسط المعدل المطبّق", compoundGain: "ناتج عن التركيب", avgPeriod: "متوسط فترة الاحتساب", avgDue: "متوسط المستحق للحالة", annual: "العائد السنوي على الأصل",
  s_checks: "المراجعة", chk_foot: "تتطابق مجاميع الحالات والسنوات والأنصبة مع الإجمالي حتى آخر قرش", chk_footBad: "المجاميع لا تتطابق مع الإجمالي", chk_clean: "كل الحالات مكتملة التواريخ والمعدلات", chk_excluded: "حالات بلا قيمة لم تدخل الإجمالي: {n}", chk_unnamed: "أشخاص بلا اسم لم يدخلوا التوزيع: {n}", chk_dupes: "أسماء مكررة: {names}", chk_future: "تاريخ التسوية في المستقبل، والعائد محسوب حتى ذلك التاريخ", fix: "تعديل",
  s_cases: "الحالات", s_timeline: "الخط الزمني", timelineNote: "الخط الرفيع هو الفترة الفعلية، والعريض هو المحتسب.", s_years: "العائد حسب السنة", s_sensitivity: "ما الذي يغيّر الإجمالي", s_ledger: "تفصيل الاحتساب", s_people: "التوزيع", s_basis: "أسس الاحتساب",
  name: "الاسم", share: "النسبة", total: "الإجمالي", year: "السنة", period: "الفترة", days: "الأيام", months: "الأشهر", factor: "المعامل", rate: "المعدل", opening: "رصيد البداية", closing: "رصيد النهاية", casesCount: "عدد الحالات", peopleCount: "عدد الأشخاص", adjustment: "فرق التقريب", personShare: "النصيب", signature: "التوقيع", difference: "الفرق",
  ruleCompare: "لو تغيّرت قاعدة الاحتساب", delayCompare: "لو تأخرت التسوية", currentRule: "الحالية", withCompound: "مع التركيب", withoutCompound: "بدون تركيب", delay1: "شهر واحد", delay3: "3 أشهر", delay6: "6 أشهر", carryNote: "لا يوجد معدل لسنة {y}، فاستُخدم آخر معدل معروف.", delayBlocked: "أكمل المعدلات الناقصة أولًا لعرض أثر التأخير.",
  ledgerNote: "العائد = رصيد البداية × المعدل × المعامل", noReturn: "لا يوجد عائد محتسب لهذه الحالة", expandAll: "فتح الكل", collapseAll: "طي الكل", copyList: "نسخ القائمة", noPeople: "أضف أشخاصًا لعرض التوزيع.", remainder: "تُضاف القروش المتبقية من القسمة إلى أوائل القائمة.",
  on: "مفعّل", off: "غير مفعّل", engine: "إصدار المحرك", rateHash: "بصمة المعدلات", prepared: "أعدّه", reviewed: "راجعه", approved: "اعتمده",
  exportWarnTitle: "معدلات ناقصة", exportWarnBody: "السنوات التالية بلا معدل وستُحتسب 0%: {y}", exportAnyway: "تصدير على أي حال", exported: "تم التصدير", xlsxFail: "تعذّر تحميل أداة Excel. تحقق من الاتصال ثم أعد المحاولة.",
  item: "البند", value: "القيمة", summarySheet: "الملخص", yearSheet: "حسب السنة", detailSheet: "تفصيل السنوات", basisSheet: "الأسس", compareSheet: "المقارنات", inWords: "المبلغ كتابةً", bankRate: "معدل البنك", rateSource: "مصدر المعدل", sourceTable: "الجدول", sourceCustom: "خاص", principal: "أصل الاحتساب", countFrom: "بداية الاحتساب", countTo: "نهاية الاحتساب", missingYears: "سنوات بلا معدل",
  dayNames: ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"], dow: ["ح", "ن", "ث", "ر", "خ", "ج", "س"],
  monthNames: ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"],
  today: "اليوم", yearLabel: "السنة", prevMonth: "الشهر السابق", nextMonth: "الشهر التالي"
},
en: {
  title: "Quick Return", navCases: "Cases", navPeople: "People", navReport: "Report",
  settings: "Settings", theme: "Switch theme", fullApp: "Full app", language: "العربية", close: "Close", done: "Done", cancel: "Cancel", undo: "Undo", confirmAgain: "Tap to confirm", remove: "Remove", copied: "Copied",
  grand: "Total due", shortage: "Shortage", expenses: "Admin expenses", ret: "Return", perPerson: "Per person", base: "Base", due: "Due",
  pearlHint: "Each layer is one year of return, sized by its value", pearlEmpty: "The pearl gains a layer for each year of return", pearlCore: "Base",
  casesTitle: "Shortage cases", casesHint: "Return is calculated over each case's own period.", addCase: "Add case", pasteCases: "Paste cases", newCase: "New case", caseN: "Case {n}",
  pasteCasesHint: "One case per line: name, shortage, receipt date, settlement date. Separate with commas or tabs, or paste from Excel. Dates are optional.",
  pasteCasesPh: "Warehouse custody, 125000, 15/03/2023, 30/09/2025", pasteCasesInvalid: "No line has both a name and an amount", casesAdded: "Cases added: {n}", rowsSkipped: "Lines not read: {n}",
  emptyCases: "No cases yet", emptyCasesHint: "Add a case, or paste a list from Excel.",
  caseName: "Case name", amount: "Shortage amount", expenseRate: "Expense rate", start: "Receipt date", end: "Settlement date",
  settleToday: "Settle today", settleMonthEnd: "End of this month", sameAsPrev: "Dates from previous case", swap: "Swap dates", openCalendar: "Open calendar",
  includes: "Included in the total", incShortage: "Shortage", incExpenses: "Admin expenses", incReturn: "Return", basis: "Return is earned on", onShortage: "Shortage", onExpenses: "Expenses", onBoth: "Both",
  customRate: "Use a custom rate for this case", customMargin: "Add the margin to it", customValue: "Custom rate", duplicate: "Duplicate", duplicated: "Case duplicated", copySuffix: "(copy)", caseRemoved: "Case removed",
  countedPeriod: "Counted period", noDates: "No dates", datesFilled: "Both dates filled in",
  iss_dates: "Enter receipt and settlement dates to calculate the return", iss_reversed: "Settlement is before receipt", iss_collapsed: "The period is too short to count under the current day rule", iss_customRate: "The custom rate is blank and counts as 0%", iss_missingRate: "No rate for {y}, so it counts as 0%",
  peopleTitle: "People", peopleHint: "The total is split equally, to the last cent.", addPerson: "Add person", pasteNames: "Paste names", importFile: "Import file", template: "Get template", addMany: "Add", placeholderPrefix: "Person", countLabel: "How many", prefixLabel: "Name prefix",
  pasteNamesHint: "One name per line. Names fill placeholder people first.", namesPh: "Ahmed Hassan\nMona Youssef", addNames: "Add names", personPh: "Person's name", search: "Find a name", selectAll: "Select all", removeSelected: "Remove selected ({n})", clearAll: "Clear all",
  emptyPeople: "No people yet", emptyPeopleHint: "Add names to split the total between them.", namesAdded: "Names added", peopleAdded: "People added", peopleRemoved: "Removed", imported: "Names imported: {n}", importNone: "The file has no new names", importFail: "That file could not be read. Use xlsx or csv with names in the first column.", dupe: "Duplicate name",
  calc: "Calculation", compound: "Compound return", compoundSub: "Each year's return joins the next year's principal", rounding: "Round the return", roundingSub: "To the nearest whole unit", rFinal: "At the end", rPerYear: "Each year", rNone: "Never", roundExpenses: "Round expenses", roundExpensesSub: "To the nearest unit before they are used",
  dayRule: "Day-count rule",
  m_commercial15: "15-day rule", m_commercial15_s: "Receipt up to the 15th counts its whole month. Settlement from the 15th counts its whole month.", m_actualActual: "Actual days", m_actualActual_s: "Days in the period divided by 365 or 366", m_inclusiveMonths: "Inclusive months", m_inclusiveMonths_s: "Every month the period touches counts in full", m_nextWorkingMonth: "First working day of next month", m_nextWorkingMonth_s: "The first or last month counts only if the date is exactly its first or last working day",
  weekend: "Weekly rest days", holidays: "Public holidays", holidaysSub: "One date per line", weekendBlocked: "At least one working day must remain", holidaysSkipped: "Dates not read: {n}",
  rates: "Yearly rates", ratesSub: "Central bank credit and discount rate. Review before relying on it.", margin: "Added margin", marginSub: "Added to every year's rate", addYear: "Add year", removeYear: "Remove year", yearRemoved: "Year removed",
  data: "Data", currency: "Currency", currencySub: "Shown beside amounts", backup: "Backup", backupSub: "A JSON file with all data and settings", backupSave: "Save", backupRestore: "Restore", backupOk: "Backup restored", backupFail: "That file is not a valid backup", reset: "Reset", resetSub: "Deletes all cases, people and settings", resetDone: "Everything was reset", saved: "Saved automatically on this device", saveOff: "Storage is unavailable. Save a backup before closing.",
  reportTitle: "Return calculation report", issued: "Issued", print: "Print or PDF", exportExcel: "Export Excel", copySummary: "Copy summary",
  metaSubject: "Subject", metaRef: "Reference no.", metaBy: "Prepared by", metaNotes: "Notes", metaNotesPh: "The basis for the calculation, or anything the reader needs to know",
  emptyReport: "Nothing to calculate yet", emptyReportHint: "Add a case with an amount and two dates to see the report.", goCases: "Go to cases",
  narrative: "{cases} with a base of {base} earned a return of {ret} between {from} and {to}.", narrativeNoDates: "{cases} with a base of {base} and no return calculated.", narrativeSplit: " The total of {grand} is split between {people} at {share} each.",
  roi: "Return on principal", avgRate: "Average applied rate", compoundGain: "Earned by compounding", avgPeriod: "Average counted period", avgDue: "Average due per case", annual: "Yearly return on original principal",
  s_checks: "Checks", chk_foot: "Case, year and per-person figures all add up to the total, to the cent", chk_footBad: "The figures do not add up to the total", chk_clean: "Every case has complete dates and rates", chk_excluded: "Cases without an amount, left out of the total: {n}", chk_unnamed: "People without a name, left out of the split: {n}", chk_dupes: "Duplicate names: {names}", chk_future: "Settlement is in the future; the return runs to that date", fix: "Fix",
  s_cases: "Cases", s_timeline: "Timeline", timelineNote: "The thin line is the actual period. The thick line is what counts.", s_years: "Return by year", s_sensitivity: "What would change the total", s_ledger: "Calculation detail", s_people: "Split", s_basis: "Basis of calculation",
  name: "Name", share: "Share", total: "Total", year: "Year", period: "Period", days: "Days", months: "Months", factor: "Factor", rate: "Rate", opening: "Opening", closing: "Closing", casesCount: "Cases", peopleCount: "People", adjustment: "Rounding", personShare: "Amount", signature: "Signature", difference: "Difference",
  ruleCompare: "Under another day rule", delayCompare: "If settlement is delayed", currentRule: "current", withCompound: "With compounding", withoutCompound: "Without compounding", delay1: "1 month", delay3: "3 months", delay6: "6 months", carryNote: "No rate for {y}, so the latest known rate is used.", delayBlocked: "Fill in the missing rates to see the effect of a delay.",
  ledgerNote: "Return = opening × rate × factor", noReturn: "No return is calculated for this case", expandAll: "Open all", collapseAll: "Close all", copyList: "Copy list", noPeople: "Add people to see the split.", remainder: "Cents left over from the division go to the first people listed.",
  on: "On", off: "Off", engine: "Engine version", rateHash: "Rate fingerprint", prepared: "Prepared by", reviewed: "Reviewed by", approved: "Approved by",
  exportWarnTitle: "Some rates are missing", exportWarnBody: "These years have no rate and will count as 0%: {y}", exportAnyway: "Export anyway", exported: "Exported", xlsxFail: "The Excel tool did not load. Check your connection and try again.",
  item: "Item", value: "Value", summarySheet: "Summary", yearSheet: "By year", detailSheet: "Yearly detail", basisSheet: "Basis", compareSheet: "Comparisons", inWords: "Amount in words", bankRate: "Bank rate", rateSource: "Rate source", sourceTable: "Table", sourceCustom: "Custom", principal: "Principal", countFrom: "Counted from", countTo: "Counted to", missingYears: "Years without a rate",
  dayNames: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], dow: ["S", "M", "T", "W", "T", "F", "S"],
  monthNames: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"],
  today: "Today", yearLabel: "Year", prevMonth: "Previous month", nextMonth: "Next month"
}
};
window.I18N = I18N;

const COUNT_FORMS = {
  year: { ar: ["سنة", "سنتان", "سنوات", "سنة"], en: ["year", "years"] },
  month: { ar: ["شهر", "شهران", "أشهر", "شهرًا"], en: ["month", "months"] },
  day: { ar: ["يوم", "يومان", "أيام", "يومًا"], en: ["day", "days"] },
  case: { ar: ["حالة واحدة", "حالتان", "حالات", "حالة"], en: ["case", "cases"] },
  person: { ar: ["شخص واحد", "شخصين", "أشخاص", "شخصًا"], en: ["person", "people"] }
};

function countOf(n, kind, lang) {
  const f = COUNT_FORMS[kind][lang];
  if (lang === "en") return `${n} ${n === 1 ? f[0] : f[1]}`;
  if (n === 1) return f[0];
  if (n === 2) return f[1];
  const r = n % 100;
  if (r >= 3 && r <= 10) return `${n} ${f[2]}`;
  return `${n} ${r >= 11 ? f[3] : f[0].replace(" واحدة", "").replace(" واحد", "")}`;
}

const AR_ONES = ["", "واحد", "اثنان", "ثلاثة", "أربعة", "خمسة", "ستة", "سبعة", "ثمانية", "تسعة", "عشرة", "أحد عشر", "اثنا عشر", "ثلاثة عشر", "أربعة عشر", "خمسة عشر", "ستة عشر", "سبعة عشر", "ثمانية عشر", "تسعة عشر"];
const AR_TENS = ["", "", "عشرون", "ثلاثون", "أربعون", "خمسون", "ستون", "سبعون", "ثمانون", "تسعون"];
const AR_HUNDREDS = ["", "مائة", "مائتان", "ثلاثمائة", "أربعمائة", "خمسمائة", "ستمائة", "سبعمائة", "ثمانمائة", "تسعمائة"];
const AR_SCALES = [null, ["ألف", "ألفان", "آلاف", "ألفًا"], ["مليون", "مليونان", "ملايين", "مليونًا"], ["مليار", "ملياران", "مليارات", "مليارًا"], ["تريليون", "تريليونان", "تريليونات", "تريليونًا"]];
const EN_ONES = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const EN_TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const EN_SCALES = ["", "thousand", "million", "billion", "trillion"];

function arNoun(words, n, forms) {
  const r = n % 100;
  if (r >= 3 && r <= 10) return `${words} ${forms[2]}`;
  if (r >= 11) return `${words} ${forms[3]}`;
  return `${r === 0 ? words.replace(/(مائت|ألف|مليون|مليار|تريليون)ان$/, "$1ا") : words} ${forms[0]}`;
}

function arGroup(n) {
  const h = Math.floor(n / 100), r = n % 100, parts = [];
  if (h) parts.push(AR_HUNDREDS[h]);
  if (r && r < 20) parts.push(AR_ONES[r]);
  else if (r) parts.push([AR_ONES[r % 10], AR_TENS[Math.floor(r / 10)]].filter(Boolean).join(" و"));
  return parts.join(" و");
}

function enGroup(n) {
  const h = Math.floor(n / 100), r = n % 100, parts = [];
  if (h) parts.push(`${EN_ONES[h]} hundred`);
  if (r && r < 20) parts.push(EN_ONES[r]);
  else if (r) parts.push([EN_TENS[Math.floor(r / 10)], EN_ONES[r % 10]].filter(Boolean).join("-"));
  return parts.join(" ");
}

function numberWords(n, lang) {
  if (n === 0) return lang === "ar" ? "صفر" : "zero";
  const out = [];
  for (let i = 4; i >= 0; i--) {
    const g = Math.floor(n / Math.pow(1000, i)) % 1000;
    if (!g) continue;
    if (lang === "en") out.push([enGroup(g), EN_SCALES[i]].filter(Boolean).join(" "));
    else if (i === 0) out.push(arGroup(g));
    else if (g <= 2) out.push(AR_SCALES[i][g - 1]);
    else out.push(arNoun(arGroup(g), g, AR_SCALES[i]));
  }
  return out.join(lang === "ar" ? " و" : " ");
}

function amountInWords(value, lang, currency) {
  const total = Math.round(Math.abs(Number(value) || 0) * 100);
  const whole = Math.floor(total / 100), part = total % 100;
  if (whole >= 1e15) return "";
  const code = String(currency || "EGP").trim();
  const egp = /^(egp|ج\.?م\.?)$/i.test(code);
  if (lang === "ar") {
    const noun = (n, forms) => n === 1 ? `${forms[0]} واحد` : n === 2 ? forms[1] : arNoun(numberWords(n, "ar"), n, forms);
    const pounds = ["جنيه مصري", "جنيهان مصريان", "جنيهات مصرية", "جنيهًا مصريًا"];
    const main = egp ? noun(whole, pounds) : `${numberWords(whole, "ar")} ${code}`;
    const rest = part ? (egp ? ` و${noun(part, ["قرش", "قرشان", "قروش", "قرشًا"])}` : ` و${part}/100`) : "";
    return `فقط ${main}${rest} لا غير`;
  }
  const main = `${numberWords(whole, "en")} ${egp ? (whole === 1 ? "Egyptian pound" : "Egyptian pounds") : code}`;
  const rest = part ? (egp ? ` and ${numberWords(part, "en")} ${part === 1 ? "piastre" : "piastres"}` : ` and ${part}/100`) : "";
  const text = `${main}${rest} only`;
  return text.charAt(0).toUpperCase() + text.slice(1);
}
