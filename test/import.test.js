// Reading card and bank statements in Import.gs. Run with `npm test`.

const test = require('node:test');
const assert = require('node:assert/strict');
const { gas } = require('./load-gas');

// Values made in the Apps Script scope have other prototypes; compare plain copies.
const plain = (value) => JSON.parse(JSON.stringify(value));

test('parseCsv_ handles quotes, commas and line breaks inside fields, CRLF and a BOM', () => {
  const text = '﻿利用日,利用店名,金額\r\n2026/12/01,"ABC, Inc.",1200\r\n\r\n2026/12/02,"say ""hi""\nthere",300';
  assert.deepEqual(plain(gas.parseCsv_(text)), [
    ['利用日', '利用店名', '金額'],
    ['2026/12/01', 'ABC, Inc.', '1200'],
    ['2026/12/02', 'say "hi"\nthere', '300'],
  ]);
  assert.deepEqual(plain(gas.parseCsv_('a,b\n')), [['a', 'b']]);
});

test('parseCsv_ reads TSV when the first line has more tabs than commas', () => {
  const text = '利用日\t利用店名\t金額\n2026/12/01\tABC, Inc.\t1,200\n2026/12/02\t"Tab\there"\t300';
  assert.deepEqual(plain(gas.parseCsv_(text)), [
    ['利用日', '利用店名', '金額'],
    ['2026/12/01', 'ABC, Inc.', '1,200'],
    ['2026/12/02', 'Tab\there', '300'],
  ]);
  // A CSV whose fields contain tabs stays a CSV.
  assert.deepEqual(plain(gas.parseCsv_('a,b,c\nx\ty,z,1')), [['a', 'b', 'c'], ['x\ty', 'z', '1']]);
});

test('parseDate_ reads the usual statement date formats', () => {
  const ymd = { year: 2026, month: 12, day: 4 };
  ['2026/12/04', '2026/12/4', '2026-12-04', '2026.12.04', '2026年12月4日', '20261204', '2026/12/04 10:30', '２０２６/１２/０４']
    .forEach((s) => assert.deepEqual(plain(gas.parseDate_(s)), ymd, s));
  ['', '利用日', '2026/13/01', '2026/02/30', '202612041', '12/04'].forEach((s) => assert.equal(gas.parseDate_(s), null, s));
});

test('normalizeText_ makes half-width, full-width and hyphenated names match', () => {
  assert.equal(gas.normalizeText_('ｾﾌﾞﾝ-ｲﾚﾌﾞﾝ'), gas.normalizeText_('セブンイレブン'));
  assert.equal(gas.normalizeText_('ＡＢＣ　Mart'), 'abcmart');
  assert.equal(gas.normalizeText_('モバイルＳｕｉｃａ'), gas.normalizeText_('モバイルSuica'));
});

test('guessMapping_ finds the columns of a card statement', () => {
  const rows = gas.parseCsv_('"利用日","利用店名・商品名","利用者","支払方法","利用金額","支払手数料","支払総額"\n' +
    '"2026/12/01","ｾﾌﾞﾝｲﾚﾌﾞﾝ","本人","1回払い","540","0","540"');
  assert.deepEqual(plain(gas.guessMapping_(rows)), { date: 0, amount: 4, amount2: null, memo: 1 });
});

test('guessMapping_ finds withdrawal and deposit columns of a bank statement', () => {
  const rows = gas.parseCsv_('年月日,お引出し,お預入れ,お取引内容,残高\n2026/12/25,,300000,給与,500000');
  assert.deepEqual(plain(gas.guessMapping_(rows)), { date: 0, amount: 1, amount2: 2, memo: 3 });
});

test('guessMapping_ without a header uses the first date and the last number', () => {
  const rows = gas.parseCsv_('2026/12/01,Coffee,4.50\n2026/12/02,Lunch,12.00');
  assert.deepEqual(plain(gas.guessMapping_(rows)), { date: 0, amount: 2, amount2: null, memo: null });
});

const mapping = { date: 0, amount: 2, amount2: null, memo: 1 };

test('statementEntries_ skips rows without a date or amount', () => {
  const rows = [
    ['Date', 'Description', 'Amount'],
    ['2026-12-01', ' Uber Eats ', '25.10'],
    ['2026-12-02', 'Corner shop', '3.20'],
    ['', 'Total', '28.30'],
    ['2026-12-05', 'Free sample', '0'],
  ];
  const result = plain(gas.statementEntries_(rows, mapping));
  assert.equal(result.skipped, 3);
  assert.deepEqual(result.entries.map((e) => [e.memo, e.amount]), [
    ['Uber Eats', 25.1],
    ['Corner shop', 3.2],
  ]);
  assert.deepEqual(result.entries[0].ymd, { year: 2026, month: 12, day: 1 });
});

test('statementEntries_ reads a deposit column when the amount is blank', () => {
  const rows = [
    ['2026/12/10', 'Card payment', '400', ''],
    ['2026/12/25', 'Salary', '', '5000'],
  ];
  const result = plain(gas.statementEntries_(rows, { date: 0, amount: 2, amount2: 3, memo: 1 }));
  assert.deepEqual(result.entries.map((e) => [e.memo, e.amount]), [['Card payment', 400], ['Salary', 5000]]);
});

test('matchExisting_ skips rows already in Transactions or posted as recurring, one for one', () => {
  const entry = (day, amount) => ({ ymd: { year: 2026, month: 12, day }, amount, memo: '' });
  const entries = [entry(1, 500), entry(1, 500), entry(3, 1590), entry(5, 1590), entry(9, 80)];
  const existing = [
    { date: '2026-12-01', amount: 500, recurring: false }, // imported or typed in before
    { date: '2026-12-15', amount: 1590, recurring: true }, // the streaming subscription
    { date: '2026-11-09', amount: 80, recurring: true },   // last month: no match
  ];
  const result = plain(gas.matchExisting_(entries, existing));
  assert.equal(result.duplicates, 1);
  assert.equal(result.recurring, 1);
  assert.deepEqual(result.add.map((e) => [e.ymd.day, e.amount]), [[1, 500], [5, 1590], [9, 80]]);
});

test('jsonForHtml_ cannot close the script block', () => {
  assert.ok(!gas.jsonForHtml_({ s: '</script><b>' }).includes('<'));
  assert.deepEqual(JSON.parse(gas.jsonForHtml_({ s: '</script>' })), { s: '</script>' });
});
