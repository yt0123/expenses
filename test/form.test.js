// Turning Google Form answers into Transactions entries in Form.gs. Run with `npm test`.

const test = require('node:test');
const assert = require('node:assert/strict');
const { gas, LANGS } = require('./load-gas');

const plain = (value) => JSON.parse(JSON.stringify(value));
const toDate = (year, month, day) => ({ year, month, day });
const submitted = { year: 2026, month: 12, day: 14 };
const choices = gas.categoryChoices_([
  ['食費', '食料品'], ['食費', '外食'], ['給与', ''], ['', 'orphan'], ['食費', '外食'],
]);

test('every form question has a title in every language', () => {
  LANGS.forEach((lang) => {
    gas.FORM_ITEMS.forEach((key) => assert.ok(gas.MESSAGES[lang].form[key], `${lang}.form.${key}`));
  });
});

test('categoryChoices_ combines category and subcategory, once each', () => {
  assert.deepEqual(plain(choices), [
    { label: '食費 / 食料品', category: '食費', subcategory: '食料品' },
    { label: '食費 / 外食', category: '食費', subcategory: '外食' },
    { label: '給与', category: '給与', subcategory: '' },
  ]);
});

test('every sample category gets a choice', () => {
  LANGS.forEach((lang) => {
    const rows = gas.SAMPLE[lang].categories.map(([category, subcategory]) => [category, subcategory]);
    assert.equal(gas.categoryChoices_(rows).length, rows.length, lang);
  });
});

test('entryFromForm_ splits the category choice and defaults the date', () => {
  const entry = gas.entryFromForm_(
    { amount: '1,200', category: '食費 / 外食', memo: 'ランチ', account: '現金', paidBy: 'A' },
    choices, submitted, toDate);
  assert.deepEqual(plain(entry), {
    date: submitted, amount: 1200, category: '食費', subcategory: '外食',
    account: '現金', paidBy: 'A', memo: 'ランチ', source: 'form',
  });
});

test('entryFromForm_ uses the date answer when given', () => {
  const entry = gas.entryFromForm_({ amount: '500', category: '給与', date: '2026-11-30' }, choices, submitted, toDate);
  assert.deepEqual(plain(entry.date), { year: 2026, month: 11, day: 30 });
  assert.equal(entry.subcategory, '');
});

test('entryFromForm_ keeps a category choice that no longer exists', () => {
  const entry = gas.entryFromForm_({ amount: '500', category: '旅行 / 宿' }, choices, submitted, toDate);
  assert.equal(entry.category, '旅行 / 宿');
  assert.equal(entry.subcategory, '');
});

test('entryFromForm_ rejects an amount that is not a number', () => {
  assert.throws(() => gas.entryFromForm_({ amount: 'abc', category: '給与' }, choices, submitted, toDate), /amount/);
});

test('parseAmount_ accepts separators and currency signs', () => {
  assert.equal(gas.parseAmount_('1,200'), 1200);
  assert.equal(gas.parseAmount_('¥3,000'), 3000);
  assert.equal(gas.parseAmount_('$12.50'), 12.5);
  assert.ok(Number.isNaN(gas.parseAmount_('')));
  assert.ok(Number.isNaN(gas.parseAmount_(undefined)));
});
