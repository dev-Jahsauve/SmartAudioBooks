import JSZip from 'jszip';

export interface ExtractResult {
  title?: string;
  author?: string;
  text: string;
}

function decodeEntities(s: string): string {
  const map: Record<string, string> = {
    amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
    eacute: 'é', egrave: 'è', ecirc: 'ê', agrave: 'à', ccedil: 'ç',
    ugrave: 'ù', ocirc: 'ô', icirc: 'î', acirc: 'â', ouml: 'ö', auml: 'ä',
    uuml: 'ü', szlig: 'ß', mdash: '—', ndash: '–', hellip: '…', rsquo: '’',
    lsquo: '‘', ldquo: '“', rdquo: '”', laquo: '«', raquo: '»'
  };
  return s
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&([a-zA-Z]+);/g, (all, name) => map[name] ?? all);
}

export function stripHtml(html: string): string {
  let s = decodeEntities(html)
    .replace(/<(script|style|head|nav|footer|aside)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|h[1-6]|li|tr|section|article)>/gi, '\n\n')
    .replace(/<\/h[1-6]>/gi, '\n\n')
    .replace(/<[^>]+>/g, ' ');
  s = decodeEntities(s).replace(/<[^>]+>/g, ' ');
  return s
    .replace(/[ \t]+/g, ' ')
    .replace(/ ?\n ?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export async function extractFromPdf(buffer: Buffer): Promise<ExtractResult> {
  const mod = await import('pdf-parse/lib/pdf-parse.js');
  const pdf = await mod.default(buffer);
  return { text: pdf.text.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim() };
}

export async function extractFromDocx(buffer: Buffer): Promise<ExtractResult> {
  const zip = await JSZip.loadAsync(buffer);
  const file = zip.file('word/document.xml');
  if (!file) throw new Error('Document DOCX invalide');
  const xml = await file.async('string');
  const body = xml.replace(/<w:p[ >]/g, '\n<w:p ').replace(/<w:tab[ /]/g, '\t');
  const text = stripHtml(body.replace(/<[^>]+>/g, ''));
  return { text };
}

export async function extractFromEpub(buffer: Buffer): Promise<ExtractResult> {
  const zip = await JSZip.loadAsync(buffer);
  const containerFile = zip.file('META-INF/container.xml');
  let order: string[] = [];
  let title: string | undefined;
  let author: string | undefined;

  if (containerFile) {
    const container = await containerFile.async('string');
    const opfPath = container.match(/full-path="([^"]+)"/)?.[1];
    if (opfPath) {
      const opfFile = zip.file(opfPath);
      if (opfFile) {
        const opf = await opfFile.async('string');
        const dir = opfPath.includes('/') ? opfPath.slice(0, opfPath.lastIndexOf('/') + 1) : '';
        title = decodeEntities(opf.match(/<dc:title[^>]*>([\s\S]*?)<\/dc:title>/)?.[1]?.trim() || '');
        author = decodeEntities(opf.match(/<dc:creator[^>]*>([\s\S]*?)<\/dc:creator>/)?.[1]?.trim() || '');
        const idMap = new Map<string, string>();
        for (const item of opf.matchAll(/<item\b[^>]*id="([^"]+)"[^>]*href="([^"]+)"[^>]*>/g)) {
          idMap.set(item[1], item[2]);
        }
        for (const ref of opf.matchAll(/<itemref\b[^>]*idref="([^"]+)"/g)) {
          const href = idMap.get(ref[1]);
          if (href && /\.x?html?$/i.test(href)) order.push(dir + href.replace(/^\//, ''));
        }
      }
    }
  }

  if (!order.length) {
    order = Object.keys(zip.files)
      .filter((n) => /\.(x?html?)$/i.test(n))
      .sort();
  }

  const chunks: string[] = [];
  for (const name of order) {
    const f = zip.file(name) || zip.file(name.replace(/^\.\//, ''));
    if (!f) continue;
    chunks.push(stripHtml(await f.async('string')));
  }
  const text = chunks.join('\n\n').trim();
  if (!text) throw new Error('EPUB sans contenu texte exploitable');
  return { title, author, text };
}

export function detectLanguage(text: string): 'fr' | 'en' | 'other' {
  const sample = text.slice(0, 4000).toLowerCase();
  const fr = (sample.match(/\b(le|la|les|des|une|est|dans|pour|avec|être|qui|pas|plus|sur|nous|vous)\b/g) || []).length;
  const en = (sample.match(/\b(the|and|is|was|that|with|for|not|have|this|from|they|there|which)\b/g) || []).length;
  if (fr >= 3 && fr >= en) return 'fr';
  if (en >= 3) return 'en';
  return 'other';
}

const BLOCKED_HOSTS = /^(localhost|127\.|0\.|10\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[?::1\]?$|metadata\.google\.internal$)/i;

export async function fetchUrlText(rawUrl: string): Promise<ExtractResult> {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new Error('URL invalide');
  }
  if (!/^https?:$/.test(url.protocol)) throw new Error('Seuls http et https sont autorisés');
  if (BLOCKED_HOSTS.test(url.hostname)) throw new Error('Cette URL ne pointe pas vers une ressource publique');

  const res = await fetch(url, {
    headers: { 'User-Agent': 'SmartAudioBook/1.0 (+https://smartaudiobook.app)' },
    redirect: 'follow',
    signal: AbortSignal.timeout(15000)
  });
  if (!res.ok) throw new Error(`Le serveur a répondu ${res.status}`);
  const type = res.headers.get('content-type') || '';
  if (type.includes('application/pdf')) {
    const buf = Buffer.from(await res.arrayBuffer());
    return extractFromPdf(buf);
  }
  const html = await res.text();
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return {
    title: titleMatch ? decodeEntities(titleMatch[1].trim()).slice(0, 120) : undefined,
    text: stripHtml(html)
  };
}

export async function extractFromUpload(file: File): Promise<ExtractResult> {
  const name = file.name.toLowerCase();
  const type = file.type || '';
  const buffer = Buffer.from(await file.arrayBuffer());

  if (name.endsWith('.pdf') || type === 'application/pdf') return extractFromPdf(buffer);
  if (name.endsWith('.epub')) return extractFromEpub(buffer);
  if (name.endsWith('.docx') || type.includes('wordprocessingml')) return extractFromDocx(buffer);
  if (name.endsWith('.txt') || name.endsWith('.md') || type.startsWith('text/')) {
    return { text: buffer.toString('utf8') };
  }
  throw new Error('Format non pris en charge. Formats acceptés : PDF, EPUB, DOCX, TXT, MD.');
}
