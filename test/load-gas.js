// Loads every src/*.gs file into one scope, the way Apps Script does, so the
// tests can call the parts that do not need Google services.

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const EXPORTED = [
  'MESSAGES', 'SAMPLE', 'LANGUAGE_DEFAULTS', 'CURRENCIES', 'TX', 'RC', 'RC_COLS',
  'DASHBOARD_KPIS', 'DASHBOARD_YEAR_KPIS',
  'colNumber_', 'langOf_',
  'isDue_', 'chargeDay_', 'addMonths_', 'monthKeyOf_', 'colLetter_', 'codeOf_', 'roundMoney_',
  'transactionRow_', 'runsOf_',
  'FORM_ITEMS', 'categoryChoices_', 'entryFromForm_', 'parseAmount_',
  'parseCsv_', 'parseDate_', 'normalizeText_', 'guessMapping_', 'statementEntries_',
  'matchExisting_', 'jsonForHtml_',
];

function loadGas() {
  const dir = path.join(__dirname, '..', 'src');
  const source = fs.readdirSync(dir)
    .filter((f) => f.endsWith('.gs'))
    .map((f) => fs.readFileSync(path.join(dir, f), 'utf8'))
    .join('\n');
  const context = vm.createContext({});
  vm.runInContext(`${source}\nthis.__gas = { ${EXPORTED.join(', ')} };`, context);
  return context.__gas;
}

const gas = loadGas();
module.exports = { gas, LANGS: Object.keys(gas.MESSAGES) };
