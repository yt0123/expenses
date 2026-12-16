// Starter data in Sample.gs: it matches the categories, accounts and currency. Run with `npm test`.

const test = require('node:test');
const assert = require('node:assert/strict');
const { gas, LANGS } = require('./load-gas');

test('every message language has sample data and defaults, and the other way round', () => {
  assert.deepEqual(Object.keys(gas.SAMPLE).sort(), [...LANGS].sort());
  assert.deepEqual(Object.keys(gas.LANGUAGE_DEFAULTS).sort(), [...LANGS].sort());
});

test('sample data only refers to categories, subcategories and accounts that exist', () => {
  LANGS.forEach((lang) => {
    const seed = gas.SAMPLE[lang];
    const m = gas.MESSAGES[lang];
    const pairs = new Set(seed.categories.map(([c, s]) => `${c}/${s}`));
    seed.categories.forEach(([c, s, , type]) => {
      assert.ok(type === undefined || type in m.categoryType, `${lang} category ${c}/${s} type`);
    });
    // A category's subcategories must agree on the type, since lookups use the first row.
    const typeOf = new Map();
    seed.categories.forEach(([c, , , type = 'expense']) => {
      assert.ok(!typeOf.has(c) || typeOf.get(c) === type, `${lang} category ${c} mixes types`);
      typeOf.set(c, type);
    });
    const accounts = new Set(seed.accounts.map(([a]) => a));

    seed.recurring.forEach((r) => {
      assert.ok(pairs.has(`${r.category}/${r.subcategory}`), `${lang} recurring ${r.name}`);
      assert.ok(accounts.has(r.account), `${lang} recurring ${r.name} account`);
      assert.ok(r.frequency in m.frequency, `${lang} recurring ${r.name} frequency`);
      assert.ok(r.type in m.amountType, `${lang} recurring ${r.name} type`);
      if (r.frequency === 'yearly') assert.ok(r.month >= 1 && r.month <= 12, `${lang} ${r.name} month`);
    });
    seed.transactions.forEach(([day, , category, subcategory, account, memo]) => {
      assert.ok(pairs.has(`${category}/${subcategory}`), `${lang} sample ${memo}`);
      assert.ok(accounts.has(account), `${lang} sample ${memo} account`);
      assert.ok(day >= 1 && day <= 28, `${lang} sample ${memo} day`);
    });
  });
});

test('sample data has the same rows in every language', () => {
  const [base, ...rest] = LANGS;
  const counts = (s) => [s.members.length, s.accounts.length, s.categories.length,
    s.recurring.length, s.transactions.length];
  rest.forEach((lang) => {
    assert.deepEqual(counts(gas.SAMPLE[lang]), counts(gas.SAMPLE[base]), lang);
  });
});

test('each language defaults to a known currency, and sample amounts fit it', () => {
  LANGS.forEach((lang) => {
    const seed = gas.SAMPLE[lang];
    const code = gas.LANGUAGE_DEFAULTS[lang].currency;
    const currency = gas.CURRENCIES[code];
    assert.ok(currency, `${lang} currency ${code}`);
    const amounts = [
      ...seed.categories.map(([, , budget]) => budget),
      ...seed.recurring.map((r) => r.amount),
      ...seed.transactions.map(([, amount]) => amount),
    ];
    amounts.forEach((amount) => {
      assert.equal(gas.roundMoney_(amount, currency), amount, `${lang} ${amount} has too many decimals`);
    });
  });
  assert.equal(gas.LANGUAGE_DEFAULTS.ja.currency, 'JPY');
  assert.equal(gas.LANGUAGE_DEFAULTS.en.currency, 'USD');
  assert.equal(gas.LANGUAGE_DEFAULTS.ja.font, 'Noto Sans JP');
  assert.equal(gas.LANGUAGE_DEFAULTS.en.font, 'Noto Sans');
});

test('sampleRows_ finds the rows whose memo ends in the tag', () => {
  const memos = [['Lunch (sample)'], ['Lunch'], [''], ['(sample) first'], [1200], ['Rent (sample)']];
  assert.deepEqual([...gas.sampleRows_(memos, '(sample)')], [0, 5]);
  assert.deepEqual([...gas.sampleRows_([], '(sample)')], []);
});
