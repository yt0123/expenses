/**
 * The data tabs you type into: Settings, Accounts, Categories, Recurring and
 * Transactions. Each is built once, only when missing.
 */

// Display formats per currency. Amounts are stored as plain numbers; changing
// the currency changes only how they look, never their value.
const CURRENCIES = {
  JPY: { format: '[$¥-411]#,##0', decimals: 0 },
  USD: { format: '[$$-409]#,##0.00', decimals: 2 },
};
const CURRENCY_CELL = 'C2'; // on the Settings tab, under its label in C1
const FORM_URL_CELL = 'E2'; // on the Settings tab, under its label in E1; filled by setupForm
const RECURRING_ROWS = 100; // rows of Recurring that get an Active checkbox
const CATEGORY_LIST_COL = 'F'; // Categories: unique category names (auto), after a blank column

// Transactions columns (1-based). K and L are formula columns; never write to them.
const TX = {
  DATE: 1, AMOUNT: 2, CATEGORY: 3, SUBCATEGORY: 4, ACCOUNT: 5, PAID_BY: 6,
  MEMO: 7, SOURCE: 8, RECURRING_ID: 9, CONFIRMED: 10, MONTH: 11, KIND: 12,
};

// Recurring columns (1-based).
const RC = {
  ID: 1, NAME: 2, AMOUNT: 3, CATEGORY: 4, SUBCATEGORY: 5, ACCOUNT: 6,
  PAID_BY: 7, DAY: 8, FREQUENCY: 9, MONTH: 10, START: 11, END: 12,
  AMOUNT_TYPE: 13, ACTIVE: 14,
};
const RC_COLS = 14;

function buildSettings_(ctx, sh) {
  const t = ctx.m.settings;
  const rows = [[t.members]].concat(ctx.seed.members.map((name) => [name]));
  sh.getRange(1, 1, rows.length, 1).setValues(rows);
  styleHeader_(sh.getRange('A1'));
  sh.setColumnWidth(1, 160);
  sh.setColumnWidth(3, 160);
  sh.setFrozenRows(1);

  // Currency, defaulting to the language's currency.
  const label = sh.getRange('C1');
  label.setValue(t.currency).setNote(t.currencyNote);
  styleHeader_(label);
  sh.getRange(CURRENCY_CELL)
    .setDataValidation(listOf_(Object.keys(CURRENCIES)))
    .setValue(ctx.defaults.currency);

  // The entry form link, filled in by the menu; until then it says "not set".
  const form = sh.getRange(FORM_URL_CELL);
  styleHeader_(form.offset(-1, 0).setValue(t.form).setNote(t.formNote));
  form.setValue(t.notSet);
  sh.setColumnWidth(form.getColumn(), 320);
}

/** The book's currency (code, format, decimals), from Settings, or `ctx.currency` when read already. */
function currency_(ctx) {
  if (ctx.currency) return ctx.currency;
  const settings = ctx.sheet('settings');
  const code = settings && String(settings.getRange(CURRENCY_CELL).getValue());
  const known = CURRENCIES[code] ? code : ctx.defaults.currency;
  return Object.assign({ code: known }, CURRENCIES[known]);
}

/** Amount formats on the data tabs; summary tabs get theirs when rebuilt. */
function applyCurrencyToDataTabs_(ctx) {
  const { format } = currency_(ctx);
  ctx.sheet('categories').getRange('C2:C').setNumberFormat(format);
  ctx.sheet('recurring').getRange('C2:C').setNumberFormat(format);
  ctx.sheet('transactions').getRange('B2:B').setNumberFormat(format);
}

function buildAccounts_(ctx, sh) {
  const rows = [ctx.m.accounts.headers].concat(ctx.seed.accounts);
  sh.getRange(1, 1, rows.length, 3).setValues(rows);
  styleHeader_(sh.getRange('A1:C1'));
  sh.setColumnWidths(1, 3, 180);
  sh.setFrozenRows(1);
}

function buildCategories_(ctx, sh) {
  const { m, seed } = ctx;
  sh.getRange('A1:D1').setValues([m.categories.headers]);
  const rows = seed.categories.map(([category, subcategory, budget, type]) =>
    [category, subcategory, budget, m.categoryType[type || 'expense']]);
  sh.getRange(2, 1, rows.length, 4).setValues(rows);

  const list = CATEGORY_LIST_COL;
  sh.getRange(`${list}1`).setValue(m.categories.list);
  sh.getRange(`${list}2`).setFormula('=UNIQUE(FILTER(A2:A, A2:A<>""))');
  sh.getRange(`${list}1:${list}`).setFontColor('#888888');

  styleHeader_(sh.getRange('A1:D1'));
  styleHeader_(sh.getRange(`${list}1`));
  sh.setColumnWidths(1, 4, 180);
  sh.setColumnWidth(colNumber_(list) - 1, 30);
  sh.setColumnWidth(colNumber_(list), 180);
  sh.setFrozenRows(1);
  sh.getRange('C1').setNote(m.categories.budgetNote);
  sh.getRange('D1').setNote(m.categories.typeNote);
  setRule_(sh, 'D2:D', listOf_(Object.values(m.categoryType)));
  applyCategoryTypeCheck_(ctx);
}

/**
 * Turns Categories rows red when their type differs from the first row of the
 * same category: only that one counts (Transactions looks it up with VLOOKUP).
 * Replaces its own earlier rule, so it can run again on an existing book.
 */
function applyCategoryTypeCheck_(ctx) {
  const sh = ctx.sheet('categories');
  setWarningRule_(sh, categoryTypeCheckFormula_(ctx.m.categoryType.expense), 'A2:D');
}

/**
 * Turns a Subcategory cell (the column after `categoryCol`) red when it is not
 * listed under that row's Category on Categories. For Transactions and
 * Recurring: their dropdown offers every subcategory, since Sheets has no
 * dropdown that depends on another cell.
 */
function applySubcategoryCheck_(ctx, sh, categoryCol) {
  const category = colLetter_(categoryCol);
  const subcategory = colLetter_(categoryCol + 1);
  setWarningRule_(sh, subcategoryCheckFormula_(ctx.ref('categories'), category, subcategory),
    `${subcategory}2:${subcategory}`);
}

/**
 * Adds a red rule for `formula` on `a1`, replacing an earlier rule with the
 * same formula and keeping every other, so it can run again on an existing tab.
 */
function setWarningRule_(sh, formula, a1) {
  const others = sh.getConditionalFormatRules().filter((rule) => {
    const condition = rule.getBooleanCondition();
    return !(condition && condition.getCriteriaValues()[0] === formula);
  });
  sh.setConditionalFormatRules(others.concat(
    SpreadsheetApp.newConditionalFormatRule().whenFormulaSatisfied(formula)
      .setBackground('#f8d0d0').setFontColor('#a11').setRanges([sh.getRange(a1)]).build()));
}

function buildRecurring_(ctx, sh) {
  const { m, seed } = ctx;
  sh.getRange(1, 1, 1, RC_COLS).setValues([m.recurring.headers]);
  sh.getRange(2, RC.ACTIVE, RECURRING_ROWS, 1).insertCheckboxes();

  const rows = seed.recurring.map((r, i) => [
    i + 1,
    r.name, r.amount, r.category, r.subcategory, r.account, seed.members[0],
    r.day, m.frequency[r.frequency], r.month || '', '', '', m.amountType[r.type], true,
  ]);
  sh.getRange(2, 1, rows.length, RC_COLS).setValues(rows);

  sh.getRange('K2:L').setNumberFormat('yyyy-mm-dd');
  setRecurringRules_(ctx, sh);

  styleHeader_(sh.getRange(1, 1, 1, RC_COLS));
  sh.setFrozenRows(1);
  fitColumns_(sh, m.recurring.headers);
  // Frequency holds labels longer than its header (隔月（奇数月）).
  sh.setColumnWidth(RC.FREQUENCY, Math.max(...[m.recurring.headers[RC.FREQUENCY - 1]]
    .concat(Object.values(m.frequency)).map(headerWidth_)));
  sh.setColumnWidth(RC.NAME, 160);
  applySubcategoryCheck_(ctx, sh, RC.CATEGORY);
  sh.getRange(1, RC.ID).setNote(m.recurring.notes.id);
  sh.getRange(1, RC.DAY).setNote(m.recurring.notes.day);
  sh.getRange(1, RC.MONTH).setNote(m.recurring.notes.month);
  sh.getRange(1, RC.AMOUNT_TYPE).setNote(m.recurring.notes.amountType);
  sh.getRange(1, RC.ACTIVE).setNote(m.recurring.notes.active);
}

function buildTransactions_(ctx, sh) {
  const { m } = ctx;
  sh.getRange(1, 1, 1, TX.CONFIRMED).setValues([m.transactions.headers]);
  sh.getRange(1, TX.MONTH).setFormula(
    `={"${m.transactions.month}"; ARRAYFORMULA(IF(A2:A="",, TEXT(A2:A, "yyyy-mm")))}`);
  // Each row's category type, looked up on Categories (blank type counts as Expense).
  const C = ctx.ref('categories');
  const { expense, savings, income } = m.categoryType;
  const type = `IFERROR(VLOOKUP(C2:C, ${C}A:D, 4, FALSE), "")`;
  sh.getRange(1, TX.KIND).setFormula(
    `={"${m.transactions.kind}"; ARRAYFORMULA(IF(A2:A="",, ` +
    `IF(${type}="${savings}", "${savings}", IF(${type}="${income}", "${income}", "${expense}"))))}`);

  sh.getRange('A2:A').setNumberFormat('yyyy-mm-dd');
  setRule_(sh, 'A2:A', SpreadsheetApp.newDataValidation().requireDate().build());
  setListRules_(ctx, sh, TX.CATEGORY);
  setRule_(sh, 'H2:H', listOf_(Object.values(m.source)));

  styleHeader_(sh.getRange(1, 1, 1, TX.KIND));
  sh.getRange('I:L').setFontColor('#888888');
  sh.setFrozenRows(1);
  fitColumns_(sh, m.transactions.headers.concat(m.transactions.month, m.transactions.kind));
  sh.setColumnWidth(TX.MEMO, 220);
  applySubcategoryCheck_(ctx, sh, TX.CATEGORY);
  sh.getRange(1, TX.SOURCE).setNote(m.transactions.notes.source);
  sh.getRange(1, TX.CONFIRMED).setNote(m.transactions.notes.confirmed);
}

/**
 * Category, subcategory, account and member dropdowns on adjacent columns
 * starting at `firstCol` (Transactions: C..F, Recurring: D..G).
 */
function setListRules_(ctx, sh, firstCol) {
  const lists = [
    listFromRange_(ctx.sheet('categories').getRange(`${CATEGORY_LIST_COL}2:${CATEGORY_LIST_COL}`)),
    listFromRange_(ctx.sheet('categories').getRange('B2:B'), true),
    listFromRange_(ctx.sheet('accounts').getRange('A2:A')),
    listFromRange_(ctx.sheet('settings').getRange('A2:A')),
  ];
  lists.forEach((rule, i) => {
    sh.getRange(2, firstCol + i, sh.getMaxRows() - 1, 1).setDataValidation(rule);
  });
}

/** All Recurring dropdowns and checks. */
function setRecurringRules_(ctx, sh) {
  const { m } = ctx;
  setRule_(sh, 'C2:C', SpreadsheetApp.newDataValidation().requireNumberGreaterThanOrEqualTo(0).build());
  setListRules_(ctx, sh, RC.CATEGORY);
  setRule_(sh, 'H2:H', SpreadsheetApp.newDataValidation().requireNumberBetween(1, 31).build());
  setRule_(sh, 'I2:I', listOf_(Object.values(m.frequency)));
  setRule_(sh, 'J2:J', SpreadsheetApp.newDataValidation().requireNumberBetween(1, 12).build());
  setRule_(sh, 'K2:L', SpreadsheetApp.newDataValidation().requireDate().build());
  setRule_(sh, 'M2:M', listOf_(Object.values(m.amountType)));
}

// ---------------------------------------------------------------- pure parts (tested)

/**
 * The Categories rule (for A2:D, relative to row 2): the row has a category,
 * and its type (blank counts as `expense`) is not the type of the category's
 * first row.
 */
function categoryTypeCheckFormula_(expense) {
  const typeOf = (cell) => `IF(${cell}="","${expense}",${cell})`;
  return `=AND($A2<>"",${typeOf('$D2')}<>${typeOf('VLOOKUP($A2,$A$2:$D,4,FALSE)')})`;
}

/**
 * The Subcategory rule (relative to row 2): the row has a subcategory that is
 * not listed with its category. Conditional formatting reaches other tabs
 * only through INDIRECT; `categories` is ctx.ref('categories').
 */
function subcategoryCheckFormula_(categories, category, subcategory) {
  const col = (letter) => `INDIRECT("${categories.replace(/"/g, '""')}$${letter}:$${letter}")`;
  return `=AND($${subcategory}2<>"",COUNTIFS(${col('A')},$${category}2,${col('B')},$${subcategory}2)=0)`;
}
