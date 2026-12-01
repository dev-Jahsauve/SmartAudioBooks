import { NextRequest } from 'next/server';
import { getStore } from '@/lib/store';
import { verifyPassword } from '@/lib/password';
import { signSession, SESSION_COOKIE, SESSION_MAX_AGE } from '@/lib/session';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  const store = await getStore();
  let body: { email?: string; password?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: 'Requête invalide' }, { status: 400 });
  }

  const email = (body.email || '').trim().toLowerCase();
  const password = body.password || '';
  await store.reloadFromRemote();
  const user = store.getUserByEmail(email);

  if (!user || !verifyPassword(password, user.passwordHash)) {
    store.log('warn', 'auth.login_failed', `Échec de connexion pour ${email}`, user?.id ?? null);
    return Response.json({ error: 'Email ou mot de passe incorrect' }, { status: 401 });
  }
  if (user.banned) {
    return Response.json({ error: 'Ce compte a été suspendu' }, { status: 403 });
  }

  store.log('info', 'auth.login', `Connexion : ${email}`, user.id);
  const token = await signSession({ sub: user.id, email: user.email, role: user.role });
  const res = Response.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  res.headers.append(
    'Set-Cookie',
    `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_MAX_AGE}${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`
  );
  return res;
}
