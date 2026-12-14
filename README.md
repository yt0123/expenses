# My Expenses (Google Sheets)

A household expense book on Google Sheets. An Apps Script project builds the
whole spreadsheet. It works with **any Google account** (personal Gmail or any
Workspace); nothing depends on a specific domain.

## Requirements

Node.js 26 (for clasp and `npm test`). The exact version is in
`.node-version`, which nodenv, fnm, mise and `actions/setup-node` read.
`engines` in `package.json` makes npm warn on other major versions.

clasp is pinned to an exact version with `package-lock.json`; use `npm ci`
for the same install everywhere.

## Set up with clasp

The code lives in `src/` and is pushed with
[clasp](https://github.com/google/clasp). Use whichever Google account should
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
   `create` may overwrite `src/appsscript.json` with Google's default. If it
   does, restore it with `git checkout -- src/appsscript.json`.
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

After changing code: `npm run push`, then reload the sheet. If you changed
Monthly, Budget or Dashboard, run *App → Rebuild summary tabs*.

### Without clasp

In *Extensions → Apps Script* of a blank spreadsheet, create one script file
per file in `src/` (`Code`, `I18n`, `Sample`) and paste each in, then run
`setup`.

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

## Time zone

The book uses the **spreadsheet's** time zone (*File → Settings → Time
zone*). A new spreadsheet gets it from your Google account. "Today", posting
dates, and fixed costs' Start/End months are all worked out in it, and the
monthly auto-posting runs at 6am in it. If you change it later, run
*App → Install monthly auto-posting* again.

The script project's own time zone (`timeZone` in `src/appsscript.json`) is
`UTC` and is not used for any dates.

## Currency (JPY / USD)

The currency defaults to the language: JPY (no decimals) for Japanese, USD
(2 decimals) for English. Change it on the **Settings** tab, then run
*App → Rebuild summary tabs*. Only the display format changes; amounts
are not converted. To add a currency, add it to `CURRENCIES` in `src/DataTabs.gs`; each language's
default is in `LANGUAGE_DEFAULTS` in `src/I18n.gs`.

## Code layout

| File | Contents |
|---|---|
| `src/Menu.gs` | The App menu, setup and rebuilding the summary tabs |
| `src/DataTabs.gs` | Builds the tabs you type into (Settings, Accounts, Categories, Recurring, Transactions), their column layouts and the currencies |
| `src/Summaries.gs` | Builds the formula-only tabs (Monthly, Income, Savings, Budget, Dashboard) |
| `src/Recurring.gs` | Posts recurring items to Transactions, the monthly trigger |
| `src/Form.gs` | The entry Form: creating it, keeping its dropdowns current, adding each answer to Transactions |
| `src/Transactions.gs` | The one way rows are added to Transactions (`appendTransactions_`), used by recurring posting and the sample data |
| `src/Util.gs` | Date, money, label and column helpers |
| `src/I18n.gs` | Every user-facing string, plus each language's default currency and font (`LANGUAGE_DEFAULTS`) |
| `src/Sample.gs` | Starter rows (members, accounts, categories, recurring) and sample transactions, per language |
| `test/*.test.js` | `npm test`, one file per source file; `test/load-gas.js` loads `src/*.gs` into one scope |

All `.gs` files share one global scope. Keep top-level constants to plain
values (no calls, no references to another file), so the order Apps Script
loads the files in does not matter.

To add a language, add a block to `MESSAGES` and to `SAMPLE` with the same
keys, then run `npm test`.

## Tabs

| Tab | What it is | Edit? |
|---|---|---|
| Dashboard | KPIs for the selected month, then for its year; income/expenses/savings chart, fixed vs variable chart, expenses by category | Month cell only |
| Income | Income by subcategory (expected vs received); fixed income such as salary (expected vs received), on the right | Month cell only |
| Savings | Savings by subcategory (target vs saved); recurring savings transfers (expected vs posted), on the right | Month cell only |
| Budget | Fixed costs (expected vs posted), on the left; variable costs (budget vs actual) | Month cell only |
| Monthly | Month × category totals for one year | Year cell only |
| Transactions | One row per expense; the single source of truth | Yes |
| Recurring | Templates for recurring items: fixed costs, savings transfers, salary | Yes |
| Categories | Categories, subcategories, type (Expense / Savings / Income), monthly budget, savings target or expected income | Yes |
| Accounts | Payment methods | Yes |
| Settings | Household members ("Paid by") and currency | Yes |

## Fixed costs

- Add a row to **Recurring**. Leave the ID blank; one is assigned on posting.
- Each month, one Transactions row per due item is added with
  `Source = Recurring`. Posting twice in a month never duplicates.
- **Variable** items (electricity, gas) are posted as estimates with
  *Confirmed* unticked. Overwrite the amount and tick it when the bill comes.
- **Yearly** items are posted in their month (`Month (yearly)`), and Budget
  shows the monthly amount to set aside.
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
  budget column on Categories is the monthly target), and whether this
  month's recurring transfers were posted.

## Income

Income works the same way: a category of type `Income` / `収入` (starter data:
*Salary*, *Bonus*, *Other income* / *給与*, *賞与*, *その他収入*). Enter amounts
as positive numbers. A regular salary goes in **Recurring**; the starter one is
*Variable*, so it is posted as an estimate and you confirm the actual amount.

- Income is not spending, and its Categories amount is the expected monthly
  income, not a budget.
- Dashboard: *Income*, *Savings rate* (saved ÷ income) and *Left over*
  (income − spent − saved), plus an *Income vs. expenses* chart by month.
  The same figures for the selected month's whole year are under the monthly ones. Monthly: *Income* and *Left over* columns.
- The **Income** tab: expected vs received per subcategory, and whether this
  month's fixed income (e.g. salary) was posted and confirmed.

## Adding transactions from a phone (Google Form)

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
  only with your household. If you ever need to, delete the Form in Drive and
  run the menu item again to get a new link.
- **Who runs it:** the answers are added by a trigger owned by the person
  who ran the menu item, the same as the monthly trigger. Running it again
  replaces that trigger.
- **The Form keeps every answer** (Responses tab in the Form), so a row
  deleted by mistake can be found again there.
- If adding an answer fails (for example an amount that is not a number),
  Google emails the trigger's owner; the answer stays in the Form.

## Sharing with your household (different Google accounts)

- **Share one book:** *Share* the spreadsheet with each member's Google
  account as Editor. Everyone uses the same sheet. The monthly trigger runs as
  the person who installed it, so only that person should install it. Members
  who use the App menu approve the script once.
- **Give someone their own copy:** share a link ending in `/copy` instead of
  `/edit`. Each copy includes the script; the new owner runs `setup` (it keeps
  existing data) and installs their own trigger.

## Rebuilding

*App → Rebuild summary tabs* recreates Dashboard, Budget and Monthly
from scratch. Running `setup` again is safe too: data tabs are only created
when missing, never overwritten.
