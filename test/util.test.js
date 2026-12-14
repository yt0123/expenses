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
