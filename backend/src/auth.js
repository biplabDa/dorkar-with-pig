'use strict';

const crypto = require('node:crypto');
const {
  CognitoIdentityProviderClient,
  SignUpCommand,
  AdminConfirmSignUpCommand,
  AdminUpdateUserAttributesCommand,
  ConfirmSignUpCommand,
  ResendConfirmationCodeCommand,
  InitiateAuthCommand,
  GetTokensFromRefreshTokenCommand,
  ForgotPasswordCommand,
  ConfirmForgotPasswordCommand,
} = require('@aws-sdk/client-cognito-identity-provider');

const cognito = new CognitoIdentityProviderClient({});
const clientId = process.env.COGNITO_CLIENT_ID;
const usernameSecret = process.env.COGNITO_USERNAME_SECRET;

function getCognitoUsername(mobile) {
  if (!usernameSecret) throw new Error('COGNITO_USERNAME_SECRET is missing.');
  const hash = crypto.createHmac('sha256', usernameSecret).update(mobile).digest('hex');
  return `u_${hash}`;
}

function response(statusCode, body) {
  return {
    statusCode,
    headers: {'content-type': 'application/json'},
    body: JSON.stringify(body),
  };
}

function parseBody(event) {
  try {
    return JSON.parse(event.body || '{}');
  } catch {
    const error = new Error('Request body must be valid JSON.');
    error.statusCode = 400;
    throw error;
  }
}

function normalizeMobile(value) {
  const digits = String(value || '').replace(/\D/g, '');
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
  throw Object.assign(new Error('Enter a valid 10-digit Indian mobile number.'), {statusCode: 400});
}

function requireString(value, label, maxLength = 200) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > maxLength) {
    throw Object.assign(new Error(`${label} is required.`), {statusCode: 400});
  }
  return value.trim();
}

function validatePassword(password, label = 'Password') {
  if (!/^\d{6}$/.test(password)) {
    throw Object.assign(new Error(`${label} must contain exactly six digits.`), {statusCode: 400});
  }
  return password;
}

function authError(error) {
  const code = error.name;
  const status = {
    UsernameExistsException: 409,
    NotAuthorizedException: 401,
    UserNotFoundException: 400,
    UserNotConfirmedException: 409,
    CodeMismatchException: 400,
    ExpiredCodeException: 400,
    InvalidPasswordException: 400,
    InvalidParameterException: 400,
    TooManyRequestsException: 429,
    LimitExceededException: 429,
    TooManyFailedAttemptsException: 429,
  }[code] || 400;

  // Keep login errors generic so the endpoint doesn't disclose account existence.
  const message = code === 'NotAuthorizedException' || code === 'UserNotFoundException'
    ? 'Mobile number or password is incorrect.'
    : code === 'UserNotConfirmedException'
      ? 'Confirm your mobile number before signing in.'
      : error.message || 'Authentication request failed.';
  return response(status, {error: message, code});
}

exports.handler = async event => {
  try {
    if (!clientId) {
      console.error('COGNITO_CLIENT_ID environment variable is missing.');
      return response(500, {error: 'Authentication service is not configured.'});
    }
    if (!usernameSecret) {
      console.error('COGNITO_USERNAME_SECRET environment variable is missing.');
      return response(500, {error: 'Authentication service is not configured.'});
    }
    const path = event.rawPath;
    const body = parseBody(event);
    const mobile = path === '/auth/refresh' ? null : normalizeMobile(body.mobile);

    if (path === '/auth/register') {
      const name = requireString(body.name, 'Name', 120);
      const password = validatePassword(requireString(body.password, 'Password', 6));
      const result = await cognito.send(new SignUpCommand({
        ClientId: clientId,
        Username: getCognitoUsername(mobile),
        Password: password,
        UserAttributes: [
          {Name: 'name', Value: name},
          {Name: 'phone_number', Value: mobile},
        ],
      }));
      if (!result.UserConfirmed) {
        await cognito.send(new AdminConfirmSignUpCommand({
          UserPoolId: process.env.COGNITO_USER_POOL_ID,
          Username: getCognitoUsername(mobile),
        }));
      }
      await cognito.send(new AdminUpdateUserAttributesCommand({
        UserPoolId: process.env.COGNITO_USER_POOL_ID,
        Username: getCognitoUsername(mobile),
        UserAttributes: [{Name: 'phone_number_verified', Value: 'true'}],
      }));
      return response(201, {
        confirmed: true,
        destination: mobile.replace(/^(\+\d{2})\d+(\d{2})$/, '$1••••••$2'),
        message: 'Account created and confirmed.',
      });
    }

    if (path === '/auth/confirm-registration') {
      await cognito.send(new ConfirmSignUpCommand({
        ClientId: clientId,
        Username: getCognitoUsername(mobile),
        ConfirmationCode: requireString(body.code, 'Confirmation code', 12),
      }));
      return response(200, {message: 'Mobile number confirmed. You can now sign in with your password.'});
    }

    if (path === '/auth/resend-confirmation') {
      await cognito.send(new ResendConfirmationCodeCommand({ClientId: clientId, Username: getCognitoUsername(mobile)}));
      return response(200, {message: 'A new confirmation code was sent.'});
    }

    if (path === '/auth/login') {
      const password = validatePassword(requireString(body.password, 'Password', 6));
      const result = await cognito.send(new InitiateAuthCommand({
        AuthFlow: 'USER_PASSWORD_AUTH',
        ClientId: clientId,
        AuthParameters: {USERNAME: getCognitoUsername(mobile), PASSWORD: password},
      }));
      if (!result.AuthenticationResult) {
        return response(409, {error: 'Additional sign-in verification is required.', challenge: result.ChallengeName});
      }
      const tokens = result.AuthenticationResult;
      return response(200, {
        accessToken: tokens.AccessToken,
        idToken: tokens.IdToken,
        refreshToken: tokens.RefreshToken,
        expiresIn: tokens.ExpiresIn,
        tokenType: tokens.TokenType,
      });
    }

    if (path === '/auth/forgot-password') {
      await cognito.send(new ForgotPasswordCommand({ClientId: clientId, Username: getCognitoUsername(mobile)}));
      return response(200, {message: 'If the account exists, a password reset code was sent to its verified mobile number.'});
    }

    if (path === '/auth/reset-password') {
      const password = validatePassword(requireString(body.password, 'New password', 6), 'New password');
      await cognito.send(new ConfirmForgotPasswordCommand({
        ClientId: clientId,
        Username: getCognitoUsername(mobile),
        ConfirmationCode: requireString(body.code, 'Reset code', 12),
        Password: password,
      }));
      return response(200, {message: 'Password updated. Sign in with your new password.'});
    }

    if (path === '/auth/refresh') {
      const refreshToken = requireString(body.refreshToken, 'Refresh token', 8192);
      const rotationEnabled = process.env.COGNITO_REFRESH_TOKEN_ROTATION === 'true';
      const result = rotationEnabled
        ? await cognito.send(new GetTokensFromRefreshTokenCommand({ClientId: clientId, RefreshToken: refreshToken}))
        : await cognito.send(new InitiateAuthCommand({
          AuthFlow: 'REFRESH_TOKEN_AUTH',
          ClientId: clientId,
          AuthParameters: {REFRESH_TOKEN: refreshToken},
        }));
      const tokens = result.AuthenticationResult;
      return response(200, {
        accessToken: tokens.AccessToken,
        idToken: tokens.IdToken,
        ...(tokens.RefreshToken ? {refreshToken: tokens.RefreshToken} : {}),
        expiresIn: tokens.ExpiresIn,
        tokenType: tokens.TokenType,
      });
    }

    return response(404, {error: 'Route not found.'});
  } catch (error) {
    if (error.statusCode) return response(error.statusCode, {error: error.message});
    console.error('Authentication request failed:', error.name || 'UnknownError');
    return authError(error);
  }
};
