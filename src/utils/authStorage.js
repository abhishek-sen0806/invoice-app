export function persistSession(payload, rememberMe) {
  const { token, user, company } = payload;
  const primary = rememberMe ? localStorage : sessionStorage;
  const secondary = rememberMe ? sessionStorage : localStorage;

  secondary.removeItem('token');
  secondary.removeItem('user');
  secondary.removeItem('company');

  primary.setItem('token', token);
  primary.setItem('user', JSON.stringify(user ?? null));
  primary.setItem('company', JSON.stringify(company ?? null));
}

export function getToken() {
  return localStorage.getItem('token') || sessionStorage.getItem('token');
}

export function clearSession() {
  ['token', 'user', 'company'].forEach((k) => {
    localStorage.removeItem(k);
    sessionStorage.removeItem(k);
  });
}

function readCompany() {
  const raw = localStorage.getItem('company') || sessionStorage.getItem('company');
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function getCompany() {
  return readCompany();
}

export function getCurrencySymbol() {
  return readCompany()?.currencySymbol ?? '$';
}
