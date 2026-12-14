// Translations in I18n.gs: every language has the same keys and usable labels. Run with `npm test`.

const test = require('node:test');
const assert = require('node:assert/strict');
const { gas, LANGS } = require('./load-gas');

/** Key paths of an object; arrays contribute their length so translations stay aligned. */
function shape(value, prefix = '') {
  if (Array.isArray(value)) return [`${prefix}[${value.length}]`];
  if (value && typeof value === 'object') {
    return Object.keys(value).sort().flatMap((k) => shape(value[k], prefix ? `${prefix}.${k}` : k));
  }
  return [`${prefix}:${typeof value}`];
}

test('every language has the same message keys', () => {
  const [base, ...rest] = LANGS;
  rest.forEach((lang) => {
    assert.deepEqual(shape(gas.MESSAGES[lang]), shape(gas.MESSAGES[base]), `${lang} vs ${base}`);
  });
});

test('tab names are unique within a language', () => {
  LANGS.forEach((lang) => {
    const names = Object.values(gas.MESSAGES[lang].sheets);
    assert.equal(new Set(names).size, names.length, lang);
  });
});

test('dropdown labels are unique, so labels map back to one code', () => {
  LANGS.forEach((lang) => {
    const m = gas.MESSAGES[lang];
    ['source', 'frequency', 'amountType', 'status', 'categoryType'].forEach((group) => {
      const labels = Object.values(m[group]);
      assert.equal(new Set(labels).size, labels.length, `${lang}.${group}`);
    });
  });
});

test('langOf_ maps locales to supported languages', () => {
  assert.equal(gas.langOf_('ja'), 'ja');
  assert.equal(gas.langOf_('en_US'), 'en');
  assert.equal(gas.langOf_('EN-GB'), 'en');
  assert.equal(gas.langOf_('fr'), null);
  assert.equal(gas.langOf_(''), null);
});

test('every language names every language', () => {
  LANGS.forEach((lang) => {
    assert.deepEqual(Object.keys(gas.MESSAGES[lang].languageNames).sort(), [...LANGS].sort(), lang);
  });
});
