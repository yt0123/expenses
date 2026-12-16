// Column layouts in DataTabs.gs and Summaries.gs match their headers. Run with `npm test`.

const test = require('node:test');
const assert = require('node:assert/strict');
const { gas, LANGS } = require('./load-gas');

test('headers match the column layout', () => {
  LANGS.forEach((lang) => {
    const m = gas.MESSAGES[lang];
    assert.equal(m.transactions.headers.length, gas.TX.CONFIRMED, lang);
    assert.equal(m.recurring.headers.length, gas.RC_COLS, lang);
    assert.equal(m.monthly.headers.length, gas.MONTHLY_COLS, lang);
    assert.equal(m.categories.headers.length, 4, lang);
    assert.equal(m.budget.fixedHeaders.length, 5, lang);
    assert.equal(m.budget.byCategoryHeaders.length, 5, lang);
    assert.equal(m.byCategory.headers.length, 5, lang);
    ['income', 'savings'].forEach((tab) => {
      assert.equal(m[tab].byCategoryHeaders.length, 5, `${lang}.${tab}`);
      assert.equal(m[tab].recurringHeaders.length, 5, `${lang}.${tab}`);
    });
    assert.deepEqual(Object.keys(m.dashboard.kpis).sort(), [...gas.DASHBOARD_KPIS].sort(), lang);
  });
});

test('both data tabs keep category, subcategory, account and paid-by adjacent', () => {
  // setListRules_ puts the four dropdowns on four columns from the category column.
  [gas.TX, gas.RC].forEach((cols) => {
    assert.deepEqual(
      [cols.SUBCATEGORY, cols.ACCOUNT, cols.PAID_BY].map((c) => c - cols.CATEGORY),
      [1, 2, 3]);
  });
});

test('the yearly dashboard figures are monthly ones that make sense for a year', () => {
  // They reuse the monthly labels and formulas; budget and unconfirmed are per month.
  gas.DASHBOARD_YEAR_KPIS.forEach((key) => assert.ok(gas.DASHBOARD_KPIS.includes(key), key));
  // Figures worked out from other figures need those in the same block.
  const needs = { variable: ['spent', 'fixed'], fixedRatio: ['income', 'fixed'],
    savingsRate: ['income', 'saved'], leftOver: ['income', 'spent', 'saved'],
    budgetRemaining: ['budget', 'spent'] };
  [gas.DASHBOARD_KPIS, gas.DASHBOARD_YEAR_KPIS].forEach((keys) => {
    keys.filter((key) => needs[key]).forEach((key) => {
      needs[key].forEach((dep) => assert.ok(keys.includes(dep), `${key} needs ${dep}`));
    });
  });
});

test('the Categories type check compares each row with the first row of its category', () => {
  assert.equal(gas.categoryTypeCheckFormula_('支出'),
    '=AND($A2<>"",IF($D2="","支出",$D2)<>IF(VLOOKUP($A2,$A$2:$D,4,FALSE)="","支出",VLOOKUP($A2,$A$2:$D,4,FALSE)))');
  // Column D is the type, as the formula assumes.
  LANGS.forEach((lang) => assert.equal(gas.MESSAGES[lang].categories.headers.length, 4, lang));
});

test('the Subcategory check looks the pair up on Categories through INDIRECT', () => {
  assert.equal(gas.subcategoryCheckFormula_("'カテゴリ'!", 'C', 'D'),
    '=AND($D2<>"",COUNTIFS(INDIRECT("\'カテゴリ\'!$A:$A"),$C2,INDIRECT("\'カテゴリ\'!$B:$B"),$D2)=0)');
  // Subcategory comes right after Category on both tabs, as the check assumes.
  assert.equal(gas.TX.SUBCATEGORY, gas.TX.CATEGORY + 1);
  assert.equal(gas.RC.SUBCATEGORY, gas.RC.CATEGORY + 1);
});
