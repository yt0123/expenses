# My Expenses (Google Sheets)

An expense book on Google Sheets, for one person or several. An Apps Script
project builds the whole spreadsheet. It works with **any Google account**
(personal Gmail or any Workspace); nothing depends on a specific domain.

## Requirements

Node.js 26 (for clasp and `npm test`). The exact version is in
`.node-version`, which nodenv, fnm, mise and `actions/setup-node` read.
`engines` in `package.json` makes npm warn on other major versions.

clasp is pinned to an exact version with `package-lock.json`; use `npm ci`
for the same install everywhere.

## Set up with clasp

The Apps Script code lives in `gas/src/` (tests in `gas/test/`) and is pushed
with [clasp](https://github.com/google/clasp). Use whichever Google account should
own the book.

1. Turn on the Apps Script API for that account:
   <https://script.google.com/home/usersettings>.
2. Install and sign in:
   ```sh
   npm ci
   npm run login            # opens the browser; pick the owning account
   ```
3. Create a new spreadsheet with the script attached to it. This writes
   `.clasp.json`, which is git-ignored because it points at your own script:
   ```sh
   npm run create
   ```
   `create` may overwrite `gas/src/appsscript.json` with Google's default. If
   it does, restore it with `git checkout -- gas/src/appsscript.json`.
4. Push the code:
   ```sh
   npm run push
   ```
5. `npm run open:sheet`. Check *File → Settings → Time zone* (see
   [Time zone](#time-zone)), reload the spreadsheet, then *App → Set up /
   repair tabs*. Approve the permissions (Google shows "unverified app" for
   personal scripts: *Advanced → Go to …*).
6. *App → Install monthly auto-posting* to post fixed costs on the 1st
   of every month at 6am.

Already have the spreadsheet? Copy `.clasp.json.example` to `.clasp.json` and
fill in the script ID (*Apps Script → Project Settings*) instead of step 3.

After changing code: `npm run push`, then reload the sheet. If you changed a
summary tab (Dashboard, By category, Monthly, Budget, Income, Savings), run *App → Rebuild
summary tabs*.

### Without clasp

In *Extensions → Apps Script* of a blank spreadsheet, create one file per
file in `gas/src/` (script files for `.gs`, HTML files for
the ones in `gas/src/html/`; name files in subfolders with the folder, e.g. `adapters/Line`, `html/ImportDialog`) and paste
each in, then run `setup`.

`setup` adds three months of sample data, tagged `(sample)` / `(サンプル)`.
Remove it with *App → Delete sample transactions*.

## Language (English / 日本語)

Each book is in one language: tab names, headers, dropdown values and starter
data. `setup` picks it from the spreadsheet's locale (*File → Settings →
Locale*): Japanese for `ja`, English otherwise. To choose explicitly, run
`setupInJapanese` or `setupInEnglish` from the Apps Script editor on a new
book.

The **App** menu, pop-ups and errors follow each person's Google display
language instead, so people sharing a book each see their own. For display
languages other than English and Japanese, they use the book's language.

Switching an existing book to the other language is not supported, because the
data itself (dropdown values such as `毎月` / `Monthly`) is stored in the
book's language.

New books use **Noto Sans JP** (Japanese) or **Noto Sans** (English) as the
theme font for all cells and charts. Change it any time in *Format → Theme*;
setup only sets it when the book is created.

To add a language, add a block to `MESSAGES` (`gas/src/I18n.gs`) and to `SAMPLE`
(`gas/src/Sample.gs`) with the same keys, then run `npm test`. The LINE mini
app has its own texts in `line/miniapp/i18n.js`.

## Time zone

The book uses the **spreadsheet's** time zone (*File → Settings → Time
zone*). A new spreadsheet gets it from your Google account. "Today", posting
dates, and fixed costs' Start/End months are all worked out in it, and the
monthly auto-posting runs at 6am in it. If you change it later, run
*App → Install monthly auto-posting* again.

The script project's own time zone (`timeZone` in `gas/src/appsscript.json`) is
`UTC` and is not used for any dates.

## Currency (JPY / USD)

The currency defaults to the language: JPY (no decimals) for Japanese, USD
(2 decimals) for English. Change it on the **Settings** tab, then run
*App → Rebuild summary tabs*. Only the display format changes; amounts
are not converted. To add a currency, add it to `CURRENCIES` in
`gas/src/DataTabs.gs`; each language's default is in `LANGUAGE_DEFAULTS` in
`gas/src/I18n.gs`.

## Tabs

| Tab | What it is | Edit? |
|---|---|---|
| Dashboard | An income vs expenses chart for the 12 months up to the selected one (with the expenses and savings ratios) across the top; under it, the selected month's KPIs next to the previous month and the change, then the year's KPIs; beside them, a fixed vs variable chart for the same 12 months and, under it, the month's spending pace against the budget | Month cell only |
| By category | A pie of the selected month's spending by category, and under it each category vs budget with its subcategories grouped under it (fold with ＋/−); rebuild after adding categories or subcategories | Month cell only |
| Monthly | One year by month: income, expenses, savings and their shares of income; under them, month × category, then month × subcategory for the category picked in the dropdown, each with a stacked chart above it | Year and category cells only |
| Budget | Spending by category vs budget, fixed costs included; fixed costs (expected vs posted), on the right | Month cell only |
| Income | Income by subcategory (expected vs received); fixed income such as salary (expected vs received), on the right | Month cell only |
| Savings | Savings by subcategory (target vs saved); recurring savings transfers (expected vs posted), on the right | Month cell only |
| Transactions | One row per expense; the single source of truth | Yes |
| Recurring | Templates for recurring items: fixed costs, savings transfers, salary | Yes |
| Categories | Categories, subcategories and type (Expense / Savings / Income) | Yes |
| Budget plan | The monthly amount per category or subcategory: budget (fixed costs included), savings target or expected income; on the right, the month's totals and income − savings − budget | Yes |
| Accounts | Payment methods | Yes |
| Settings | Members ("Paid / received by"), currency, entry form link | Yes |
| LINE settings | Members' LINE IDs; added by *App → Set up LINE mini app…* | Yes |

## Fixed costs

- Add a row to **Recurring**. Leave the ID blank; one is assigned on posting.
- Each month, one Transactions row per due item is added with
  `Source = Recurring`. Posting twice in a month never duplicates.
- **Variable** items (electricity, gas) are posted as estimates with
  *Confirmed* unticked. Overwrite the amount and tick it when the bill comes.
- **Odd months** / **Even months** items (e.g. water, billed every two
  months) are posted only in January, March, … or February, April, ….
- **Yearly** items are posted in their month (`Month (yearly)`). To save up
  for one, add a Savings subcategory (e.g. *Yearly costs*) and a monthly
  Recurring transfer to it.
- Stop one by unticking *Active* or setting an End date. Past rows stay.
- Card payments are recorded on the **charge date**, not the bank debit date.

## Savings

Savings are a category, recorded like any other row: a transfer to a savings
account or an investment is one Transactions row in a **Savings** category
(starter data: *Savings account* and *Investments* / *預金* and *NISA*).
Automatic transfers go in **Recurring** and are posted monthly.

- A category's **Type** on the Categories tab decides it: `Savings` / `貯蓄`,
  or `Expense` / `支出` (blank counts as Expense). Use one type per category.
- Savings are **not spending**: Total spent, Fixed, Variable, the budget and
  the category chart leave them out.
- They are shown separately: *Saved* on the Dashboard, a *Savings* column on
  Monthly, and the **Savings** tab: target vs saved per subcategory (the
  amount on Budget plan is the monthly target), and whether this month's
  recurring transfers were posted.

## Income

Income works the same way: a category of type `Income` / `収入` (starter data:
*Salary*, *Bonus*, *Other income* / *給与*, *賞与*, *その他収入*). Enter amounts
as positive numbers. A regular salary goes in **Recurring**; the starter one is
*Variable*, so it is posted as an estimate and you confirm the actual amount.

- Income is not spending, and its amount on Budget plan is the expected
  monthly income, not a budget.
- Dashboard: *Income*, *Savings rate* (saved ÷ income), *Fixed-cost ratio* (fixed ÷ income) and *Left over*
  (income − spent − saved), plus an *Income vs. expenses* chart by month
  whose lines show expenses and savings as a share of income (right axis).
  The same figures for the selected month's whole year are under the monthly ones. Monthly: *Income*, *Left over*,
  *Expenses %* and *Savings %* columns.
- The **Income** tab: expected vs received per subcategory, and whether this
  month's fixed income (e.g. salary) was posted and confirmed.

## Importing card and bank statements (CSV / TSV)

**App → Import CSV / TSV…** (on a computer; the Sheets mobile app does not show
the dialog):

1. Pick the CSV or TSV file (tab-separated files are recognised by
   themselves). It must be **UTF-8**; for a Shift_JIS export (common
   for Japanese cards and banks), open it and save it as *CSV UTF-8* first.
2. Pick the **Account** every row is recorded under (e.g. the card), and
   optionally **Paid by**.
3. Check the **columns**: Date, Amount, Shop / Memo, and for bank statements
   with separate withdrawal and deposit columns, *Amount, 2nd column*. They
   are guessed from the header row, and remembered per account after the
   first import.
4. Check the preview and the counts, then **Import**. Rows get
   Source = Import.

Rows are skipped when:

- they have no date or amount (header and total lines);
- Transactions already has a row of that account with the same **date and
  amount**: imported before, or entered by hand or with the Form. Importing the
  same file twice adds nothing;
- a **recurring** row of that account with the same **month and amount** was
  posted (e.g. a subscription charged to the card).

Each existing row matches only once, so two identical purchases on one day
are both kept. A *Variable* recurring item (electricity) usually differs from
its estimate, so it is imported as well: delete one of the two.

Imported rows have a blank category to fill in on Transactions. Delete lines
you do not want from the file before importing, e.g. card payments in a bank
statement, since each purchase is already in the card statement.

## Importing receipts

**App → Import receipts…** reads photos or PDFs of receipts with Google's
Gemini API and adds one row per receipt (date, total, shop as the memo).

1. The first time, it asks for a **Gemini API key**: create one in
   [Google AI Studio](https://aistudio.google.com/apikey) (the free tier is
   enough). It is kept in the script property `geminiApiKey`; to change it,
   edit it in *Extensions → Apps Script → Project Settings → Script
   Properties*.
2. Pick the **Account** and optionally **Paid by**, then one or more
   receipts. Photos are shrunk before they are sent; PDFs and HEIC photos
   (iPhone) are sent as they are, up to 10 MB each.
3. Check each row: the date, amount and shop can be edited, and pick a
   category.
   A row is marked when Transactions already has the same date and amount for
   that account. Untick what you do not want, then **Import**. Rows get
   Source = Receipt.

The files are sent to the Gemini API to be read and are not saved anywhere.
The LINE mini app's Receipt tab reads one receipt at a time with the same key
(see [line/README.md](line/README.md)).
On the free tier, Google may use what is sent to improve its products. The
model is `gemini-flash-lite-latest`, which is quick; if it misreads your
receipts, set the script property `geminiModel` to `gemini-flash-latest`.

## Adding transactions with a Google Form

**App → Set up / update entry form** creates a Google Form in your Drive (the
first time) and shows its link, which is also kept on the Settings tab (E2).
Open the link on your phone and add it to your home screen. Each answer is
added to Transactions right away, with Source = Form.

- **Questions:** Amount (required), Category (required), Memo, Account, Paid
  by, Date (blank = the day it was sent). Category is one list of
  "Category / Subcategory" choices.
- **Keep the choices current:** the dropdowns are copied from Categories,
  Accounts and Settings → Members. Run the menu item again after editing them.
  If an old choice comes in anyway, the row is still added with that text as
  the category; fix it on Transactions.
- **Who can answer:** anyone who has the link, without signing in. Share it
  only with the people who use the book. If you ever need to, delete the Form in Drive and
  run the menu item again to get a new link.
- **Who runs it:** the answers are added by a trigger owned by the person
  who ran the menu item, the same as the monthly trigger. Running it again
  replaces that trigger.
- **The Form keeps every answer** (Responses tab in the Form), so a row
  deleted by mistake can be found again there.
- If adding an answer fails (for example an amount that is not a number),
  Google emails the trigger's owner; the answer stays in the Form.

## Sharing with others (different Google accounts)

- **Share one book:** *Share* the spreadsheet with each member's Google
  account as Editor. Everyone uses the same sheet. The monthly trigger runs as
  the person who installed it, so only that person should install it. Members
  who use the App menu approve the script once.
- **Give someone their own copy:** share a link ending in `/copy` instead of
  `/edit`. Each copy includes the script; the new owner runs `setup` (it keeps
  existing data) and installs their own trigger.

## Rebuilding

*App → Rebuild summary tabs* recreates Dashboard, By category, Monthly,
Budget, Income and Savings from scratch. Running `setup` again is safe too:
data tabs are only created when missing, never overwritten.

## Third-party apps

Add transactions from apps outside Google. Each one talks to the script's web
API (`gas/src/Api.gs`); its platform-specific code is in `gas/src/adapters/`.

| App | How you use it | Set up |
|---|---|---|
| LINE | A mini app (form) inside LINE | [line/README.md](line/README.md) |
