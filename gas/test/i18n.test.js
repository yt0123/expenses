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

test('texts the dialogs use are plain values, since functions do not survive JSON', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const dialogs = { ImportDialog: 'import', ReceiptDialog: 'receipt' };
  Object.entries(dialogs).forEach(([file, group]) => {
    const html = fs.readFileSync(path.join(__dirname, '..', 'src', 'html', `${file}.html`), 'utf8');
    const keys = new Set([...html.matchAll(/\bT\.(\w+)|data-text="(\w+)"/g)].map((m) => m[1] || m[2]));
    LANGS.forEach((lang) => keys.forEach((key) => {
      const value = gas.MESSAGES[lang][group][key];
      assert.ok(value !== undefined && typeof value !== 'function', `${lang}.${group}.${key} in ${file}.html`);
    }));
  });
});
