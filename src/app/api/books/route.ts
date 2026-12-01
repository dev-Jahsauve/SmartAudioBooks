import { NextRequest } from 'next/server';
import { getStore } from '@/lib/store';
import { getSessionUser, unauthorized } from '@/lib/api-auth';
import { extractFromUpload, fetchUrlText, detectLanguage } from '@/lib/extract';
import { expandWikisourceBook } from '@/lib/wikisource';
import { makeChapters } from '@/lib/store/catalog';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

function hashHue(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i++) h = (h * 31 + input.charCodeAt(i)) >>> 0;
  return h % 360;
}

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return unauthorized();
  const store = await getStore();
  const scope = req.nextUrl.searchParams.get('scope') || 'mine';

  let books;
  if (scope === 'public') {
    books = store.listBooks({ demo: true });
    const shared = store
      .listBooks()
      .filter((b) => b.userId && b.userId !== user.id && b.visibility === 'public');
    books = [
      ...books,
      ...shared.map((b) => ({ ...b, ownerName: b.userId ? store.getUser(b.userId)?.name || null : null }))
    ];
  } else {
    books = store.listBooks({ userId: user.id }).filter((b) => !b.demo);
  }

  return Response.json({
    books: books.map((b) => ({
      id: b.id,
      title: b.title,
      author: b.author,
      category: b.category,
      language: b.language,
      wordCount: b.wordCount,
      chapterCount: b.chapters.length,
      coverHue: b.coverHue,
      source: b.source,
      visibility: b.visibility,
      demo: b.demo,
      playCount: b.playCount,
      createdAt: b.createdAt,
      ownerName: (b as { ownerName?: string | null }).ownerName ?? null
    }))
  });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return unauthorized();
  const store = await getStore();

  const contentType = req.headers.get('content-type') || '';

  try {
    let title: string | undefined;
    let author: string | undefined;
    let category = 'Autre';
    let text = '';
    let source: string;

    if (contentType.includes('multipart/form-data')) {
      const form = await req.formData();
      const file = form.get('file') as File | null;
      if (!file) return Response.json({ error: 'Aucun fichier reçu' }, { status: 400 });
      if (file.size > MAX_UPLOAD_BYTES)
        return Response.json(
          { error: 'Fichier trop volumineux (4 Mo maximum). Pour un document plus long, utilisez l’onglet « Coller un texte » ou l’URL du document.' },
          { status: 413 }
        );
      title = (form.get('title') as string) || undefined;
      author = (form.get('author') as string) || undefined;
      category = (form.get('category') as string) || 'Autre';
      const ext = file.name.split('.').pop()?.toLowerCase() || 'txt';
      source = ['pdf', 'epub', 'docx', 'txt', 'md'].includes(ext) ? ext : 'txt';
      const result = await extractFromUpload(file);
      text = result.text;
      if (!title) title = result.title || file.name.replace(/\.[^.]+$/, '');
      if (!author) author = result.author || 'Auteur inconnu';
    } else {
      const body = await req.json();
      category = body.category || 'Autre';
      title = body.title || undefined;
      author = body.author || undefined;
      if (body.mode === 'url') {
        source = 'url';
        const result = await fetchUrlText(String(body.url || ''));
        text = result.text;
        if (!title) title = result.title || 'Document web';
        if (!author) author = 'Source web';
        const wikiMatch = String(body.url || '').match(/^https:\/\/fr\.wikisource\.org\/api\/rest_v1\/page\/html\/([^?#]+)/);
        if (wikiMatch && text.length < 2500) {
          const pageTitle = decodeURIComponent(wikiMatch[1]).replace(/_/g, ' ');
          const expanded = await expandWikisourceBook(pageTitle);
          if (expanded && expanded.text.length > text.length) text = expanded.text;
        }
      } else if (body.mode === 'text') {
        source = 'text';
        text = String(body.text || '');
        if (!title) title = 'Texte importé';
        if (!author) author = 'Auteur inconnu';
      } else {
        return Response.json({ error: "Mode d'import inconnu" }, { status: 400 });
      }
    }

    text = text.trim();
    if (text.length < 100) {
      return Response.json(
        { error: 'Le document ne contient pas assez de texte exploitable (100 caractères minimum).' },
        { status: 422 }
      );
    }
    if (text.length > 2000000) text = text.slice(0, 2000000);

    const chapters = makeChapters(text, detectLanguage(text));
    if (!chapters.length) {
      return Response.json({ error: 'Impossible de découper ce document en chapitres' }, { status: 422 });
    }

    const book = store.createBook({
      userId: user.id,
      title: title!.slice(0, 160),
      author: (author || 'Auteur inconnu').slice(0, 120),
      category,
      language: detectLanguage(text),
      source: source as 'pdf' | 'epub' | 'docx' | 'txt' | 'url' | 'text',
      coverHue: hashHue(title!),
      visibility: 'private',
      demo: false,
      status: 'ready',
      wordCount: chapters.reduce((s, c) => s + c.wordCount, 0),
      chapters
    });

    store.log('info', 'book.create', `Livre importé : ${book.title} (${book.chapters.length} chapitres)`, user.id, {
      source,
      words: book.wordCount
    });
    await store.flushRemote();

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
        demo: false,
        playCount: 0,
        createdAt: book.createdAt
      }
    });
  } catch (e) {
    store.log('error', 'book.import_failed', e instanceof Error ? e.message : 'Import échoué', user.id);
    return Response.json({ error: e instanceof Error ? e.message : 'Import impossible' }, { status: 400 });
  }
}
