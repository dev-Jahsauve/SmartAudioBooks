const WIKI_API = 'https://fr.wikisource.org/w/api.php';
const WIKI_REST = 'https://fr.wikisource.org/api/rest_v1/page/html/';
const UA = 'SmartAudioBook/1.0 (+https://smartebooks.app)';

const ROMAN: Record<string, number> = {
  I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10,
  XI: 11, XII: 12, XIII: 13, XIV: 14, XV: 15, XVI: 16, XVII: 17, XVIII: 18,
  XIX: 19, XX: 20, XXI: 21, XXII: 22, XXIII: 23, XXIV: 24, XXV: 25, XXVI: 26,
  XXVII: 27, XXVIII: 28, XXIX: 29, XXX: 30, XXXI: 31, XXXII: 32, XXXIII: 33,
  XXXIV: 34, XXXV: 35, XXXVI: 36, XXXVII: 37, XXXVIII: 38, XXXIX: 39, XL: 40
};

const ORDINALS: [RegExp, number][] = [
  [/premi[eè]re|premier/, 1], [/deuxi[eè]me/, 2], [/troisi[eè]me/, 3],
  [/quatri[eè]me/, 4], [/cinqui[eè]me/, 5], [/sixi[eè]me/, 6],
  [/septi[eè]me/, 7], [/huiti[eè]me/, 8], [/neuvi[eè]me/, 9],
  [/dixi[eè]me/, 10], [/onzi[eè]me/, 11], [/douzi[eè]me/, 12],
  [/treizi[eè]me/, 13], [/quatorzi[eè]me/, 14], [/quinzi[eè]me/, 15],
  [/seizi[eè]me/, 16], [/dix-septi[eè]me/, 17], [/dix-huiti[eè]me/, 18],
  [/dix-neuvi[eè]me/, 19], [/vingti[eè]me/, 20]
];

function segmentKey(seg: string): { n?: number; s: string } {
  const t = seg.trim().toLowerCase();
  const bare = t.replace(/^(chapitre|partie|livre|acte|sc[eè]ne)\s+/i, '').trim();
  if (/^[ivxlcdm]+$/i.test(bare) && ROMAN[bare.toUpperCase()] !== undefined)
    return { n: ROMAN[bare.toUpperCase()], s: t };
  if (/^\d+$/.test(bare)) return { n: parseInt(bare, 10), s: t };
  for (const [re, n] of ORDINALS) if (re.test(t)) return { n, s: t };
  return { s: t };
}

function compareTitles(a: string, b: string): number {
  const as = a.split('/');
  const bs = b.split('/');
  for (let i = 0; i < Math.max(as.length, bs.length); i++) {
    if (as[i] === undefined) return -1;
    if (bs[i] === undefined) return 1;
    if (as[i] === bs[i]) continue;
    const ka = segmentKey(as[i]);
    const kb = segmentKey(bs[i]);
    if (ka.n !== undefined && kb.n !== undefined) return ka.n - kb.n;
    if (ka.n !== undefined) return -1;
    if (kb.n !== undefined) return 1;
    return ka.s.localeCompare(kb.s, 'fr');
  }
  return 0;
}

interface SubpageInfo {
  titles: string[];
  branches: number;
}

export async function wikisourceSubpages(pageTitle: string): Promise<SubpageInfo | null> {
  const url =
    `${WIKI_API}?action=query&generator=allpages&format=json` +
    `&gapprefix=${encodeURIComponent(pageTitle + '/')}&gapnamespace=0&gaplimit=500` +
    `&prop=info`;
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': UA },
      signal: AbortSignal.timeout(10000)
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      query?: { pages?: Record<string, { title: string; length?: number }> };
    };
    const pages = Object.values(data.query?.pages || {});
    if (pages.length < 2) return null;
    const titles = pages.map((p) => p.title).sort(compareTitles);
    const branches = new Set(titles.map((t) => t.split('/')[1] || '')).size;
    return { titles, branches };
  } catch {
    return null;
  }
}

async function fetchPageText(title: string): Promise<string> {
  const res = await fetch(WIKI_REST + encodeURIComponent(title.replace(/ /g, '_')), {
    headers: { 'User-Agent': UA },
    signal: AbortSignal.timeout(15000)
  });
  if (!res.ok) return '';
  const html = await res.text();
  const { stripHtml } = await import('./extract');
  return stripHtml(html)
    .split('\n')
    .filter((l) => {
      const t = l.trim();
      if (!t) return true;
      if (/^[[<{,]/.test(t)) return false;
      if (/\[\[File:|\[\[Fichier:/i.test(t)) return false;
      if (/data-mw|mw:Transclusion|mw:PageProp|\\"wt\\"|\.djvu|\.jpg|\.svg/i.test(t)) return false;
      return true;
    })
    .join('\n');
}

function cleanPart(text: string, pageTitle: string): string {
  return text
    .split('\n')
    .filter((line) => {
      const l = line.trim();
      if (!l) return true;
      if (l === pageTitle) return false;
      if (/[\u25c4\u25ba]/.test(l)) return false;
      if (/\u0152uvres compl\u00e8tes/i.test(l)) return false;
      if (/libraire-\u00e9diteur/i.test(l)) return false;
      return true;
    })
    .join('\n');
}

export async function expandWikisourceBook(
  pageTitle: string
): Promise<{ text: string; chapterCount: number } | null> {
  const info = await wikisourceSubpages(pageTitle);
  if (!info) return null;

  const whole = info.titles.find((t) => /texte entier$/i.test(t));
  if (whole) {
    const t = await fetchPageText(whole);
    if (t.length > 20000) return { text: t, chapterCount: 1 };
  }

  let titles = info.titles;
  if (info.branches > 1) {
    const groups = new Map<string, string[]>();
    for (const t of titles) {
      const key = t.split('/').slice(0, 2).join('/');
      const list = groups.get(key) || [];
      list.push(t);
      groups.set(key, list);
    }
    let best: string[] = [];
    for (const list of groups.values()) if (list.length > best.length) best = list;
    titles = best;
  }

  const MAX_PAGES = 80;
  titles = titles.slice(0, MAX_PAGES);
  const texts = new Array<string>(titles.length).fill('');

  const CONCURRENCY = 5;
  let cursor = 0;
  async function worker() {
    while (cursor < titles.length) {
      const idx = cursor++;
      texts[idx] = await fetchPageText(titles[idx]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, titles.length) }, worker));

  const parts: string[] = [];
  for (let i = 0; i < titles.length; i++) {
    const t = texts[i];
    if (t && t.length >= 1500 && !/table des mati\u00e8res/i.test(t.slice(0, 2000))) {
      const leaf = titles[i].split('/').slice(-1)[0].replace(/_/g, ' ');
      parts.push(`${leaf}\n\n${cleanPart(t, pageTitle)}`);
    }
  }
  if (parts.length < 2) return null;
  return { text: parts.join('\n\n'), chapterCount: parts.length };
}
