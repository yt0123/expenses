// The LINE mini app client in adapters/Line.gs. Run with `npm test`.

const test = require('node:test');
const assert = require('node:assert/strict');
const { gas } = require('./load-gas');

test('lineMemberFor_ finds the member by LINE ID', () => {
  const rows = [['自分', ' U123 '], ['パートナー', 'U456'], ['', 'U789'], ['ゲスト', '']];
  assert.equal(gas.lineMemberFor_(rows, 'U123'), '自分');
  assert.equal(gas.lineMemberFor_(rows, 'U456'), 'パートナー');
  assert.equal(gas.lineMemberFor_(rows, 'U789'), null); // an ID without a name
  assert.equal(gas.lineMemberFor_(rows, ''), null);      // a member without an ID
  assert.equal(gas.lineMemberFor_(rows, undefined), null);
});
