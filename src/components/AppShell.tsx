'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import ThemeToggle from './ThemeToggle';
import { usePlayer } from './PlayerProvider';
import PlayerBar from './PlayerBar';
import Assistant from './Assistant';

export interface ShellUser {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
}

const navItems = [
  { href: '/library', label: 'Bibliothèque', icon: 'M4 6a2 2 0 0 1 2-2h2v16H6a2 2 0 0 1-2-2V6Zm6-2h4v16h-4V4Zm8 0a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-2V4h2Z' },
  { href: '/ongoing', label: 'En cours', icon: 'M12 8v4l3 3m6-3a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z' },
  { href: '/discover', label: 'Découvrir', icon: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm4 6-2.5 6.5L7 17l2.5-6.5L16 8Z' },
  { href: '/admin', label: 'Tableau de bord', icon: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm7.4-3a7.4 7.4 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7.6 7.6 0 0 0-2-1.2L14.5 3h-5l-.4 2.6a7.6 7.6 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7.6 7.6 0 0 0 2 1.2l.4 2.6h5l.4-2.6a7.6 7.6 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.06-.4.1-.8.1-1.2Z' }
];

export default function AppShell({ user, children }: { user: ShellUser; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const { book } = usePlayer();

  const items = navItems.filter((i) => i.href !== '/admin' || user.role === 'admin');

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  }

  return (
    <div className="flex min-h-screen">
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 transform overflow-y-auto border-r border-line bg-surface shadow-lift transition-transform duration-300 ease-out lg:static lg:shadow-none lg:translate-x-0 ${
          menuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between px-5">
          <Link href="/library" className="flex items-center gap-2 font-semibold tracking-tight">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent text-accent-ink">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
                <path d="M12 3v18M3 7v10a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1V7" />
              </svg>
            </span>
            Smart<span className="-ml-2 text-accent">Audio</span>Book
          </Link>
          <button
            className="btn-ghost h-8 w-8 p-0 lg:hidden"
            onClick={() => setMenuOpen(false)}
            aria-label="Fermer le menu"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
        <nav className="mt-2 space-y-1 px-3">
          {items.map((item) => {
            const active = pathname === item.href || pathname.startsWith(item.href + '/');
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active ? 'bg-accent/10 text-accent' : 'text-muted hover:bg-raised hover:text-ink'
                }`}
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d={item.icon} />
                </svg>
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="absolute bottom-0 w-full border-t border-line p-4">
          <div className="flex items-center justify-between">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{user.name}</p>
              <p className="truncate text-xs text-muted">{user.email}</p>
            </div>
            <button onClick={logout} className="btn-ghost h-8 px-2 text-xs" title="Se déconnecter">
              Quitter
            </button>
          </div>
        </div>
      </aside>

      {menuOpen && (
        <div className="animate-fade-in fixed inset-0 z-30 bg-black/30 lg:hidden" onClick={() => setMenuOpen(false)} />
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-line/60 bg-canvas/85 px-4 backdrop-blur md:px-8">
          <div className="flex items-center gap-2">
            <button className="btn-ghost h-9 w-9 p-0 lg:hidden" onClick={() => setMenuOpen(true)} aria-label="Menu">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                <path d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <Link href="/library" className="flex items-center gap-1.5 font-semibold tracking-tight lg:hidden">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-accent text-accent-ink">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
                  <path d="M12 3v18M3 7v10a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1V7" />
                </svg>
              </span>
              <span className="text-sm">Smart<span className="-ml-1 text-accent">Audio</span>Book</span>
            </Link>
          </div>
          <div className="hidden lg:block" />
          <div className="flex items-center gap-2">
            {user.role === 'admin' && (
              <Link href="/admin" className="hidden text-xs font-medium text-muted hover:text-ink sm:block">
                Tableau de bord
              </Link>
            )}
            <ThemeToggle />
          </div>
        </header>

        <main key={pathname} className={`flex-1 px-4 py-6 motion-safe:animate-fade-up md:px-8 ${book ? 'pb-40' : 'pb-10'}`}>{children}</main>
      </div>

      <PlayerBar />
      <Assistant />
    </div>
  );
}
