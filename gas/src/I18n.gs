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
      byCategory: 'By category',
      transactions: 'Transactions',
      recurring: 'Recurring',
      categories: 'Categories',
      plan: 'Budget plan',
      accounts: 'Accounts',
      settings: 'Settings',
      lineSettings: 'LINE settings',
    },
    source: { manual: 'Manual', recurring: 'Recurring', import: 'Import', form: 'Form', line: 'LINE', receipt: 'Receipt' },
    frequency: { monthly: 'Monthly', oddMonths: 'Odd months', evenMonths: 'Even months', yearly: 'Yearly' },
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
      receipt: 'Import receipts…',
      line: 'Set up LINE mini app…',
      form: 'Set up / update entry form',
      deleteSamples: 'Delete sample transactions',
    },
    toast: {
      title: 'App',
      posted: (n) => `Posted ${n} recurring item(s).`,
      trigger: 'Auto-posting is set for the 1st of every month.',
      deleted: (n) => `Deleted ${n} sample row(s).`,
      formReady: (url) =>
        `The entry form is updated.\n\n${url}\n\n` +
        'The link is also saved on the Settings tab.\nIf you edit the linked data, run this again to apply it.',
    },
    confirm: {
      deleteSamples: (n, tag) => `Delete ${n} row(s) whose memo ends in "${tag}" from Transactions?`,
    },
    errors: {
      otherLanguage: (bookLanguage) =>
        `Already set up in ${bookLanguage}. Languages cannot be switched.`,
      otherAccount: (email) =>
        `The browser used a Google account other than ${email || 'this one'}. ` +
        'Sign out of your other Google accounts, or open the sheet in a browser profile ' +
        `signed in to ${email || 'this account'} only, then try again.`,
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
      pickFile: 'Pick a card or bank statement, or similar (CSV or TSV, UTF-8).',
      notUtf8: 'Files not encoded in UTF-8 cannot be imported.',
      working: 'Working…',
      previewTitle: 'First rows to add',
      previewHeaders: ['Date', 'Amount', 'Shop / Memo'],
      rawTitle: 'File contents (first rows)',
      importButton: 'Import',
      cancel: 'Cancel',
      summary: (c) =>
        `${c.add} to add · ${c.duplicates} already imported · ` +
        `${c.recurring} match posted recurring items · ` +
        `${c.skipped} lines without a date or amount`,
      done: (n) => `Imported ${n} row(s).`,
    },
    receipt: {
      title: 'Import receipts',
      keyPrompt:
        'Paste a Gemini API key (Google AI Studio → Get API key).',
      file: 'Receipt photos or PDFs',
      account: 'Account (for every row)',
      paidBy: 'Paid by (for every row)',
      none: '(none)',
      pickFile: 'Pick one or more receipts. Each becomes one row.',
      privacy: 'Files are sent to Google’s Gemini API to be read, and are not kept.',
      reading: 'Reading…',
      check: 'Check the rows, then import the ticked ones.',
      working: 'Working…',
      headers: ['', 'Date', 'Amount', 'Shop / Memo', 'Category', 'File'],
      duplicate: 'Same date and amount already in Transactions',
      unreadable: 'Could not be read; enter it by hand',
      tooLarge: 'The file is over 10 MB.',
      importButton: 'Import',
      cancel: 'Cancel',
      done: (n) => `Imported ${n} receipt(s).`,
    },
    lineSetup: {
      title: 'LINE mini app',
      channelPrompt:
        'Paste the Channel ID of your LINE mini app (LINE Developers → the channel → Basic settings). ' +
        'If left blank, the current ID is used.',
      ready: (hasChannel) =>
        'Saved. Follow the setup steps to add the web app URL (Deploy → Manage deployments) ' +
        'to the app settings.' +
        (hasChannel ? '' : '\n\nThe channel ID is not set.'),
    },
    languageNames: { en: 'English', ja: 'Japanese' },
    settings: {
      members: 'Members',
      currency: 'Currency',
      currencyNote:
        'Only the display format changes; amounts are not converted. ' +
        'After changing it, run App → Rebuild summary tabs.',
      notSet: 'Not set',
      form: 'Entry form',
      formNote: 'The entry form URL. Set after running App → Set up / update entry form.',
    },
    lineSettings: {
      headers: ['Member', 'LINE ID'],
      lineIdNote:
        "The member's LINE user ID (starts with U). Only registered members can use the mini app. " +
        'The ID is shown when the mini app opens.',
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
      dateHelp: "If left blank, today's date is used.",
      thanks: 'Added.',
    },
    accounts: { headers: ['Account', 'Type', 'Note'] },
    categories: {
      headers: ['Category', 'Subcategory', 'Type'],
      list: 'Category list (auto)',
      typeNote:
        'Blank counts as Expense. ' +
        'Savings (deposits, investments) and income (salary, bonus) are not counted as spending; ' +
        'they are totalled separately. A category can have only one type: rows whose type differs from ' +
        "the category's first row turn red, and only the first row's type counts.",
    },
    plan: {
      headers: ['Category', 'Subcategory', 'Monthly amount'],
      type: 'Type (auto)',
      amountNote:
        'The amount for each month. ' +
        'For expenses it is the budget, fixed costs included, for savings the target, ' +
        'and for income the expected amount. Leave the subcategory blank for the whole category.',
      summary: {
        title: 'Summary',
        income: 'Expected income',
        savings: 'Savings target',
        budget: 'Expense budget',
        leftOver: 'Expected left over (income − savings − budget)',
      },
    },
    recurring: {
      headers: [
        'ID', 'Name', 'Amount', 'Category', 'Subcategory', 'Account', 'Paid / received by',
        'Billing / payment day', 'Frequency', 'Month (yearly)', 'Start', 'End', 'Amount type', 'Active',
      ],
      notes: {
        id: 'No need to fill in for new rows. An ID is assigned automatically when posted.',
        day: 'Billing or payment day of each month. 31 means the last day of the month.',
        month: 'Billing month (1-12). Used only when Frequency is Yearly.',
        amountType:
          'Choose Variable for costs whose amount changes every month, such as electricity and gas. ' +
          'They are posted as an estimate until the amount is confirmed.',
        active: 'Untick to pause posting.',
      },
    },
    transactions: {
      headers: [
        'Date', 'Amount', 'Category', 'Subcategory', 'Account', 'Paid / received by',
        'Shop / Memo', 'Source', 'Recurring ID', 'Confirmed',
      ],
      month: 'Month',
      kind: 'Type',
      notes: {
        source: 'Blank counts as Manual.',
        confirmed: 'Only for recurring rows. Unticked means an estimate. Tick it once the amount is confirmed.',
      },
    },
    monthly: {
      headers: ['Month', 'Income', 'Expenses', 'Fixed', 'Variable', 'Fixed %', 'Savings', 'Left over', 'Expenses %', 'Savings %'],
      total: 'Total',
      categoryTitle: 'Categories',
      categoryChartTitle: 'Spending by category',
      subcategoryTitle: 'Subcategories',
      noSubcategory: '(none)',
      subcategoryChartTitle: 'Spending by subcategory (selected category)',
    },
    byCategory: {
      headers: ['Category', 'Spent', 'Budget', 'Remaining', '% used'],
      pieTitle: 'Expense breakdown by category (selected month)',
    },
    budget: {
      fixedTitle: 'Fixed costs',
      fixedHeaders: ['Name', 'Billing day', 'Expected', 'Posted', 'Status'],
      nothingDue: 'No fixed costs due this month',
      byCategoryTitle: 'By category',
      byCategoryHeaders: ['Category', 'Budget', 'Spent', 'Remaining', '% used'],
    },
    income: {
      byCategoryTitle: 'Income (by subcategory)',
      byCategoryHeaders: ['Category', 'Subcategory', 'Expected', 'Received', '% received'],
      recurringTitle: 'Recurring income',
      recurringHeaders: ['Name', 'Payday', 'Expected', 'Received', 'Status'],
      nothingDue: 'No recurring income due this month',
    },
    savings: {
      byCategoryTitle: 'Savings (by subcategory)',
      byCategoryHeaders: ['Category', 'Subcategory', 'Target', 'Saved', '% of target'],
      recurringTitle: 'Recurring savings',
      recurringHeaders: ['Name', 'Billing day', 'Expected', 'Posted', 'Status'],
      nothingDue: 'No recurring savings due this month',
    },
    dashboard: {
      kpis: {
        income: 'Income',
        spent: 'Total spent',
        fixed: 'Fixed costs',
        variable: 'Variable costs',
        fixedRatio: 'Fixed-cost ratio',
        budget: 'Budget',
        budgetRemaining: 'Budget remaining',
        saved: 'Saved',
        savingsRate: 'Savings rate',
        leftOver: 'Left over (income − spent − saved)',
        unconfirmed: 'Unconfirmed transactions (all months)',
      },
      monthTitle: 'Month',
      yearTitle: 'Year',
      change: 'vs. previous month',
      incomeChartTitle: 'Income vs. expenses (income, expenses, savings)',
      fixedAndVariableChartTitle: 'Expense breakdown (fixed, variable)',
      paceChartTitle: 'Spending pace (selected month, fixed costs included)',
      paceHeaders: ['Day', 'Spent so far', 'Budget pace'],
    },
  },

  ja: {
    sheets: {
      dashboard: 'ダッシュボード',
      income: '収入',
      savings: '貯蓄',
      budget: '予算',
      monthly: '月別',
      byCategory: 'カテゴリ別',
      transactions: '取引明細',
      recurring: '定期',
      categories: 'カテゴリ',
      plan: '収支計画',
      accounts: '支払方法',
      settings: '設定',
      lineSettings: 'LINE設定',
    },
    source: { manual: '手動入力', recurring: '定期', import: 'インポート', form: 'フォーム', line: 'LINE', receipt: 'レシート' },
    frequency: { monthly: '毎月', oddMonths: '隔月（奇数月）', evenMonths: '隔月（偶数月）', yearly: '毎年' },
    amountType: { fixed: '定額', variable: '変動' },
    status: { notPosted: '未計上', unconfirmed: '未確定', ok: '確定' },
    picker: {
      thisMonth: '今月',
      thisYear: '今年',
      month: '月',
      year: '年',
      monthHint: '← 月を選択可',
      yearHint: '← 年を選択可',
    },
    categoryType: { expense: '支出', savings: '貯蓄', income: '収入' },
    menu: {
      title: 'アプリ',
      post: '今月の定期項目を計上',
      trigger: '毎月の自動計上を設定（1日 6時）',
      setup: 'セットアップ／修復',
      rebuild: '集計タブを再作成',
      importCsv: 'CSV・TSVを取り込み…',
      receipt: 'レシートを取り込み…',
      line: 'LINEミニアプリを設定…',
      form: '入力フォームを作成／更新',
      deleteSamples: 'サンプル取引を削除',
    },
    toast: {
      title: 'アプリ',
      posted: (n) => `定期項目を${n}件計上しました。`,
      trigger: '毎月1日の自動計上を設定しました。',
      deleted: (n) => `サンプル取引を${n}件削除しました。`,
      formReady: (url) =>
        `入力フォームを更新しました。\n\n${url}\n\n` +
        'リンクは設定タブにも保存されています。\n連動データを編集した場合は、再実行で反映されます。',
    },
    confirm: {
      deleteSamples: (n, tag) => `取引明細から、メモが「${tag}」で終わる${n}件を削除しますか？`,
    },
    errors: {
      otherLanguage: (bookLanguage) =>
        `${bookLanguage}で作成済みです。言語の切り替えはできません。`,
      otherAccount: (email) =>
        `ブラウザが${email || 'このアカウント'}以外のGoogleアカウントを使用しました。` +
        `他のアカウントからログアウトするか、${email || 'このアカウント'}だけでログインした` +
        'ブラウザのプロファイルでシートを開き、もう一度お試しください。',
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
      pickFile: 'カードや銀行の明細など（CSV・TSV、UTF-8）を選択してください。',
      notUtf8: '文字コードがUTF-8以外のファイルは取り込めません。',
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
    receipt: {
      title: 'レシートの取り込み',
      keyPrompt:
        'Gemini APIキーを貼り付けてください（Google AI Studio → Get API key）。',
      file: 'レシートの写真・PDF',
      account: '支払方法（全行）',
      paidBy: '支払者（全行）',
      none: '（なし）',
      pickFile: 'レシートを選択してください（複数可）。1枚が1行になります。',
      privacy: 'ファイルは読み取りのためGoogleのGemini APIに送信され、保存はされません。',
      reading: '読み取り中…',
      check: '内容を確認し、チェックした行を取り込んでください。',
      working: '処理中…',
      headers: ['', '日付', '金額', '店名・メモ', 'カテゴリ', 'ファイル'],
      duplicate: '同じ日付・金額の取引があります',
      unreadable: '読み取れませんでした。手入力してください',
      tooLarge: '10MBを超えるファイルです。',
      importButton: '取り込む',
      cancel: 'キャンセル',
      done: (n) => `${n}件を取り込みました。`,
    },
    lineSetup: {
      title: 'LINEミニアプリ',
      channelPrompt:
        'LINEミニアプリのチャネルIDを貼り付けてください（LINE Developers → チャネル → チャネル基本設定）。' +
        '空欄の場合は現在のIDを使用します。',
      ready: (hasChannel) =>
        '保存しました。手順に沿って、ウェブアプリのURL（デプロイ → デプロイを管理）をアプリの設定に登録してください。' +
        (hasChannel ? '' : '\n\nチャネルIDが未設定です。'),
    },
    languageNames: { en: '英語', ja: '日本語' },
    settings: {
      members: 'メンバー',
      currency: '通貨',
      currencyNote:
        '変更されるのは表示形式のみで、自動換算はされません。' +
        '変更後は「アプリ → 集計タブを再作成」を実行してください。',
      notSet: '未設定',
      form: '入力フォーム',
      formNote: '入力フォームのURL。「アプリ → 入力フォームを作成／更新」の実行後に設定されます。',
    },
    lineSettings: {
      headers: ['メンバー', 'LINE ID'],
      lineIdNote:
        'メンバーのLINEユーザーID（Uから始まる）。登録したメンバーのみミニアプリを利用できます。' +
        'IDはミニアプリの起動時に表示されます。',
    },
    form: {
      title: 'My 家計簿：取引明細の入力',
      description: '回答は取引明細タブに追加されます。',
      amount: '金額',
      category: 'カテゴリ',
      memo: 'メモ',
      account: '支払方法',
      paidBy: '支払者',
      date: '日付',
      dateHelp: '空欄の場合は今日の日付で登録されます。',
      thanks: '追加しました。',
    },
    accounts: { headers: ['支払方法', '種類', 'メモ'] },
    categories: {
      headers: ['カテゴリ', 'サブカテゴリ', '種類'],
      list: 'カテゴリ一覧（自動）',
      typeNote:
        '空欄の場合は「支出」として扱われます。' +
        '貯蓄（預金・投資など）と収入（給与・賞与など）は、支出に含まれず別に集計されます。' +
        '1つのカテゴリに設定できる種類は1つです。最初の行と種類が異なる行は赤くなり、最初の行の種類が使われます。',
    },
    plan: {
      headers: ['カテゴリ', 'サブカテゴリ', '月額'],
      type: '種類（自動）',
      amountNote:
        '月ごとの金額を設定します。' +
        '支出は固定費を含む予算、貯蓄は目標額、収入は見込み額として扱われます。' +
        'カテゴリ全体の金額は、サブカテゴリを空欄にします。',
      summary: {
        title: '集計',
        income: '収入見込み',
        savings: '貯蓄目標',
        budget: '支出予算',
        leftOver: '予想収支（収入 − 貯蓄 − 予算）',
      },
    },
    recurring: {
      headers: [
        'ID', '名前', '金額', 'カテゴリ', 'サブカテゴリ', '支払・受取方法', '支払者・受取人',
        '請求日・支払日', '頻度', '月（年払い）', '開始日', '終了日', '金額タイプ', '有効',
      ],
      notes: {
        id: '新規登録時の入力は不要。計上時にIDが自動で割り当てられます。',
        day: '毎月の請求日・支払日。31を指定すると月末として扱われます。',
        month: '請求月（1〜12）。頻度が「毎年」の場合のみ使用されます。',
        amountType: '電気・ガスなど、毎月金額が変わる費用は「変動」を選択してください。金額が確定するまでは見込み額で計上されます。',
        active: 'オフにすると、計上を一時停止します。',
      },
    },
    transactions: {
      headers: [
        '日付', '金額', 'カテゴリ', 'サブカテゴリ', '支払・受取方法', '支払者・受取人',
        '店名・メモ', '入力元', '定期ID', '確定',
      ],
      month: '月',
      kind: '種類',
      notes: {
        source: '空欄は「手動入力」扱い。',
        confirmed: '定期項目のみ設定できます。オフの場合は見込み額です。金額が確定したら、オンにしてください。',
      },
    },
    monthly: {
      headers: ['月', '収入', '支出', '固定費', '変動費', '固定費率', '貯蓄', '収支', '支出率', '貯蓄率'],
      total: '合計',
      categoryTitle: 'カテゴリ',
      categoryChartTitle: 'カテゴリ別支出',
      subcategoryTitle: 'サブカテゴリ',
      noSubcategory: '（なし）',
      subcategoryChartTitle: 'サブカテゴリ別支出（選択カテゴリ）',
    },
    byCategory: {
      headers: ['カテゴリ', '支出', '予算', '残り', '消化率'],
      pieTitle: 'カテゴリ別支出内訳（選択月）',
    },
    budget: {
      fixedTitle: '固定費',
      fixedHeaders: ['名前', '請求日', '見込み', '計上済み', '状態'],
      nothingDue: '今月予定の固定費はありません',
      byCategoryTitle: 'カテゴリ別',
      byCategoryHeaders: ['カテゴリ', '予算', '支出', '残り', '消化率'],
    },
    income: {
      byCategoryTitle: '収入（サブカテゴリ別）',
      byCategoryHeaders: ['カテゴリ', 'サブカテゴリ', '見込み', '入金済み', '入金率'],
      recurringTitle: '定期収入',
      recurringHeaders: ['名前', '入金日', '見込み', '入金済み', '状態'],
      nothingDue: '今月予定の定期収入はありません',
    },
    savings: {
      byCategoryTitle: '貯蓄（サブカテゴリ別）',
      byCategoryHeaders: ['カテゴリ', 'サブカテゴリ', '目標', '貯蓄額', '達成率'],
      recurringTitle: '定期貯蓄',
      recurringHeaders: ['名前', '請求日', '見込み', '計上済み', '状態'],
      nothingDue: '今月予定の定期貯蓄はありません',
    },
    dashboard: {
      kpis: {
        income: '収入',
        spent: '支出合計',
        fixed: '固定費',
        variable: '変動費',
        fixedRatio: '固定費率',
        budget: '予算',
        budgetRemaining: '予算残額',
        saved: '貯蓄額',
        savingsRate: '貯蓄率',
        leftOver: '収支（収入 − 支出 − 貯蓄）',
        unconfirmed: '未確定の取引明細（全期間）',
      },
      monthTitle: '月次',
      yearTitle: '年次',
      change: '前月比',
      incomeChartTitle: '収支バランス（収入・支出・貯蓄）',
      fixedAndVariableChartTitle: '支出内訳（固定費・変動費）',
      paceChartTitle: '支出ペース（選択月・固定費込み）',
      paceHeaders: ['日', '支出累計', '予算ペース'],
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
