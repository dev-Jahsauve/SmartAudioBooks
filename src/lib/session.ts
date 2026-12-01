import { SignJWT, jwtVerify } from 'jose';
import type { SessionPayload } from './store/types';

export const SESSION_COOKIE = 'sab_session';
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7;

function secret(): Uint8Array {
  const value = process.env.SESSION_SECRET || 'smartaudiobook-dev-secret-change-me';
  return new TextEncoder().encode(value);
}

export async function signSession(payload: SessionPayload): Promise<string> {
  return new SignJWT({ email: payload.email, role: payload.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(secret());
}

export async function verifySession(token: string | undefined | null): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    if (!payload.sub) return null;
    return {
      sub: payload.sub,
      email: (payload.email as string) || '',
      role: (payload.role as SessionPayload['role']) || 'user'
    };
  } catch {
    return null;
  }
}
