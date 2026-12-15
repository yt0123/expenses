// The mini app's wording (line/miniapp/i18n.js): every language has the same
// keys, and every text the page asks for is there. Run with `npm test`.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const dir = path.join(__dirname, '..', 'miniapp');
const read = (file) => fs.readFileSync(path.join(dir, file), 'utf8');
const { MESSAGES, errorKey } = vm.runInNewContext(`${read('i18n.js')}\n({ MESSAGES, errorKey })`);
const LANGS = Object.keys(MESSAGES);

/** Key paths of an object, with the type of each value. */
function shape(value, prefix = '') {
  if (value && typeof value === 'object') {
    return Object.keys(value).sort().flatMap((k) => shape(value[k], prefix ? `${prefix}.${k}` : k));
  }
  return [`${prefix}:${typeof value}`];
}

test('every language has the same keys, all of them text', () => {
  const [base, ...rest] = LANGS;
  rest.forEach((lang) => assert.deepEqual(shape(MESSAGES[lang]), shape(MESSAGES[base]), `${lang} vs ${base}`));
  shape(MESSAGES[base]).forEach((key) => assert.match(key, /:string$/));
});

test('every text the page uses is there', () => {
  const html = read('index.html');
  const js = read('app.js');
  const keys = new Set([
    ...[...html.matchAll(/data-(?:text|label)="(\w+)"/g)].map((m) => m[1]),
    ...[...js.matchAll(/state\.text\.(\w+)/g)].map((m) => m[1]),
    'app', // the page title
  ]);
  LANGS.forEach((lang) => keys.forEach((key) => assert.ok(key in MESSAGES[lang], `${lang}.${key}`)));
});

test('every error code the API sends has a message', () => {
  const codes = ['AUTH', 'NOT_MEMBER', 'INVALID', 'UNREADABLE', 'SCAN_OFF', 'SERVER']; // as in gas/src/Api.gs
  LANGS.forEach((lang) => codes.forEach((code) => {
    assert.ok(errorKey(code) in MESSAGES[lang].errors, `${lang}.errors.${errorKey(code)} for ${code}`);
  }));
});

test('errorKey turns an error code into camelCase', () => {
  assert.equal(errorKey('NOT_MEMBER'), 'notMember');
  assert.equal(errorKey('SCAN_OFF'), 'scanOff');
  assert.equal(errorKey('AUTH'), 'auth');
});
