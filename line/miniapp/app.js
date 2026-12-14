// LINE mini app: a form that adds a transaction to the book through the
// Apps Script API (gas/src/Api.gs). Every request carries LINE's ID token,
// which the API verifies with LINE before it reads or writes anything.
// All wording comes from the API (MESSAGES.*.line in gas/src/I18n.gs).
//
// Apps Script takes a few seconds to start, so the page shows the form at once
// from the last `init` answer saved on the phone (see CACHE), and refreshes it
// when the new answer arrives. Adding waits until LINE login and `init` are done.

/* global liff, CONFIG */

// Wake Apps Script while LIFF starts: the API turns an empty request away at
// once, without opening the book, and the real requests find it awake.
fetch(CONFIG.apiUrl, { method: 'POST', body: '{}' }).catch(() => {});

/**
 * The last `init` answer, kept in localStorage. Bump `version` whenever the
 * page reads something new from it (or the answer changes shape), so old
 * copies are ignored; copies older than `maxAge`, or saved for another LIFF
 * ID, are ignored too.
 */
const CACHE = { key: 'myExpenses.init', version: 1, maxAge: 30 * 24 * 60 * 60 * 1000 };

const $ = (id) => document.getElementById(id);
const state = { text: null, lang: 'ja', currency: 'JPY', init: null, ready: false, error: '' };

/** POSTs to the API. A string body is sent as text/plain, so no CORS preflight is needed. */
async function call(body) {
  const response = await fetch(CONFIG.apiUrl, {
    method: 'POST',
    body: JSON.stringify(Object.assign({ client: 'line', idToken: liff.getIDToken() }, body)),
  });
  return response.json();
}

function loadCache() {
  try {
    const saved = JSON.parse(localStorage.getItem(CACHE.key));
    const fresh = saved && Date.now() - saved.savedAt < CACHE.maxAge;
    return fresh && saved.version === CACHE.version && saved.liffId === CONFIG.liffId ? saved.init : null;
  } catch (err) {
    return null; // storage off or the copy is unreadable: start without it
  }
}

function saveCache(init) {
  try {
    localStorage.setItem(CACHE.key, JSON.stringify({
      version: CACHE.version, savedAt: Date.now(), liffId: CONFIG.liffId, init,
    }));
  } catch (err) {
    // storage off or full: the page still works, just without the head start
  }
}

function clearCache() {
  try { localStorage.removeItem(CACHE.key); } catch (err) { /* nothing to clear */ }
}

/** Today on the phone, as 'yyyy-mm-dd'. */
function localToday() {
  const d = new Date();
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
}

function money(amount) {
  const locale = state.lang === 'ja' ? 'ja-JP' : 'en-US';
  return new Intl.NumberFormat(locale, { style: 'currency', currency: state.currency }).format(amount);
}

/** Replaces a select's options, keeping the current choice if it is still there. */
function fill(select, options) {
  const current = select.value;
  select.replaceChildren(...options.map(([value, label]) => {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = label;
    return option;
  }));
  if (options.some(([value]) => value === current)) select.value = current;
}

function applyText(text) {
  state.text = text;
  document.querySelectorAll('[data-text]').forEach((el) => { el.textContent = text[el.dataset.text]; });
  document.title = text.title;
}

function status(message, isError) {
  $('status').textContent = message || '';
  $('status').classList.toggle('error', !!isError);
}

/**
 * Shows an API error; a non-member also sees their own LINE ID to send to the
 * owner. Without an API answer (e.g. LIFF failed to start), `err` says why.
 */
function failed(result, err) {
  const errors = (state.text && state.text.errors) || {};
  const code = result && result.error;
  const known = errors[code];
  const detail = err ? [err.code, err.message].filter(Boolean).join(': ') : !known && code;
  state.error = (known || errors.server || 'Error') + (detail ? ` (${detail})` : '');
  status(state.error, true);
  if (result && result.error === 'notMember') {
    $('userId').textContent = result.userId;
    $('userId').hidden = false;
  }
}

/** This month's totals, or hidden if there are none for the current month. */
function showMonth(month) {
  $('month').hidden = !month;
  if (!month) return;
  $('income').textContent = money(month.income);
  $('spent').textContent = money(month.expense);
  $('saved').textContent = money(month.savings);
}

/** Fills the form from an `init` answer, keeping what the person already entered. */
function showForm(init) {
  const first = $('form').hidden;
  applyText(init.text);
  state.lang = init.lang;
  state.currency = init.currency;
  document.documentElement.lang = init.lang;
  fill($('category'), init.categories.map((c) => [c, c]));
  fill($('account'), [['', state.text.none]].concat(init.accounts.map((a) => [a, a])));
  if (!$('date').dataset.edited) $('date').value = init.today;
  showMonth(init.month);
  $('form').hidden = false;
  if (first) $('amount').focus();
}

async function start() {
  const cached = loadCache();
  if (cached) {
    // The saved totals belong to the month they were saved in.
    const today = localToday();
    const month = cached.month && cached.month.key === today.slice(0, 7) ? cached.month : null;
    showForm(Object.assign({}, cached, { today, month }));
  }

  await liff.init({ liffId: CONFIG.liffId });
  if (!liff.isLoggedIn()) {
    liff.login(); // comes back to this page signed in
    return;
  }
  const result = await call({ action: 'init' });
  if (!result.ok) {
    clearCache();
    $('form').hidden = true;
    if (result.text) applyText(result.text);
    return failed(result);
  }
  state.init = result;
  state.ready = true;
  saveCache(result);
  showForm(result);
}

const started = start().catch((err) => {
  console.error(err);
  failed(null, err);
});

$('date').addEventListener('input', () => { $('date').dataset.edited = '1'; });

$('form').addEventListener('submit', async (event) => {
  event.preventDefault();
  $('submit').disabled = true;
  status(state.text.adding);
  try {
    await started; // a form shown from the saved copy waits for LINE login and `init`
    if (!state.ready) return status(state.error || 'Error', true);
    const result = await call({
      action: 'add',
      entry: {
        amount: $('amount').value,
        category: $('category').value,
        account: $('account').value,
        date: $('date').value,
        memo: $('memo').value,
      },
    });
    if (!result.ok) return failed(result);
    status(state.text.added);
    showMonth(result.month);
    state.init.month = result.month;
    saveCache(state.init);
    $('amount').value = '';
    $('memo').value = '';
    $('amount').focus();
  } catch (err) {
    failed(null, err);
  } finally {
    $('submit').disabled = false;
  }
});
