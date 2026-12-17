/**
 * The formula-only summary tabs: Dashboard, By category, Monthly, Budget,
 * Income and Savings. They are deleted and rebuilt by rebuildSummaries_.
 */

const PCT = '0%';
const POINTS_CHANGE = '+0" pt";-0" pt";0" pt"'; // a ratio's change, in percentage points
const SLOTS = 40;           // rows reserved for categories / recurring items in summaries
const ROW_HEIGHT = 21;      // px, Sheets' default row
const CHART_HEIGHT = 340;   // px
const CHART_ROWS = Math.ceil(CHART_HEIGHT / ROW_HEIGHT) + 1; // rows a chart covers, with a margin
const PERIOD_LIST_COL = 'Z'; // hidden: the period dropdown's options, on every summary tab
const MONTHLY_COLS = 10;    // Monthly's summary columns, A..J
const MONTHLY_HEAD_ROW = 4; // Monthly's summary header; its months follow, then a total row

/** Formula part: expense category names (not savings or income), in Categories order. */
function expenseCategories_(ctx) {
  const C = ctx.ref('categories');
  const { savings, income } = ctx.m.categoryType;
  return `UNIQUE(FILTER(${C}A2:A, ${C}A2:A<>"", ${C}C2:C<>"${savings}", ${C}C2:C<>"${income}"))`;
}

/** Formula: total monthly budget of expense categories on Budget plan, fixed costs included (savings targets and income excluded). */
function expenseBudget_(ctx) {
  const P = ctx.ref('plan');
  const { savings, income } = ctx.m.categoryType;
  return `SUM(${P}C2:C)-SUMIFS(${P}C2:C,${P}D2:D,"${savings}")-SUMIFS(${P}C2:C,${P}D2:D,"${income}")`;
}

/** SUMIFS criteria pair limiting Transactions to one category type. */
function onlyType_(ctx, type) {
  return `${ctx.ref('transactions')}$L:$L,"${ctx.m.categoryType[type]}"`;
}
function spendingOnly_(ctx) { return onlyType_(ctx, 'expense'); }
function savingsOnly_(ctx) { return onlyType_(ctx, 'savings'); }
function incomeOnly_(ctx) { return onlyType_(ctx, 'income'); }

/** Formula part: `num` ÷ `den`, blank when `den` is 0. */
function ratio_(num, den) {
  return `IF(${den}=0,"",${num}/${den})`;
}

/** Red text below 0 in `ranges`. */
function negativeRule_(ranges) {
  return SpreadsheetApp.newConditionalFormatRule().whenNumberLessThan(0)
    .setFontColor('#a11').setRanges(ranges).build();
}

/**
 * One month of Monthly's summary (A Month .. J Savings %, see
 * buildMonthly_) for the month of the date formula `day`, in row `r`, its
 * first column being `firstCol`. The Dashboard keeps a copy for its charts.
 */
function monthSummaryRow_(ctx, day, r, firstCol) {
  const T = ctx.ref('transactions');
  const spending = spendingOnly_(ctx);
  const at = (letter) => `${shiftCol_(firstCol, letter)}${r}`;
  const month = `${T}$K:$K,$${at('A')}`;
  return [
    `=TEXT(${day},"yyyy-mm")`,
    `=SUMIFS(${T}$B:$B,${month},${incomeOnly_(ctx)})`,
    `=SUMIFS(${T}$B:$B,${month},${spending})`,
    `=SUMIFS(${T}$B:$B,${month},${spending},${T}$H:$H,"${ctx.m.source.recurring}")`,
    `=${at('C')}-${at('D')}`,
    `=${ratio_(at('D'), at('B'))}`,
    `=SUMIFS(${T}$B:$B,${month},${savingsOnly_(ctx)})`,
    `=${at('B')}-${at('C')}-${at('G')}`,
    `=${ratio_(at('C'), at('B'))}`,
    `=${ratio_(at('G'), at('B'))}`,
  ];
}

/**
 * Number formats for `count` rows of Monthly's summary from row `first`,
 * its first column being `firstCol`: amounts in the currency, F, I and J as
 * percentages. Charts take their axis formats from these.
 */
function formatMonthSummary_(ctx, sh, first, count, firstCol) {
  const at = (letter) => shiftCol_(firstCol, letter);
  const rows = (letter) => `${at(letter)}${first}:${at(letter)}${first + count - 1}`;
  sh.getRange(`${at('B')}${first}:${at(colLetter_(MONTHLY_COLS))}${first + count - 1}`)
    .setNumberFormat(currency_(ctx).format);
  sh.getRangeList(['F', 'I', 'J'].map(rows)).setNumberFormat(PCT);
}

function buildMonthly_(ctx, sh) {
  const { m } = ctx;

  addPeriodHeader_(ctx, sh, 'year');

  // From MONTHLY_HEAD_ROW, after a blank row like the Income, Savings and Budget tabs:
  // A Month | B Income | C Expenses | D Fixed | E Variable | F Fixed % | G Savings | H Left over
  // | I Expenses % | J Savings %, the 12 months, then a total row.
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
  const ratioTotals = { F: ['D', 'B'], I: ['C', 'B'], J: ['G', 'B'] };
  const totals = [];
  for (let c = 2; c <= MONTHLY_COLS; c++) {
    const col = colLetter_(c);
    const ratio = ratioTotals[col];
    totals.push(ratio ? `=${ratio_(t(ratio[0]), t(ratio[1]))}` : `=SUM(${col}${first}:${col}${total - 1})`);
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
  sh.setConditionalFormatRules([negativeRule_([sh.getRange(`H${first}:H${total}`)])]);
  sh.setColumnWidths(2, 1 + CATEGORY_SLOTS, 110);

  const categories = addByCategoryTable_(ctx, sh);
  addSubcategoryBlock_(ctx, sh, categories);
}

// Monthly, under its summary: the categories and then one category's
// subcategories by month for the year in B2. Each is a title row (the
// subcategory one has the category dropdown in B), a blank row, a stacked
// chart in the CHART_ROWS under that, then the table
// (addMonthsTable_): A Month | B Total | C.. one column per name, the 12
// months and a total row.
const CATEGORY_ROW = MONTHLY_HEAD_ROW + 15;      // after the summary and a blank row
const CATEGORY_SLOTS = 21;                       // category columns, C..W
const CHART_OFFSET = 2;                          // a chart starts after its title and a blank row
const MONTHS_BLOCK_ROWS = CHART_OFFSET + CHART_ROWS + 14; // then header, 12 months, total
const SUBCATEGORY_ROW = CATEGORY_ROW + MONTHS_BLOCK_ROWS + 2; // after two blank rows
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
    .setValue(firstExpenseCategory_(readRows_(ctx.sheet('categories'), 3), m.categoryType))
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
// their budgets on Budget plan. The rows come from Categories when the tab is built.
const BY_CATEGORY_MONTH_ROW = 4;
const BY_CATEGORY_NAMES_COL = 'AS';  // hidden: each row's category and subcategory (AS:AT)
const BY_CATEGORY_PIE_COL = 'AV';    // hidden: category rows only, for the pie (AV:AW)
const SUBCATEGORY_INDENT = '    ';

function buildByCategory_(ctx, sh) {
  addPeriodHeader_(ctx, sh, 'month');
  sh.setConditionalFormatRules(addMonthCategories_(ctx, sh));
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
function addMonthCategories_(ctx, sh) {
  const { m } = ctx;
  const money = currency_(ctx).format;
  const T = ctx.ref('transactions');
  const P = ctx.ref('plan');
  const top = BY_CATEGORY_MONTH_ROW;
  const head = top + CHART_ROWS;
  const first = head + 1;
  const tree = categoryTree_(readRows_(ctx.sheet('categories'), 3), m.categoryType);

  // Each category's row, then one row per subcategory under it; names in the hidden AS:AT.
  const rows = [];
  const categoryRows = [];
  tree.forEach(({ category, subcategories }) => {
    categoryRows.push(first + rows.length);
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
    const budgetOfSub = row.subcategory === '' ? '' : `,${P}$B:$B,${sub(r)}`;
    return [
      `=SUMIFS(${T}$B:$B,${T}$C:$C,${cat(r)}${ofSub},${T}$K:$K,$B$2)`,
      `=SUMIFS(${P}$C:$C,${P}$A:$A,${cat(r)}${budgetOfSub})`,
      `=IF(AND(N(C${r})=0,N(B${r})=0),"",C${r}-B${r})`,
      `=IF(N(C${r})=0,"",B${r}/C${r})`,
    ];
  }));
  sh.getRange(`B${first}:D${last}`).setNumberFormat(money);
  sh.getRange(`E${first}:E${last}`).setNumberFormat(PCT);

  // Category rows bold; each category's subcategory rows grouped, the +/- on the category row.
  sh.getRangeList(categoryRows.map((r) => `A${r}:E${r}`)).setFontWeight('bold');
  sh.setRowGroupControlPosition(SpreadsheetApp.GroupControlTogglePosition.BEFORE);
  tree.forEach(({ subcategories }, i) => {
    if (subcategories.length) sh.getRange(categoryRows[i] + 1, 1, subcategories.length, 1).shiftRowGroupDepth(1);
  });

  // The pie reads the category rows, copied into a contiguous hidden range.
  const pie = colNumber_(BY_CATEGORY_PIE_COL);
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
    negativeRule_([sh.getRange(`D${first}:D${last}`)]),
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
// (resolved in B2), then two sections of five columns, from A and from G:
// title and totals in SECTION_TOTAL_ROW, headers under it, then SLOTS item
// rows. Hidden helpers from RECURRING_HELPER_COL.
const SECTION_TOTAL_ROW = 4;
const SECTION_HEAD_ROW = SECTION_TOTAL_ROW + 1;
const SECTION_FIRST_ROW = SECTION_HEAD_ROW + 1;
const SECTION_LAST_ROW = SECTION_FIRST_ROW + SLOTS - 1;
const RIGHT_SECTION_COL = 7;        // G: the recurring items
const RECURRING_HELPER_COL = 'AA';  // hidden AA:AG, see addRecurringHelper_

/** A1 range of a section column's item rows, e.g. 'C' → 'C6:C45'. */
function sectionItems_(col) {
  return `${col}${SECTION_FIRST_ROW}:${col}${SECTION_LAST_ROW}`;
}

/** Column `i` (0-6) of the hidden recurring helper, e.g. 3 → 'AD'. */
function recurringHelperCol_(i) {
  return colLetter_(colNumber_(RECURRING_HELPER_COL) + i);
}

function buildIncome_(ctx, sh) { buildTypeTab_(ctx, sh, 'income'); }
function buildSavings_(ctx, sh) { buildTypeTab_(ctx, sh, 'savings'); }

/** The Income or Savings tab: the categories of `type`, and its recurring items on the right. */
function buildTypeTab_(ctx, sh, type) {
  const t = ctx.m[type];
  addPeriodHeader_(ctx, sh, 'month');
  addRecurringHelper_(ctx, sh);
  addByCategorySection_(ctx, sh, type, t.byCategoryTitle, t.byCategoryHeaders);
  addRecurringSection_(ctx, sh, type, t.recurringTitle, t.recurringHeaders, t.nothingDue);
  finishSectionsSheet_(ctx, sh, { reached: 'E' });
}

function buildBudget_(ctx, sh) {
  const { m } = ctx;
  const money = currency_(ctx).format;
  const T = ctx.ref('transactions');
  const P = ctx.ref('plan');
  const top = SECTION_TOTAL_ROW;
  const head = SECTION_HEAD_ROW;
  const first = SECTION_FIRST_ROW;
  const last = SECTION_LAST_ROW;

  addPeriodHeader_(ctx, sh, 'month');
  addRecurringHelper_(ctx, sh);

  // By category, on the left like Income and Savings: the budget (fixed costs
  // included) vs everything spent.
  sh.getRange(`A${top}`).setValue(m.budget.byCategoryTitle);
  sh.getRange(`B${top}:E${top}`).setFormulas([[
    `=SUM(${sectionItems_('B')})`, `=SUM(${sectionItems_('C')})`, `=B${top}-C${top}`, `=${ratio_(`C${top}`, `B${top}`)}`,
  ]]);
  sh.getRange(`A${head}:E${head}`).setValues([m.budget.byCategoryHeaders]);
  sh.getRange(`A${first}`).setFormula(`=IFERROR(${expenseCategories_(ctx)}, "")`);
  const byCategory = [];
  for (let i = 0; i < SLOTS; i++) {
    const r = first + i;
    byCategory.push([
      `=IF($A${r}="","",SUMIFS(${P}$C:$C,${P}$A:$A,$A${r}))`,
      `=IF($A${r}="","",SUMIFS(${T}$B:$B,${T}$C:$C,$A${r},${T}$K:$K,$B$2))`,
      `=IF(OR($A${r}="",AND(B${r}=0,C${r}=0)),"",B${r}-C${r})`,
      `=IF(OR($A${r}="",B${r}=0),"",C${r}/B${r})`,
    ]);
  }
  sh.getRange(first, 2, SLOTS, 4).setFormulas(byCategory);
  sh.getRange(`B${top}:D${last}`).setNumberFormat(money);
  sh.getRange(`E${top}:E${last}`).setNumberFormat(PCT);
  styleHeader_(sh.getRange(`A${head}:E${head}`));

  addRecurringSection_(ctx, sh, 'expense', m.budget.fixedTitle, m.budget.fixedHeaders, m.budget.nothingDue);
  finishSectionsSheet_(ctx, sh, { overBudget: 'E', remaining: 'D' });
}

/** Period dropdown (B1) with its label and a hint, and the period it stands for (B2). */
function addPeriodHeader_(ctx, sh, period) {
  sh.getRange('A1').setValue(ctx.m.picker[period]);
  addPeriodPicker_(ctx, sh, period);
  sh.getRange('C1').setValue(ctx.m.picker[`${period}Hint`]).setFontColor('#888888');
}

/**
 * Hidden columns AA:AG mirroring Recurring rows 2.. (SLOTS of them) for the
 * month in B2: AA name | AB day | AC expected | AD posted | AE status | AF due
 * or posted this month | AG category type (Expense when blank). AA2 holds the
 * month's first day.
 */
function addRecurringHelper_(ctx, sh) {
  const { m } = ctx;
  const T = ctx.ref('transactions');
  const R = ctx.ref('recurring');
  const C = ctx.ref('categories');
  const H = recurringHelperCol_;
  const helper = colNumber_(RECURRING_HELPER_COL);
  const start = `$${H(0)}$2`;
  ensureColumns_(sh, helper + 6);
  sh.getRange(`${H(0)}2`).setFormula('=DATEVALUE($B$2&"-01")');

  const rows = [];
  for (let i = 0; i < SLOTS; i++) {
    const r = SECTION_FIRST_ROW + i;
    const k = 2 + i;
    const name = `$${H(0)}${r}`;
    const inMonth = `${T}$I:$I,${R}$A${k},${T}$K:$K,$B$2`;
    const due =
      `AND(${R}$N${k}=TRUE,` +
      `OR(${R}$I${k}="${m.frequency.monthly}",` +
        `AND(${R}$I${k}="${m.frequency.oddMonths}",ISODD(MONTH(${start}))),` +
        `AND(${R}$I${k}="${m.frequency.evenMonths}",ISEVEN(MONTH(${start}))),` +
        `AND(${R}$I${k}="${m.frequency.yearly}",${R}$J${k}=MONTH(${start}))),` +
      `OR(${R}$K${k}="",${R}$K${k}<=EOMONTH(${start},0)),` +
      `OR(${R}$L${k}="",${R}$L${k}>=${start}))`;
    const type = `IFERROR(VLOOKUP(${R}$D${k},${C}$A:$C,3,FALSE),"")`;
    rows.push([
      `=IF(${R}$B${k}="","",${R}$B${k})`,
      `=IF(${name}="","",${R}$H${k})`,
      `=IF(${name}="","",${R}$C${k})`,
      // No ID yet means never posted (a blank ID would match every manual row).
      `=IF(${name}="","",IF(${R}$A${k}="",0,SUMIFS(${T}$B:$B,${inMonth})))`,
      `=IF(${name}="","",IF(OR(${R}$A${k}="",COUNTIFS(${inMonth})=0),"${m.status.notPosted}",` +
        `IF(COUNTIFS(${inMonth},${T}$J:$J,FALSE)>0,"${m.status.unconfirmed}","${m.status.ok}")))`,
      `=IF(${name}="",FALSE,OR(${due},$${H(3)}${r}>0))`,
      `=IF(${name}="","",IF(${type}="","${m.categoryType.expense}",${type}))`,
    ]);
  }
  sh.getRange(SECTION_FIRST_ROW, helper, SLOTS, 7).setFormulas(rows);
  sh.hideColumns(helper, 7);
}

/**
 * Recurring items of one category type due or posted this month, from the
 * hidden helper, from RIGHT_SECTION_COL: Name | Day | Expected | Posted |
 * Status, with totals in SECTION_TOTAL_ROW.
 */
function addRecurringSection_(ctx, sh, type, title, headers, emptyText) {
  const label = ctx.m.categoryType[type];
  const c = (offset) => colLetter_(RIGHT_SECTION_COL + offset);
  const H = recurringHelperCol_;
  const top = SECTION_TOTAL_ROW;
  const head = SECTION_HEAD_ROW;
  const ofType = `${sectionItems_(H(5))},TRUE,${sectionItems_(H(6))},"${label}"`;
  sh.getRange(`${c(0)}${top}`).setValue(title);
  sh.getRange(`${c(2)}${top}:${c(3)}${top}`).setFormulas([[
    `=SUMIFS(${sectionItems_(H(2))},${ofType})`,
    `=SUMIFS(${sectionItems_(H(3))},${ofType})`,
  ]]);
  sh.getRange(`${c(0)}${head}:${c(4)}${head}`).setValues([headers]);
  sh.getRange(`${c(0)}${SECTION_FIRST_ROW}`).setFormula(
    `=IFERROR(FILTER(${H(0)}${SECTION_FIRST_ROW}:${H(4)}${SECTION_LAST_ROW}, ` +
    `${sectionItems_(H(5))}=TRUE, ${sectionItems_(H(6))}="${label}"), "${emptyText}")`);
  sh.getRange(`${c(2)}${top}:${c(3)}${SECTION_LAST_ROW}`).setNumberFormat(currency_(ctx).format);
  styleHeader_(sh.getRange(`${c(0)}${head}:${c(4)}${head}`));
}

/**
 * Categories rows of one type, from column A: Category | Subcategory |
 * Target (from Budget plan) | Actual this month | % reached, with totals in
 * SECTION_TOTAL_ROW.
 * The total counts every row of the type, including ones entered without a
 * subcategory.
 */
function addByCategorySection_(ctx, sh, type, title, headers) {
  const T = ctx.ref('transactions');
  const C = ctx.ref('categories');
  const P = ctx.ref('plan');
  const top = SECTION_TOTAL_ROW;
  const head = SECTION_HEAD_ROW;
  const first = SECTION_FIRST_ROW;
  const last = SECTION_LAST_ROW;
  sh.getRange(`A${top}`).setValue(title);
  sh.getRange(`C${top}:E${top}`).setFormulas([[
    `=SUM(${sectionItems_('C')})`,
    `=SUMIFS(${T}$B:$B,${T}$K:$K,$B$2,${onlyType_(ctx, type)})`,
    `=${ratio_(`D${top}`, `C${top}`)}`,
  ]]);
  sh.getRange(`A${head}:E${head}`).setValues([headers]);
  sh.getRange(`A${first}`).setFormula(
    `=IFERROR(FILTER(${C}A2:B, ${C}C2:C="${ctx.m.categoryType[type]}"), "")`);
  const rows = [];
  for (let i = 0; i < SLOTS; i++) {
    const r = first + i;
    rows.push([
      `=IF($A${r}="","",SUMIFS(${P}$C:$C,${P}$A:$A,$A${r},${P}$B:$B,$B${r}))`,
      `=IF($A${r}="","",SUMIFS(${T}$B:$B,${T}$C:$C,$A${r},${T}$D:$D,$B${r},${T}$K:$K,$B$2))`,
      `=IF(OR($A${r}="",N(C${r})=0),"",D${r}/C${r})`,
    ]);
  }
  sh.getRange(first, 3, SLOTS, 3).setFormulas(rows);
  sh.getRange(`C${top}:D${last}`).setNumberFormat(currency_(ctx).format);
  sh.getRange(`E${top}:E${last}`).setNumberFormat(PCT);
  styleHeader_(sh.getRange(`A${head}:E${head}`));
}

/**
 * Widths, frozen rows and colours for a sections tab. The recurring Status
 * column is always coloured (OK / Unconfirmed / Not posted); `cols` names
 * the left section's columns to colour: reached (% of target, green at
 * 100%), overBudget (% used), remaining (red below 0).
 */
function finishSectionsSheet_(ctx, sh, cols) {
  const { m } = ctx;
  const top = SECTION_TOTAL_ROW;
  const last = SECTION_LAST_ROW;
  const statusCol = colLetter_(RIGHT_SECTION_COL + 4);
  sh.getRange(`A${top}:${statusCol}${top}`).setFontWeight('bold').setFontSize(12);
  sh.setFrozenRows(SECTION_HEAD_ROW);
  sh.setColumnWidth(1, 160);
  sh.setColumnWidth(2, 130);
  sh.setColumnWidth(RIGHT_SECTION_COL - 1, 30);
  sh.setColumnWidth(RIGHT_SECTION_COL, 160);

  const withTotal = (col) => sh.getRange(`${col}${top}:${col}${last}`);
  const status = [sh.getRange(sectionItems_(statusCol))];
  const rules = [
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(m.status.unconfirmed)
      .setBackground('#fde7c8').setFontColor('#9a5b00').setRanges(status).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(m.status.notPosted)
      .setFontColor('#999999').setRanges(status).build(),
    SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(m.status.ok)
      .setFontColor('#1e7e34').setRanges(status).build(),
  ];
  if (cols.reached) {
    rules.push(SpreadsheetApp.newConditionalFormatRule().whenNumberGreaterThanOrEqualTo(1)
      .setFontColor('#1e7e34').setRanges([withTotal(cols.reached)]).build());
  }
  if (cols.overBudget) rules.push(...budgetUsedRules_(withTotal(cols.overBudget)));
  if (cols.remaining) rules.push(negativeRule_([withTotal(cols.remaining)]));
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

// Dashboard layout, top to bottom: the month dropdown (B1, resolved in B2)
// and a blank row; Income vs expenses for the 12 months up to the selected
// one, as wide as the rows below; then two columns. On the left the month's
// figures (A label | B month | C previous month | D change) and, two blank
// rows under them, the year's. On the right Fixed vs variable for the same
// 12 months and, under it, the month's spending pace.
const DASHBOARD_WIDTHS = [240, 120, 120, 110];  // A:D, the figures
const DASHBOARD_CHART_COL = 5;                  // E, the charts beside the figures
const DASHBOARD_CHART_GAP = 60;                 // px between the figures and those charts
const DASHBOARD_CHART_WIDTH = 620;
const DASHBOARD_CHART_HEIGHT = 300;             // px; a bit smaller than CHART_HEIGHT on the other tabs
const DASHBOARD_CHART_ROWS = Math.ceil(DASHBOARD_CHART_HEIGHT / ROW_HEIGHT) + 1; // rows a chart covers, with a margin
const DASHBOARD_INCOME_ROW = 4;
const DASHBOARD_MONTH_ROW = DASHBOARD_INCOME_ROW + DASHBOARD_CHART_ROWS;
const DASHBOARD_YEAR_ROW = DASHBOARD_MONTH_ROW + DASHBOARD_KPIS.length + 3;
// The lower chart on the right sits 8px under the upper one. The rows beside
// the upper chart are kept at ROW_HEIGHT (12pt figures would make them
// taller), so its position can be counted in rows.
const DASHBOARD_LOWER_CHART_TOP = DASHBOARD_CHART_HEIGHT + 8; // px from the upper chart's top
const DASHBOARD_LOWER_CHART_ROW = DASHBOARD_MONTH_ROW + Math.floor(DASHBOARD_LOWER_CHART_TOP / ROW_HEIGHT);
const DASHBOARD_LOWER_CHART_OFFSET = DASHBOARD_LOWER_CHART_TOP % ROW_HEIGHT;
const DASHBOARD_MONTHS_COL = 'AH';  // hidden: the 12 months by month (AH:AQ, as Monthly A:J)
const DASHBOARD_PACE_COL = 'AS';    // hidden: the month day by day (AS:AU)

function buildDashboard_(ctx, sh) {
  const { m } = ctx;
  const T = ctx.ref('transactions');

  // The selected month: dropdown in B1, resolved in B2.
  sh.getRange('A1').setValue(m.picker.month);
  addPeriodPicker_(ctx, sh, 'month');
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
  sh.setRowHeightsForced(monthRow, DASHBOARD_LOWER_CHART_ROW - monthRow, ROW_HEIGHT);

  // The 12 months up to the month in B2, for the charts: a hidden copy of
  // Monthly's summary, so the charts follow this tab's month.
  const months = colNumber_(DASHBOARD_MONTHS_COL);
  const head = 3; // the headers; the 12 months under them
  ensureColumns_(sh, months + MONTHLY_COLS - 1);
  sh.getRange(head, months, 1, MONTHLY_COLS).setValues([m.monthly.headers]);
  const rows = [];
  for (let i = 0; i < 12; i++) {
    rows.push(monthSummaryRow_(ctx, `EDATE(DATEVALUE($B$2&"-01"),${i - 11})`, head + 1 + i, DASHBOARD_MONTHS_COL));
  }
  sh.getRange(head + 1, months, 12, MONTHLY_COLS).setFormulas(rows);
  formatMonthSummary_(ctx, sh, head + 1, 12, DASHBOARD_MONTHS_COL);
  sh.hideColumns(months, MONTHLY_COLS);
  const col = (letter) => shiftCol_(DASHBOARD_MONTHS_COL, letter); // Monthly's letter → here
  const span = (from, to) => `${col(from)}${head}:${col(to)}${head + 12}`;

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
 * far, fixed costs included, day by day, against the budget spread evenly
 * over the month. Builds a hidden table from DASHBOARD_PACE_COL: row 2 the
 * month's first day and its length, row 3 headers, then Day | Spent so far
 * | Budget pace for days 1..31. Days past the month's end are blank, and so
 * are spent figures after today, so that line stops at today.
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
 * The figures `keys` from row `first`, counting Transactions rows that match
 * `inPeriod` (a SUMIFS criteria pair). Values go in column `col`: with the
 * default B, labels go in A and values are bold; any other column gets grey
 * values and no labels. Keys in `skip` get no value. Returns the conditional
 * format rules, to be set with the others.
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
    fixedRatio: () => [`=${ratio_(cell('fixed'), cell('income'))}`, PCT],
    budget: () => [`=${expenseBudget_(ctx)}`, money],
    budgetRemaining: () => [`=${cell('budget')}-${cell('spent')}`, money],
    saved: () => [`=SUMIFS(${T}$B:$B,${inPeriod},${savingsOnly_(ctx)})`, money],
    savingsRate: () => [`=${ratio_(cell('saved'), cell('income'))}`, PCT],
    leftOver: () => [`=${cell('income')}-${cell('spent')}-${cell('saved')}`, money],
    unconfirmed: () => [`=COUNTIFS(${T}$H:$H,"${m.source.recurring}",${T}$J:$J,FALSE)`, '0'],
  };
  const labels = col === 'B';
  const values = keys.map((key) => (skip.includes(key) ? ['', money] : kpis[key]()));
  if (labels) sh.getRange(first, 1, keys.length, 1).setValues(keys.map((key) => [m.dashboard.kpis[key]]));
  const column = sh.getRange(`${col}${first}:${col}${first + keys.length - 1}`)
    .setFormulas(values.map(([formula]) => [formula]))
    .setNumberFormats(values.map(([, format]) => [format]));
  if (labels) column.setFontWeight('bold').setFontSize(12);
  else column.setFontColor('#888888');

  const has = (key) => keys.includes(key) && !skip.includes(key);
  if (labels && has('income')) sh.getRange(cell('income')).setFontColor('#1e7e34');
  if (labels && has('saved')) sh.getRange(cell('saved')).setFontColor('#1e6e8c');
  const negative = ['budgetRemaining', 'leftOver'].filter(has).map((key) => sh.getRange(cell(key)));
  const rules = [];
  if (negative.length) rules.push(negativeRule_(negative));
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
  const money = signedFormat_(currency_(ctx).format);
  const compared = [...DASHBOARD_UP_IS_GOOD, ...DASHBOARD_UP_IS_BAD];
  const good = [];
  const bad = [];
  const cells = keys.map((key, i) => {
    const r = first + i;
    if (!compared.includes(key)) return ['', money];
    (DASHBOARD_UP_IS_GOOD.includes(key) ? good : bad).push(sh.getRange(`D${r}`));
    const ratio = key === 'fixedRatio' || key === 'savingsRate';
    return [`=IF(OR(B${r}="",C${r}=""),"",(B${r}-C${r})${ratio ? '*100' : ''})`, ratio ? POINTS_CHANGE : money];
  });
  sh.getRange(first, 4, keys.length, 1)
    .setFormulas(cells.map(([formula]) => [formula]))
    .setNumberFormats(cells.map(([, format]) => [format]));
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
 * newest first, listed by formula in the hidden PERIOD_LIST_COL.
 */
function addPeriodPicker_(ctx, sh, period) {
  const T = ctx.ref('transactions');
  const listCol = PERIOD_LIST_COL;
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
 * type]), the dropdown's starting value. Any type but Savings and
 * Income counts as an expense, as in expenseCategories_. '' when there is none.
 */
function firstExpenseCategory_(rows, types) {
  const row = rows.find(([category, , type]) => category !== '' && isExpenseType_(type, types));
  return row ? row[0] : '';
}

/** Any category type but Savings and Income is an expense. */
function isExpenseType_(type, types) {
  return type !== types.savings && type !== types.income;
}

/** A number format showing the sign of a change: "+¥1,200", "-¥800", "¥0". */
function signedFormat_(format) {
  return `+${format};-${format};${format}`;
}

/**
 * Expense categories of Categories rows ([category, subcategory, type]) in
 * their order, each with its subcategories in order, without duplicates or
 * blanks. Any type but Savings and Income is an expense.
 * Unlike expenseCategories_, a category takes the type of its first row, as
 * in Transactions L.
 */
function categoryTree_(rows, types) {
  const tree = [];
  const byName = new Map();
  rows.forEach(([category, subcategory, type]) => {
    if (category === '') return;
    if (!byName.has(category)) {
      const node = { category, subcategories: [], expense: isExpenseType_(type, types) };
      byName.set(category, node);
      tree.push(node);
    }
    const node = byName.get(category);
    if (subcategory !== '' && !node.subcategories.includes(subcategory)) node.subcategories.push(subcategory);
  });
  return tree.filter((node) => node.expense).map(({ category, subcategories }) => ({ category, subcategories }));
}
