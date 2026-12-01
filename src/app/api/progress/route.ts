import { getSessionUser, unauthorized } from '@/lib/api-auth';
import { getStore } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getSessionUser();
  if (!user) return unauthorized();
  const store = await getStore();
  const items = store
    .listProgressForUser(user.id)
    .map((p) => {
      const book = store.getBook(p.bookId);
      if (!book) return null;
      return {
        book: {
          id: book.id,
          title: book.title,
          author: book.author,
          coverHue: book.coverHue,
          chapterCount: book.chapters.length,
          wordCount: book.wordCount
        },
        chapterIndex: p.chapterIndex,
        position: p.position,
        duration: p.duration,
        updatedAt: p.updatedAt
      };
    })
    .filter(Boolean)
    .slice(0, 30);
  return Response.json({ items });
}
