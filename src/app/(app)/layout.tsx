import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/api-auth';
import AppShell from '@/components/AppShell';
import { PlayerProvider } from '@/components/PlayerProvider';
import ServiceWorkerRegister from '@/components/ServiceWorkerRegister';

export const dynamic = 'force-dynamic';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect('/login');

  return (
    <PlayerProvider>
      <ServiceWorkerRegister />
      <AppShell
        user={{ id: user.id, name: user.name, email: user.email, role: user.role }}
      >
        {children}
      </AppShell>
    </PlayerProvider>
  );
}
