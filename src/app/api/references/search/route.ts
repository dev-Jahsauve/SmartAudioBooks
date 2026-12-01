import { NextRequest } from 'next/server';
import { getSessionUser, unauthorized, badRequest } from '@/lib/api-auth';
import { wikisourceSubpages } from '@/lib/wikisource';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const WIKISOURCE_API = 'https://fr.wikisource.org/w/api.php';

export async function GET(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return unauthorized();

  const q = (req.nextUrl.searchParams.get('q') || '').trim();
  if (q.length < 2) return badRequest('Recherche trop courte');

  const url =
    `${WIKISOURCE_API}?action=query&list=search&format=json&srlimit=8` +
    `&srsearch=${encodeURIComponent(q)}&srprop=snippet|wordcount`;

  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'SmartAudioBook/1.0 (+https://smartebooks.app)' },
      signal: AbortSignal.timeout(10000)
    });
    if (!res.ok) return Response.json({ error: 'Recherche indisponible pour le moment' }, { status: 502 });
    const data = (await res.json()) as {
      query?: { search?: { title: string; snippet: string; wordcount: number }[] };
    };
    const results = (data.query?.search || [])
      .filter((r) => !r.title.includes('/'))
      .map((r) => ({
        title: r.title,
        snippet: (r.snippet || '').replace(/<[^>]+>/g, ''),
        words: r.wordcount || 0,
        chapters: 0
      }));

    const candidates = results.filter((r) => r.words > 0 && r.words < 400).slice(0, 3);
    await Promise.all(
      candidates.map(async (r) => {
        const info = await wikisourceSubpages(r.title);
        if (info && info.titles.length >= 2) r.chapters = info.titles.length;
      })
    );

    return Response.json({ results, source: 'Wikisource — livres libres de droits' });
  } catch {
    return Response.json({ error: 'Recherche indisponible pour le moment' }, { status: 502 });
  }
}
