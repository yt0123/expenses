/**
 * A small JSON API for web clients, served by the script as a web app
 * (Execute as: me; Who has access: Anyone). A client POSTs a JSON body:
 *   { client, action: 'init' | 'add', entry?, ...what the client needs to sign in }
 * as text/plain, which needs no CORS preflight. `client` picks one of
 * apiClients_(); each lives in adapters/ (the LINE mini app: adapters/Line.gs).
 * Before anything is read or written, the client says who is calling:
 *   caller(ctx, body) → { member } (a name from Settings, used as Paid by)
 *                     | { error: 'auth' | 'notMember', ... } (sent back as is)
 * Responses are { ok: true, ... } or { ok: false, error: 'auth' | 'notMember'
 * | 'invalid' | 'server' }, and carry `text`: the client's labels in the
 * book's language (text(ctx)), so the client holds no wording itself.
 */

const API_MEMO_MAX = 200;

/** The clients by name. A function, so it can name functions in any file. */
function apiClients_() {
  return { line: lineClient_() };
}

function doPost(e) {
  let result;
  try {
    result = handleApi_(JSON.parse((e && e.postData && e.postData.contents) || '{}'));
  } catch (err) {
    console.error(err);
    result = { ok: false, error: 'server' };
  }
  return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
}

function handleApi_(body) {
  const client = apiClients_()[body.client];
  if (!client) return { ok: false, error: 'invalid' };
  const ss = SpreadsheetApp.getActive() ||
    SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty(SPREADSHEET_ID_PROPERTY));
  const ctx = context_(ss);
  const reply = (result) => Object.assign({ text: client.text(ctx) }, result);

  const caller = client.caller(ctx, body);
  if (!caller.member) return reply(Object.assign({ ok: false }, caller));

  if (body.action === 'init') return reply(apiInit_(ctx, caller.member));
  if (body.action === 'add') return reply(apiAdd_(ctx, client.source, caller.member, body.entry || {}));
  return reply({ ok: false, error: 'invalid' });
}

/** Everything the form needs: choices, the member, the currency and this month so far. */
function apiInit_(ctx, member) {
  const vocab = apiVocab_(ctx);
  const today = today_(ctx);
  return {
    ok: true,
    lang: ctx.lang,
    member,
    currency: currency_(ctx).code,
    categories: vocab.categories,
    accounts: vocab.accounts,
    today: ymdKey_(today),
    month: monthTotals_(ctx, today),
  };
}

/** Adds one entry from the form and returns this month's totals with it. */
function apiAdd_(ctx, source, member, input) {
  const today = today_(ctx);
  const entry = apiEntry_(input, apiVocab_(ctx), today);
  if (!entry) return { ok: false, error: 'invalid' };
  withScriptLock_(() => appendTransactions_(ctx, [{
    date: dateAt_(ctx, entry.date.year, entry.date.month, entry.date.day),
    amount: entry.amount,
    category: entry.category,
    subcategory: entry.subcategory,
    account: entry.account,
    paidBy: member,
    memo: entry.memo,
    source,
  }]));
  return { ok: true, month: monthTotals_(ctx, today) };
}

/** The form's dropdowns: category labels as in the Google Form, and accounts. */
function apiVocab_(ctx) {
  const choices = categoryChoices_(readRows_(ctx.sheet('categories'), 2));
  return {
    choices,
    categories: choices.map((c) => c.label),
    accounts: readRows_(ctx.sheet('accounts'), 1).map(([account]) => String(account)),
  };
}

/** The month of `today`: { key, income, expense, savings }, read after pending writes land. */
function monthTotals_(ctx, today) {
  SpreadsheetApp.flush();
  const tx = ctx.sheet('transactions');
  const last = tx.getLastRow();
  const key = monthKeyOf_(today.year, today.month);
  const rows = last < 2 ? [] : tx.getRange(2, 1, last - 1, TX.KIND).getValues();
  return Object.assign({ key }, totalsByType_(rows, key, ctx.m.categoryType));
}

// ---------------------------------------------------------------- pure parts (tested)

/**
 * A form entry checked against the book, or null if it cannot be added:
 * input { amount, category (a label), account, date ('yyyy-mm-dd'), memo }.
 * The amount must be a number other than 0 and the category one of the
 * choices; an unknown account is left blank and a missing date is today.
 */
function apiEntry_(input, vocab, today) {
  const amount = parseAmount_(input.amount);
  const choice = vocab.choices.find((c) => c.label === input.category);
  if (!isFinite(amount) || amount === 0 || !choice) return null;
  return {
    amount,
    category: choice.category,
    subcategory: choice.subcategory,
    account: vocab.accounts.includes(input.account) ? input.account : '',
    date: parseDate_(input.date) || today,
    memo: String(input.memo === undefined || input.memo === null ? '' : input.memo).trim()
      .slice(0, API_MEMO_MAX),
  };
}

/**
 * Totals of Transactions rows (columns A..L) in month `key`, per category
 * type: { income, expense, savings }. `labels` is m.categoryType.
 */
function totalsByType_(rows, key, labels) {
  const totals = { income: 0, expense: 0, savings: 0 };
  rows.forEach((row) => {
    if (row[TX.MONTH - 1] !== key) return;
    const type = codeOf_(labels, row[TX.KIND - 1]);
    if (type) totals[type] += Number(row[TX.AMOUNT - 1]) || 0;
  });
  return totals;
}
