/**
 * Importing card and bank statements (CSV or TSV) into Transactions.
 *
 * App → Import CSV… opens html/ImportDialog.html. The browser reads the file
 * (UTF-8 only) and sends its text here: importPreview shows what
 * would happen, importCsv adds the rows. Every row gets the account and
 * paid-by picked in the dialog, Source = Import, and no category (fill it in
 * on Transactions). A statement row is skipped when:
 *   - it has no date or amount (headers, totals),
 *   - Transactions already has a row with the same date, amount and account
 *     (imported before, or entered by hand or with the Form),
 *   - a recurring row with the same month, amount and account was posted.
 * Matching is one for one, so two identical purchases on one day both count.
 *
 * The column mapping is remembered per account in the document properties.
 */

const IMPORT_MAPPINGS_PROPERTY = 'importMappings';
const IMPORT_PREVIEW_ROWS = 8;
// Header words that identify a column, best first. Compared after normalizeText_.
const IMPORT_HEADER_WORDS = {
  date: ['利用日', 'ご利用日', '取引日', 'お取引日', '日付', '年月日', 'date'],
  memo: ['利用店', 'ご利用店', '利用先', '摘要', 'お取引内容', '取引内容', '内容', '店名',
    'description', 'merchant', 'payee', 'memo'],
  amount: ['利用金額', 'ご利用金額', '支払金額', 'お支払金額', '金額', 'お引出', '引出', '出金',
    'withdrawal', 'debit', 'amount'],
  amount2: ['お預入', 'お預け入れ', '預入', '入金', 'deposit', 'credit'],
};

function showImportDialog() {
  const ctx = context_(SpreadsheetApp.getActive());
  const template = HtmlService.createTemplateFromFile('html/ImportDialog');
  template.data = dialogData_(ctx, {
    text: ctx.ui.import,
    accounts: readRows_(ctx.sheet('accounts'), 1).map(([account]) => String(account)),
    members: readRows_(ctx.sheet('settings'), 1).map(([member]) => String(member)),
  });
  SpreadsheetApp.getUi().showModalDialog(
    template.evaluate().setWidth(820).setHeight(640), ctx.ui.import.title);
}

/**
 * Called by the dialog: what importing `text` would do. `options` is
 * { account, paidBy, mapping, user }; without a mapping, the account's saved
 * one or a guess from the file's header row is used.
 */
function importPreview(text, options) {
  const ctx = context_(SpreadsheetApp.getActive());
  checkDialogAccount_(ctx, options.user);
  const rows = parseCsv_(text);
  const mapping = options.mapping || savedMappings_()[options.account] || guessMapping_(rows);
  const plan = planImport_(ctx, rows, mapping, options.account);
  const header = headerRow_(rows);
  const width = Math.max(0, ...rows.map((row) => row.length));
  return {
    mapping,
    columns: Array.from({ length: width }, (_, i) =>
      `${colLetter_(i + 1)}${header && header[i] ? `: ${header[i]}` : ''}`),
    rows: rows.slice(0, IMPORT_PREVIEW_ROWS),
    entries: plan.add.slice(0, IMPORT_PREVIEW_ROWS).map((e) => [
      ymdKey_(e.ymd), String(e.amount), e.memo,
    ]),
    summary: ctx.ui.import.summary(plan.counts),
    canImport: plan.add.length > 0,
  };
}

/** Called by the dialog: adds the rows and remembers the mapping for the account. */
function importCsv(text, options) {
  const ctx = context_(SpreadsheetApp.getActive());
  checkDialogAccount_(ctx, options.user);
  const rows = parseCsv_(text);
  const added = withScriptLock_(() => {
    const plan = planImport_(ctx, rows, options.mapping, options.account);
    return appendTransactions_(ctx, plan.add.map((e) => ({
      date: dateAt_(ctx, e.ymd.year, e.ymd.month, e.ymd.day),
      amount: e.amount,
      account: options.account,
      paidBy: options.paidBy,
      memo: e.memo,
      source: 'import',
    })));
  });
  const mappings = savedMappings_();
  mappings[options.account] = options.mapping;
  PropertiesService.getDocumentProperties().setProperty(IMPORT_MAPPINGS_PROPERTY, JSON.stringify(mappings));
  ctx.ss.toast(ctx.ui.import.done(added), ctx.ui.toast.title);
  return added;
}

/** Statement rows → what to add, with counts of what was skipped and why. */
function planImport_(ctx, rows, mapping, account) {
  const currency = currency_(ctx);
  const statement = statementEntries_(rows, mapping);
  statement.entries.forEach((e) => { e.amount = roundMoney_(e.amount, currency); });
  const matched = matchExisting_(statement.entries, existingForImport_(ctx, account));
  return {
    add: matched.add,
    counts: {
      add: matched.add.length,
      duplicates: matched.duplicates,
      recurring: matched.recurring,
      skipped: statement.skipped,
    },
  };
}

function savedMappings_() {
  const json = PropertiesService.getDocumentProperties().getProperty(IMPORT_MAPPINGS_PROPERTY);
  return json ? JSON.parse(json) : {};
}

/** Transactions rows of `account` as { date: 'yyyy-mm-dd', amount, recurring }. */
function existingForImport_(ctx, account) {
  const tx = ctx.sheet('transactions');
  const last = tx.getLastRow();
  if (last < 2) return [];
  return tx.getRange(2, 1, last - 1, TX.SOURCE).getValues()
    .filter((row) => row[TX.ACCOUNT - 1] === account && row[TX.DATE - 1] instanceof Date)
    .map((row) => ({
      date: Utilities.formatDate(row[TX.DATE - 1], ctx.tz, 'yyyy-MM-dd'),
      amount: Number(row[TX.AMOUNT - 1]),
      recurring: row[TX.SOURCE - 1] === ctx.m.source.recurring,
    }));
}

/**
 * A dialog template's data as JSON: `data`, the account that opens the dialog
 * (sent back with every call, see checkDialogAccount_) and the message for
 * when a call comes from another account.
 */
function dialogData_(ctx, data) {
  const user = Session.getEffectiveUser().getEmail();
  return jsonForHtml_(Object.assign({ user, accountError: ctx.ui.errors.otherAccount(user) }, data));
}

/**
 * With several Google accounts signed in, the browser may send a dialog's
 * calls as another account than the one that opened it (a Google bug). If
 * that account can open the book, the call runs as it: stop it here. If not,
 * the call fails before reaching the script with PERMISSION_DENIED, which the
 * dialog shows as the same message.
 */
function checkDialogAccount_(ctx, opener) {
  if (opener !== Session.getEffectiveUser().getEmail()) {
    throw new Error(ctx.ui.errors.otherAccount(opener));
  }
}

/** JSON for a <script> block in an HtmlService template (no closing tags). */
function jsonForHtml_(value) {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

// ---------------------------------------------------------------- pure parts (tested)

/**
 * Rows of a CSV or TSV text: the delimiter is a tab when the first line has
 * more tabs than commas, otherwise a comma. Double-quoted fields (with "" for
 * a quote and line breaks inside), CRLF or LF and a leading BOM are handled.
 * Blank lines are dropped.
 */
function parseCsv_(text) {
  const s = String(text).replace(/^\uFEFF/, '');
  const delimiter = delimiterOf_(s);
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) {
      if (c !== '"') field += c;
      else if (s[i + 1] === '"') { field += '"'; i++; }
      else quoted = false;
    } else if (c === '"') {
      quoted = true;
    } else if (c === delimiter) {
      row.push(field);
      field = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && s[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += c;
    }
  }
  if (field !== '' || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((f) => f.trim() !== ''));
}

/** Tab when the first line has more tabs than commas, otherwise comma. */
function delimiterOf_(text) {
  const firstLine = text.split(/\r?\n/, 1)[0];
  const count = (c) => firstLine.split(c).length - 1;
  return count('\t') > count(',') ? '\t' : ',';
}

/**
 * A statement date as { year, month, day }, or null: 2026/12/14, 2026-12-14,
 * 2026.12.14, 2026年12月14日 and 20261214, with anything after it ignored.
 */
function parseDate_(value) {
  const s = String(value === undefined || value === null ? '' : value).normalize('NFKC').trim();
  const m = s.match(/^(\d{4})[/\-.年](\d{1,2})[/\-.月](\d{1,2})/) || s.match(/^(\d{4})(\d{2})(\d{2})(?!\d)/);
  if (!m) return null;
  const [year, month, day] = m.slice(1).map(Number);
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  if (month < 1 || month > 12 || day < 1 || day > lastDay) return null;
  return { year, month, day };
}

function ymdKey_({ year, month, day }) {
  return `${monthKeyOf_(year, month)}-${String(day).padStart(2, '0')}`;
}

/**
 * Text for matching shop names: full-width and half-width forms made the
 * same (ｾﾌﾞﾝ = セブン, ＡＢＣ = abc), lower case, without spaces, hyphens,
 * long-vowel marks or middle dots.
 */
function normalizeText_(value) {
  return String(value === undefined || value === null ? '' : value)
    .normalize('NFKC').toLowerCase().replace(/[\s\-‐−ー・]/g, '');
}

/** The first of the first 10 rows that names a date column, or null. */
function headerRow_(rows) {
  const words = IMPORT_HEADER_WORDS.date.map(normalizeText_);
  return rows.slice(0, 10).find((row) =>
    row.some((cell) => words.some((word) => normalizeText_(cell).includes(word)))) || null;
}

/**
 * Column indexes { date, amount, amount2, memo } (null = none) from the
 * header row's names. Without a header row, the first row with a date gives
 * the date column and its last other number the amount.
 */
function guessMapping_(rows) {
  const mapping = { date: null, amount: null, amount2: null, memo: null };
  const header = headerRow_(rows);
  if (header) {
    const cells = header.map(normalizeText_);
    Object.keys(IMPORT_HEADER_WORDS).forEach((key) => {
      const taken = Object.values(mapping);
      for (const word of IMPORT_HEADER_WORDS[key].map(normalizeText_)) {
        const i = cells.findIndex((cell, col) => cell.includes(word) && !taken.includes(col));
        if (i >= 0) { mapping[key] = i; break; }
      }
    });
  }
  if (mapping.date === null) {
    const row = rows.find((r) => r.some((cell) => parseDate_(cell)));
    if (row) {
      mapping.date = row.findIndex((cell) => parseDate_(cell));
      for (let i = row.length - 1; i >= 0; i--) {
        if (i !== mapping.date && isFinite(parseAmount_(row[i]))) { mapping.amount = i; break; }
      }
    }
  }
  return mapping;
}

/**
 * Statement rows → entries { ymd, amount, memo }, plus how many rows had no
 * date or amount (`skipped`).
 * The amount comes from `mapping.amount`, or `mapping.amount2` when that is
 * blank (bank statements with separate withdrawal and deposit columns).
 */
function statementEntries_(rows, mapping) {
  const cell = (row, col) => (col === null || col === undefined || row[col] === undefined ? '' : row[col]);
  const result = { entries: [], skipped: 0 };
  rows.forEach((row) => {
    const ymd = parseDate_(cell(row, mapping.date));
    let amount = parseAmount_(cell(row, mapping.amount));
    if (!isFinite(amount) || amount === 0) amount = parseAmount_(cell(row, mapping.amount2));
    if (!ymd || !isFinite(amount) || amount === 0) {
      result.skipped++;
      return;
    }
    result.entries.push({ ymd, amount, memo: String(cell(row, mapping.memo)).trim() });
  });
  return result;
}

/**
 * Splits entries into those to add and those already in Transactions:
 * `duplicates` match an existing row's date and amount, `recurring` match a
 * posted recurring row's month and amount. Each existing row matches once.
 * `existing` is [{ date: 'yyyy-mm-dd', amount, recurring }] for one account.
 */
function matchExisting_(entries, existing) {
  const days = new Map();
  const months = new Map();
  const bump = (map, key) => map.set(key, (map.get(key) || 0) + 1);
  existing.forEach((row) => {
    if (row.recurring) bump(months, `${row.date.slice(0, 7)}|${row.amount}`);
    else bump(days, `${row.date}|${row.amount}`);
  });
  const take = (map, key) => {
    if (!map.get(key)) return false;
    map.set(key, map.get(key) - 1);
    return true;
  };
  const result = { add: [], duplicates: 0, recurring: 0 };
  entries.forEach((e) => {
    const date = ymdKey_(e.ymd);
    if (take(days, `${date}|${e.amount}`)) result.duplicates++;
    else if (take(months, `${date.slice(0, 7)}|${e.amount}`)) result.recurring++;
    else result.add.push(e);
  });
  return result;
}
