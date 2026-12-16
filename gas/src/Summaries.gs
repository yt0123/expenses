/**
 * The formula-only summary tabs: Dashboard, Monthly, By category, Budget,
 * Income and Savings. They are deleted and rebuilt by rebuildSummaries_.
 */

const PCT = '0%';
const POINTS_CHANGE = '+0" pt";-0" pt";0" pt"'; // a ratio's change, in percentage points
const SLOTS = 40;           // rows reserved for categories / recurring items in summaries
const CHART_HEIGHT = 340;   // px
const CHART_ROWS = 18;      // rows a chart covers, with a margin (default rows are 21px)
const MONTHLY_COLS = 10;    // Monthly's summary columns, A..J
const MONTHLY_HEAD_ROW = 4; // Monthly's summary header; its months follow, then a total row

/** Formula part: expense category names (not savings or income), in Categories order. */
function expenseCategories_(ctx) {
  const C = ctx.ref('categories');
  const { savings, income } = ctx.m.categoryType;
  return `UNIQUE(FILTER(${C}A2:A, ${C}A2:A<>"", ${C}D2:D<>"${savings}", ${C}D2:D<>"${income}"))`;
}

/** Formula: total monthly budget of expense categories, fixed costs included (savings targets and income excluded). */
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

/**
 * One month of Monthly's summary (A Month .. J Saved ÷ income, see
 * buildMonthly_) for the month of the date formula `day`, in row `r`, its
 * first column being `firstCol`. The Dashboard keeps a copy for its charts.
 */
function monthSummaryRow_(ctx, day, r, firstCol) {
  const T = ctx.ref('transactions');
  const spending = spendingOnly_(ctx);
  const at = (letter) => `${colLetter_(colNumber_(firstCol) + colNumber_(letter) - 1)}${r}`;
  const month = `${T}$K:$K,$${at('A')}`;
  return [
    `=TEXT(${day},"yyyy-mm")`,
    `=SUMIFS(${T}$B:$B,${month},${incomeOnly_(ctx)})`,
    `=SUMIFS(${T}$B:$B,${month},${spending})`,
    `=SUMIFS(${T}$B:$B,${month},${spending},${T}$H:$H,"${ctx.m.source.recurring}")`,
    `=${at('C')}-${at('D')}`,
    `=IF(${at('B')}=0,"",${at('D')}/${at('B')})`,
    `=SUMIFS(${T}$B:$B,${month},${savingsOnly_(ctx)})`,
    `=${at('B')}-${at('C')}-${at('G')}`,
    `=IF(${at('B')}=0,"",${at('C')}/${at('B')})`,
    `=IF(${at('B')}=0,"",${at('G')}/${at('B')})`,
  ];
}

/**
 * Number formats for `count` rows of Monthly's summary from row `first`,
 * its first column being `firstCol`: amounts in the currency, F, I and J as
 * percentages. Charts take their axis formats from these.
 */
function formatMonthSummary_(ctx, sh, first, count, firstCol) {
  const at = (letter) => colLetter_(colNumber_(firstCol) + colNumber_(letter) - 1);
  const rows = (letter) => `${at(letter)}${first}:${at(letter)}${first + count - 1}`;
  sh.getRange(`${at('B')}${first}:${at(colLetter_(MONTHLY_COLS))}${first + count - 1}`)
    .setNumberFormat(currency_(ctx).format);
  sh.getRangeList(['F', 'I', 'J'].map(rows)).setNumberFormat(PCT);
}

function buildMonthly_(ctx, sh) {
  const { m } = ctx;

  sh.getRange('A1').setValue(m.picker.year);
  addPeriodPicker_(ctx, sh, 'year', 'AG');
  sh.getRange('C1').setValue(m.picker.yearHint).setFontColor('#888888');

  // From MONTHLY_HEAD_ROW, after a blank row like the Income, Savings and Budget tabs:
  // A Month | B Income | C Total spent | D Fixed | E Variable | F Fixed ÷ income | G Saved | H Left over
  // | I Spent ÷ income | J Saved ÷ income, the 12 months, then a total row.
  const head = MONTHLY_HEAD_ROW;
  const first = head + 1;
  const total = first + 12;
  sh.getRange(head, 1, 1, MONTHLY_COLS).setValues([m.monthly.headers]);
  const formulas = [];
  for (let i = 0; i < 12; i++) formulas.push(monthSummaryRow_(ctx, `DATE($B$2,${i + 1},1)`, first + i, 'A'));
  sh.getRange(first, 1, 12, MONTHLY_COLS).setFormulas(formulas);

  // Ratios in the total row are of the year's totals, not sums of the monthly ratios.
  sh.getRange(total, 1).setValue(m.monthly.total);
  const t = (letter) => `${letter}${total}`;
  const ratioTotals = {
    6: `=IF(${t('B')}=0,"",${t('D')}/${t('B')})`,
    9: `=IF(${t('B')}=0,"",${t('C')}/${t('B')})`,
    10: `=IF(${t('B')}=0,"",${t('G')}/${t('B')})`,
  };
  const totals = [];
  for (let c = 2; c <= MONTHLY_COLS; c++) {
    totals.push(ratioTotals[c] || `=SUM(${colLetter_(c)}${first}:${colLetter_(c)}${total - 1})`);
  }
  sh.getRange(total, 2, 1, MONTHLY_COLS - 1).setFormulas([totals]);

  const rows = (letters) => `${letters[0]}${head}:${letters[letters.length - 1]}${total}`;
  formatMonthSummary_(ctx, sh, first, 13, 'A');
  styleHeader_(sh.getRange(head, 1, 1, MONTHLY_COLS));
  sh.getRange(total, 1, 1, MONTHLY_COLS).setFontWeight('bold').setBorder(true, null, null, null, null, null);
  sh.getRange(rows('BC')).setFontWeight('bold');
  sh.getRange(rows('H')).setFontWeight('bold');
  sh.getRange(rows('B')).setFontColor('#1e7e34');
  sh.getRange(rows('G')).setFontColor('#1e6e8c');
  sh.setConditionalFormatRules([
    SpreadsheetApp.newConditionalFormatRule().whenNumberLessThan(0)
      .setFontColor('#a11').setRanges([sh.getRange(`H${first}:H${total}`)]).build(),
  ]);
  sh.setColumnWidths(2, 1 + CATEGORY_SLOTS, 110);

  const categories = addByCategoryTable_(ctx, sh);
  addSubcategoryBlock_(ctx, sh, categories);
}

// Monthly, under its summary: the categories and then one category's
// subcategories by month for the year in B2. Each is a title row, a blank
// row, a stacked chart in the CHART_ROWS under that, then the table
// (addMonthsTable_): A Month | B Total | C.. one column per name, the 12
// months and a total row.
const CATEGORY_ROW = MONTHLY_HEAD_ROW + 15;      // after the summary and a blank row
const CATEGORY_SLOTS = 21;                       // category columns, C..W
const CHART_OFFSET = 2;                          // a chart starts after its title and a blank row
const MONTHS_BLOCK_ROWS = CHART_OFFSET + CHART_ROWS + 14; // then header, 12 months, total
const SUBCATEGORY_ROW = CATEGORY_ROW + MONTHS_BLOCK_ROWS + 2;
const SUBCATEGORY_SLOTS = 11;                    // 10 subcategories and "(none)"

/** The categories by month; returns the A1 range of their names, for the subcategory dropdown. */
function addByCategoryTable_(ctx, sh) {
  const T = ctx.ref('transactions');
  sh.getRange(CATEGORY_ROW, 1).setValue(ctx.m.monthly.categoryTitle).setFontWeight('bold');
  const chartRow = CATEGORY_ROW + CHART_OFFSET;
  const head = addMonthsTable_(ctx, sh, chartRow + CHART_ROWS, CATEGORY_SLOTS,
    `=IFERROR(TRANSPOSE(${expenseCategories_(ctx)}), "")`,
    (name) => (name ? `${T}$C:$C,${name}` : spendingOnly_(ctx)));
  addMonthsChart_(sh, chartRow, head, CATEGORY_SLOTS, ctx.m.monthly.categoryChartTitle);
  return `C${head}:${colLetter_(2 + CATEGORY_SLOTS)}${head}`;
}

/** One category's subcategories by month and their chart, the dropdown listing the categories in `categoriesA1`. */
function addSubcategoryBlock_(ctx, sh, categoriesA1) {
  const { m } = ctx;
  const T = ctx.ref('transactions');
  const C = ctx.ref('categories');
  const pick = `$B$${SUBCATEGORY_ROW}`;
  const none = m.monthly.noSubcategory;

  sh.getRange(SUBCATEGORY_ROW, 1).setValue(m.monthly.subcategoryTitle).setFontWeight('bold');
  sh.getRange(pick)
    .setValue(firstExpenseCategory_(readRows_(ctx.sheet('categories'), 4), m.categoryType))
    .setDataValidation(listFromRange_(sh.getRange(categoriesA1)))
    .setFontWeight('bold')
    .setBackground('#fff8e1');

  const ofCategory = `${T}$C:$C,${pick}`;
  const chartRow = SUBCATEGORY_ROW + CHART_OFFSET;
  const head = addMonthsTable_(ctx, sh, chartRow + CHART_ROWS, SUBCATEGORY_SLOTS,
    `=TRANSPOSE(IFERROR({UNIQUE(FILTER(${C}B2:B, ${C}A2:A=${pick}, ${C}B2:B<>"")); "${none}"}, "${none}"))`,
    (name) => (name ? `${ofCategory},${T}$D:$D,IF(${name}="${none}","",${name})` : ofCategory));
  addMonthsChart_(sh, chartRow, head, SUBCATEGORY_SLOTS, m.monthly.subcategoryChartTitle);
}

// The By category tab: a month dropdown in B1 (resolved in B2), then from
// BY_CATEGORY_MONTH_ROW a pie of that month's spending by category and, under
// it, each expense category with its subcategories grouped under it, against
// their budgets. The rows come from Categories when the tab is built.
const BY_CATEGORY_MONTH_ROW = 4;
const BY_CATEGORY_NAMES_COL = 'AS';  // hidden: each row's category and subcategory (AS:AT)
const BY_CATEGORY_PIE_COL = 'AV';    // hidden: category rows only, for the pie (AV:AW)
const SUBCATEGORY_INDENT = '    ';

function buildByCategory_(ctx, sh) {
  const T = ctx.ref('transactions');
  addMonthHeader_(ctx, sh);
  sh.setConditionalFormatRules(addMonthCategories_(ctx, sh, `${T}$K:$K,$B$2`));
  sh.setColumnWidth(1, 200);
  sh.setColumnWidths(2, 4, 110);
}

/**
 * The month's categories: a pie in the CHART_ROWS from BY_CATEGORY_MONTH_ROW,
 * then A Category | B Spent | C Budget | D Remaining | E % used: one bold row
 * per expense category (its totals) and its subcategories in a row group
 * under it, in Categories order. Returns the colour rules for Remaining and
 * % used, as on the Budget tab.
 */
function addMonthCategories_(ctx, sh, month) {
  const { m } = ctx;
  const money = currency_(ctx).format;
  const T = ctx.ref('transactions');
  const C = ctx.ref('categories');
  const top = BY_CATEGORY_MONTH_ROW;
  const head = top + CHART_ROWS;
  const first = head + 1;
  const tree = categoryTree_(readRows_(ctx.sheet('categories'), 4), m.categoryType);

  // One row per category, then one per subcategory; names in the hidden AS:AT.
  const rows = [];
  tree.forEach(({ category, subcategories }) => {
    rows.push({ category, subcategory: '' });
    subcategories.forEach((subcategory) => rows.push({ category, subcategory }));
  });
  const names = colNumber_(BY_CATEGORY_NAMES_COL);
  const cat = (r) => `$${colLetter_(names)}${r}`;
  const sub = (r) => `$${colLetter_(names + 1)}${r}`;
  ensureColumns_(sh, colNumber_(BY_CATEGORY_PIE_COL) + 1);
  sh.getRange(head, 1, 1, 5).setValues([m.byCategory.headers]);
  styleHeader_(sh.getRange(head, 1, 1, 5));
  if (rows.length === 0) return [];
  const last = first + rows.length - 1;

  sh.getRange(first, names, rows.length, 2).setValues(rows.map((row) => [row.category, row.subcategory]));
  sh.getRange(first, 1, rows.length, 1).setValues(rows.map((row) =>
    [row.subcategory === '' ? row.category : SUBCATEGORY_INDENT + row.subcategory]));
  sh.getRange(first, 2, rows.length, 4).setFormulas(rows.map((row, i) => {
    const r = first + i;
    const ofSub = row.subcategory === '' ? '' : `,${T}$D:$D,${sub(r)}`;
    const budgetOfSub = row.subcategory === '' ? '' : `,${C}$B:$B,${sub(r)}`;
    return [
      `=SUMIFS(${T}$B:$B,${T}$C:$C,${cat(r)}${ofSub},${month})`,
      `=SUMIFS(${C}$C:$C,${C}$A:$A,${cat(r)}${budgetOfSub})`,
      `=IF(AND(N(C${r})=0,N(B${r})=0),"",C${r}-B${r})`,
      `=IF(N(C${r})=0,"",B${r}/C${r})`,
    ];
  }));
  sh.getRange(`B${first}:D${last}`).setNumberFormat(money);
  sh.getRange(`E${first}:E${last}`).setNumberFormat(PCT);

  // Category rows bold; each category's subcategory rows grouped, the +/- on the category row.
  sh.setRowGroupControlPosition(SpreadsheetApp.GroupControlTogglePosition.BEFORE);
  let r = first;
  tree.forEach(({ subcategories }) => {
    sh.getRange(r, 1, 1, 5).setFontWeight('bold');
    if (subcategories.length) sh.getRange(r + 1, 1, subcategories.length, 1).shiftRowGroupDepth(1);
    r += 1 + subcategories.length;
  });

  // The pie reads the category rows, copied into a contiguous hidden range.
  const pie = colNumber_(BY_CATEGORY_PIE_COL);
  const categoryRows = [];
  r = first;
  tree.forEach(({ subcategories }) => { categoryRows.push(r); r += 1 + subcategories.length; });
  sh.getRange(head, pie, 1, 2).setValues([m.byCategory.headers.slice(0, 2)]);
  sh.getRange(head + 1, pie, categoryRows.length, 2)
    .setFormulas(categoryRows.map((row) => [`=$A${row}`, `=$B${row}`]));
  sh.hideColumns(names, pie + 2 - names);
  sh.insertChart(sh.newChart()
    .setChartType(Charts.ChartType.PIE)
    .setHiddenDimensionStrategy(Charts.ChartHiddenDimensionStrategy.SHOW_BOTH)
    .addRange(sh.getRange(head, pie, categoryRows.length + 1, 2))
    .setNumHeaders(1)
    .setOption('title', m.byCategory.pieTitle)
    .setOption('pieHole', 0.4)
    .setOption('width', 520).setOption('height', CHART_HEIGHT)
    .setPosition(top, 1, 0, 0)
    .build());

  return [
    ...budgetUsedRules_(sh.getRange(`E${first}:E${last}`)),
    SpreadsheetApp.newConditionalFormatRule().whenNumberLessThan(0)
      .setFontColor('#a11').setRanges([sh.getRange(`D${first}:D${last}`)]).build(),
  ];
}

/**
 * A stacked column chart of a months table (header in row `head`, `slots`
 * name columns from C), placed at row `row` from column A, over the table.
 */
function addMonthsChart_(sh, row, head, slots, title) {
  sh.insertChart(sh.newChart().setChartType(Charts.ChartType.COLUMN)
    .addRange(sh.getRange(head, 1, 13, 1))
    .addRange(sh.getRange(head, 3, 13, slots))
    .setNumHeaders(1)
    .setOption('isStacked', true)
    .setOption('title', title)
    .setOption('width', 720).setOption('height', CHART_HEIGHT)
    .setPosition(row, 1, 0, 0)
    .build());
}

/**
 * Headers in row `head`: Month | Total | names, `names` spilling them from C
 * into `slots` columns. Then the year's 12 months (from the summary's A) and
 * a total row. `criteria(nameRef)` gives the SUMIFS criteria a name's column
 * adds to the month; `criteria(null)` those of the Total column. Returns `head`.
 */
function addMonthsTable_(ctx, sh, head, slots, names, criteria) {
  const T = ctx.ref('transactions');
  const first = head + 1;
  const total = first + 12;
  const lastCol = 2 + slots;

  sh.getRange(head, 1, 1, 2).setValues([[ctx.m.monthly.headers[0], ctx.m.monthly.total]]);
  sh.getRange(head, 3).setFormula(names);
  const rows = [];
  for (let i = 0; i < 12; i++) {
    const r = first + i;
    const inMonth = `${T}$B:$B,${T}$K:$K,$A${r}`;
    const row = [`=$A${MONTHLY_HEAD_ROW + 1 + i}`, `=SUMIFS(${inMonth},${criteria(null)})`];
    for (let c = 3; c <= lastCol; c++) {
      const name = `${colLetter_(c)}$${head}`;
      row.push(`=IF(${name}="","",SUMIFS(${inMonth},${criteria(name)}))`);
    }
    rows.push(row);
  }
  sh.getRange(first, 1, 12, lastCol).setFormulas(rows);

  const totals = [];
  for (let c = 2; c <= lastCol; c++) {
    const col = colLetter_(c);
    totals.push(`=IF(${col}$${head}="","",SUM(${col}${first}:${col}${total - 1}))`);
  }
  sh.getRange(total, 1).setValue(ctx.m.monthly.total);
  sh.getRange(total, 2, 1, lastCol - 1).setFormulas([totals]);

  sh.getRange(first, 2, 13, lastCol - 1).setNumberFormat(currency_(ctx).format);
  styleHeader_(sh.getRange(head, 1, 1, lastCol));
  sh.getRange(total, 1, 1, lastCol).setFontWeight('bold').setBorder(true, null, null, null, null, null);
  sh.getRange(first, 2, 13, 1).setFontWeight('bold');
  return head;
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
  addRecurringHelper_(ctx, sh);

  // By category, on the left like Income and Savings: the budget (fixed costs
  // included) vs everything spent.
  sh.getRange('A4').setValue(m.budget.byCategoryTitle);
  sh.getRange('B4:E4').setFormulas([['=SUM(B6:B45)', '=SUM(C6:C45)', '=B4-C4', '=IF(B4=0,"",C4/B4)']]);
  sh.getRange('A5:E5').setValues([m.budget.byCategoryHeaders]);
  sh.getRange('A6').setFormula(`=IFERROR(${expenseCategories_(ctx)}, "")`);
  const byCategory = [];
  for (let i = 0; i < SLOTS; i++) {
    const r = 6 + i;
    byCategory.push([
      `=IF($A${r}="","",SUMIFS(${C}$C:$C,${C}$A:$A,$A${r}))`,
      `=IF($A${r}="","",SUMIFS(${T}$B:$B,${T}$C:$C,$A${r},${T}$K:$K,$B$2))`,
      `=IF(OR($A${r}="",AND(B${r}=0,C${r}=0)),"",B${r}-C${r})`,
      `=IF(OR($A${r}="",B${r}=0),"",C${r}/B${r})`,
    ]);
  }
  sh.getRange(6, 2, SLOTS, 4).setFormulas(byCategory);
  sh.getRange('B4:D45').setNumberFormat(money);
  sh.getRange('E4:E45').setNumberFormat(PCT);
  styleHeader_(sh.getRange('A5:E5'));

  addRecurringSection_(ctx, sh, 7, 'expense',
    m.budget.fixedTitle, m.budget.fixedHeaders, m.budget.nothingDue);
  finishSectionsSheet_(ctx, sh, { status: 'K', overBudget: 'E', remaining: 'D' });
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
    rules.push(...budgetUsedRules_(sh.getRange(`${cols.overBudget}4:${cols.overBudget}45`)));
  }
  if (cols.remaining) {
    rules.push(SpreadsheetApp.newConditionalFormatRule().whenNumberLessThan(0)
      .setFontColor('#a11').setRanges([sh.getRange(`${cols.remaining}4:${cols.remaining}45`)]).build());
  }
  sh.setConditionalFormatRules(rules);
}

/** A "% used" range: red over budget, yellow from 80%. */
function budgetUsedRules_(range) {
  return [
    SpreadsheetApp.newConditionalFormatRule().whenNumberGreaterThan(1)
      .setBackground('#f8d0d0').setFontColor('#a11').setRanges([range]).build(),
    SpreadsheetApp.newConditionalFormatRule().whenNumberGreaterThanOrEqualTo(0.8)
      .setBackground('#fff3c4').setRanges([range]).build(),
  ];
}

// Dashboard figures for the selected month, top to bottom, and for the
// selected year under them. Each label is m.dashboard.kpis[key].
const DASHBOARD_KPIS = [
  'income', 'spent', 'fixed', 'variable', 'fixedRatio', 'budget', 'budgetRemaining',
  'saved', 'savingsRate', 'leftOver', 'unconfirmed',
];
const DASHBOARD_YEAR_KPIS = [
  'income', 'spent', 'fixed', 'variable', 'fixedRatio', 'saved', 'savingsRate', 'leftOver',
];
// Month figures compared with the previous month (C) and the change (D):
// a rise is good for the first list and bad for the second. Budget is the
// same every month and Unconfirmed covers all months, so neither is compared.
const DASHBOARD_UP_IS_GOOD = ['income', 'budgetRemaining', 'saved', 'savingsRate', 'leftOver'];
const DASHBOARD_UP_IS_BAD = ['spent', 'fixed', 'variable', 'fixedRatio'];
const DASHBOARD_NOT_PREVIOUS = ['unconfirmed'];

// Dashboard layout, top to bottom: the month dropdown and a blank row;
// Income vs expenses for the 12 months up to the selected one, as wide as
// the rows below; then two columns. On the left the month's figures
// (A label | B month | C previous month | D change) and, two blank rows
// under them, the year's. On the right Fixed vs variable for the same 12
// months and, under it, the month's spending pace. The month's categories
// are on the By category tab.
const DASHBOARD_WIDTHS = [240, 120, 120, 110];  // A:D, the figures
const DASHBOARD_CHART_COL = 5;                  // E, the charts beside the figures
const DASHBOARD_CHART_GAP = 60;                 // px between the figures and those charts
const DASHBOARD_CHART_WIDTH = 620;
const DASHBOARD_CHART_HEIGHT = 300;             // px; a bit smaller than CHART_HEIGHT on the other tabs
const DASHBOARD_CHART_ROWS = 16;                // rows under Income vs expenses, with a margin
const DASHBOARD_INCOME_ROW = 4;
const DASHBOARD_MONTH_ROW = DASHBOARD_INCOME_ROW + DASHBOARD_CHART_ROWS;
const DASHBOARD_YEAR_ROW = DASHBOARD_MONTH_ROW + DASHBOARD_KPIS.length + 3;
// The lower chart on the right sits 8px under the upper one. The rows beside
// the upper chart are kept at 21px (12pt figures would make them taller), so
// its position can be counted in rows.
const DASHBOARD_ROW_HEIGHT = 21;
const DASHBOARD_LOWER_CHART_TOP = DASHBOARD_CHART_HEIGHT + 8; // px from the upper chart's top
const DASHBOARD_LOWER_CHART_ROW = DASHBOARD_MONTH_ROW + Math.floor(DASHBOARD_LOWER_CHART_TOP / DASHBOARD_ROW_HEIGHT);
const DASHBOARD_LOWER_CHART_OFFSET = DASHBOARD_LOWER_CHART_TOP % DASHBOARD_ROW_HEIGHT;
const DASHBOARD_MONTHS_COL = 'AH';  // hidden: the 12 months by month (AH:AQ, as Monthly A:J)
const DASHBOARD_PACE_COL = 'AS';    // hidden: the month day by day (AS:AU)

function buildDashboard_(ctx, sh) {
  const { m } = ctx;
  const T = ctx.ref('transactions');

  // The selected month: dropdown in B1, resolved in B2.
  sh.getRange('A1').setValue(m.picker.month);
  addPeriodPicker_(ctx, sh, 'month', 'Z');
  sh.getRange('A1:B1').setFontSize(12);
  const month = `${T}$K:$K,$B$2`;

  // The month's figures: a heading row (A the title, B the month, C the one
  // before, D the change), then one row per figure.
  const monthRow = DASHBOARD_MONTH_ROW;
  sh.getRange(monthRow, 1, 1, 2).setValues([[m.dashboard.monthTitle, '=$B$2']]);
  sh.getRange(monthRow, 3).setFormula('=TEXT(EDATE(DATEVALUE($B$2&"-01"),-1),"yyyy-mm")').setFontColor('#888888');
  sh.getRange(monthRow, 4).setValue(m.dashboard.change).setFontColor('#888888');
  const previous = `${T}$K:$K,$C$${monthRow}`;

  // The year's (A the title, B the year): Transactions K holds 'yyyy-mm', so
  // the year matches 'yyyy-*'.
  const yearRow = DASHBOARD_YEAR_ROW;
  sh.getRange(yearRow, 1, 1, 2).setValues([[m.dashboard.yearTitle, '=LEFT($B$2,4)']]);
  [monthRow, yearRow].forEach((r) => sh.getRange(r, 1, 1, 2).setFontWeight('bold').setFontSize(12)
    .setHorizontalAlignment('left'));

  sh.setConditionalFormatRules([
    ...addKpis_(ctx, sh, monthRow + 1, month, DASHBOARD_KPIS),
    ...addKpis_(ctx, sh, monthRow + 1, previous, DASHBOARD_KPIS, { col: 'C', skip: DASHBOARD_NOT_PREVIOUS }),
    ...addKpiChanges_(ctx, sh, monthRow + 1, DASHBOARD_KPIS),
    ...addKpis_(ctx, sh, yearRow + 1, `${T}$K:$K,$B$${yearRow}&"-*"`, DASHBOARD_YEAR_KPIS),
  ]);
  DASHBOARD_WIDTHS.forEach((width, i) => sh.setColumnWidth(i + 1, width));
  sh.setRowHeightsForced(monthRow, DASHBOARD_LOWER_CHART_ROW - monthRow, DASHBOARD_ROW_HEIGHT);

  // The 12 months up to the month in B2, for the charts: a hidden copy of
  // Monthly's summary, so the charts follow this tab's month.
  const months = colNumber_(DASHBOARD_MONTHS_COL);
  ensureColumns_(sh, months + MONTHLY_COLS - 1);
  sh.getRange(3, months, 1, MONTHLY_COLS).setValues([m.monthly.headers]);
  const rows = [];
  for (let i = 0; i < 12; i++) {
    rows.push(monthSummaryRow_(ctx, `EDATE(DATEVALUE($B$2&"-01"),${i - 11})`, 4 + i, DASHBOARD_MONTHS_COL));
  }
  sh.getRange(4, months, 12, MONTHLY_COLS).setFormulas(rows);
  formatMonthSummary_(ctx, sh, 4, 12, DASHBOARD_MONTHS_COL);
  sh.hideColumns(months, MONTHLY_COLS);
  const col = (letter) => colLetter_(months + colNumber_(letter) - 1); // Monthly's letter → here
  const span = (from, to) => `${col(from)}3:${col(to)}15`;

  const byMonth = (ranges, title, type) => {
    const builder = sh.newChart().setChartType(type)
      .setHiddenDimensionStrategy(Charts.ChartHiddenDimensionStrategy.SHOW_BOTH);
    ranges.forEach((a1) => builder.addRange(sh.getRange(a1)));
    return builder.setNumHeaders(1).setOption('title', title).setOption('height', DASHBOARD_CHART_HEIGHT);
  };
  // As wide as the figures and the chart beside them.
  const fullWidth = DASHBOARD_WIDTHS.reduce((a, b) => a + b, 0) + DASHBOARD_CHART_GAP + DASHBOARD_CHART_WIDTH;
  // Income, expenses and savings as columns; the two ratios as lines on a % axis on the right.
  sh.insertChart(byMonth([span('A', 'A'), span('B', 'C'), span('G', 'G'), span('I', 'J')],
    m.dashboard.incomeChartTitle, Charts.ChartType.COMBO)
    .setOption('seriesType', 'bars')
    .setOption('series', {
      3: { type: 'line', targetAxisIndex: 1, pointSize: 5 },
      4: { type: 'line', targetAxisIndex: 1, pointSize: 5 },
    })
    .setOption('vAxes', { 1: { format: 'percent', minValue: 0 } })
    .setOption('colors', ['#1e7e34', '#c0504d', '#1e6e8c', '#e69138', '#8e7cc3'])
    .setOption('width', fullWidth)
    .setPosition(DASHBOARD_INCOME_ROW, 1, 0, 0).build());
  sh.insertChart(byMonth([span('A', 'A'), span('D', 'E')],
    m.dashboard.fixedAndVariableChartTitle, Charts.ChartType.COLUMN)
    .setOption('isStacked', true)
    .setOption('width', DASHBOARD_CHART_WIDTH)
    .setPosition(monthRow, DASHBOARD_CHART_COL, DASHBOARD_CHART_GAP, 0).build());
  addPaceChart_(ctx, sh, DASHBOARD_LOWER_CHART_ROW, DASHBOARD_LOWER_CHART_OFFSET);
}

/**
 * The month's spending pace at row `row`, `offsetY` px down: spending so
 * far, fixed costs included, day by day, against a straight line from 0 to
 * the month's budget. Reads a hidden table from DASHBOARD_PACE_COL: row 2
 * the month's first day and its length, row 3 headers, then Day | Spent so
 * far | Budget pace for days 1..31. Days past the month's end are blank, and so are the
 * spent figures for days after today, so the line stops at today.
 */
function addPaceChart_(ctx, sh, row, offsetY) {
  const { m } = ctx;
  const T = ctx.ref('transactions');
  const col = colNumber_(DASHBOARD_PACE_COL);
  const P = (offset) => colLetter_(col + offset);
  const start = `$${P(0)}$2`;
  const days = `$${P(1)}$2`;
  ensureColumns_(sh, col + 2);

  sh.getRange(2, col, 1, 2).setFormulas([['=DATEVALUE($B$2&"-01")', `=DAY(EOMONTH(${start},0))`]]);
  sh.getRange(3, col, 1, 3).setValues([m.dashboard.paceHeaders]);
  const rows = [];
  for (let d = 1; d <= 31; d++) {
    const r = 3 + d;
    const day = `${start}+${d - 1}`;
    rows.push([
      `=IF(${d}>${days},"",TEXT(${d},"0"))`,
      `=IF(OR($${P(0)}${r}="",${day}>TODAY()),"",` +
        `SUMIFS(${T}$B:$B,${T}$K:$K,$B$2,${spendingOnly_(ctx)},${T}$A:$A,"<="&(${day})))`,
      `=IF($${P(0)}${r}="","",(${expenseBudget_(ctx)})*${d}/${days})`,
    ]);
  }
  sh.getRange(4, col, 31, 3).setFormulas(rows);
  sh.getRange(4, col + 1, 31, 2).setNumberFormat(currency_(ctx).format);
  sh.hideColumns(col, 3);

  sh.insertChart(sh.newChart().setChartType(Charts.ChartType.LINE)
    .setHiddenDimensionStrategy(Charts.ChartHiddenDimensionStrategy.SHOW_BOTH)
    .addRange(sh.getRange(3, col, 32, 3))
    .setNumHeaders(1)
    .setOption('title', m.dashboard.paceChartTitle)
    .setOption('colors', ['#c0504d', '#999999'])
    .setOption('width', DASHBOARD_CHART_WIDTH).setOption('height', DASHBOARD_CHART_HEIGHT)
    .setPosition(row, DASHBOARD_CHART_COL, DASHBOARD_CHART_GAP, offsetY)
    .build());
}

/**
 * The figures `keys` from row `first`, label in A and value in B, counting
 * Transactions rows that match `inPeriod` (a SUMIFS criteria pair). Returns
 * the conditional format rules for them, to be set with the others.
 */
function addKpis_(ctx, sh, first, inPeriod, keys, { col = 'B', skip = [] } = {}) {
  const { m } = ctx;
  const money = currency_(ctx).format;
  const T = ctx.ref('transactions');
  const spending = spendingOnly_(ctx);
  const cell = (key) => `${col}${first + keys.indexOf(key)}`;
  const kpis = {
    income: () => [`=SUMIFS(${T}$B:$B,${inPeriod},${incomeOnly_(ctx)})`, money],
    spent: () => [`=SUMIFS(${T}$B:$B,${inPeriod},${spending})`, money],
    fixed: () => [`=SUMIFS(${T}$B:$B,${inPeriod},${spending},${T}$H:$H,"${m.source.recurring}")`, money],
    variable: () => [`=${cell('spent')}-${cell('fixed')}`, money],
    fixedRatio: () => [`=IF(${cell('income')}=0,"",${cell('fixed')}/${cell('income')})`, PCT],
    budget: () => [`=${expenseBudget_(ctx)}`, money],
    budgetRemaining: () => [`=${cell('budget')}-${cell('spent')}`, money],
    saved: () => [`=SUMIFS(${T}$B:$B,${inPeriod},${savingsOnly_(ctx)})`, money],
    savingsRate: () => [`=IF(${cell('income')}=0,"",${cell('saved')}/${cell('income')})`, PCT],
    leftOver: () => [`=${cell('income')}-${cell('spent')}-${cell('saved')}`, money],
    unconfirmed: () => [`=COUNTIFS(${T}$H:$H,"${m.source.recurring}",${T}$J:$J,FALSE)`, '0'],
  };
  const labels = col === 'B';
  keys.forEach((key, i) => {
    if (labels) sh.getRange(first + i, 1).setValue(m.dashboard.kpis[key]);
    if (skip.includes(key)) return;
    const [formula, format] = kpis[key]();
    sh.getRange(cell(key)).setFormula(formula).setNumberFormat(format);
  });
  if (labels) sh.getRange(first, 2, keys.length, 1).setFontWeight('bold').setFontSize(12);
  else sh.getRange(`${col}${first}:${col}${first + keys.length - 1}`).setFontColor('#888888');

  const has = (key) => keys.includes(key) && !skip.includes(key);
  if (labels && has('income')) sh.getRange(cell('income')).setFontColor('#1e7e34');
  if (labels && has('saved')) sh.getRange(cell('saved')).setFontColor('#1e6e8c');
  const negative = ['budgetRemaining', 'leftOver'].filter(has).map((key) => sh.getRange(cell(key)));
  const rules = [];
  if (negative.length) {
    rules.push(SpreadsheetApp.newConditionalFormatRule().whenNumberLessThan(0)
      .setFontColor('#a11').setRanges(negative).build());
  }
  if (labels && has('unconfirmed')) {
    rules.push(SpreadsheetApp.newConditionalFormatRule().whenNumberGreaterThan(0)
      .setFontColor('#9a5b00').setRanges([sh.getRange(cell('unconfirmed'))]).build());
  }
  return rules;
}

/**
 * Column D next to the month figures from row `first`: this month (B) minus
 * the previous one (C), green when it moved the good way and red when not.
 * Ratios change in percentage points. Returns the colour rules.
 */
function addKpiChanges_(ctx, sh, first, keys) {
  const money = currency_(ctx).format;
  const compared = [...DASHBOARD_UP_IS_GOOD, ...DASHBOARD_UP_IS_BAD];
  const good = [];
  const bad = [];
  keys.forEach((key, i) => {
    if (!compared.includes(key)) return;
    const r = first + i;
    const range = sh.getRange(`D${r}`);
    const ratio = key === 'fixedRatio' || key === 'savingsRate';
    range.setFormula(`=IF(OR(B${r}="",C${r}=""),"",(B${r}-C${r})${ratio ? '*100' : ''})`)
      .setNumberFormat(ratio ? POINTS_CHANGE : signedFormat_(money));
    (DASHBOARD_UP_IS_GOOD.includes(key) ? good : bad).push(range);
  });
  const rule = (ranges, above, color) => SpreadsheetApp.newConditionalFormatRule()
    [above ? 'whenNumberGreaterThan' : 'whenNumberLessThan'](0)
    .setFontColor(color).setRanges(ranges).build();
  return [
    rule(good, true, '#1e7e34'), rule(good, false, '#a11'),
    rule(bad, true, '#a11'), rule(bad, false, '#1e7e34'),
  ];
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

// ---------------------------------------------------------------- pure parts (tested)

/**
 * The first expense category in Categories rows ([category, subcategory,
 * amount, type]), the dropdown's starting value. Any type but Savings and
 * Income counts as an expense, as in expenseCategories_. '' when there is none.
 */
function firstExpenseCategory_(rows, types) {
  const row = rows.find(([category, , , type]) =>
    category !== '' && type !== types.savings && type !== types.income);
  return row ? row[0] : '';
}

/** A number format showing the sign of a change: "+¥1,200", "-¥800", "¥0". */
function signedFormat_(format) {
  return `+${format};-${format};${format}`;
}

/**
 * Expense categories of Categories rows ([category, subcategory, amount,
 * type]) in their order, each with its subcategories in order, without
 * duplicates or blanks. As in expenseCategories_, any type but Savings and
 * Income is an expense, and a category takes the type of its first row.
 */
function categoryTree_(rows, types) {
  const tree = [];
  const byName = new Map();
  rows.forEach(([category, subcategory, , type]) => {
    if (category === '') return;
    if (!byName.has(category)) {
      const node = { category, subcategories: [], expense: type !== types.savings && type !== types.income };
      byName.set(category, node);
      tree.push(node);
    }
    const node = byName.get(category);
    if (subcategory !== '' && !node.subcategories.includes(subcategory)) node.subcategories.push(subcategory);
  });
  return tree.filter((node) => node.expense).map(({ category, subcategories }) => ({ category, subcategories }));
}
