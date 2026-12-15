// Reading receipts in Receipt.gs and adapters/Gemini.gs. Run with `npm test`.

const test = require('node:test');
const assert = require('node:assert/strict');
const { gas } = require('./load-gas');

const plain = (value) => JSON.parse(JSON.stringify(value));

test('geminiText_ joins the parts of the first answer, or gives "" without one', () => {
  const body = { candidates: [{ content: { parts: [{ text: '{"a":' }, { text: '1}' }] } }] };
  assert.equal(gas.geminiText_(body), '{"a":1}');
  assert.equal(gas.geminiText_({ candidates: [{ finishReason: 'SAFETY' }] }), '');
  assert.equal(gas.geminiText_({}), '');
});

test('receiptFromJson_ reads the date, total and shop', () => {
  assert.deepEqual(plain(gas.receiptFromJson_({ date: '2026-12-14', total: 1280, shop: ' セブンイレブン ' })),
    { ymd: { year: 2026, month: 12, day: 14 }, amount: 1280, shop: 'セブンイレブン' });
  // A total as text, a missing date and a refund are all fine.
  assert.deepEqual(plain(gas.receiptFromJson_({ date: '', total: '¥1,280', shop: null })),
    { ymd: null, amount: 1280, shop: '' });
  assert.equal(gas.receiptFromJson_({ total: -500 }).amount, 500);
});

test('receiptFromJson_ gives null when there is no total', () => {
  [null, {}, { date: '', total: 0, shop: '' }, { total: 'n/a' }].forEach((json) =>
    assert.equal(gas.receiptFromJson_(json), null, JSON.stringify(json)));
});

test('receiptEntries_ maps category labels and drops rows without a date or amount', () => {
  const choices = gas.categoryChoices_([['Food', 'Groceries'], ['Fun', '']]);
  const rows = [
    { date: '2026-12-14', amount: '1280', memo: ' Shop ', category: 'Food / Groceries' },
    { date: '2026-12-15', amount: '300', memo: '', category: 'Fun' },
    { date: '2026-12-16', amount: '50', memo: '', category: 'Gone' },
    { date: '', amount: '100', memo: '', category: 'Fun' },
    { date: '2026-12-16', amount: '', memo: '', category: 'Fun' },
  ];
  assert.deepEqual(plain(gas.receiptEntries_(rows, choices)), [
    { ymd: { year: 2026, month: 12, day: 14 }, amount: 1280, memo: 'Shop', category: 'Food', subcategory: 'Groceries' },
    { ymd: { year: 2026, month: 12, day: 15 }, amount: 300, memo: '', category: 'Fun', subcategory: '' },
    { ymd: { year: 2026, month: 12, day: 16 }, amount: 50, memo: '', category: '', subcategory: '' },
  ]);
});
