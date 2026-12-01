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
  if (!book) return Response.json({ error: 'Livre introuvable' }, { status: 404 });

  const isOwner = book.userId === user.id;
  if (!isOwner && book.visibility !== 'public') return forbidden();

  const progress = isOwner ? store.getProgress(book.id, user.id) : null;

  return Response.json({
    book: {
      id: book.id,
      title: book.title,
      author: book.author,
      category: book.category,
      language: book.language,
      wordCount: book.wordCount,
      chapterCount: book.chapters.length,
      coverHue: book.coverHue,
      source: book.source,
      visibility: book.visibility,
      demo: book.demo,
      isOwner,
      chapters: book.chapters.map((c) => ({
        id: c.id,
        index: c.index,
        title: c.title,
        wordCount: c.wordCount,
        text: c.text
      })),
      progress: progress
        ? {
            chapterIndex: progress.chapterIndex,
            position: progress.position,
            duration: progress.duration,
            mode: progress.mode,
            updatedAt: progress.updatedAt
          }
        : null
    }
  });
}

export async function PATCH(req: NextRequest, ctx: { params: { id: string } }) {
  const user = await getSessionUser();
  if (!user) return unauthorized();
  const store = await getStore();
  const book = store.getBook(ctx.params.id);
  if (!book) return Response.json({ error: 'Livre introuvable' }, { status: 404 });
  if (book.userId !== user.id && user.role !== 'admin') return forbidden();

  const body = await req.json().catch(() => ({}));
  const patch: Record<string, unknown> = {};
  if (typeof body.title === 'string' && body.title.trim()) patch.title = body.title.trim().slice(0, 160);
  if (typeof body.category === 'string') patch.category = body.category;
  if (body.visibility === 'public' || body.visibility === 'private') patch.visibility = body.visibility;

  store.updateBook(book.id, patch);
  if (patch.visibility) {
    store.log('info', 'book.visibility', `Visibilité du livre « ${book.title} » → ${patch.visibility}`, user.id);
  }
  return Response.json({ ok: true });
}

export async function DELETE(_req: NextRequest, ctx: { params: { id: string } }) {
  const user = await getSessionUser();
  if (!user) return unauthorized();
  const store = await getStore();
  const book = store.getBook(ctx.params.id);
  if (!book) return Response.json({ error: 'Livre introuvable' }, { status: 404 });
  if (book.userId !== user.id && user.role !== 'admin') return forbidden();
  if (book.demo) return Response.json({ error: 'Le livre du catalogue ne peut pas être supprimé' }, { status: 403 });

  store.deleteBook(book.id);
  store.log('info', 'book.delete', `Livre supprimé : ${book.title}`, user.id);
  await store.flushRemote();
  return Response.json({ ok: true });
}
