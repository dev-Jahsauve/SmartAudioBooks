import { getStore } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const store = await getStore();
  const stats = store.stats();
  return Response.json({
    ok: true,
    service: 'smartaudiobook',
    storage: stats.persistent ? 'file' : 'memory',
    remoteStorage: stats.remote,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString()
  });
}
