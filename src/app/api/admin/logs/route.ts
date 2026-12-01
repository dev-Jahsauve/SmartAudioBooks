import { getSessionUser, unauthorized, forbidden } from '@/lib/api-auth';
import { getStore } from '@/lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getSessionUser();
  if (!user) return unauthorized();
  if (user.role !== 'admin') return forbidden();
  const store = await getStore();
  return Response.json({ logs: store.listLogs(200) });
}
