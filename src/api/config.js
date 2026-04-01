const raw = import.meta.env.VITE_API_BASE_URL?.trim() ?? '';

export function getBaseUrl() {
  return raw.replace(/\/$/, '');
}

export function isApiConfigured() {
  return Boolean(getBaseUrl());
}
