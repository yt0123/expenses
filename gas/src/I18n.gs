/**
 * All user-facing text, per language. Every language must have the same keys
 * (checked by `npm test`).
 *
 * The menu, pop-ups and errors follow each person's Google display language
 * (ctx.ui), so people sharing a book each see their own. Everything written
 * into the sheet follows the book's language (ctx.m).
 *
 * A book has one language, chosen at setup: tab names, headers, dropdown
 * values and starter data are all written in it. Formulas are built from
 * these strings, so switching an existing book to another language is not
 * supported.
 */

const MESSAGES = {
  en: {
    sheets: {
      dashboard: 'Dashboard',
      income: 'Income',
      savings: 'Savings',
      budget: 'Budget',
      monthly: 'Monthly',
      transactions: 'Transactions',
      recurring: 'Recurring',
      categories: 'Categories',
      accounts: 'Accounts',
      settings: 'Settings',
      lineSettings: 'LINE settings',
    },
    source: { manual: 'Manual', recurring: 'Recurring', import: 'Import', form: 'Form', line: 'LINE' },
    frequency: { monthly: 'Monthly', yearly: 'Yearly' },
    amountType: { fixed: 'Fixed', variable: 'Variable' },
    status: { notPosted: 'Not posted', unconfirmed: 'Unconfirmed', ok: 'OK' },
    picker: {
      thisMonth: 'This month',
      thisYear: 'This year',
      month: 'Month',
      year: 'Year',
      monthHint: '← pick a month',
      yearHint: '← pick a year',
    },
    categoryType: { expense: 'Expense', savings: 'Savings', income: 'Income' },
    menu: {
      title: 'App',
      post: 'Post recurring items for this month',
      trigger: 'Install monthly auto-posting (1st, 6am)',
      setup: 'Set up / repair tabs',
      rebuild: 'Rebuild summary tabs',
      importCsv: 'Import CSV / TSV…',
      line: 'Set up LINE mini app…',
      form: 'Set up / update entry form',
      deleteSamples: 'Delete sample transactions',
    },
    toast: {
      title: 'App',
      posted: (n) => `Posted ${n} recurring item(s).`,
      trigger: 'Recurring items will be posted on the 1st of every month.',
      deleted: (n) => `Deleted ${n} sample row(s).`,
      formReady: (url) =>
        `The entry form is ready, and its dropdowns match your tabs. Open it on your phone:\n\n${url}\n\n` +
        'The link is also on the Settings tab. Run this again after editing Categories, Accounts or Members.',
    },
    errors: {
      otherLanguage: (bookLanguage) =>
        `This book is set up in ${bookLanguage}. Switching languages is not supported.`,
    },
    import: {
      title: 'Import CSV / TSV',
      file: 'CSV or TSV file',
      account: 'Account (for every row)',
      paidBy: 'Paid by (for every row)',
      columns: 'Columns',
      date: 'Date',
      amount: 'Amount',
      amount2: 'Amount, 2nd column (deposits)',
      memo: 'Shop / Memo',
      none: '(none)',
      pickFile: 'Pick a card or bank statement (CSV or TSV, UTF-8) to start.',
      notUtf8: 'This file is not UTF-8. Save it as "CSV UTF-8" and pick it again.',
      working: 'Working…',
      previewTitle: 'First rows to add',
      previewHeaders: ['Date', 'Amount', 'Shop / Memo'],
      rawTitle: 'File contents (first rows)',
      importButton: 'Import',
      cancel: 'Cancel',
      summary: (c) =>
        `${c.add} to add · ${c.duplicates} already in Transactions · ` +
        `${c.recurring} match posted recurring items · ` +
        `${c.skipped} lines without a date or amount`,
      done: (n) => `Imported ${n} row(s).`,
    },
    lineSetup: {
      title: 'LINE mini app',
      channelPrompt:
        'Paste the Channel ID of your LINE MINI App channel (LINE Developers → the channel → ' +
        'Basic settings). Leave blank to keep the current one.',
      ready: (hasChannel) =>
        'Saved. Save the web app URL (Deploy → Manage deployments) as the repository variable ' +
        'LINE_API_URL (see the README), then add your LINE ID ' +
        'to the LINE settings tab, column B: the mini app shows it the first time you open it.' +
        (hasChannel ? '' : '\n\nNo channel ID is saved yet, so no one can sign in.'),
    },
    languageNames: { en: 'English', ja: 'Japanese' },
    settings: {
      members: 'Members',
      currency: 'Currency',
      currencyNote:
        'Changes how amounts are shown; amounts are not converted. ' +
        'After changing it, run App → Rebuild summary tabs.',
      form: 'Entry form',
      formNote: 'The link to the entry form. Run App → Set up / update entry form to create it.',
      notSet: 'Not set',
    },
    lineSettings: {
      headers: ['Member', 'LINE ID'],
      lineIdNote:
        "The member's LINE user ID (starts with U). Only members with an ID here can use the " +
        'LINE mini app, and their name becomes Paid by. The mini app shows your ID when you open it.',
    },
    line: {
      title: 'Add a transaction',
      amount: 'Amount',
      category: 'Category',
      account: 'Account',
      date: 'Date',
      memo: 'Memo',
      none: '(none)',
      add: 'Add',
      adding: 'Adding…',
      added: 'Added.',
      thisMonth: 'This month',
      income: 'Income',
      spent: 'Expenses',
      saved: 'Savings',
      errors: {
        auth: 'Could not confirm your LINE login. Close the mini app and open it again.',
        notMember: 'You are not a member of this book yet. Ask its owner to put this ID on the LINE settings tab, column B:',
        invalid: 'Check the amount and the category.',
        server: 'Something went wrong. Try again.',
      },
    },
    form: {
      title: 'My Expenses: add a transaction',
      description: 'Each answer is added to the Transactions tab.',
      amount: 'Amount',
      category: 'Category',
      memo: 'Memo',
      account: 'Account',
      paidBy: 'Paid by',
      date: 'Date',
      dateHelp: 'Leave blank for today.',
      thanks: 'Added. Thank you!',
    },
    accounts: { headers: ['Account', 'Type', 'Note'] },
    categories: {
      headers: ['Category', 'Subcategory', 'Monthly budget / target', 'Type'],
      list: 'Category list (auto)',
      budgetNote:
        'Expense rows: budget for spending you control (non-recurring). ' +
        'Fixed costs come from the Recurring tab, so leave them at 0. ' +
        'Savings rows: how much you aim to put aside each month. ' +
        'Income rows: the income you expect each month.',
      typeNote:
        'Savings: money put aside (deposits, investments). Income: money coming in ' +
        '(salary, bonus). Neither counts as spending; both are shown separately. ' +
        'Blank counts as Expense. Use one type per category.',
    },
    recurring: {
      headers: [
        'ID', 'Name', 'Amount', 'Category', 'Subcategory', 'Account', 'Paid by',
        'Day', 'Frequency', 'Month (yearly)', 'Start', 'End', 'Amount type', 'Active',
      ],
      notes: {
        id: 'Leave blank for new rows: an ID is assigned when costs are posted.',
        day: 'Day of the month it is charged. 31 means the last day of the month.',
        month: 'Only for Yearly: the month (1-12) it is charged.',
        amountType:
          'Variable: the amount changes every month (electricity, gas). ' +
          'It is posted as an estimate with Confirmed unticked until you enter the real bill.',
        active: 'Untick to stop posting. Rows already posted are kept.',
      },
    },
    transactions: {
      headers: [
        'Date', 'Amount', 'Category', 'Subcategory', 'Account', 'Paid by',
        'Shop / Memo', 'Source', 'Recurring ID', 'Confirmed',
      ],
      month: 'Month',
      kind: 'Type',
      notes: {
        source: 'Blank counts as Manual.',
        confirmed: 'Only for recurring rows. Unticked = estimate; tick it once the real amount is in.',
      },
    },
    monthly: {
      headers: ['Month', 'Income', 'Expenses', 'Fixed', 'Variable', 'Fixed %', 'Savings', 'Left over'],
      total: 'Total',
    },
    budget: {
      setAside: 'Monthly set-aside (yearly costs)',
      fixedTitle: 'Fixed costs',
      fixedHeaders: ['Name', 'Due day', 'Expected', 'Posted', 'Status'],
      nothingDue: 'Nothing due this month',
      variableTitle: 'Variable costs',
      variableHeaders: ['Category', 'Budget', 'Actual', 'Remaining', '% used'],
    },
    income: {
      byCategoryTitle: 'Income (by subcategory)',
      byCategoryHeaders: ['Category', 'Subcategory', 'Expected', 'Received', '% received'],
      recurringTitle: 'Fixed income',
      recurringHeaders: ['Name', 'Due day', 'Expected', 'Received', 'Status'],
      nothingDue: 'No fixed income this month',
    },
    savings: {
      byCategoryTitle: 'Savings (by subcategory)',
      byCategoryHeaders: ['Category', 'Subcategory', 'Target', 'Saved', '% of target'],
      recurringTitle: 'Recurring savings',
      recurringHeaders: ['Name', 'Due day', 'Expected', 'Posted', 'Status'],
      nothingDue: 'No recurring savings this month',
    },
    dashboard: {
      kpis: {
        income: 'Income',
        spent: 'Total spent',
        fixed: 'Fixed (recurring)',
        variable: 'Variable',
        fixedRatio: 'Fixed-cost ratio',
        budget: 'Budget (variable)',
        budgetRemaining: 'Budget remaining (variable)',
        saved: 'Saved',
        savingsRate: 'Savings rate',
        leftOver: 'Left over (income − spent − saved)',
        setAside: 'Monthly set-aside (yearly costs)',
        unconfirmed: 'Unconfirmed transactions (all months)',
      },
      categoryHeaders: ['Category', 'Spent'],
      categoryExpenseChartTitle: 'Expense breakdown by category (selected month)',
      incomeChartTitle: 'Income vs. expenses (income, expenses, savings)',
      fixedAndVariableChartTitle: 'Expense breakdown (fixed, variable)',
    },
  },

  ja: {
    sheets: {
      dashboard: 'ダッシュボード',
      income: '収入',
      savings: '貯蓄',
      budget: '予算',
      monthly: '月別',
      transactions: '取引明細',
      recurring: '定期',
      categories: 'カテゴリ',
      accounts: '支払方法',
      settings: '設定',
      lineSettings: 'LINE設定',
    },
    source: { manual: '手動入力', recurring: '定期', import: 'インポート', form: 'フォーム', line: 'LINE' },
    frequency: { monthly: '毎月', yearly: '毎年' },
    amountType: { fixed: '定額', variable: '変動' },
    status: { notPosted: '未計上', unconfirmed: '未確定', ok: '確定' },
    picker: {
      thisMonth: '今月',
      thisYear: '今年',
      month: '月',
      year: '年',
      monthHint: '← 月を選べます',
      yearHint: '← 年を選べます',
    },
    categoryType: { expense: '支出', savings: '貯蓄', income: '収入' },
    menu: {
      title: 'アプリ',
      post: '今月の定期項目を計上',
      trigger: '毎月の自動計上を設定（1日 6時）',
      setup: 'セットアップ／修復',
      rebuild: '集計タブを再作成',
      importCsv: 'CSV・TSVを取り込む…',
      line: 'LINEミニアプリを設定…',
      form: '入力フォームを作成／更新',
      deleteSamples: 'サンプル取引を削除',
    },
    toast: {
      title: 'アプリ',
      posted: (n) => `定期項目を${n}件計上しました。`,
      trigger: '毎月1日に定期項目を自動で計上します。',
      deleted: (n) => `サンプル取引を${n}件削除しました。`,
      formReady: (url) =>
        `入力フォームを更新しました。選択肢はタブの内容と同じです。スマートフォンで開いてください：\n\n${url}\n\n` +
        'リンクは設定タブにもあります。カテゴリ・支払方法・メンバーを編集したら、もう一度実行してください。',
    },
    errors: {
      otherLanguage: (bookLanguage) =>
        `この家計簿は${bookLanguage}で作成されています。言語の切り替えには対応していません。`,
    },
    import: {
      title: 'CSV・TSVインポート',
      file: 'CSV・TSVファイル',
      account: '支払方法（全行）',
      paidBy: '支払者（全行）',
      columns: '列の対応',
      date: '日付',
      amount: '金額',
      amount2: '金額の2列目（入金）',
      memo: '店名・メモ',
      none: '（なし）',
      pickFile: 'カードや銀行の明細（CSV・TSV、UTF-8）を選んでください。',
      notUtf8: 'このファイルはUTF-8ではありません。「CSV UTF-8」形式で保存し直してから選んでください。',
      working: '処理中…',
      previewTitle: '追加される行（先頭）',
      previewHeaders: ['日付', '金額', '店名・メモ'],
      rawTitle: 'ファイルの内容（先頭）',
      importButton: '取り込む',
      cancel: 'キャンセル',
      summary: (c) =>
        `追加 ${c.add}件・インポート済み ${c.duplicates}件・定期と一致 ${c.recurring}件・` +
        `日付や金額のない行 ${c.skipped}件`,
      done: (n) => `${n}件を取り込みました。`,
    },
    lineSetup: {
      title: 'LINEミニアプリ',
      channelPrompt:
        'LINEミニアプリのチャネルのチャネルID（LINE Developers → チャネル → チャネル基本設定）を' +
        '貼り付けてください。空欄のままなら今のIDを使います。',
      ready: (hasChannel) =>
        '保存しました。ウェブアプリのURL（デプロイ → デプロイを管理）を' +
        'リポジトリ変数 LINE_API_URL に保存してください（READMEを参照）。そのあと、LINE設定タブのB列に' +
        '自分のLINE IDを入れてください。IDはミニアプリを初めて開いたときに表示されます。' +
        (hasChannel ? '' : '\n\nチャネルIDが未保存のため、まだ誰もログインできません。'),
    },
    languageNames: { en: '英語', ja: '日本語' },
    settings: {
      members: 'メンバー',
      currency: '通貨',
      currencyNote:
        '金額の表示形式だけが変わり、金額は換算されません。' +
        '変更したら「アプリ → 集計タブを再作成」を実行してください。',
      form: '入力フォーム',
      formNote: '入力フォームのリンク。「アプリ → 入力フォームを作成／更新」を実行すると作成されます。',
      notSet: '未設定',
    },
    lineSettings: {
      headers: ['メンバー', 'LINE ID'],
      lineIdNote:
        'メンバーのLINEユーザーID（Uで始まる）。ここにIDがあるメンバーだけがLINEミニアプリを使え、' +
        '名前が支払者になります。IDはミニアプリを開くと表示されます。',
    },
    line: {
      title: '取引明細の入力',
      amount: '金額',
      category: 'カテゴリ',
      account: '支払方法',
      date: '日付',
      memo: 'メモ',
      none: '（なし）',
      add: '追加',
      adding: '追加中…',
      added: '追加しました。',
      thisMonth: '今月',
      income: '収入',
      spent: '支出',
      saved: '貯蓄',
      errors: {
        auth: 'LINEのログインを確認できませんでした。ミニアプリを閉じて、開き直してください。',
        notMember: 'まだこの家計簿のメンバーではありません。持ち主に、このIDをLINE設定タブのB列に入れてもらってください：',
        invalid: '金額とカテゴリを確認してください。',
        server: 'エラーが発生しました。もう一度お試しください。',
      },
    },
    form: {
      title: '家計簿：取引明細の入力',
      description: '回答は取引明細タブに追加されます。',
      amount: '金額',
      category: 'カテゴリ',
      memo: 'メモ',
      account: '支払方法',
      paidBy: '支払者',
      date: '日付',
      dateHelp: '空欄の場合は今日の日付になります。',
      thanks: '追加しました。',
    },
    accounts: { headers: ['支払方法', '種類', 'メモ'] },
    categories: {
      headers: ['カテゴリ', 'サブカテゴリ', '月予算・目標額', '種類'],
      list: 'カテゴリ一覧（自動）',
      budgetNote:
        '支出の行：自分で調整できる支出（固定費以外）の予算です。' +
        '固定費は「定期」タブから計上されるので0のままにしてください。' +
        '貯蓄の行：毎月貯めたい目標額です。' +
        '収入の行：毎月の見込み収入です。',
      typeNote:
        '貯蓄：預金や投資など、取っておくお金。収入：給与や賞与など、入ってくるお金。' +
        'どちらも支出には含めず、別に集計します。' +
        '空欄は「支出」として扱います。1つのカテゴリには1つの種類を使ってください。',
    },
    recurring: {
      headers: [
        'ID', '名前', '金額', 'カテゴリ', 'サブカテゴリ', '支払方法', '支払者',
        '引落日', '頻度', '月（年払い）', '開始日', '終了日', '金額タイプ', '有効',
      ],
      notes: {
        id: '新しい行は空欄のままで大丈夫です。計上時にIDが振られます。',
        day: '毎月の引落日。31は月末を意味します。',
        month: '「毎年」のときだけ：引き落とされる月（1〜12）。',
        amountType:
          '変動：毎月金額が変わるもの（電気・ガスなど）。' +
          '見込み額で計上され、実際の請求額を入れるまで「確定」はオフのままです。',
        active: 'オフにすると計上を止めます。計上済みの行は残ります。',
      },
    },
    transactions: {
      headers: [
        '日付', '金額', 'カテゴリ', 'サブカテゴリ', '支払方法', '支払者',
        '店名・メモ', '入力元', '定期ID', '確定',
      ],
      month: '月',
      kind: '種類',
      notes: {
        source: '空欄は「手動入力」として扱います。',
        confirmed: '定期の行のみ。オフ＝見込み額。実際の金額を入れたらオンにしてください。',
      },
    },
    monthly: {
      headers: ['月', '収入', '支出', '固定費', '変動費', '固定費率', '貯蓄', '収支'],
      total: '合計',
    },
    budget: {
      setAside: '月次積立額（年払い）',
      fixedTitle: '固定費',
      fixedHeaders: ['名前', '引落日', '見込み', '計上済み', '状態'],
      nothingDue: '今月の固定費はありません',
      variableTitle: '変動費',
      variableHeaders: ['カテゴリ', '予算', '実績', '残り', '消化率'],
    },
    income: {
      byCategoryTitle: '収入（サブカテゴリ別）',
      byCategoryHeaders: ['カテゴリ', 'サブカテゴリ', '見込み', '入金済み', '入金率'],
      recurringTitle: '定期収入',
      recurringHeaders: ['名前', '入金日', '見込み', '入金済み', '状態'],
      nothingDue: '今月の定期収入はありません',
    },
    savings: {
      byCategoryTitle: '貯蓄（サブカテゴリ別）',
      byCategoryHeaders: ['カテゴリ', 'サブカテゴリ', '目標', '貯蓄額', '達成率'],
      recurringTitle: '定期貯蓄',
      recurringHeaders: ['名前', '引落日', '見込み', '計上済み', '状態'],
      nothingDue: '今月の定期貯蓄はありません',
    },
    dashboard: {
      kpis: {
        income: '収入',
        spent: '支出合計',
        fixed: '固定費',
        variable: '変動費',
        fixedRatio: '固定費率',
        budget: '予算（変動費）',
        budgetRemaining: '予算残額（変動費）',
        saved: '貯蓄額',
        savingsRate: '貯蓄率',
        leftOver: '収支（収入 − 支出 − 貯蓄）',
        setAside: '月次積立額（年払い）',
        unconfirmed: '未確定の取引明細（全期間）',
      },
      categoryHeaders: ['カテゴリ', '支出'],
      categoryExpenseChartTitle: 'カテゴリ別支出内訳（選択月）',
      incomeChartTitle: '収支バランス（収入・支出・貯蓄）',
      fixedAndVariableChartTitle: '支出内訳（固定費・変動費）',
    },
  },
};

const DEFAULT_LANG = 'en';

/**
 * Per-language book settings (not text). A new book starts with these; the
 * currency can be changed later on Settings, the font in Format → Theme.
 */
const LANGUAGE_DEFAULTS = {
  en: { currency: 'USD', font: 'Noto Sans' },
  ja: { currency: 'JPY', font: 'Noto Sans JP' },
};

/** The language of an existing book (from its tab names), or null if not set up yet. */
function existingLang_(ss) {
  return Object.keys(MESSAGES).find((lang) =>
    ss.getSheetByName(MESSAGES[lang].sheets.transactions)) || null;
}

/** The language for a new book, from File → Settings → Locale. */
function localeLang_(ss) {
  return langOf_(ss.getSpreadsheetLocale()) || DEFAULT_LANG;
}

/** The current person's Google display language, or `fallback` if unsupported. */
function userLang_(fallback) {
  let locale = '';
  try {
    locale = Session.getActiveUserLocale();
  } catch (e) {
    // Not available in some contexts (e.g. some triggers): use the book's language.
  }
  return langOf_(locale) || fallback;
}

/** A supported language for a locale such as 'ja' or 'en_US', or null. */
function langOf_(locale) {
  const lower = String(locale || '').toLowerCase();
  return Object.keys(MESSAGES).find((lang) => lower.startsWith(lang)) || null;
}

/** Everything a function needs to work on the book in its language. */
function context_(ss, lang) {
  lang = lang || existingLang_(ss) || localeLang_(ss);
  const m = MESSAGES[lang];
  return {
    ss,
    lang,
    /** Text written into the sheet: the book's language. */
    m,
    /** Menu, pop-ups and errors: the current person's display language. */
    ui: MESSAGES[userLang_(lang)],
    /** Currency and font a new book starts with. */
    defaults: LANGUAGE_DEFAULTS[lang],
    seed: SAMPLE[lang],
    /** The spreadsheet's time zone (File → Settings); all dates are worked out in it. */
    tz: ss.getSpreadsheetTimeZone(),
    sheet: (key) => ss.getSheetByName(m.sheets[key]),
    /** `'Tab name'!` for use in formulas (quoted, so any name works). */
    ref: (key) => `'${m.sheets[key].replace(/'/g, "''")}'!`,
  };
}
