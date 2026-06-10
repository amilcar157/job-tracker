const CLIENT_ID = "78710899795-r8vjmmm7e1aqo2e6556gbir60q2tu6go.apps.googleusercontent.com";
const SCOPES = "https://www.googleapis.com/auth/spreadsheets";

let tokenClient = null;
let _token = null;

function loadGis() {
  return new Promise((resolve) => {
    if (window.google?.accounts) { resolve(); return; }
    const s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client";
    s.onload = resolve;
    document.head.appendChild(s);
  });
}

export async function initAuth() {
  await loadGis();
  tokenClient = window.google.accounts.oauth2.initTokenClient({
    client_id: CLIENT_ID,
    scope: SCOPES,
    callback: () => {},
  });
}

export function requestToken(forceConsent = false) {
  return new Promise((resolve, reject) => {
    tokenClient.callback = (resp) => {
      if (resp.error) { reject(new Error(resp.error)); return; }
      _token = resp.access_token;
      // Store expiry
      sessionStorage.setItem("gtoken", _token);
      sessionStorage.setItem("gtoken_exp", Date.now() + (resp.expires_in - 60) * 1000);
      resolve(_token);
    };
    tokenClient.requestAccessToken({ prompt: forceConsent ? "consent" : "" });
  });
}

export function getStoredToken() {
  const t = sessionStorage.getItem("gtoken");
  const exp = parseInt(sessionStorage.getItem("gtoken_exp") || "0");
  if (t && Date.now() < exp) return t;
  return null;
}

export function clearToken() {
  _token = null;
  sessionStorage.removeItem("gtoken");
  sessionStorage.removeItem("gtoken_exp");
}
