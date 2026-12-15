/**
 * Importing receipts (photos or PDFs) into Transactions, one row per receipt.
 *
 * App → Import receipts… opens html/ReceiptDialog.html. The browser shrinks each
 * photo and sends the files one by one to receiptRead, which has Gemini
 * (adapters/Gemini.gs) read the date, total and shop. Nothing is kept: the
 * file is only sent to Gemini. The dialog shows an editable row per receipt,
 * with a note when Transactions already has the same date and amount for the
 * account; receiptImport adds the rows
 * that are ticked, with Source = Receipt.
 */

const RECEIPT_PROMPT =
  'This is a photo or scan of a shop receipt. Answer with JSON only: ' +
  '{"date": "YYYY-MM-DD, or \\"\\" if not shown", ' +
  '"total": the total paid including tax as a number (not the cash handed over or the change), ' +
  '"shop": "the shop name as printed"}. ' +
  'If it is not a receipt, answer {"date": "", "total": 0, "shop": ""}.';

function showReceiptDialog() {
  const ctx = context_(SpreadsheetApp.getActive());
  const t = ctx.ui.receipt;
  if (!geminiKey_()) {
    const ui = SpreadsheetApp.getUi();
    const answer = ui.prompt(t.title, t.keyPrompt, ui.ButtonSet.OK_CANCEL);
    const key = answer.getResponseText().trim();
    if (answer.getSelectedButton() !== ui.Button.OK || key === '') return;
    PropertiesService.getScriptProperties().setProperty(GEMINI_KEY_PROPERTY, key);
  }
  const template = HtmlService.createTemplateFromFile('html/ReceiptDialog');
  template.data = dialogData_(ctx, {
    text: t,
    accounts: readRows_(ctx.sheet('accounts'), 1).map(([account]) => String(account)),
    members: readRows_(ctx.sheet('settings'), 1).map(([member]) => String(member)),
    categories: categoryChoices_(readRows_(ctx.sheet('categories'), 2)).map((c) => c.label),
  });
  SpreadsheetApp.getUi().showModalDialog(
    template.evaluate().setWidth(900).setHeight(640), t.title);
}

/** Called by the dialog for each file (`options` is { account, user }): see readReceipt_. */
function receiptRead(data, mimeType, options) {
  const ctx = context_(SpreadsheetApp.getActive());
  checkDialogAccount_(ctx, options.user);
  return readReceipt_(ctx, data, mimeType, options.account);
}

/**
 * One receipt file (base64 `data`) read by Gemini, as { date: 'yyyy-mm-dd',
 * amount, memo, category (a label or ''), duplicate }, or null when it has no
 * total. A missing date is today; `duplicate` is checked against `account`.
 * Also used by the LINE mini app (Api.gs, action 'scan').
 */
function readReceipt_(ctx, data, mimeType, account) {
  const receipt = receiptFromJson_(geminiJson_(RECEIPT_PROMPT, data, mimeType));
  if (!receipt) return null;
  const ymd = receipt.ymd || today_(ctx);
  const amount = roundMoney_(receipt.amount, currency_(ctx));
  const matched = matchExisting_([{ ymd, amount }], existingForImport_(ctx, account));
  return { date: ymdKey_(ymd), amount, memo: receipt.shop, category: '', duplicate: matched.add.length === 0 };
}

/**
 * Called by the dialog: adds `rows` ([{ date, amount, memo, category }]) with
 * the account and paid-by of `options` ({ account, paidBy, user }). Returns
 * how many were added.
 */
function receiptImport(rows, options) {
  const ctx = context_(SpreadsheetApp.getActive());
  checkDialogAccount_(ctx, options.user);
  const currency = currency_(ctx);
  const entries = receiptEntries_(rows, categoryChoices_(readRows_(ctx.sheet('categories'), 2)));
  const added = withScriptLock_(() => appendTransactions_(ctx, entries.map((e) => ({
    date: dateAt_(ctx, e.ymd.year, e.ymd.month, e.ymd.day),
    amount: roundMoney_(e.amount, currency),
    category: e.category,
    subcategory: e.subcategory,
    account: options.account,
    paidBy: options.paidBy,
    memo: e.memo,
    source: 'receipt',
  }))));
  ctx.ss.toast(ctx.ui.receipt.done(added), ctx.ui.toast.title);
  return added;
}

// ---------------------------------------------------------------- pure parts (tested)

/**
 * Gemini's answer → { ymd ({ year, month, day } or null), amount, shop },
 * or null when it has no total. The amount is positive: a receipt is spending.
 */
function receiptFromJson_(json) {
  const value = (key) => (json && json[key] !== undefined && json[key] !== null ? json[key] : '');
  const amount = parseAmount_(value('total'));
  if (!isFinite(amount) || amount === 0) return null;
  return {
    ymd: parseDate_(value('date')),
    amount: Math.abs(amount),
    shop: String(value('shop')).trim().slice(0, API_MEMO_MAX),
  };
}

/**
 * Dialog rows → entries { ymd, amount, memo, category, subcategory }. Rows
 * without a valid date or amount are dropped; a category label that is not
 * in `choices` (categoryChoices_) leaves the category blank.
 */
function receiptEntries_(rows, choices) {
  return rows.map((row) => {
    const ymd = parseDate_(row.date);
    const amount = parseAmount_(row.amount);
    if (!ymd || !isFinite(amount) || amount === 0) return null;
    const choice = choices.find((c) => c.label === row.category);
    return {
      ymd, amount,
      memo: String(row.memo === undefined || row.memo === null ? '' : row.memo).trim().slice(0, API_MEMO_MAX),
      category: choice ? choice.category : '',
      subcategory: choice ? choice.subcategory : '',
    };
  }).filter(Boolean);
}
