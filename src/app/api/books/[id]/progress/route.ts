import { NextRequest } from 'next/server';
import { getStore } from '@/lib/store';
import { getSessionUser, unauthorized, forbidden } from '@/lib/api-auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(_req: NextRequest, ctx: { params: { id: string } }) {
  const user = await getSessionUser();
  if (!user) return unauthorized();
  const store = await getStore();
  const book = store.getBook(ctx.params.id);
  if (!book || book.userId !== user.id) return forbidden();
  const progress = store.getProgress(book.id, user.id);
  return Response.json({ progress });
}

export async function PUT(req: NextRequest, ctx: { params: { id: string } }) {
  const user = await getSessionUser();
  if (!user) return unauthorized();
  const store = await getStore();
  const book = store.getBook(ctx.params.id);
  if (!book || book.userId !== user.id) return forbidden();

  const body = await req.json().catch(() => null);
  if (!body) return Response.json({ error: 'Requête invalide' }, { status: 400 });

  const chapterIndex = Math.max(0, Math.min(book.chapters.length - 1, Number(body.chapterIndex) || 0));
  const progress = store.setProgress({
    bookId: book.id,
    userId: user.id,
    chapterIndex,
    position: Math.max(0, Number(body.position) || 0),
    duration: Math.max(0, Number(body.duration) || 0),
    mode: body.mode === 'audio' ? 'audio' : 'speech'
  });
  return Response.json({ progress: { chapterIndex, position: progress.position, updatedAt: progress.updatedAt } });
}
