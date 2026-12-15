/**
 * Google's Gemini API, used to read receipts (Receipt.gs). The API key comes
 * from Google AI Studio and is kept in the script properties (asked for the
 * first time App → Import receipts… runs); it is a secret, never put it in
 * this repository. The model is the geminiModel script property, or
 * GEMINI_DEFAULT_MODEL, an alias that follows Google's current Flash-Lite
 * model: quicker than Flash, and enough for a date, a total and a shop name.
 */

const GEMINI_KEY_PROPERTY = 'geminiApiKey';
const GEMINI_MODEL_PROPERTY = 'geminiModel';
const GEMINI_DEFAULT_MODEL = 'gemini-flash-lite-latest';
const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/models';

function geminiKey_() {
  return PropertiesService.getScriptProperties().getProperty(GEMINI_KEY_PROPERTY);
}

/**
 * Sends `prompt` with one file (base64 `data` of type `mimeType`) and returns
 * the JSON Gemini answers with. Throws with Gemini's message when it fails.
 */
function geminiJson_(prompt, data, mimeType) {
  const props = PropertiesService.getScriptProperties();
  const model = props.getProperty(GEMINI_MODEL_PROPERTY) || GEMINI_DEFAULT_MODEL;
  const response = UrlFetchApp.fetch(`${GEMINI_URL}/${encodeURIComponent(model)}:generateContent`, {
    method: 'post',
    contentType: 'application/json',
    headers: { 'x-goog-api-key': geminiKey_() },
    payload: JSON.stringify({
      contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: mimeType, data } }] }],
      generationConfig: { responseMimeType: 'application/json', temperature: 0 },
    }),
    muteHttpExceptions: true,
  });
  const body = JSON.parse(response.getContentText() || '{}');
  if (response.getResponseCode() !== 200) {
    throw new Error(`Gemini (${response.getResponseCode()}): ${(body.error && body.error.message) || 'no answer'}`);
  }
  const text = geminiText_(body);
  if (!text) throw new Error('Gemini: no answer');
  return JSON.parse(text);
}

// ---------------------------------------------------------------- pure parts (tested)

/** The text of Gemini's first answer, or '' when it gave none (e.g. blocked). */
function geminiText_(body) {
  const candidate = body && body.candidates && body.candidates[0];
  const parts = (candidate && candidate.content && candidate.content.parts) || [];
  return parts.map((p) => p.text || '').join('');
}
