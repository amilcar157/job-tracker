const SPREADSHEET_ID = "1LccrNCwatMfytwl1EuYCebRwrgYvlTgGXvFqtKR0pQA";
const SHEET_NAME = "Candidaturas";
const BASE = "https://sheets.googleapis.com/v4/spreadsheets";

async function req(method, path, body, token) {
  const res = await fetch(`${BASE}/${SPREADSHEET_ID}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`Sheets ${res.status}: ${await res.text()}`);
  return res.json();
}

export async function ensureHeaders(token) {
  const data = await req("GET", `/values/${SHEET_NAME}!A1:L1`, null, token);
  if (!data.values?.length) {
    await req("PUT",
      `/values/${SHEET_NAME}!A1:L1?valueInputOption=RAW`,
      { values: [["id","date","company","address","role","portal","pensum","type","status","notes","link","savedAt"]] },
      token
    );
  }
}

export async function fetchAllRows(token) {
  const data = await req("GET", `/values/${SHEET_NAME}!A2:L`, null, token);
  return (data.values || [])
    .filter(r => r[0] && r[2])
    .map(r => ({
      id: r[0]||"", date: r[1]||"", company: r[2]||"", address: r[3]||"",
      role: r[4]||"", portal: r[5]||"", pensum: r[6]||"Vollzeit",
      type: r[7]||"elektronisch", status: r[8]||"applied",
      notes: r[9]||"", link: r[10]||"",
    }));
}

export async function fetchRowIndex(token) {
  const data = await req("GET", `/values/${SHEET_NAME}!A:A`, null, token);
  const map = {};
  (data.values || []).forEach((r, i) => { if (r[0] && i > 0) map[r[0]] = i + 1; });
  return map;
}

export function appToRow(app) {
  return [app.id, app.date, app.company, app.address||"", app.role,
    app.portal||"", app.pensum||"Vollzeit", app.type||"elektronisch",
    app.status||"applied", app.notes||"", app.link||"", new Date().toISOString()];
}

export async function appendApp(app, token) {
  await req("POST",
    `/values/${SHEET_NAME}!A:L:append?valueInputOption=RAW&insertDataOption=INSERT_ROWS`,
    { values: [appToRow(app)] },
    token
  );
}

export async function updateApp(app, rowNum, token) {
  await req("PUT",
    `/values/${SHEET_NAME}!A${rowNum}:L${rowNum}?valueInputOption=RAW`,
    { values: [appToRow(app)] },
    token
  );
}

export async function deleteApp(rowNum, token) {
  // Get sheet gid first
  const meta = await req("GET", "?fields=sheets.properties", null, token);
  const sheet = meta.sheets?.find(s => s.properties.title === SHEET_NAME);
  const sheetId = sheet?.properties?.sheetId ?? 0;
  await req("POST", ":batchUpdate", {
    requests: [{ deleteDimension: {
      range: { sheetId, dimension: "ROWS", startIndex: rowNum - 1, endIndex: rowNum }
    }}]
  }, token);
}
