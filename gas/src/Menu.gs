/**
 * My Expenses on Google Sheets: the App menu and setup.
 *
 * Run `setup` once (or App → Set up / repair tabs). It creates the data
 * tabs only if missing, so your data is never overwritten, and rebuilds the
 * summary tabs (Dashboard, By category, Monthly, Budget, Income, Savings),
 * which hold formulas only.
 *
 * Every .gs file shares one global scope. Top-level constants use only
 * constants above them in the same file, so the order Apps Script loads the
 * files in does not matter.
 */

const SHEET_ORDER = [
  'dashboard', 'byCategory', 'monthly', 'budget', 'income', 'savings', 'transactions',
  'recurring', 'categories', 'plan', 'accounts', 'settings', 'lineSettings',
];

// Script property: the book's ID, saved by setup. Web app requests (Api.gs)
// may have no active spreadsheet, so they open the book by this ID.
const SPREADSHEET_ID_PROPERTY = 'spreadsheetId';

// ---------------------------------------------------------------- menu

function onOpen() {
  const { menu } = context_(SpreadsheetApp.getActive()).ui;
  SpreadsheetApp.getUi()
    .createMenu(menu.title)
    .addItem(menu.post, 'postRecurringThisMonth')
    .addItem(menu.trigger, 'installMonthlyTrigger')
    .addSeparator()
    .addItem(menu.importCsv, 'showImportDialog')
    .addItem(menu.receipt, 'showReceiptDialog')
    .addItem(menu.line, 'setupLine')
    .addItem(menu.form, 'setupForm')
    .addSeparator()
    .addItem(menu.setup, 'setup')
    .addItem(menu.rebuild, 'rebuildSummaries')
    .addItem(menu.deleteSamples, 'deleteSampleTransactions')
    .addToUi();
}

// ---------------------------------------------------------------- setup

/** Sets up the book in the spreadsheet's locale language (ja or en). */
function setup() { setupIn_(null); }
/** Run from the editor to force the language of a new book. */
function setupInEnglish() { setupIn_('en'); }
function setupInJapanese() { setupIn_('ja'); }

function setupIn_(requested) {
  const ss = SpreadsheetApp.getActive();
  const existing = existingLang_(ss);
  if (requested && existing && requested !== existing) {
    const ui = MESSAGES[userLang_(existing)];
    throw new Error(ui.errors.otherLanguage(ui.languageNames[existing]));
  }
  const ctx = context_(ss, existing || requested);
  PropertiesService.getScriptProperties().setProperty(SPREADSHEET_ID_PROPERTY, ss.getId());
  const createdTransactions = !ctx.sheet('transactions');

  // Order matters: later tabs' dropdowns and formulas point at earlier ones.
  ensureSheet_(ctx, 'settings', buildSettings_);
  ensureSheet_(ctx, 'accounts', buildAccounts_);
  ensureSheet_(ctx, 'categories', buildCategories_);
  ensureSheet_(ctx, 'plan', buildPlan_);
  ensureSheet_(ctx, 'recurring', buildRecurring_);
  ensureSheet_(ctx, 'transactions', buildTransactions_);
  if (createdTransactions) {
    applyDefaultFont_(ctx);
    addSampleTransactions_(ctx);
  }

  rebuildSummaries_(ctx);
  removeEmptyExtraSheets_(ctx);
  ss.setActiveSheet(ctx.sheet('dashboard'));
}

function rebuildSummaries() {
  rebuildSummaries_(context_(SpreadsheetApp.getActive()));
}

function rebuildSummaries_(ctx) {
  ctx = Object.assign({}, ctx, { currency: currency_(ctx) }); // read Settings once, not per formula
  applyCurrencyToDataTabs_(ctx);
  applyCategoryTypeCheck_(ctx);
  setKindFormula_(ctx, ctx.sheet('transactions'));
  setListRules_(ctx, ctx.sheet('transactions'), TX.CATEGORY); // e.g. the category list moved
  applySubcategoryCheck_(ctx, ctx.sheet('transactions'), TX.CATEGORY);
  applySubcategoryCheck_(ctx, ctx.sheet('recurring'), RC.CATEGORY);
  setRecurringRules_(ctx, ctx.sheet('recurring')); // e.g. new Frequency options
  // Formula-only tabs, rebuilt from scratch.
  const builders = {
    monthly: buildMonthly_,
    byCategory: buildByCategory_,
    income: buildIncome_,
    savings: buildSavings_,
    budget: buildBudget_,
    dashboard: buildDashboard_,
  };
  Object.keys(builders).forEach((key) => {
    const sh = ctx.sheet(key);
    if (sh) ctx.ss.deleteSheet(sh);
  });
  Object.keys(builders).forEach((key) => builders[key](ctx, ctx.ss.insertSheet(ctx.m.sheets[key])));
  orderSheets_(ctx);
}

/**
 * Sets the book's theme font (all cells and charts) to the language's default.
 * Only for a new book, so a font you pick later in Format → Theme is kept.
 */
function applyDefaultFont_(ctx) {
  const theme = ctx.ss.getSpreadsheetTheme();
  if (theme) theme.setFontFamily(ctx.defaults.font);
}

function ensureSheet_(ctx, key, build) {
  if (ctx.sheet(key)) return;
  build(ctx, ctx.ss.insertSheet(ctx.m.sheets[key]));
}

/** Deletes empty tabs that are not ours (e.g. the default "Sheet1" / "シート1"). */
function removeEmptyExtraSheets_(ctx) {
  const ours = Object.values(ctx.m.sheets);
  ctx.ss.getSheets()
    .filter((sh) => !ours.includes(sh.getName()) && sh.getLastRow() === 0 && sh.getLastColumn() === 0)
    .forEach((sh) => { if (ctx.ss.getSheets().length > 1) ctx.ss.deleteSheet(sh); });
}

function orderSheets_(ctx) {
  SHEET_ORDER.forEach((key, i) => {
    const sh = ctx.sheet(key);
    if (!sh) return;
    ctx.ss.setActiveSheet(sh);
    ctx.ss.moveActiveSheet(i + 1);
  });
}
