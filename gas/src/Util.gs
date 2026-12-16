/**
 * Small helpers shared by the other files: dates, money, labels, columns and
 * sheet formatting.
 */

/**
 * Runs `fn` while holding the script lock, so two runs (a Form answer and
 * the monthly posting, say) never append to Transactions at the same time.
 * Not re-entrant: do not call it from inside `fn`.
 */
function withScriptLock_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    return fn();
  } finally {
    lock.releaseLock();
  }
}

/** The key of `labels` whose value is `label`, e.g. ('毎月' → 'monthly'). */
function codeOf_(labels, label) {
  return Object.keys(labels).find((code) => labels[code] === label) || null;
}

/** `year`-`month` moved by `delta` months, e.g. (2027, 1, -1) → 2026-12. */
function addMonths_(year, month, delta) {
  const d = new Date(Date.UTC(year, month - 1 + delta, 1));
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1 };
}

function monthKeyOf_(year, month) {
  return `${year}-${String(month).padStart(2, '0')}`;
}

/** Today's year, month (1-12) and day in the spreadsheet's time zone. */
function today_(ctx) {
  return ymdOf_(new Date(), ctx.tz);
}

/** The year, month (1-12) and day of `date` in time zone `tz`. */
function ymdOf_(date, tz) {
  const [year, month, day] = Utilities.formatDate(date, tz, 'yyyy-M-d').split('-').map(Number);
  return { year, month, day };
}

/** The number of days in `month` (1-12) of `year`. */
function daysInMonth_(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** Noon on that day in the spreadsheet's time zone, so the date never shifts. */
function dateAt_(ctx, year, month, day) {
  return Utilities.parseDate(`${year}-${month}-${day} 12:00`, ctx.tz, 'yyyy-M-d HH:mm');
}

/** Rounds to the currency's smallest unit (yen, cents). */
function roundMoney_(value, currency) {
  const scale = Math.pow(10, currency.decimals);
  return Math.round(value * scale) / scale;
}

function monthKey_(date, tz) {
  return Utilities.formatDate(date, tz, 'yyyy-MM');
}

function styleHeader_(range) {
  range.setFontWeight('bold').setBackground('#eef1f5').setVerticalAlignment('middle');
}

/**
 * Widens columns 1, 2, … so their `headers` are not cut off (headerWidth_).
 * Worked out from the text: Sheets' autoResizeColumns goes by the data
 * below the frozen header, and a new tab has none.
 */
function fitColumns_(sh, headers) {
  headers.forEach((header, i) => sh.setColumnWidth(i + 1, headerWidth_(header)));
}

function setRule_(sh, a1, rule) {
  sh.getRange(a1).setDataValidation(rule);
}

function listFromRange_(range, allowInvalid) {
  return SpreadsheetApp.newDataValidation()
    .requireValueInRange(range, true)
    .setAllowInvalid(!!allowInvalid)
    .build();
}

function listOf_(values) {
  return SpreadsheetApp.newDataValidation()
    .requireValueInList(values, true)
    .setAllowInvalid(false)
    .build();
}

/** Adds columns so the sheet has at least `n` (new sheets have 26). */
function ensureColumns_(sh, n) {
  if (sh.getMaxColumns() < n) sh.insertColumnsAfter(sh.getMaxColumns(), n - sh.getMaxColumns());
}

/** Column letters to number, e.g. 'AH' → 34. */
function colNumber_(letters) {
  return letters.split('').reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0);
}

/** Column `letter` of a table moved to start at `firstCol`, e.g. ('AH', 'C') → 'AJ'. */
function shiftCol_(firstCol, letter) {
  return colLetter_(colNumber_(firstCol) + colNumber_(letter) - 1);
}

function colLetter_(n) {
  let s = '';
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

/**
 * A typed or exported amount as a number, NaN if there is none: "1,200",
 * "¥1,200", "1,200円", "$12.50", "-500" and "△500" (a Japanese minus) all work.
 */
function parseAmount_(text) {
  const s = String(text === undefined || text === null ? '' : text).normalize('NFKC').trim();
  const digits = s.replace(/[−–]/g, '-').replace(/[^0-9.\-]/g, '');
  if (!/[0-9]/.test(digits)) return NaN;
  const value = Number(digits);
  return /^[△▲]/.test(s) ? -Math.abs(value) : value;
}

/** Rows 2.. of the first `width` columns of a tab, with blank rows left out. */
function readRows_(sh, width) {
  const last = sh.getLastRow();
  if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, width).getValues().filter((row) => row[0] !== '');
}

// ---------------------------------------------------------------- pure parts (tested)

/** Sheets' default column width: fitted columns are never made narrower than this. */
const MIN_COLUMN_WIDTH = 100;
/** Width in pixels of one character of a bold 10pt header: full-width (CJK) or not. */
const WIDE_CHAR_WIDTH = 14;
const NARROW_CHAR_WIDTH = 8;
/** Room on both sides of the header text, together. */
const COLUMN_MARGIN = 16;
const WIDE_CHAR = /[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe4f\uff00-\uff60\uffe0-\uffe6]/;

/** The width that fits `text` as a header, with room, never narrower than the default. */
function headerWidth_(text) {
  const textWidth = [...String(text)]
    .reduce((sum, ch) => sum + (WIDE_CHAR.test(ch) ? WIDE_CHAR_WIDTH : NARROW_CHAR_WIDTH), 0);
  return Math.max(MIN_COLUMN_WIDTH, textWidth + COLUMN_MARGIN);
}
