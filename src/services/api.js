import * as Keychain from 'react-native-keychain';
import {API_BASE_URL} from '../config/backend';

const KEYCHAIN_SERVICE = 'com.dorkarapp.auth';
let refreshing;
let activeApiRequests = 0;
const apiLoadingListeners = new Set();

function publishApiLoading() {
  const loading = activeApiRequests > 0;
  apiLoadingListeners.forEach(listener => listener(loading));
}

export function subscribeApiLoading(listener) {
  apiLoadingListeners.add(listener);
  listener(activeApiRequests > 0);
  return () => apiLoadingListeners.delete(listener);
}

async function readTokens() {
  const credentials = await Keychain.getGenericPassword({service: KEYCHAIN_SERVICE});
  if (!credentials) return null;
  try {
    return JSON.parse(credentials.password);
  } catch {
    await Keychain.resetGenericPassword({service: KEYCHAIN_SERVICE});
    return null;
  }
}

async function saveTokens(tokens) {
  const previous = await readTokens();
  await Keychain.setGenericPassword(
    'dorkar',
    JSON.stringify({...previous, ...tokens}),
    {service: KEYCHAIN_SERVICE},
  );
}

export async function clearSession() {
  await Keychain.resetGenericPassword({service: KEYCHAIN_SERVICE});
}

async function rawRequest(path, {method = 'GET', body, token} = {}) {
  activeApiRequests += 1;
  publishApiLoading();
  try {
    if (API_BASE_URL.includes('YOUR_API_ID')) {
      throw new Error('Connect the app to the deployed API by setting src/config/backend.js.');
    }
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? {Authorization: `Bearer ${token}`} : {}),
      },
      ...(body ? {body: JSON.stringify(body)} : {}),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(data.error || `Request failed (${response.status}).`);
      error.status = response.status;
      error.code = data.code;
      throw error;
    }
    return data;
  } finally {
    activeApiRequests = Math.max(0, activeApiRequests - 1);
    publishApiLoading();
  }
}

export async function authRequest(path, body) {
  return rawRequest(path, {method: 'POST', body});
}

export async function establishSession(credentials) {
  await Keychain.setGenericPassword('dorkar', JSON.stringify(credentials), {service: KEYCHAIN_SERVICE});
}

async function refreshSession() {
  if (!refreshing) {
    refreshing = (async () => {
      const tokens = await readTokens();
      if (!tokens?.refreshToken) return null;
      const updated = await rawRequest('/auth/refresh', {
        method: 'POST', body: {refreshToken: tokens.refreshToken},
      });
      await saveTokens(updated);
      return updated.idToken;
    })().finally(() => { refreshing = null; });
  }
  return refreshing;
}

export async function apiRequest(path, {method = 'GET', body} = {}) {
  console.log('API Request:', path, {method, body});
  let tokens = await readTokens();
  if (!tokens?.idToken) throw new Error('Please sign in again to continue.');
  try {
    console.log('API Request:', path, {method, body});
    return await rawRequest(path, {method, body, token: tokens.idToken});
  } catch (error) {
    if (error.status !== 401) throw error;
    try {
      tokens = await refreshSession();
      if (!tokens) throw error;
      return await rawRequest(path, {method, body, token: tokens});
    } catch {
      await clearSession();
      throw new Error('Your session has expired. Please sign in again.');
    }
  }
}

export async function restoreSession() {
  const tokens = await readTokens();
  if (!tokens?.refreshToken) return false;
  try {
    await refreshSession();
    return await apiRequest('/me');
  } catch {
    await clearSession();
    return false;
  }
}
