// Turning entries into Transactions rows in Transactions.gs. Run with `npm test`.

const test = require('node:test');
const assert = require('node:assert/strict');
const { gas, LANGS } = require('./load-gas');

const date = new Date(Date.UTC(2026, 11, 14, 3));

test('transactionRow_ fills columns A..J in order, with labels in the book language', () => {
  const row = gas.transactionRow_(gas.MESSAGES.ja, gas.CURRENCIES.JPY, {
    date, amount: 1234.5, category: '食費', subcategory: '外食', account: '現金',
    paidBy: 'A', memo: 'ランチ', source: 'recurring', recurringId: 3, confirmed: false,
  });
  assert.equal(row.length, gas.TX.CONFIRMED);
  assert.deepEqual([...row], [date, 1235, '食費', '外食', '現金', 'A', 'ランチ', '定期', 3, false]);
});

test('transactionRow_ leaves missing fields blank and defaults to a manual row', () => {
  LANGS.forEach((lang) => {
    const m = gas.MESSAGES[lang];
    const row = gas.transactionRow_(m, gas.CURRENCIES.USD, { date, amount: 15.499 });
    assert.deepEqual([...row], [date, 15.5, '', '', '', '', '', m.source.manual, '', ''], lang);
  });
});

test('transactionRow_ rejects an unusable date, amount or source', () => {
  const row = (entry) => gas.transactionRow_(gas.MESSAGES.en, gas.CURRENCIES.USD, { date, amount: 1, ...entry });
  assert.throws(() => row({ date: '2026-12-14' }), /date/);
  assert.throws(() => row({ date: new Date('nope') }), /date/);
  assert.throws(() => row({ amount: '1200' }), /amount/);
  assert.throws(() => row({ amount: NaN }), /amount/);
  assert.throws(() => row({ source: 'fax' }), /source/);
});

test('runsOf_ groups adjacent rows that need a checkbox', () => {
  // Spread: arrays made in the Apps Script scope have a different prototype.
  const runs = (flags) => [...gas.runsOf_(flags)].map((r) => [...r]);
  assert.deepEqual(runs([]), []);
  assert.deepEqual(runs([true, true, false, true]), [[0, 2], [3, 1]]);
  assert.deepEqual(runs([false, false]), []);
});
