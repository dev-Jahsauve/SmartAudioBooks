import { NextRequest } from 'next/server';
import { getStore } from '@/lib/store';
import { hashPassword } from '@/lib/password';
import { signSession, SESSION_COOKIE, SESSION_MAX_AGE } from '@/lib/session';

export const runtime = 'nodejs';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: NextRequest) {
  const store = await getStore();
  let body: { name?: string; email?: string; password?: string };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: 'Requête invalide' }, { status: 400 });
  }

  const name = (body.name || '').trim();
  const email = (body.email || '').trim().toLowerCase();
  const password = body.password || '';

  if (!name || name.length > 80) return Response.json({ error: 'Nom requis (80 caractères max)' }, { status: 400 });
  if (!EMAIL_RE.test(email)) return Response.json({ error: 'Adresse email invalide' }, { status: 400 });
  if (password.length < 8) return Response.json({ error: 'Le mot de passe doit contenir au moins 8 caractères' }, { status: 400 });

  if (store.getUserByEmail(email)) {
    store.log('warn', 'auth.register', 'Inscription refusée : email déjà utilisé', null, { email });
    return Response.json({ error: 'Un compte existe déjà avec cet email' }, { status: 409 });
  }

  const adminEmails = (process.env.ADMIN_EMAILS || '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  const isFirstUser = store.listUsers().length === 0;
  const role = isFirstUser || adminEmails.includes(email) ? 'admin' : 'user';

  const user = store.createUser(email, name, hashPassword(password), role);
  store.log('info', 'auth.register', `Nouveau compte créé : ${email}`, user.id, { role });
  await store.flushRemote();

  const token = await signSession({ sub: user.id, email: user.email, role: user.role });
  const res = Response.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  res.headers.append(
    'Set-Cookie',
    `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_MAX_AGE}${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`
  );
  return res;
}
