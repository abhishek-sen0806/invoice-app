import axios from 'axios';
import { getBaseUrl, isApiConfigured } from './config';

const baseURL = getBaseUrl();

const client = axios.create({
  baseURL: baseURL || undefined,
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * POST /Auth/Login — JSON body per Postman collection.
 */
export async function loginRequest({ email, password, rememberMe }) {
  const { data } = await client.post('/Auth/Login', {
    email,
    password,
    rememberMe: Boolean(rememberMe),
  });
  return data;
}

/**
 * POST /Auth/Signup — multipart/form-data per Postman collection.
 */
export async function signupRequest(fields, logoFile) {
  const formData = new FormData();
  formData.append('FirstName', fields.firstName);
  formData.append('LastName', fields.lastName);
  formData.append('Email', fields.email);
  formData.append('Password', fields.password);
  formData.append('CompanyName', fields.companyName);
  formData.append('Address', fields.address);
  formData.append('City', fields.city);
  formData.append('ZipCode', fields.zip);
  formData.append('Industry', fields.industry || '');
  formData.append('CurrencySymbol', fields.currencySymbol);
  if (logoFile) {
    formData.append('logo', logoFile);
  }

  const { data } = await client.post('/Auth/Signup', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}

function getErrorMessage(error, fallback) {
  if (error.response?.data == null) return fallback;
  const d = error.response.data;
  if (typeof d === 'string' && d.trim()) return d.trim();
  if (typeof d?.message === 'string') return d.message;
  if (typeof d?.title === 'string') return d.title;
  return fallback;
}

export function parseAuthError(error, fallback = 'Something went wrong. Try again.') {
  if (error.code === 'ERR_NETWORK' || !error.response) {
    return 'Could not reach the server. Check your connection and API URL.';
  }
  return getErrorMessage(error, fallback);
}

export { isApiConfigured };
