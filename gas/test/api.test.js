// The web API in Api.gs. Run with `npm test`.

const test = require('node:test');
const assert = require('node:assert/strict');
const { gas } = require('./load-gas');

const plain = (value) => JSON.parse(JSON.stringify(value));
const today = { year: 2026, month: 12, day: 14 };
const choices = gas.categoryChoices_([['食費', '食料品'], ['食費', '外食'], ['給与', '']]);
const vocab = { choices, accounts: ['現金', 'クレジットカード'] };
const entry = (input) => plain(gas.apiEntry_(input, vocab, today));

test('handleApi_ turns away a request without a known client, before reading the book', () => {
  assert.deepEqual(plain(gas.handleApi_({ action: 'init' })), { ok: false, error: 'invalid' });
  assert.deepEqual(plain(gas.handleApi_({ client: 'other', action: 'init' })), { ok: false, error: 'invalid' });
});

test('every API client has a source, its text and a way to name the caller', () => {
  Object.entries(gas.apiClients_()).forEach(([name, client]) => {
    assert.ok(client.source in gas.MESSAGES.en.source, name);
    assert.equal(typeof client.text, 'function', name);
    assert.equal(typeof client.caller, 'function', name);
  });
});

test('apiEntry_ splits the category label and keeps the date', () => {
  assert.deepEqual(entry({ amount: '1,200', category: '食費 / 外食', account: '現金', date: '2026-12-03', memo: ' ランチ ' }), {
    amount: 1200, category: '食費', subcategory: '外食', account: '現金',
    date: { year: 2026, month: 12, day: 3 }, memo: 'ランチ',
  });
});

test('apiEntry_ defaults the date and drops an unknown account', () => {
  const e = entry({ amount: '300000', category: '給与', account: '金庫' });
  assert.deepEqual(e.date, today);
  assert.equal(e.account, '');
  assert.equal(e.subcategory, '');
  assert.equal(e.memo, '');
});

test('apiEntry_ rejects a missing amount or an unknown category', () => {
  assert.equal(gas.apiEntry_({ amount: '', category: '給与' }, vocab, today), null);
  assert.equal(gas.apiEntry_({ amount: '0', category: '給与' }, vocab, today), null);
  assert.equal(gas.apiEntry_({ amount: '500', category: '旅行' }, vocab, today), null);
  assert.equal(gas.apiEntry_({ amount: '500' }, vocab, today), null);
});

test('apiEntry_ caps the memo length', () => {
  assert.equal(entry({ amount: '1', category: '給与', memo: 'x'.repeat(500) }).memo.length, 200);
});

test('totalsByType_ adds up one month per category type', () => {
  const labels = gas.MESSAGES.en.categoryType;
  const row = (amount, month, kind) => {
    const r = new Array(gas.TX.KIND).fill('');
    r[gas.TX.AMOUNT - 1] = amount;
    r[gas.TX.MONTH - 1] = month;
    r[gas.TX.KIND - 1] = kind;
    return r;
  };
  const totals = gas.totalsByType_([
    row(5000, '2026-12', 'Income'), row(12.5, '2026-12', 'Expense'), row(30, '2026-12', 'Expense'),
    row(300, '2026-12', 'Savings'), row(99, '2026-11', 'Expense'),
  ], '2026-12', labels);
  assert.deepEqual(plain(totals), { income: 5000, expense: 42.5, savings: 300 });
});
