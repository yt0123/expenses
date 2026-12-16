// Date, money, label and column helpers in Util.gs. Run with `npm test`.

const test = require('node:test');
const assert = require('node:assert/strict');
const { gas } = require('./load-gas');

test('roundMoney_ rounds to the currency unit', () => {
  assert.equal(gas.roundMoney_(1234.5, gas.CURRENCIES.JPY), 1235);
  assert.equal(gas.roundMoney_(15.49 * 1.15, gas.CURRENCIES.USD), 17.81);
  assert.equal(gas.roundMoney_(90 * 0.9, gas.CURRENCIES.USD), 81);
});

test('codeOf_ maps a label back to its code', () => {
  assert.equal(gas.codeOf_(gas.MESSAGES.ja.frequency, '毎年'), 'yearly');
  assert.equal(gas.codeOf_(gas.MESSAGES.en.amountType, 'Variable'), 'variable');
  assert.equal(gas.codeOf_(gas.MESSAGES.en.frequency, 'Weekly'), null);
});

test('addMonths_ crosses year boundaries', () => {
  assert.deepEqual({ ...gas.addMonths_(2027, 1, -1) }, { year: 2026, month: 12 });
  assert.deepEqual({ ...gas.addMonths_(2026, 11, 2) }, { year: 2027, month: 1 });
  assert.deepEqual({ ...gas.addMonths_(2026, 12, 0) }, { year: 2026, month: 12 });
});

test('monthKeyOf_ zero-pads the month', () => {
  assert.equal(gas.monthKeyOf_(2026, 4), '2026-04');
  assert.equal(gas.monthKeyOf_(2026, 12), '2026-12');
});

test('colNumber_ and colLetter_ round-trip', () => {
  ['A', 'Z', 'AA', 'AH', 'AZ'].forEach((letters) => {
    assert.equal(gas.colLetter_(gas.colNumber_(letters)), letters);
  });
  assert.equal(gas.colNumber_('AH'), 34);
});

test('colLetter_ converts column numbers to letters', () => {
  assert.equal(gas.colLetter_(1), 'A');
  assert.equal(gas.colLetter_(26), 'Z');
  assert.equal(gas.colLetter_(27), 'AA');
});

test('parseAmount_ accepts separators and currency signs', () => {
  assert.equal(gas.parseAmount_('1,200'), 1200);
  assert.equal(gas.parseAmount_('¥3,000'), 3000);
  assert.equal(gas.parseAmount_('$12.50'), 12.5);
  assert.ok(Number.isNaN(gas.parseAmount_('')));
  assert.ok(Number.isNaN(gas.parseAmount_(undefined)));
  assert.equal(gas.parseAmount_('1,200円'), 1200);
  assert.equal(gas.parseAmount_('-500'), -500);
  assert.equal(gas.parseAmount_('△500'), -500);
  assert.equal(gas.parseAmount_('１，２００'), 1200);
  assert.ok(Number.isNaN(gas.parseAmount_('合計')));
});

test('headerWidth_ fits the header text, with room, but never below the default', () => {
  assert.equal(gas.headerWidth_('ID'), 100);
  assert.equal(gas.headerWidth_('支払者・受取人'), 7 * 14 + 16);
  assert.equal(gas.headerWidth_('Paid / received by'), 18 * 8 + 16);
  assert.equal(gas.headerWidth_('月（年払い）'), 6 * 14 + 16); // full-width brackets count as wide
});
