/**
 * The one way rows get into Transactions: recurring posting, the sample
 * data, the Google Form, CSV and receipt import, and the web API (the LINE
 * mini app) all use it.
 *
 * An entry is a plain object:
 *   { date, amount, category, subcategory, account, paidBy, memo,
 *     source, recurringId, confirmed }
 * date      a Date (use dateAt_ so it never shifts across time zones)
 * amount    a number; rounded to the book's currency here
 * source    a code from MESSAGES.*.source ('manual', 'recurring', ...); blank = 'manual'
 * confirmed true / false for recurring rows (gets a checkbox); leave it out otherwise
 * The other fields are text and may be left out.
 */

/**
 * Appends entries to Transactions and returns how many were written.
 * Call it inside withScriptLock_ when others may write at the same time
 * (a Form answer arriving while recurring items are posted).
 */
function appendTransactions_(ctx, entries) {
  if (entries.length === 0) return 0;
  const currency = currency_(ctx);
  const rows = entries.map((entry) => transactionRow_(ctx.m, currency, entry));
  const tx = ctx.sheet('transactions');
  const start = tx.getLastRow() + 1;
  runsOf_(rows.map((row) => typeof row[TX.CONFIRMED - 1] === 'boolean')).forEach(([from, n]) => {
    tx.getRange(start + from, TX.CONFIRMED, n, 1).insertCheckboxes();
  });
  tx.getRange(start, 1, rows.length, TX.CONFIRMED).setValues(rows);
  return rows.length;
}

/**
 * One Transactions row (columns A..J) for an entry, with labels in the book's
 * language `m`. Throws when the date, amount or source is unusable.
 */
function transactionRow_(m, currency, entry) {
  const { date, amount } = entry;
  // Not `instanceof Date`: tests run this in another realm.
  if (Object.prototype.toString.call(date) !== '[object Date]' || isNaN(date.getTime())) {
    throw new Error(`Transaction date is not a date: ${date}`);
  }
  if (typeof amount !== 'number' || !isFinite(amount)) {
    throw new Error(`Transaction amount is not a number: ${amount}`);
  }
  const source = m.source[entry.source || 'manual'];
  if (!source) throw new Error(`Unknown transaction source: ${entry.source}`);

  const text = (value) => (value === undefined || value === null ? '' : value);
  return [
    date,
    roundMoney_(amount, currency),
    text(entry.category),
    text(entry.subcategory),
    text(entry.account),
    text(entry.paidBy),
    text(entry.memo),
    source,
    text(entry.recurringId),
    typeof entry.confirmed === 'boolean' ? entry.confirmed : '',
  ];
}

/** Runs of true flags as [start, length], e.g. [t, t, f, t] → [[0, 2], [3, 1]]. */
function runsOf_(flags) {
  const runs = [];
  flags.forEach((flag, i) => {
    if (!flag) return;
    const last = runs[runs.length - 1];
    if (last && last[0] + last[1] === i) last[1] += 1;
    else runs.push([i, 1]);
  });
  return runs;
}
