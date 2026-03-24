import { apiRequest } from '../../lib/api';
import type { AuthSession, AuthUser } from './types';

type LoginPayload = {
  email: string;
  password: string;
  device_id: string;
  device_name: string;
  platform: string;
};

const DEFAULT_DEVICE_ID = '12ccde3c-77cc-4b77-ad2e-abad7dece151';

function readNestedValue(source: unknown, path: string[]) {
  let current: unknown = source;

  for (const key of path) {
    if (!current || typeof current !== 'object' || !(key in current)) {
      return null;
    }

    current = current[key as keyof typeof current];
  }

  return current;
}

function extractToken(payload: unknown): string | null {
  const candidates = [
    ['token'],
    ['plainTextToken'],
    ['access_token'],
    ['data', 'token'],
    ['data', 'plainTextToken'],
    ['data', 'access_token'],
    ['data', 'data', 'token'],
    ['authorisation', 'token'],
    ['authorization', 'token'],
  ];

  for (const path of candidates) {
    const value = readNestedValue(payload, path);
    if (typeof value === 'string' && value.trim()) {
      return value;
    }
  }

  return null;
}

function looksLikeUser(value: unknown): value is AuthUser {
  return Boolean(value && typeof value === 'object' && ('id' in value || 'email' in value || 'name' in value));
}

function extractUser(payload: unknown): AuthUser | null {
  const candidates = [
    ['user'],
    ['student'],
    ['data', 'user'],
    ['data', 'student'],
    ['data'],
  ];

  for (const path of candidates) {
    const value = readNestedValue(payload, path);
    if (looksLikeUser(value)) {
      return value;
    }
  }

  return null;
}

function createSession(payload: unknown): AuthSession {
  return {
    token: extractToken(payload),
    user: extractUser(payload),
    raw: payload,
  };
}

export async function loginRequest(credentials: LoginPayload) {
  const payload = await apiRequest<unknown>('/api/auth/login', {
    method: 'POST',
    headers: {
      'X-Device-Id': credentials.device_id,
    },
    body: credentials,
  });

  return createSession(payload);
}

export async function logoutRequest(token?: string | null) {
  return apiRequest<unknown>('/api/auth/logout', {
    method: 'POST',
    token,
  });
}

export function createLoginPayload(email: string, password: string): LoginPayload {
  return {
    email,
    password,
    device_id: DEFAULT_DEVICE_ID,
    device_name: 'iphone 16',
    platform: 'ios',
  };
}
