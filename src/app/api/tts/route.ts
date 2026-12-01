import { NextRequest } from 'next/server';
import { availableVoices, providerStatus, synthesize } from '@/lib/tts';
import { getSessionUser, unauthorized } from '@/lib/api-auth';
import { getStore } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET() {
  const user = await getSessionUser();
  if (!user) return unauthorized();
  const status = providerStatus();
  return Response.json({
    serverAvailable: status.openai || status.elevenlabs,
    voices: availableVoices()
  });
}

export async function POST(req: NextRequest) {
  const user = await getSessionUser();
  if (!user) return unauthorized();

  const body = await req.json().catch(() => null);
  if (!body || typeof body.text !== 'string' || !body.text.trim()) {
    return Response.json({ error: 'Texte requis' }, { status: 400 });
  }

  const result = await synthesize({
    text: body.text,
    voice: String(body.voice || 'alloy'),
    speed: Number(body.speed) || 1
  });

  if (!result) {
    const store = await getStore();
    store.log('warn', 'tts.fallback', 'TTS serveur indisponible : bascule voix navigateur', user.id);
    return Response.json(
      { error: 'Aucun fournisseur TTS configuré. Utilisez la voix du navigateur.', fallback: 'browser' },
      { status: 501 }
    );
  }

  const store = await getStore();
  store.log('info', 'tts.generate', `Audio généré (${result.provider}, ${result.cached ? 'cache' : 'API'})`, user.id);

  return new Response(new Uint8Array(result.audio), {
    headers: {
      'Content-Type': result.mime,
      'Cache-Control': 'private, max-age=86400',
      'X-Tts-Provider': result.provider
    }
  });
}
