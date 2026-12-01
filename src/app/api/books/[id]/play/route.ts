import { NextRequest } from 'next/server';
import { getStore } from '@/lib/store';
import { getSessionUser, unauthorized, forbidden } from '@/lib/api-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(_req: NextRequest, ctx: { params: { id: string } }) {
  const user = await getSessionUser();
  if (!user) return unauthorized();
  const store = await getStore();
  const book = store.getBook(ctx.params.id);
  if (!book) return forbidden();
  if (book.userId !== user.id && book.visibility !== 'public') return forbidden();

  store.updateBook(book.id, { playCount: book.playCount + 1 });
  return Response.json({ ok: true });
}
