/**
 * Posting recurring costs and income from the Recurring tab to Transactions.
 */

function postRecurringThisMonth() {
  const ctx = context_(SpreadsheetApp.getActive());
  const { year, month } = today_(ctx);
  const n = postRecurringForMonth_(ctx, year, month);
  ctx.ss.toast(ctx.ui.toast.posted(n), ctx.ui.toast.title);
}

function installMonthlyTrigger() {
  const ctx = context_(SpreadsheetApp.getActive());
  ScriptApp.getProjectTriggers()
    .filter((t) => t.getHandlerFunction() === 'postRecurringThisMonth')
    .forEach((t) => ScriptApp.deleteTrigger(t));
  // 6am on the 1st in the spreadsheet's time zone. Reinstall after changing it.
  ScriptApp.newTrigger('postRecurringThisMonth')
    .timeBased().onMonthDay(1).atHour(6).inTimezone(ctx.tz).create();
  ctx.ss.toast(ctx.ui.toast.trigger, ctx.ui.toast.title);
}

/**
 * Appends one Transactions row per recurring cost due in `year`-`month`
 * (month 1-12). Safe to run repeatedly: an item already posted for that
 * month (same Recurring ID) is skipped.
 *
 * opts.confirmAll   tick Confirmed on variable items too (sample data)
 * opts.amountFactor scale variable amounts (sample data)
 * opts.memoSuffix   appended to the memo (sample data)
 */
function postRecurringForMonth_(ctx, year, month, opts) {
  opts = opts || {};
  return withScriptLock_(() => {
    const key = monthKeyOf_(year, month);
    const items = readRecurring_(ctx);
    const tx = ctx.sheet('transactions');

    const posted = new Set();
    const last = tx.getLastRow();
    if (last > 1) {
      tx.getRange(2, 1, last - 1, TX.RECURRING_ID).getValues().forEach((row) => {
        const id = row[TX.RECURRING_ID - 1];
        const date = row[TX.DATE - 1];
        if (id && date instanceof Date) posted.add(`${id}|${monthKey_(date, ctx.tz)}`);
      });
    }

    const entries = items
      .filter((r) => isDue_(r, year, month) && !posted.has(`${r.id}|${key}`))
      .map((r) => {
        const variable = r.amountType === 'variable';
        const factor = variable && opts.amountFactor ? opts.amountFactor : 1;
        return {
          date: dateAt_(ctx, year, month, chargeDay_(year, month, r.day)),
          amount: r.amount * factor,
          category: r.category,
          subcategory: r.subcategory,
          account: r.account,
          paidBy: r.paidBy,
          memo: r.name + (opts.memoSuffix || ''),
          source: 'recurring',
          recurringId: r.id,
          confirmed: !variable || !!opts.confirmAll,
        };
      });
    return appendTransactions_(ctx, entries);
  });
}

/**
 * Reads Recurring rows, assigning IDs to named rows that have none.
 * Frequency and amount type come back as codes ('monthly', 'fixed', ...).
 */
function readRecurring_(ctx) {
  const { m } = ctx;
  const sh = ctx.sheet('recurring');
  const last = sh.getLastRow();
  if (last < 2) return [];
  const values = sh.getRange(2, 1, last - 1, RC_COLS).getValues();

  let maxId = 0;
  values.forEach((v) => {
    const id = Number(v[RC.ID - 1]);
    if (Number.isInteger(id)) maxId = Math.max(maxId, id);
  });
  let numbered = false;
  values.forEach((v) => {
    if (v[RC.NAME - 1] && !v[RC.ID - 1]) {
      maxId += 1;
      v[RC.ID - 1] = maxId;
      numbered = true;
    }
  });
  if (numbered) sh.getRange(2, RC.ID, values.length, 1).setValues(values.map((v) => [v[RC.ID - 1]]));

  return values
    .filter((v) => v[RC.NAME - 1])
    .map((v) => ({
      id: v[RC.ID - 1],
      name: v[RC.NAME - 1],
      amount: Number(v[RC.AMOUNT - 1]) || 0,
      category: v[RC.CATEGORY - 1],
      subcategory: v[RC.SUBCATEGORY - 1],
      account: v[RC.ACCOUNT - 1],
      paidBy: v[RC.PAID_BY - 1],
      day: Number(v[RC.DAY - 1]) || 1,
      frequency: codeOf_(m.frequency, v[RC.FREQUENCY - 1]),
      month: Number(v[RC.MONTH - 1]),
      startKey: v[RC.START - 1] instanceof Date ? monthKey_(v[RC.START - 1], ctx.tz) : '',
      endKey: v[RC.END - 1] instanceof Date ? monthKey_(v[RC.END - 1], ctx.tz) : '',
      amountType: codeOf_(m.amountType, v[RC.AMOUNT_TYPE - 1]),
      active: v[RC.ACTIVE - 1] === true,
    }));
}

/**
 * Whether a recurring item is charged in `year`-`month` (month 1-12).
 * Frequency is a code; start and end are 'yyyy-MM' keys ('' = open-ended).
 * Comparing month keys keeps this independent of time zones.
 */
function isDue_(r, year, month) {
  if (!r.active) return false;
  const key = monthKeyOf_(year, month);
  if (r.startKey && r.startKey > key) return false;
  if (r.endKey && r.endKey < key) return false;
  if (r.frequency === 'monthly') return true;
  if (r.frequency === 'oddMonths') return month % 2 === 1;
  if (r.frequency === 'evenMonths') return month % 2 === 0;
  if (r.frequency === 'yearly') return r.month === month;
  return false;
}

/** The charge day, clamped to the month's last day (31 → 28 in February). */
function chargeDay_(year, month, day) {
  return Math.min(Math.max(day, 1), daysInMonth_(year, month));
}
