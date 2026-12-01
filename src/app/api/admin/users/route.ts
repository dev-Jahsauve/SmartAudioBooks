import { NextRequest } from 'next/server';
import { getSessionUser, unauthorized, forbidden, badRequest } from '@/lib/api-auth';
import { getStore } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getSessionUser();
  if (!user) return unauthorized();
  if (user.role !== 'admin') return forbidden();
  const store = await getStore();
  return Response.json({
    users: store.listUsers().map((u) => ({
      id: u.id,
      email: u.email,
      name: u.name,
      role: u.role,
      banned: u.banned,
      createdAt: u.createdAt,
      bookCount: store.listBooks({ userId: u.id }).length
    }))
  });
}

export async function PATCH(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return unauthorized();
  if (user.role !== 'admin') return forbidden();
  const store = await getStore();

  const body = await req.json().catch(() => null);
  if (!body || typeof body.id !== 'string') return badRequest('Identifiant requis');
  if (body.id === user.id) return badRequest('Vous ne pouvez pas modifier votre propre compte');

  const patch: { role?: 'user' | 'admin'; banned?: boolean } = {};
  if (body.role === 'admin' || body.role === 'user') patch.role = body.role;
  if (typeof body.banned === 'boolean') patch.banned = body.banned;
  if (!Object.keys(patch).length) return badRequest('Aucune modification fournie');

  const updated = store.updateUser(body.id, patch);
  if (!updated) return Response.json({ error: 'Utilisateur introuvable' }, { status: 404 });
  store.log('info', 'admin.user_update', `Compte ${updated.email} modifié (${JSON.stringify(patch)})`, user.id);
  await store.flushRemote();
  return Response.json({ ok: true });
}
