/**
 * The LINE mini app (line/miniapp) as a client of the API (Api.gs). It sends
 * the ID token LINE gave it, and LINE's verify endpoint confirms it was issued
 * for our channel and has not expired. The LINE user ID in it must be on the
 * LINE settings tab, column B; the member name next to it is used as Paid by.
 * The channel ID is kept in the script properties (App → Set up LINE mini
 * app); it is not a secret, but it belongs to your LINE account, not to this
 * repository.
 */

const LINE_CHANNEL_PROPERTY = 'lineChannelId';
const LINE_VERIFY_URL = 'https://api.line.me/oauth2/v2.1/verify';

/** The API client for `client: 'line'` (see Api.gs). */
function lineClient_() {
  return {
    source: 'line',
    text: (ctx) => ctx.m.line,
    caller: (ctx, body) => {
      const userId = lineUserId_(body.idToken);
      if (!userId) return { error: 'auth' };
      const sh = ctx.sheet('lineSettings');
      const member = lineMemberFor_(sh ? readRows_(sh, 2) : [], userId);
      // Only the verified person sees their own ID, so they can ask to be added.
      return member ? { member } : { error: 'notMember', userId };
    },
  };
}

/** The LINE user ID the ID token belongs to, or null if LINE does not confirm it. */
function lineUserId_(idToken) {
  const channelId = PropertiesService.getScriptProperties().getProperty(LINE_CHANNEL_PROPERTY);
  // Reasons go to Executions in the Apps Script editor; the token itself is never logged.
  if (!channelId) {
    console.warn('LINE verify: no channel ID saved (App → Set up LINE mini app…)');
    return null;
  }
  if (!idToken) {
    console.warn('LINE verify: the request has no ID token (is the openid scope on?)');
    return null;
  }
  const response = UrlFetchApp.fetch(LINE_VERIFY_URL, {
    method: 'post',
    payload: { id_token: String(idToken), client_id: channelId },
    muteHttpExceptions: true,
  });
  if (response.getResponseCode() !== 200) {
    // e.g. {"error":"invalid_request","error_description":"Invalid IdToken Audience."}
    console.warn(`LINE verify failed (${response.getResponseCode()}): ${response.getContentText()}`);
    return null;
  }
  return JSON.parse(response.getContentText()).sub || null;
}

/**
 * Menu: saves the channel ID and adds the LINE settings tab if missing. The
 * API URL is the web app's URL in Deploy → Manage deployments (see line/README.md).
 */
function setupLine() {
  const ctx = context_(SpreadsheetApp.getActive());
  const t = ctx.ui.lineSetup;
  const ui = SpreadsheetApp.getUi();
  const props = PropertiesService.getScriptProperties();

  const answer = ui.prompt(t.title, t.channelPrompt, ui.ButtonSet.OK_CANCEL);
  if (answer.getSelectedButton() !== ui.Button.OK) return;
  const channelId = answer.getResponseText().trim();
  if (channelId) props.setProperty(LINE_CHANNEL_PROPERTY, channelId);
  if (!ctx.sheet('lineSettings')) {
    ensureSheet_(ctx, 'lineSettings', buildLineSettings_);
    orderSheets_(ctx);
  }
  ctx.ss.setActiveSheet(ctx.sheet('lineSettings'));

  ui.alert(t.title, t.ready(!!props.getProperty(LINE_CHANNEL_PROPERTY)), ui.ButtonSet.OK);
}

/** The LINE settings tab: one row per member (from Settings) for their LINE ID. */
function buildLineSettings_(ctx, sh) {
  const t = ctx.m.lineSettings;
  const members = readRows_(ctx.sheet('settings'), 1).map(([name]) => [name, '']);
  sh.getRange(1, 1, 1, 2).setValues([t.headers]);
  if (members.length) sh.getRange(2, 1, members.length, 2).setValues(members);
  styleHeader_(sh.getRange('A1:B1'));
  sh.getRange('B1').setNote(t.lineIdNote);
  setRule_(sh, 'A2:A', listFromRange_(ctx.sheet('settings').getRange('A2:A')));
  sh.setColumnWidth(1, 160);
  sh.setColumnWidth(2, 300);
  sh.setFrozenRows(1);
}

// ---------------------------------------------------------------- pure parts (tested)

/** The member name whose ID (LINE settings rows [name, id]) is `userId`, or null. */
function lineMemberFor_(rows, userId) {
  const row = rows.find(([name, id]) => name !== '' && userId && String(id).trim() === userId);
  return row ? String(row[0]) : null;
}
