/**
 * A Google Form for adding transactions from a phone, without opening the
 * sheet. App → Set up / update entry form creates it (once) and refreshes its
 * dropdowns from Categories, Accounts and Settings; run it again after
 * editing those tabs. Each answer is added to Transactions as it arrives,
 * through appendTransactions_. The Form keeps its own copy of every answer.
 *
 * The Form is written in the book's language. Its ID, its question IDs and
 * the spreadsheet's ID are kept in the script properties under FORM_PROPERTY;
 * a copy of the spreadsheet gets a Form of its own.
 */

const FORM_PROPERTY = 'entryForm';
// Questions, top to bottom: what you type most often comes first.
const FORM_ITEMS = ['amount', 'category', 'memo', 'account', 'paidBy', 'date'];
const FORM_URL_CELL = 'E2'; // on the Settings tab, under its label in E1

function setupForm() {
  const ctx = context_(SpreadsheetApp.getActive());
  const { m } = ctx;
  const form = openOrCreateForm_(ctx);
  const items = formItems_(form);

  items.amount.asTextItem().setTitle(m.form.amount).setRequired(true)
    .setValidation(FormApp.createTextValidation().requireNumberGreaterThan(0).build());
  setChoices_(items.category.asListItem().setTitle(m.form.category).setRequired(true),
    categoryChoices_(readRows_(ctx.sheet('categories'), 2)).map((c) => c.label));
  items.memo.asTextItem().setTitle(m.form.memo);
  setChoices_(items.account.asListItem().setTitle(m.form.account),
    readRows_(ctx.sheet('accounts'), 1).map(([account]) => account));
  setChoices_(items.paidBy.asListItem().setTitle(m.form.paidBy),
    readRows_(ctx.sheet('settings'), 1).map(([member]) => member));
  items.date.asDateItem().setTitle(m.form.date).setHelpText(m.form.dateHelp);

  installFormTrigger_(form);

  const settings = ctx.sheet('settings');
  styleHeader_(settings.getRange('E1').setValue(m.settings.form));
  settings.getRange(FORM_URL_CELL).setValue(form.getPublishedUrl());
  settings.setColumnWidth(5, 320);

  SpreadsheetApp.getUi().alert(ctx.ui.toast.title, ctx.ui.toast.formReady(form.getPublishedUrl()),
    SpreadsheetApp.getUi().ButtonSet.OK);
}

/** This book's Form, or a new one if there is none (or it was deleted). */
function openOrCreateForm_(ctx) {
  const saved = savedForm_();
  if (saved && saved.spreadsheetId === ctx.ss.getId()) {
    try {
      return FormApp.openById(saved.id);
    } catch (e) {
      // Deleted or no longer accessible: make a new one.
    }
  }
  const { m } = ctx;
  const form = FormApp.create(m.form.title)
    .setDescription(m.form.description)
    .setConfirmationMessage(m.form.thanks)
    .setShowLinkToRespondAgain(true)
    .setAllowResponseEdits(false);
  // Forms made by a script may start unpublished (not accepting answers).
  if (typeof form.setPublished === 'function') form.setPublished(true);
  saveForm_({ spreadsheetId: ctx.ss.getId(), id: form.getId(), items: {} });
  return form;
}

function savedForm_() {
  const json = PropertiesService.getScriptProperties().getProperty(FORM_PROPERTY);
  return json ? JSON.parse(json) : null;
}

function saveForm_(saved) {
  PropertiesService.getScriptProperties().setProperty(FORM_PROPERTY, JSON.stringify(saved));
}

/** The Form's questions by key, adding any that are missing (e.g. deleted by hand). */
function formItems_(form) {
  const saved = savedForm_();
  const items = {};
  FORM_ITEMS.forEach((key) => {
    const id = saved.items[key];
    let item = id && form.getItemById(id);
    if (!item) {
      item = key === 'date' ? form.addDateItem()
        : ['category', 'account', 'paidBy'].includes(key) ? form.addListItem()
        : form.addTextItem();
      saved.items[key] = item.getId();
    }
    items[key] = item;
  });
  saveForm_(saved);
  return items;
}

/** A dropdown needs at least one choice; an empty list leaves the old choices. */
function setChoices_(listItem, values) {
  const unique = [...new Set(values.filter((v) => v !== ''))];
  if (unique.length) listItem.setChoiceValues(unique);
}

function installFormTrigger_(form) {
  ScriptApp.getProjectTriggers()
    .filter((t) => t.getHandlerFunction() === 'onEntryFormSubmit')
    .forEach((t) => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('onEntryFormSubmit').forForm(form).onFormSubmit().create();
}

/** Trigger handler: adds one Form answer to Transactions. */
function onEntryFormSubmit(e) {
  const saved = savedForm_();
  const ctx = context_(SpreadsheetApp.getActive() || SpreadsheetApp.openById(saved.spreadsheetId));
  const keyOf = {};
  Object.keys(saved.items).forEach((key) => { keyOf[saved.items[key]] = key; });

  const answers = {};
  e.response.getItemResponses().forEach((r) => {
    const key = keyOf[r.getItem().getId()];
    if (key) answers[key] = String(r.getResponse());
  });
  const submitted = Utilities.formatDate(e.response.getTimestamp(), ctx.tz, 'yyyy-M-d').split('-').map(Number);
  const entry = entryFromForm_(
    answers,
    categoryChoices_(readRows_(ctx.sheet('categories'), 2)),
    { year: submitted[0], month: submitted[1], day: submitted[2] },
    (year, month, day) => dateAt_(ctx, year, month, day));

  withScriptLock_(() => appendTransactions_(ctx, [entry]));
}

/**
 * The category dropdown's choices from Categories rows [category, subcategory]:
 * "Food / Groceries", or just "Food" for a row without a subcategory.
 */
function categoryChoices_(rows) {
  const byLabel = new Map();
  rows.filter(([category]) => category !== '').forEach(([category, subcategory]) => {
    const label = subcategory === '' ? String(category) : `${category} / ${subcategory}`;
    if (!byLabel.has(label)) byLabel.set(label, { label, category, subcategory });
  });
  return [...byLabel.values()];
}

/**
 * A Transactions entry from Form answers (all text, keyed as FORM_ITEMS).
 * A blank date means `submitted` ({year, month, day}); `toDate(y, m, d)` makes
 * the Date. A category choice that no longer exists is kept as the category,
 * so nothing typed is lost; fix it on Transactions.
 */
function entryFromForm_(answers, choices, submitted, toDate) {
  const amount = parseAmount_(answers.amount);
  if (!isFinite(amount)) throw new Error(`Form amount is not a number: ${answers.amount}`);

  let { year, month, day } = submitted;
  if (answers.date) [year, month, day] = answers.date.split('-').map(Number);

  const choice = choices.find((c) => c.label === answers.category);
  return {
    date: toDate(year, month, day),
    amount,
    category: choice ? choice.category : (answers.category || ''),
    subcategory: choice ? choice.subcategory : '',
    account: answers.account || '',
    paidBy: answers.paidBy || '',
    memo: answers.memo || '',
    source: 'form',
  };
}

/** A typed amount as a number: "1,200", "¥1200" and "$12.50" all work. NaN otherwise. */
function parseAmount_(text) {
  const cleaned = String(text === undefined || text === null ? '' : text).replace(/[^0-9.\-]/g, '');
  return cleaned === '' ? NaN : Number(cleaned);
}

/** Rows 2.. of the first `width` columns of a tab, with blank rows left out. */
function readRows_(sh, width) {
  const last = sh.getLastRow();
  if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, width).getValues().filter((row) => row[0] !== '');
}
