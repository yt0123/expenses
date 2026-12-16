/**
 * The formula-only summary tabs: Monthly, Income, Savings, Budget and
 * Dashboard. They are deleted and rebuilt by rebuildSummaries_.
 */

const PCT = '0%';
const SLOTS = 40;           // rows reserved for categories / recurring items in summaries
const CATEGORY_COLS = 21;   // category columns reserved in Monthly (I..AC)

/** Formula part: expense category names (not savings or income), in Categories order. */
function expenseCategories_(ctx) {
  const C = ctx.ref('categories');
  const { savings, income } = ctx.m.categoryType;
  return `UNIQUE(FILTER(${C}A2:A, ${C}A2:A<>"", ${C}D2:D<>"${savings}", ${C}D2:D<>"${income}"))`;
}

/** Formula: total monthly budget of expense categories (savings targets and income excluded). */
function expenseBudget_(ctx) {
  const C = ctx.ref('categories');
  const { savings, income } = ctx.m.categoryType;
  return `SUM(${C}C:C)-SUMIFS(${C}C:C,${C}D:D,"${savings}")-SUMIFS(${C}C:C,${C}D:D,"${income}")`;
}

/** SUMIFS criteria pair limiting Transactions to one category type. */
function onlyType_(ctx, type) {
  return `${ctx.ref('transactions')}$L:$L,"${ctx.m.categoryType[type]}"`;
}
function spendingOnly_(ctx) { return onlyType_(ctx, 'expense'); }
function savingsOnly_(ctx) { return onlyType_(ctx, 'savings'); }
function incomeOnly_(ctx) { return onlyType_(ctx, 'income'); }

function buildMonthly_(ctx, sh) {
  const { m } = ctx;
  const money = currency_(ctx).format;
  const T = ctx.ref('transactions');
  const spending = spendingOnly_(ctx);

  sh.getRange('A1').setValue(m.picker.year);
  addPeriodPicker_(ctx, sh, 'year', 'AE');
  sh.getRange('C1').setValue(m.picker.yearHint).setFontColor('#888888');

  // A Month | B Income | C Total spent | D Fixed | E Variable | F Fixed % | G Saved | H Left over
  // | I.. one column per expense category. Dashboard charts read B:E and G.
  const firstCategoryCol = 9;
  sh.getRange(3, 1, 1, m.monthly.headers.length).setValues([m.monthly.headers]);
  sh.getRange(3, firstCategoryCol).setFormula(`=IFERROR(TRANSPOSE(${expenseCategories_(ctx)}), "")`);

  const lastCol = firstCategoryCol - 1 + CATEGORY_COLS;
  const formulas = [];
  for (let i = 0; i < 12; i++) {
    const r = 4 + i;
    const month = `${T}$K:$K,$A${r}`;
    const row = [
      `=TEXT(DATE($B$2,${i + 1},1),"yyyy-mm")`,
      `=SUMIFS(${T}$B:$B,${month},${incomeOnly_(ctx)})`,
      `=SUMIFS(${T}$B:$B,${month},${spending})`,
      `=SUMIFS(${T}$B:$B,${month},${spending},${T}$H:$H,"${m.source.recurring}")`,
      `=C${r}-D${r}`,
      `=IF(C${r}=0,"",D${r}/C${r})`,
      `=SUMIFS(${T}$B:$B,${month},${savingsOnly_(ctx)})`,
      `=B${r}-C${r}-G${r}`,
    ];
    for (let c = firstCategoryCol; c <= lastCol; c++) {
      const col = colLetter_(c);
      row.push(`=IF(${col}$3="","",SUMIFS(${T}$B:$B,${month},${T}$C:$C,${col}$3))`);
    }
    formulas.push(row);
  }
  sh.getRange(4, 1, 12, lastCol).setFormulas(formulas);

  sh.getRange('A16').setValue(m.monthly.total);
  const totals = [];
  for (let c = 2; c <= lastCol; c++) {
    const col = colLetter_(c);
    if (c === 6) totals.push('=IF(C16=0,"",D16/C16)');
    else if (c >= firstCategoryCol) totals.push(`=IF(${col}$3="","",SUM(${col}4:${col}15))`);
    else totals.push(`=SUM(${col}4:${col}15)`);
  }
  sh.getRange(16, 2, 1, lastCol - 1).setFormulas([totals]);

  sh.getRange(4, 2, 13, lastCol - 1).setNumberFormat(money);
  sh.getRange('F4:F16').setNumberFormat(PCT);
  styleHeader_(sh.getRange(3, 1, 1, lastCol));
  sh.getRange(16, 1, 1, lastCol).setFontWeight('bold').setBorder(true, null, null, null, null, null);
  sh.getRange('B3:C16').setFontWeight('bold');
  sh.getRange('H3:H16').setFontWeight('bold');
  sh.getRange('B3:B16').setFontColor('#1e7e34');
  sh.getRange('G3:G16').setFontColor('#1e6e8c');
  sh.setConditionalFormatRules([
    SpreadsheetApp.newConditionalFormatRule().whenNumberLessThan(0)
      .setFontColor('#a11').setRanges([sh.getRange('H4:H16')]).build(),
  ]);
  sh.setFrozenRows(3);
  sh.setFrozenColumns(1);
  sh.setColumnWidths(2, lastCol - 1, 110);
}

// Income, Savings and Budget tabs share one layout: a month dropdown in B1
// (resolved in B2), sections of five columns from row 4 (title and totals),
// row 5 (headers) and rows 6..45 (items), and hidden helpers from column AA.
const RECURRING_HELPER_COL = 27;  // AA:AG, see addRecurringHelper_
const MONTH_LIST_COL = 'AH';

function buildIncome_(ctx, sh) {
  const { m } = ctx;
  addMonthHeader_(ctx, sh);
  addRecurringHelper_(ctx, sh);
  addByCategorySection_(ctx, sh, 1, 'income', m.income.byCategoryTitle, m.income.byCategoryHeaders);
  addRecurringSection_(ctx, sh, 7, 'income',
    m.income.recurringTitle, m.income.recurringHeaders, m.income.nothingDue);
  finishSectionsSheet_(ctx, sh, { status: 'K', reached: 'E' });
}

function buildSavings_(ctx, sh) {
  const { m } = ctx;
  addMonthHeader_(ctx, sh);
  addRecurringHelper_(ctx, sh);
  addByCategorySection_(ctx, sh, 1, 'savings', m.savings.byCategoryTitle, m.savings.byCategoryHeaders);
  addRecurringSection_(ctx, sh, 7, 'savings',
    m.savings.recurringTitle, m.savings.recurringHeaders, m.savings.nothingDue);
  finishSectionsSheet_(ctx, sh, { status: 'K', reached: 'E' });
}

function buildBudget_(ctx, sh) {
  const { m } = ctx;
  const money = currency_(ctx).format;
  const T = ctx.ref('transactions');
  const C = ctx.ref('categories');

  addMonthHeader_(ctx, sh);
  sh.getRange('G1').setValue(m.budget.setAside);
  sh.getRange('H1').setFormula(yearlySetAsideFormula_(ctx)).setNumberFormat(money).setFontWeight('bold');

  addRecurringHelper_(ctx, sh);
  addRecurringSection_(ctx, sh, 1, 'expense',
    m.budget.fixedTitle, m.budget.fixedHeaders, m.budget.nothingDue);

  // Variable: budget vs actual per expense category (everything that is not recurring).
  sh.getRange('G4').setValue(m.budget.variableTitle);
  sh.getRange('H4:K4').setFormulas([['=SUM(H6:H45)', '=SUM(I6:I45)', '=H4-I4', '=IF(H4=0,"",I4/H4)']]);
  sh.getRange('G5:K5').setValues([m.budget.variableHeaders]);
  sh.getRange('G6').setFormula(`=IFERROR(${expenseCategories_(ctx)}, "")`);
  const variable = [];
  for (let i = 0; i < SLOTS; i++) {
    const r = 6 + i;
    variable.push([
      `=IF($G${r}="","",SUMIFS(${C}$C:$C,${C}$A:$A,$G${r}))`,
      `=IF($G${r}="","",SUMIFS(${T}$B:$B,${T}$C:$C,$G${r},` +
        `${T}$K:$K,$B$2,${T}$H:$H,"<>${m.source.recurring}"))`,
      `=IF($G${r}="","",H${r}-I${r})`,
      `=IF(OR($G${r}="",H${r}=0),"",I${r}/H${r})`,
    ]);
  }
  sh.getRange(6, 8, SLOTS, 4).setFormulas(variable);
  sh.getRange('H4:J45').setNumberFormat(money);
  sh.getRange('K4:K45').setNumberFormat(PCT);
  styleHeader_(sh.getRange('G5:K5'));

  finishSectionsSheet_(ctx, sh, { status: 'E', overBudget: 'K', remaining: 'J' });
}

/** Month dropdown (B1), the period it stands for (B2) and a hint. */
function addMonthHeader_(ctx, sh) {
  sh.getRange('A1').setValue(ctx.m.picker.month);
  addPeriodPicker_(ctx, sh, 'month', MONTH_LIST_COL);
  sh.getRange('C1').setValue(ctx.m.picker.monthHint).setFontColor('#888888');
}

/**
 * Hidden columns AA:AG mirroring Recurring rows 2..41 for the month in B2:
 * AA name | AB day | AC expected | AD posted | AE status | AF due this month
 * | AG category type (Expense when blank). AA2 holds the month's first day.
 */
function addRecurringHelper_(ctx, sh) {
  const { m } = ctx;
  const T = ctx.ref('transactions');
  const R = ctx.ref('recurring');
  const C = ctx.ref('categories');
  ensureColumns_(sh, RECURRING_HELPER_COL + 6);
  sh.getRange('AA2').setFormula('=DATEVALUE($B$2&"-01")');

  const helper = [];
  for (let i = 0; i < SLOTS; i++) {
    const r = 6 + i;
    const k = 2 + i;
    const inMonth = `${T}$I:$I,${R}$A${k},${T}$K:$K,$B$2`;
    const due =
      `AND(${R}$N${k}=TRUE,` +
      `OR(${R}$I${k}="${m.frequency.monthly}",` +
        `AND(${R}$I${k}="${m.frequency.oddMonths}",ISODD(MONTH($AA$2))),` +
        `AND(${R}$I${k}="${m.frequency.evenMonths}",ISEVEN(MONTH($AA$2))),` +
        `AND(${R}$I${k}="${m.frequency.yearly}",${R}$J${k}=MONTH($AA$2))),` +
      `OR(${R}$K${k}="",${R}$K${k}<=EOMONTH($AA$2,0)),` +
      `OR(${R}$L${k}="",${R}$L${k}>=$AA$2))`;
    const type = `IFERROR(VLOOKUP(${R}$D${k},${C}$A:$D,4,FALSE),"")`;
    helper.push([
      `=IF(${R}$B${k}="","",${R}$B${k})`,
      `=IF($AA${r}="","",${R}$H${k})`,
      `=IF($AA${r}="","",${R}$C${k})`,
      // No ID yet means never posted (a blank ID would match every manual row).
      `=IF($AA${r}="","",IF(${R}$A${k}="",0,SUMIFS(${T}$B:$B,${inMonth})))`,
      `=IF($AA${r}="","",IF(OR(${R}$A${k}="",COUNTIFS(${inMonth})=0),"${m.status.notPosted}",` +
        `IF(COUNTIFS(${inMonth},${T}$J:$J,FALSE)>0,"${m.status.unconfirmed}","${m.status.ok}")))`,
      `=IF($AA${r}="",FALSE,OR(${due},$AD${r}>0))`,
      `=IF($AA${r}="","",IF(${type}="","${m.categoryType.expense}",${type}))`,
    ]);
  }
  sh.getRange(6, RECURRING_HELPER_COL, SLOTS, 7).setFormulas(helper);
  sh.hideColumns(RECURRING_HELPER_COL, 7);
}

/**
 * Recurring items of one category type due this month, from the hidden helper:
 * Name | Day | Expected | Posted | Status, with totals in row 4.
 */
function addRecurringSection_(ctx, sh, col, type, title, headers, emptyText) {
  const label = ctx.m.categoryType[type];
  const c = (offset) => colLetter_(col + offset);
  const ofType = `AF6:AF45,TRUE,AG6:AG45,"${label}"`;
  sh.getRange(`${c(0)}4`).setValue(title);
  sh.getRange(`${c(2)}4:${c(3)}4`).setFormulas([[
    `=SUMIFS(AC6:AC45,${ofType})`,
    `=SUMIFS(AD6:AD45,${ofType})`,
  ]]);
  sh.getRange(`${c(0)}5:${c(4)}5`).setValues([headers]);
  sh.getRange(`${c(0)}6`).setFormula(
    `=IFERROR(FILTER(AA6:AE45, AF6:AF45=TRUE, AG6:AG45="${label}"), "${emptyText}")`);
  sh.getRange(`${c(2)}4:${c(3)}45`).setNumberFormat(currency_(ctx).format);
  styleHeader_(sh.getRange(`${c(0)}5:${c(4)}5`));
}

/**
 * Categories rows of one type: Category | Subcategory | Target | Actual this
 * month | % reached, with totals in row 4. The total counts every row of the
 * type, including ones entered without a subcategory.
 */
function addByCategorySection_(ctx, sh, col, type, title, headers) {
  const T = ctx.ref('transactions');
  const C = ctx.ref('categories');
  const c = (offset) => colLetter_(col + offset);
  sh.getRange(`${c(0)}4`).setValue(title);
  sh.getRange(`${c(2)}4:${c(4)}4`).setFormulas([[
    `=SUM(${c(2)}6:${c(2)}45)`,
    `=SUMIFS(${T}$B:$B,${T}$K:$K,$B$2,${onlyType_(ctx, type)})`,
    `=IF(${c(2)}4=0,"",${c(3)}4/${c(2)}4)`,
  ]]);
  sh.getRange(`${c(0)}5:${c(4)}5`).setValues([headers]);
  sh.getRange(`${c(0)}6`).setFormula(
    `=IFERROR(FILTER(${C}A2:C, ${C}D2:D="${ctx.m.categoryType[type]}"), "")`);
  const rows = [];
  for (let i = 0; i < SLOTS; i++) {
    const r = 6 + i;
    rows.push([
      `=IF($${c(0)}${r}="","",SUMIFS(${T}$B:$B,${T}$C:$C,$${c(0)}${r},${T}$D:$D,$${c(1)}${r},${T}$K:$K,$B$2))`,
      `=IF(OR($${c(0)}${r}="",N(${c(2)}${r})=0),"",${c(3)}${r}/${c(2)}${r})`,
    ]);
  }
  sh.getRange(6, col + 3, SLOTS, 2).setFormulas(rows);
  sh.getRange(`${c(2)}4:${c(3)}45`).setNumberFormat(currency_(ctx).format);
  sh.getRange(`${c(4)}4:${c(4)}45`).setNumberFormat(PCT);
  styleHeader_(sh.getRange(`${c(0)}5:${c(4)}5`));
}

/**
 * Widths, frozen rows and colours for a sections tab. `cols` names the
 * columns to colour: status (OK / Unconfirmed / Not posted), reached
 * (% of target, green at 100%), overBudget (% used), remaining (red below 0).
 */
function finishSectionsSheet_(ctx, sh, cols) {
  const { m } = ctx;
  sh.getRange('A4:K4').setFontWeight('bold').setFontSize(12);
  sh.setFrozenRows(5);
  sh.setColumnWidth(1, 160);
  sh.setColumnWidth(2, 130);
  sh.setColumnWidth(6, 30);
  sh.setColumnWidth(7, 160);

  const range = (col) => sh.getRange(`${col}6:${col}45`);
  const rules = [];
  if (cols.status) {
    const status = [range(cols.status)];
    rules.push(
      SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(m.status.unconfirmed)
        .setBackground('#fde7c8').setFontColor('#9a5b00').setRanges(status).build(),
      SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(m.status.notPosted)
        .setFontColor('#999999').setRanges(status).build(),
      SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(m.status.ok)
        .setFontColor('#1e7e34').setRanges(status).build());
  }
  if (cols.reached) {
    rules.push(SpreadsheetApp.newConditionalFormatRule().whenNumberGreaterThanOrEqualTo(1)
      .setFontColor('#1e7e34').setRanges([sh.getRange(`${cols.reached}4:${cols.reached}45`)]).build());
  }
  if (cols.overBudget) {
    const pct = [sh.getRange(`${cols.overBudget}4:${cols.overBudget}45`)];
    rules.push(
      SpreadsheetApp.newConditionalFormatRule().whenNumberGreaterThan(1)
        .setBackground('#f8d0d0').setFontColor('#a11').setRanges(pct).build(),
      SpreadsheetApp.newConditionalFormatRule().whenNumberGreaterThanOrEqualTo(0.8)
        .setBackground('#fff3c4').setRanges(pct).build());
  }
  if (cols.remaining) {
    rules.push(SpreadsheetApp.newConditionalFormatRule().whenNumberLessThan(0)
      .setFontColor('#a11').setRanges([sh.getRange(`${cols.remaining}4:${cols.remaining}45`)]).build());
  }
  sh.setConditionalFormatRules(rules);
}

// Dashboard figures for the selected month, top to bottom, and for the
// selected year under them. Each label is m.dashboard.kpis[key].
const DASHBOARD_KPIS = [
  'income', 'spent', 'fixed', 'variable', 'fixedRatio', 'budget', 'budgetRemaining',
  'saved', 'savingsRate', 'leftOver', 'setAside', 'unconfirmed',
];
const DASHBOARD_YEAR_KPIS = [
  'income', 'spent', 'fixed', 'variable', 'fixedRatio', 'saved', 'savingsRate', 'leftOver',
];

function buildDashboard_(ctx, sh) {
  const { m } = ctx;
  const money = currency_(ctx).format;
  const T = ctx.ref('transactions');

  // The selected month: dropdown in B1, figures from row 3.
  sh.getRange('A1').setValue(m.picker.month);
  addPeriodPicker_(ctx, sh, 'month', 'Z');
  const month = `${T}$K:$K,$B$2`;

  // Its year, after a blank row: Transactions K holds 'yyyy-mm', so the year matches 'yyyy-*'.
  const yearRow = 3 + DASHBOARD_KPIS.length + 1;
  sh.getRange(yearRow, 1).setValue(m.picker.year);
  sh.getRange(yearRow, 2).setFormula('=LEFT($B$2,4)').setHorizontalAlignment('left');
  sh.getRange('A1:B1').setFontSize(12);
  sh.getRange(yearRow, 1, 1, 2).setFontWeight('bold').setFontSize(12);

  sh.setConditionalFormatRules([
    ...addKpis_(ctx, sh, 3, month, DASHBOARD_KPIS),
    ...addKpis_(ctx, sh, yearRow + 1, `${T}$K:$K,$B$${yearRow}&"-*"`, DASHBOARD_YEAR_KPIS),
  ]);

  sh.getRange('D3:E3').setValues([m.dashboard.categoryHeaders]);
  sh.getRange('D4').setFormula(`=IFERROR(${expenseCategories_(ctx)}, "")`);
  const byCategory = [];
  for (let i = 0; i < SLOTS; i++) {
    const r = 4 + i;
    byCategory.push([`=IF($D${r}="","",SUMIFS(${T}$B:$B,${T}$C:$C,$D${r},${month}))`]);
  }
  sh.getRange(4, 5, SLOTS, 1).setFormulas(byCategory).setNumberFormat(money);
  styleHeader_(sh.getRange('D3:E3'));
  sh.setColumnWidth(1, 240);
  sh.setColumnWidth(2, 120);
  sh.setColumnWidth(3, 30);
  sh.setColumnWidth(4, 160);

  // Charts, top to bottom: the two by-month charts (read the Monthly tab:
  // A Month | B Income | C Total spent | D Fixed | E Variable | G Saved), then
  // the selected month's spending by category (reads D:E on this tab).
  const monthly = ctx.sheet('monthly');
  const CHART_ROWS = 18; // a 340px chart is about 18 rows tall
  const place = (builder, slot) => builder
    .setOption('width', 520).setOption('height', 340)
    .setPosition(1 + slot * CHART_ROWS, 7, 0, 0);
  const byMonth = (ranges, title) => {
    const builder = sh.newChart().setChartType(Charts.ChartType.COLUMN);
    ranges.forEach((a1) => builder.addRange(monthly.getRange(a1)));
    return builder.setNumHeaders(1).setOption('title', title);
  };

  sh.insertChart(place(byMonth(['A3:A15', 'B3:C15', 'G3:G15'], m.dashboard.incomeChartTitle)
    .setOption('colors', ['#1e7e34', '#c0504d', '#1e6e8c']), 0).build());
  sh.insertChart(place(byMonth(['A3:A15', 'D3:E15'], m.dashboard.fixedAndVariableChartTitle)
    .setOption('isStacked', true), 1).build());
  sh.insertChart(place(sh.newChart()
    .setChartType(Charts.ChartType.PIE)
    .addRange(sh.getRange(`D3:E${3 + SLOTS}`))
    .setNumHeaders(1)
    .setOption('title', m.dashboard.categoryExpenseChartTitle)
    .setOption('pieHole', 0.4), 2).build());
}

/**
 * The figures `keys` from row `first`, label in A and value in B, counting
 * Transactions rows that match `inPeriod` (a SUMIFS criteria pair). Returns
 * the conditional format rules for them, to be set with the others.
 */
function addKpis_(ctx, sh, first, inPeriod, keys) {
  const { m } = ctx;
  const money = currency_(ctx).format;
  const T = ctx.ref('transactions');
  const spending = spendingOnly_(ctx);
  const cell = (key) => `B${first + keys.indexOf(key)}`;
  const kpis = {
    income: () => [`=SUMIFS(${T}$B:$B,${inPeriod},${incomeOnly_(ctx)})`, money],
    spent: () => [`=SUMIFS(${T}$B:$B,${inPeriod},${spending})`, money],
    fixed: () => [`=SUMIFS(${T}$B:$B,${inPeriod},${spending},${T}$H:$H,"${m.source.recurring}")`, money],
    variable: () => [`=${cell('spent')}-${cell('fixed')}`, money],
    fixedRatio: () => [`=IF(${cell('spent')}=0,"",${cell('fixed')}/${cell('spent')})`, PCT],
    budget: () => [`=${expenseBudget_(ctx)}`, money],
    budgetRemaining: () => [`=${cell('budget')}-${cell('variable')}`, money],
    saved: () => [`=SUMIFS(${T}$B:$B,${inPeriod},${savingsOnly_(ctx)})`, money],
    savingsRate: () => [`=IF(${cell('income')}=0,"",${cell('saved')}/${cell('income')})`, PCT],
    leftOver: () => [`=${cell('income')}-${cell('spent')}-${cell('saved')}`, money],
    setAside: () => [yearlySetAsideFormula_(ctx), money],
    unconfirmed: () => [`=COUNTIFS(${T}$H:$H,"${m.source.recurring}",${T}$J:$J,FALSE)`, '0'],
  };
  keys.forEach((key, i) => {
    const [formula, format] = kpis[key]();
    sh.getRange(first + i, 1).setValue(m.dashboard.kpis[key]);
    sh.getRange(first + i, 2).setFormula(formula).setNumberFormat(format);
  });
  sh.getRange(first, 2, keys.length, 1).setFontWeight('bold').setFontSize(12);

  const has = (key) => keys.includes(key);
  if (has('income')) sh.getRange(cell('income')).setFontColor('#1e7e34');
  if (has('saved')) sh.getRange(cell('saved')).setFontColor('#1e6e8c');
  const negative = ['budgetRemaining', 'leftOver'].filter(has).map((key) => sh.getRange(cell(key)));
  const rules = [];
  if (negative.length) {
    rules.push(SpreadsheetApp.newConditionalFormatRule().whenNumberLessThan(0)
      .setFontColor('#a11').setRanges(negative).build());
  }
  if (has('unconfirmed')) {
    rules.push(SpreadsheetApp.newConditionalFormatRule().whenNumberGreaterThan(0)
      .setFontColor('#9a5b00').setRanges([sh.getRange(cell('unconfirmed'))]).build());
  }
  return rules;
}

/**
 * Puts a month (or year) dropdown in B1 and the period it stands for in B2;
 * summary formulas read B2. The first option, "This month" / "This year",
 * follows today's date. The others are the periods that have transactions,
 * newest first, listed by formula in the hidden column `listCol`.
 */
function addPeriodPicker_(ctx, sh, period, listCol) {
  const T = ctx.ref('transactions');
  const listColNum = colNumber_(listCol);
  ensureColumns_(sh, listColNum);

  let current, list, resolved;
  if (period === 'month') {
    current = ctx.m.picker.thisMonth;
    const today = 'TEXT(TODAY(),"yyyy-mm")';
    list = `={"${current}"; SORT(UNIQUE({${today}; ` +
      `IFERROR(FILTER(${T}K2:K, ${T}K2:K<>""), ${today})}), 1, FALSE)}`;
    // A picked "2026-12" may be read as a date; turn it back into text.
    resolved = `=IF(B1="${current}", ${today}, IF(ISNUMBER(B1), TEXT(B1,"yyyy-mm"), B1))`;
  } else {
    current = ctx.m.picker.thisYear;
    list = `={"${current}"; SORT(UNIQUE({YEAR(TODAY()); ` +
      `IFERROR(FILTER(YEAR(${T}A2:A), ${T}A2:A<>""), YEAR(TODAY()))}), 1, FALSE)}`;
    resolved = `=IF(B1="${current}", YEAR(TODAY()), VALUE(B1))`;
  }

  sh.getRange(`${listCol}1`).setFormula(list);
  sh.hideColumns(listColNum);
  sh.getRange('B1')
    .setNumberFormat('@')
    .setValue(current)
    .setDataValidation(listFromRange_(sh.getRange(`${listCol}1:${listCol}`)))
    .setFontWeight('bold')
    .setBackground('#fff8e1');
  sh.getRange('B2').setFormula(resolved).setFontColor('#888888');
}

function yearlySetAsideFormula_(ctx) {
  const R = ctx.ref('recurring');
  return `=SUMIFS(${R}C:C,${R}I:I,"${ctx.m.frequency.yearly}",${R}N:N,TRUE)/12`;
}
