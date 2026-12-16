// When recurring items in Recurring.gs fall due. Run with `npm test`.

const test = require('node:test');
const assert = require('node:assert/strict');
const { gas } = require('./load-gas');

test('isDue_ handles frequency, active flag and start/end months', () => {
  const monthly = { active: true, frequency: 'monthly' };
  assert.equal(gas.isDue_(monthly, 2026, 12), true);
  assert.equal(gas.isDue_({ ...monthly, active: false }, 2026, 12), false);
  assert.equal(gas.isDue_({ ...monthly, frequency: null }, 2026, 12), false);
  assert.equal(gas.isDue_({ active: true, frequency: 'yearly', month: 12 }, 2026, 12), true);
  assert.equal(gas.isDue_({ active: true, frequency: 'yearly', month: 4 }, 2026, 12), false);
  assert.equal(gas.isDue_({ active: true, frequency: 'oddMonths' }, 2026, 1), true);
  assert.equal(gas.isDue_({ active: true, frequency: 'oddMonths' }, 2026, 12), false);
  assert.equal(gas.isDue_({ active: true, frequency: 'evenMonths' }, 2026, 12), true);
  assert.equal(gas.isDue_({ active: true, frequency: 'evenMonths' }, 2026, 11), false);
  assert.equal(gas.isDue_({ ...monthly, startKey: '2027-01' }, 2026, 12), false);
  assert.equal(gas.isDue_({ ...monthly, startKey: '2026-12' }, 2026, 12), true);
  assert.equal(gas.isDue_({ ...monthly, endKey: '2026-11' }, 2026, 12), false);
  assert.equal(gas.isDue_({ ...monthly, endKey: '2026-12' }, 2026, 12), true);
});

test('chargeDay_ clamps the day to the month', () => {
  assert.equal(gas.chargeDay_(2026, 2, 31), 28);
  assert.equal(gas.chargeDay_(2028, 2, 31), 29);
  assert.equal(gas.chargeDay_(2026, 12, 27), 27);
  assert.equal(gas.chargeDay_(2026, 12, 0), 1);
});
