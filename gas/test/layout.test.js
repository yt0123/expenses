// Column layouts in DataTabs.gs and Summaries.gs match their headers. Run with `npm test`.

const test = require('node:test');
const assert = require('node:assert/strict');
const { gas, LANGS } = require('./load-gas');

test('headers match the column layout', () => {
  LANGS.forEach((lang) => {
    const m = gas.MESSAGES[lang];
    assert.equal(m.transactions.headers.length, gas.TX.CONFIRMED, lang);
    assert.equal(m.recurring.headers.length, gas.RC_COLS, lang);
    assert.equal(m.monthly.headers.length, 8, lang);
    assert.equal(m.categories.headers.length, 4, lang);
    assert.equal(m.budget.fixedHeaders.length, 5, lang);
    assert.equal(m.budget.variableHeaders.length, 5, lang);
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
  // They reuse the monthly labels and formulas; budget, set-aside and unconfirmed are per month.
  gas.DASHBOARD_YEAR_KPIS.forEach((key) => assert.ok(gas.DASHBOARD_KPIS.includes(key), key));
  // Figures worked out from other figures need those in the same block.
  const needs = { variable: ['spent', 'fixed'], fixedRatio: ['spent', 'fixed'],
    savingsRate: ['income', 'saved'], leftOver: ['income', 'spent', 'saved'],
    budgetRemaining: ['budget', 'variable'] };
  [gas.DASHBOARD_KPIS, gas.DASHBOARD_YEAR_KPIS].forEach((keys) => {
    keys.filter((key) => needs[key]).forEach((key) => {
      needs[key].forEach((dep) => assert.ok(keys.includes(dep), `${key} needs ${dep}`));
    });
  });
});
