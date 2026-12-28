import * as Keychain from 'react-native-keychain';
import {API_BASE_URL} from '../config/backend';

const KEYCHAIN_SERVICE = 'com.dorkarapp.auth';
const BIOMETRIC_SERVICE = 'com.dorkarapp.auth.biometric';
const BIOMETRIC_PREFERENCE_SERVICE = 'com.dorkarapp.auth.biometric.preference';
let refreshing;
let sessionTokens = null;
let biometricEnabled = null;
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
  if (sessionTokens) return sessionTokens;
  if (biometricEnabled === true) return null;
  const credentials = await Keychain.getGenericPassword({service: KEYCHAIN_SERVICE});
  if (!credentials) return null;
  try {
    sessionTokens = JSON.parse(credentials.password);
    return sessionTokens;
  } catch {
    await Keychain.resetGenericPassword({service: KEYCHAIN_SERVICE});
    return null;
  }
}

async function writeBiometricTokens(tokens, promptTitle = 'Protect your Dorkar sign-in') {
  await Keychain.setGenericPassword('dorkar', JSON.stringify(tokens), {
    service: BIOMETRIC_SERVICE,
    accessControl: Keychain.ACCESS_CONTROL.BIOMETRY_CURRENT_SET,
    authenticationPrompt: {
      title: promptTitle,
      subtitle: 'Use your device biometric to protect this session.',
      cancel: 'Cancel',
    },
  });
}

async function saveTokens(tokens) {
  const previous = sessionTokens || await readTokens();
  const updated = {...previous, ...tokens};
  sessionTokens = updated;
  if (biometricEnabled) {
    // Persist only refresh-token rotation. Normal access-token refreshes stay in memory,
    // so the biometric prompt is not repeated for routine API calls.
    if (tokens.refreshToken && tokens.refreshToken !== previous?.refreshToken) {
      await writeBiometricTokens(updated, 'Update protected Dorkar sign-in');
    }
    return;
  }
  await Keychain.setGenericPassword('dorkar', JSON.stringify(updated), {service: KEYCHAIN_SERVICE});
}

export async function clearSession() {
  sessionTokens = null;
  biometricEnabled = false;
  await Promise.all([
    Keychain.resetGenericPassword({service: KEYCHAIN_SERVICE}),
    Keychain.resetGenericPassword({service: BIOMETRIC_SERVICE}),
    Keychain.resetGenericPassword({service: BIOMETRIC_PREFERENCE_SERVICE}),
  ]);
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
  sessionTokens = credentials;
  biometricEnabled = false;
  await Promise.all([
    Keychain.resetGenericPassword({service: BIOMETRIC_SERVICE}),
    Keychain.resetGenericPassword({service: BIOMETRIC_PREFERENCE_SERVICE}),
  ]);
  await Keychain.setGenericPassword('dorkar', JSON.stringify(credentials), {service: KEYCHAIN_SERVICE});
}

export async function saveSessionProfile(profile) {
  const tokens = await readTokens();
  if (!tokens) return;
  const updated = {...tokens, profile: {role: profile.role}};
  sessionTokens = updated;
  if (biometricEnabled) return;
  await Keychain.setGenericPassword('dorkar', JSON.stringify(updated), {service: KEYCHAIN_SERVICE});
}

export async function getBiometricType() {
  return Keychain.getSupportedBiometryType();
}

export async function isBiometricLoginEnabled() {
  const preference = await Keychain.getGenericPassword({service: BIOMETRIC_PREFERENCE_SERVICE});
  biometricEnabled = Boolean(preference?.password === 'enabled');
  return biometricEnabled;
}

export async function enableBiometricLogin() {
  const biometricType = await Keychain.getSupportedBiometryType();
  if (!biometricType) throw new Error('This device does not have biometric authentication available.');
  const tokens = await readTokens();
  if (!tokens?.refreshToken) throw new Error('Sign in with your password before enabling biometric login.');

  await writeBiometricTokens(tokens);
  await Keychain.setGenericPassword('dorkar', 'enabled', {service: BIOMETRIC_PREFERENCE_SERVICE});
  await Keychain.resetGenericPassword({service: KEYCHAIN_SERVICE});
  biometricEnabled = true;
  sessionTokens = tokens;
}

export async function unlockBiometricSession() {
  if (!(await isBiometricLoginEnabled())) {
    throw new Error('Biometric login has not been enabled on this device.');
  }
  const credentials = await Keychain.getGenericPassword({
    service: BIOMETRIC_SERVICE,
    authenticationPrompt: {
      title: 'Sign in to Dorkar',
      subtitle: 'Authenticate to continue to your account.',
      cancel: 'Use password',
    },
  });
  if (!credentials) throw new Error('No protected sign-in was found. Please sign in with your password.');

  try {
    sessionTokens = JSON.parse(credentials.password);
  } catch {
    await clearSession();
    throw new Error('The saved sign-in is invalid. Please sign in with your password.');
  }
  if (!sessionTokens?.refreshToken) {
    await clearSession();
    throw new Error('The saved sign-in has expired. Please sign in with your password.');
  }

  const refreshedIdToken = await refreshSession();
  const profile = await apiRequest('/me');
  sessionTokens = {...sessionTokens, idToken: refreshedIdToken, profile: {role: profile.role}};
  return profile;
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
  if (await isBiometricLoginEnabled()) return false;
  const tokens = await readTokens();
  if (!tokens?.idToken || !tokens?.refreshToken) return false;
  if (tokens.profile?.role) return tokens.profile;
  try {
    await refreshSession();
    const profile = await apiRequest('/me');
    await saveSessionProfile(profile);
    return profile;
  } catch {
    await clearSession();
    return false;
  }
}
