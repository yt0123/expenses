// Pure parts of Summaries.gs. Run with `npm test`.

const test = require('node:test');
const assert = require('node:assert/strict');
const { gas } = require('./load-gas');

const types = gas.MESSAGES.en.categoryType;

test('the subcategory dropdown starts on the first expense category', () => {
  const rows = [
    ['Income', 'Salary', 5000, 'Income'],
    ['Savings', 'Savings account', 300, 'Savings'],
    ['Food', 'Groceries', 600, ''],
    ['Housing', 'Rent', 1800, 'Expense'],
  ];
  assert.equal(gas.firstExpenseCategory_(rows, types), 'Food');
});

test('every month figure is either compared with the previous month or skipped on purpose', () => {
  const compared = [...gas.DASHBOARD_UP_IS_GOOD, ...gas.DASHBOARD_UP_IS_BAD];
  assert.equal(new Set(compared).size, compared.length, 'a figure is both good and bad when it rises');
  compared.forEach((key) => assert.ok(gas.DASHBOARD_KPIS.includes(key), key));
  // Budget has a previous-month figure but no change: it is the same every month.
  const notCompared = gas.DASHBOARD_KPIS.filter((key) => !compared.includes(key));
  assert.deepEqual([...notCompared], ['budget', ...gas.DASHBOARD_NOT_PREVIOUS]);
});

test('a change is shown with its sign', () => {
  assert.equal(gas.signedFormat_('[$¥-411]#,##0'), '+[$¥-411]#,##0;-[$¥-411]#,##0;[$¥-411]#,##0');
});

test('no expense category leaves the dropdown blank', () => {
  assert.equal(gas.firstExpenseCategory_([['Income', 'Salary', 5000, 'Income']], types), '');
  assert.equal(gas.firstExpenseCategory_([], types), '');
});

test('the Dashboard copy of a summary month is Monthly\'s, moved to its columns', () => {
  const ctx = { m: gas.MESSAGES.en, ref: (key) => `'${key}'!` };
  const monthly = gas.monthSummaryRow_(ctx, 'DATE($B$2,1,1)', 4, 'A');
  const dashboard = gas.monthSummaryRow_(ctx, 'EDATE(DATEVALUE($B$2&"-01"),-11)', 4, 'AH');
  assert.equal(monthly.length, gas.MONTHLY_COLS);
  assert.equal(monthly[0], '=TEXT(DATE($B$2,1,1),"yyyy-mm")');
  assert.equal(dashboard[0], '=TEXT(EDATE(DATEVALUE($B$2&"-01"),-11),"yyyy-mm")');
  // Fixed ÷ income: Monthly D4 / B4 is AK4 / AI4 from AH.
  assert.equal(monthly[5], '=IF(B4=0,"",D4/B4)');
  assert.equal(dashboard[5], '=IF(AI4=0,"",AK4/AI4)');
  // Sums pick the month from the row's first column.
  assert.ok(monthly[1].includes(",$A4,"), monthly[1]);
  assert.ok(dashboard[1].includes(",$AH4,"), dashboard[1]);
});

test('the By category tab lists expense categories with their subcategories, in Categories order', () => {
  const rows = [
    ['Income', 'Salary', 5000, 'Income'],
    ['Food', 'Groceries', 600, ''],
    ['Housing', 'Rent', 1800, ''],
    ['Food', 'Dining out', 250, ''],
    ['Food', 'Groceries', 0, ''],
    ['Savings', 'Savings account', 300, 'Savings'],
    ['Other', '', 80, ''],
  ];
  assert.deepEqual(JSON.parse(JSON.stringify(gas.categoryTree_(rows, types))), [
    { category: 'Food', subcategories: ['Groceries', 'Dining out'] },
    { category: 'Housing', subcategories: ['Rent'] },
    { category: 'Other', subcategories: [] },
  ]);
});

test('a category takes the type of its first row', () => {
  const rows = [['Gifts', 'Given', 0, ''], ['Gifts', 'Received', 0, 'Income']];
  assert.deepEqual(JSON.parse(JSON.stringify(gas.categoryTree_(rows, types))),
    [{ category: 'Gifts', subcategories: ['Given', 'Received'] }]);
});
