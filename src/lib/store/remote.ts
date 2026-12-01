const KEY = 'sab:db';

export interface RemoteConfig {
  url: string;
  token: string;
}

export function remoteConfig(): RemoteConfig | null {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '';
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || '';
  if (url && token) return { url: url.replace(/\/+$/, ''), token };
  for (const [key, value] of Object.entries(process.env)) {
    if (key.endsWith('_REST_URL') && value && value.includes('upstash.io')) {
      const pairedToken = process.env[key.replace(/_REST_URL$/, '_REST_TOKEN')];
      if (pairedToken) return { url: value.replace(/\/+$/, ''), token: pairedToken };
    }
  }
  return null;
}

export async function remoteGet(): Promise<string | null> {
  const cfg = remoteConfig();
  if (!cfg) return null;
  const res = await fetch(`${cfg.url}/get/${KEY}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${cfg.token}` },
    cache: 'no-store'
  });
  if (!res.ok) throw new Error(`remote get failed: ${res.status}`);
  const data = (await res.json()) as { result: string | null };
  return data.result ?? null;
}

export async function remoteSet(value: string): Promise<void> {
  const cfg = remoteConfig();
  if (!cfg) return;
  const res = await fetch(`${cfg.url}/set/${KEY}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${cfg.token}`, 'Content-Type': 'text/plain' },
    body: value,
    cache: 'no-store'
  });
  if (!res.ok) throw new Error(`remote set failed: ${res.status}`);
}
