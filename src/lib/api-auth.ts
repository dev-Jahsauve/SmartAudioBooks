import { cookies } from 'next/headers';
import { verifySession, SESSION_COOKIE } from './session';
import { getStore } from './store';
import type { User } from './store/types';

export async function getSessionUser(): Promise<User | null> {
  const token = cookies().get(SESSION_COOKIE)?.value;
  const payload = await verifySession(token);
  if (!payload) return null;
  let store = await getStore();
  let user = store.getUser(payload.sub);
  if (!user) {
    await store.reloadFromRemote();
    user = store.getUser(payload.sub);
  }
  if (!user || user.banned) return null;
  return user;
}

export function unauthorized() {
  return Response.json({ error: 'Authentification requise' }, { status: 401 });
}

export function forbidden() {
  return Response.json({ error: 'Accès refusé' }, { status: 403 });
}

export function badRequest(message: string) {
  return Response.json({ error: message }, { status: 400 });
}
