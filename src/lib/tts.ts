import crypto from 'crypto';

export interface TtsVoice {
  id: string;
  label: string;
  provider: 'openai' | 'elevenlabs' | 'browser';
  languages: string[];
  preview?: string;
}

export const BROWSER_VOICES_HINT: TtsVoice[] = [
  { id: 'browser:auto', label: 'Voix du navigateur (automatique)', provider: 'browser', languages: ['fr', 'en'] }
];

const OPENAI_VOICES: TtsVoice[] = [
  { id: 'alloy', label: 'Alloy — neutre', provider: 'openai', languages: ['fr', 'en'] },
  { id: 'ash', label: 'Ash — posée', provider: 'openai', languages: ['fr', 'en'] },
  { id: 'coral', label: 'Coral — chaleureuse', provider: 'openai', languages: ['fr', 'en'] },
  { id: 'echo', label: 'Echo — grave', provider: 'openai', languages: ['fr', 'en'] },
  { id: 'nova', label: 'Nova — claire', provider: 'openai', languages: ['fr', 'en'] },
  { id: 'sage', label: 'Sage — douce', provider: 'openai', languages: ['fr', 'en'] }
];

const ELEVEN_VOICES: TtsVoice[] = [
  { id: process.env.ELEVENLABS_VOICE_ID || '21m00Tcm4TlvDq8ikWAM', label: 'Rachel — narration', provider: 'elevenlabs', languages: ['fr', 'en'] }
];

export function providerStatus() {
  return {
    openai: Boolean(process.env.OPENAI_API_KEY),
    elevenlabs: Boolean(process.env.ELEVENLABS_API_KEY)
  };
}

export function availableVoices() {
  const status = providerStatus();
  const voices: TtsVoice[] = [...BROWSER_VOICES_HINT];
  if (status.openai) voices.push(...OPENAI_VOICES);
  if (status.elevenlabs) voices.push(...ELEVEN_VOICES);
  return voices;
}

export interface SynthResult {
  audio: Buffer;
  mime: string;
  provider: string;
  cached: boolean;
}

const cache = new Map<string, Buffer>();
const CACHE_MAX_BYTES = 30 * 1024 * 1024;
let cacheBytes = 0;

function cacheKey(text: string, voice: string, speed: number): string {
  return crypto.createHash('sha1').update(`${voice}|${speed}|${text}`).digest('hex');
}

function cachePut(key: string, buf: Buffer) {
  if (cacheBytes + buf.length > CACHE_MAX_BYTES) {
    const oldest = cache.keys().next().value;
    if (oldest) {
      cacheBytes -= cache.get(oldest)!.length;
      cache.delete(oldest);
    }
  }
  cache.set(key, buf);
  cacheBytes += buf.length;
}

const MAX_TTS_CHARS = 4000;

export async function synthesize(opts: {
  text: string;
  voice: string;
  speed: number;
}): Promise<SynthResult | null> {
  const text = opts.text.slice(0, MAX_TTS_CHARS);
  const speed = Math.min(2, Math.max(0.5, opts.speed || 1));
  const key = cacheKey(text, opts.voice, speed);
  const hit = cache.get(key);
  if (hit) return { audio: hit, mime: 'audio/mpeg', provider: 'cache', cached: true };

  const status = providerStatus();
  if (status.openai) {
    try {
      const base = process.env.OPENAI_TTS_BASE_URL || 'https://api.openai.com/v1';
      const res = await fetch(`${base}/audio/speech`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: process.env.OPENAI_TTS_MODEL || 'gpt-4o-mini-tts',
          input: text,
          voice: opts.voice,
          speed,
          response_format: 'mp3'
        }),
        signal: AbortSignal.timeout(60000)
      });
      if (res.ok) {
        const audio = Buffer.from(await res.arrayBuffer());
        cachePut(key, audio);
        return { audio, mime: 'audio/mpeg', provider: 'openai', cached: false };
      }
    } catch {
      return null;
    }
  }

  if (status.elevenlabs) {
    try {
      const voiceId = opts.voice || process.env.ELEVENLABS_VOICE_ID || '21m00Tcm4TlvDq8ikWAM';
      const res = await fetch(
        `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}?output_format=mp3_44100_128`,
        {
          method: 'POST',
          headers: {
            'xi-api-key': process.env.ELEVENLABS_API_KEY!,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ text, model_id: 'eleven_multilingual_v2' }),
          signal: AbortSignal.timeout(60000)
        }
      );
      if (res.ok) {
        const audio = Buffer.from(await res.arrayBuffer());
        cachePut(key, audio);
        return { audio, mime: 'audio/mpeg', provider: 'elevenlabs', cached: false };
      }
    } catch {
      return null;
    }
  }

  return null;
}
