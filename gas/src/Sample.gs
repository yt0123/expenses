/**
 * Starter data written when a book is set up, and the sample transactions
 * that show how it works. Names referenced here (categories, accounts) must
 * exist in the same language's lists (checked by `npm test`).
 *
 * categories: [category, subcategory, monthly amount, type?]; type is
 * 'expense' (default) | 'savings' | 'income'. The rows go to Categories, and
 * those with an amount (budget, savings target or expected income) to Budget plan.
 * recurring: frequency is 'monthly' | 'oddMonths' | 'evenMonths' | 'yearly', type is 'fixed' | 'variable';
 * they are translated through MESSAGES when written.
 * transactions: [day of month, amount, category, subcategory, account, memo].
 * Amounts are in the language's default currency (LANGUAGE_DEFAULTS in I18n.gs).
 */

const SAMPLE = {
  en: {
    tag: '(sample)',
    members: ['Me', 'Partner'],
    accounts: [
      ['Cash', 'Cash', ''],
      ['Credit card', 'Card', 'Recorded on the charge date'],
      ['Bank', 'Bank', 'Direct debits and transfers'],
      ['Digital wallet', 'E-money', 'Apple Pay, PayPal, etc.'],
    ],
    categories: [
      ['Income', 'Salary', 5000, 'income'],
      ['Income', 'Bonus', 0, 'income'],
      ['Income', 'Other income', 0, 'income'],
      ['Savings', 'Savings account', 300, 'savings'],
      ['Savings', 'Investments', 200, 'savings'],
      ['Housing', 'Rent', 1800],
      ['Utilities', 'Electricity', 90],
      ['Utilities', 'Gas', 50],
      ['Utilities', 'Water', 70],
      ['Communication', 'Mobile', 45],
      ['Communication', 'Internet', 60],
      ['Subscriptions', 'Streaming', 16],
      ['Insurance', 'Car', 0],
      ['Insurance', 'Life', 0],
      ['Food', 'Groceries', 600],
      ['Food', 'Dining out', 250],
      ['Daily goods', 'Daily goods', 120],
      ['Transport', 'Transit', 100],
      ['Medical', 'Medical', 80],
      ['Entertainment', 'Hobbies', 150],
      ['Clothing & beauty', 'Clothing & beauty', 150],
      ['Social', 'Gifts & parties', 100],
      ['Education', 'Books & courses', 50],
      ['Other', 'Other', 80],
    ],
    recurring: [
      { name: 'Salary', amount: 5000, category: 'Income', subcategory: 'Salary', account: 'Bank', day: 25, frequency: 'monthly', type: 'variable' },
      { name: 'Rent', amount: 1800, category: 'Housing', subcategory: 'Rent', account: 'Bank', day: 1, frequency: 'monthly', type: 'fixed' },
      { name: 'Electricity', amount: 90, category: 'Utilities', subcategory: 'Electricity', account: 'Credit card', day: 20, frequency: 'monthly', type: 'variable' },
      { name: 'Gas', amount: 50, category: 'Utilities', subcategory: 'Gas', account: 'Credit card', day: 20, frequency: 'monthly', type: 'variable' },
      { name: 'Water', amount: 70, category: 'Utilities', subcategory: 'Water', account: 'Credit card', day: 20, frequency: 'evenMonths', type: 'variable' },
      { name: 'Mobile phone', amount: 45, category: 'Communication', subcategory: 'Mobile', account: 'Credit card', day: 10, frequency: 'monthly', type: 'fixed' },
      { name: 'Home internet', amount: 60, category: 'Communication', subcategory: 'Internet', account: 'Credit card', day: 5, frequency: 'monthly', type: 'fixed' },
      { name: 'Streaming', amount: 15.49, category: 'Subscriptions', subcategory: 'Streaming', account: 'Credit card', day: 15, frequency: 'monthly', type: 'fixed' },
      { name: 'Savings transfer', amount: 300, category: 'Savings', subcategory: 'Savings account', account: 'Bank', day: 25, frequency: 'monthly', type: 'fixed' },
      { name: 'Index fund', amount: 200, category: 'Savings', subcategory: 'Investments', account: 'Bank', day: 27, frequency: 'monthly', type: 'fixed' },
      { name: 'Car insurance', amount: 900, category: 'Insurance', subcategory: 'Car', account: 'Bank', day: 1, frequency: 'yearly', month: 4, type: 'fixed' },
    ],
    transactions: [
      [2, 85.4, 'Food', 'Groceries', 'Credit card', 'Supermarket'],
      [4, 14.5, 'Food', 'Dining out', 'Cash', 'Lunch'],
      [6, 23.8, 'Daily goods', 'Daily goods', 'Credit card', 'Drugstore'],
      [8, 102.3, 'Food', 'Groceries', 'Credit card', 'Supermarket'],
      [11, 32, 'Entertainment', 'Hobbies', 'Credit card', 'Books'],
      [12, 2.9, 'Transport', 'Transit', 'Digital wallet', 'Subway'],
      [16, 96.1, 'Food', 'Groceries', 'Credit card', 'Supermarket'],
      [19, 68, 'Food', 'Dining out', 'Credit card', 'Dinner out'],
      [22, 59.99, 'Clothing & beauty', 'Clothing & beauty', 'Credit card', 'Clothes'],
      [24, 40, 'Medical', 'Medical', 'Cash', 'Pharmacy'],
      [26, 88.7, 'Food', 'Groceries', 'Credit card', 'Supermarket'],
      [28, 50, 'Social', 'Gifts & parties', 'Cash', 'Birthday gift'],
    ],
  },

  ja: {
    tag: '(サンプル)',
    members: ['自分', 'パートナー'],
    accounts: [
      ['現金', '現金', ''],
      ['クレジットカード', 'カード', '利用日（請求日）で記録'],
      ['銀行口座', '銀行', '口座振替・振込'],
      ['電子マネー', '電子マネー', 'Suica、PayPay など'],
    ],
    categories: [
      ['収入', '給与', 300000, 'income'],
      ['収入', '賞与', 0, 'income'],
      ['収入', 'その他収入', 0, 'income'],
      ['貯蓄', '預金', 30000, 'savings'],
      ['貯蓄', 'NISA', 20000, 'savings'],
      ['住居', '家賃', 120000],
      ['水道光熱費', '電気', 8000],
      ['水道光熱費', 'ガス', 5000],
      ['水道光熱費', '水道', 6000],
      ['通信費', '携帯電話', 3000],
      ['通信費', 'インターネット', 5000],
      ['サブスクリプション', '動画配信', 1600],
      ['保険', '自動車保険', 0],
      ['保険', '生命保険', 0],
      ['食費', '食料品', 40000],
      ['食費', '外食', 15000],
      ['日用品', '日用品', 8000],
      ['交通費', '電車・バス', 5000],
      ['医療費', '医療費', 5000],
      ['娯楽', '趣味', 10000],
      ['衣服・美容', '衣服・美容', 10000],
      ['交際費', 'プレゼント・会食', 10000],
      ['教育', '書籍・講座', 3000],
      ['その他', 'その他', 5000],
    ],
    recurring: [
      { name: '給与', amount: 300000, category: '収入', subcategory: '給与', account: '銀行口座', day: 25, frequency: 'monthly', type: 'variable' },
      { name: '家賃', amount: 120000, category: '住居', subcategory: '家賃', account: '銀行口座', day: 27, frequency: 'monthly', type: 'fixed' },
      { name: '電気代', amount: 8000, category: '水道光熱費', subcategory: '電気', account: 'クレジットカード', day: 20, frequency: 'monthly', type: 'variable' },
      { name: 'ガス代', amount: 5000, category: '水道光熱費', subcategory: 'ガス', account: 'クレジットカード', day: 20, frequency: 'monthly', type: 'variable' },
      { name: '水道代', amount: 6000, category: '水道光熱費', subcategory: '水道', account: 'クレジットカード', day: 20, frequency: 'evenMonths', type: 'variable' },
      { name: '携帯電話', amount: 3000, category: '通信費', subcategory: '携帯電話', account: 'クレジットカード', day: 10, frequency: 'monthly', type: 'fixed' },
      { name: 'インターネット', amount: 5000, category: '通信費', subcategory: 'インターネット', account: 'クレジットカード', day: 5, frequency: 'monthly', type: 'fixed' },
      { name: '動画配信', amount: 1590, category: 'サブスクリプション', subcategory: '動画配信', account: 'クレジットカード', day: 15, frequency: 'monthly', type: 'fixed' },
      { name: '先取り貯金', amount: 30000, category: '貯蓄', subcategory: '預金', account: '銀行口座', day: 25, frequency: 'monthly', type: 'fixed' },
      { name: 'NISA積立', amount: 20000, category: '貯蓄', subcategory: 'NISA', account: '銀行口座', day: 27, frequency: 'monthly', type: 'fixed' },
      { name: '自動車保険', amount: 60000, category: '保険', subcategory: '自動車保険', account: '銀行口座', day: 1, frequency: 'yearly', month: 4, type: 'fixed' },
    ],
    transactions: [
      [2, 6500, '食費', '食料品', 'クレジットカード', 'スーパー'],
      [4, 3200, '食費', '外食', '現金', 'ランチ'],
      [6, 2200, '日用品', '日用品', 'クレジットカード', 'ドラッグストア'],
      [8, 7800, '食費', '食料品', 'クレジットカード', 'スーパー'],
      [11, 4500, '娯楽', '趣味', 'クレジットカード', '本'],
      [12, 1200, '交通費', '電車・バス', '電子マネー', '電車'],
      [16, 8200, '食費', '食料品', 'クレジットカード', 'スーパー'],
      [19, 6000, '食費', '外食', 'クレジットカード', 'ディナー'],
      [22, 5500, '衣服・美容', '衣服・美容', 'クレジットカード', '洋服'],
      [24, 3000, '医療費', '医療費', '現金', '病院'],
      [26, 7100, '食費', '食料品', 'クレジットカード', 'スーパー'],
      [28, 5000, '交際費', 'プレゼント・会食', '現金', '誕生日プレゼント'],
    ],
  },
};

// Amount scale for variable items per sample month: two months ago, last month, this month.
const SAMPLE_FACTORS = [0.9, 1.15, 1.0];

/** Fills Transactions with three months of sample data (this month up to today). */
function addSampleTransactions_(ctx) {
  const { seed } = ctx;
  const tx = ctx.sheet('transactions');
  const today = today_(ctx);

  for (let back = 2; back >= 0; back--) {
    const { year, month } = addMonths_(today.year, today.month, -back);
    const factor = SAMPLE_FACTORS[2 - back];
    postRecurringForMonth_(ctx, year, month, {
      confirmAll: back > 0,
      amountFactor: factor,
      memoSuffix: ' ' + seed.tag,
    });
    appendTransactions_(ctx, seed.transactions
      .filter(([day]) => back > 0 || day <= today.day)
      .map(([day, amount, category, subcategory, account, memo]) => ({
        date: dateAt_(ctx, year, month, day),
        amount: amount * factor,
        category,
        subcategory,
        account,
        paidBy: seed.members[0],
        memo: `${memo} ${seed.tag}`,
        source: 'manual',
      })));
  }
  tx.getRange(2, 1, tx.getLastRow() - 1, TX.CONFIRMED).sort(TX.DATE);
}

/** Menu: deletes the sample rows (memo ending in the tag), after asking. */
function deleteSampleTransactions() {
  const ctx = context_(SpreadsheetApp.getActive());
  const tx = ctx.sheet('transactions');
  const last = tx.getLastRow();
  const rows = last > 1 ? sampleRows_(tx.getRange(2, TX.MEMO, last - 1, 1).getValues(), ctx.seed.tag) : [];
  if (rows.length) {
    const ui = SpreadsheetApp.getUi();
    const answer = ui.alert(ctx.ui.menu.deleteSamples, ctx.ui.confirm.deleteSamples(rows.length, ctx.seed.tag),
      ui.ButtonSet.OK_CANCEL);
    if (answer !== ui.Button.OK) return;
    rows.slice().reverse().forEach((i) => tx.deleteRow(2 + i)); // bottom first, so the rest keep their place
  }
  ctx.ss.toast(ctx.ui.toast.deleted(rows.length), ctx.ui.toast.title);
}

// ---------------------------------------------------------------- pure parts (tested)

/** Indexes (0 = row 2) of the memos ([[memo], …]) that end in `tag`. */
function sampleRows_(memos, tag) {
  return memos.flatMap(([memo], i) => (String(memo).endsWith(tag) ? [i] : []));
}
