'use client';

import Link from 'next/link';
import { useState } from 'react';
import ThemeToggle from './ThemeToggle';

export default function LandingNav() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-line/60 bg-canvas/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent text-accent-ink">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
              <path d="M12 3v18M3 7v10a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1V7" />
            </svg>
          </span>
          Smart<span className="-ml-2 text-accent">Audio</span>Book
        </Link>

        <nav className="hidden items-center gap-2 sm:flex">
          <ThemeToggle />
          <Link href="/login" className="btn-ghost">
            Connexion
          </Link>
          <Link href="/register" className="btn-primary">
            Créer un compte
          </Link>
        </nav>

        <div className="flex items-center gap-1 sm:hidden">
          <ThemeToggle />
          <button className="btn-ghost h-9 w-9 p-0" onClick={() => setOpen(true)} aria-label="Ouvrir le menu">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>
      </div>

      {open && <div className="animate-fade-in fixed inset-0 z-40 bg-black/30" onClick={() => setOpen(false)} />}

      <aside
        className={`fixed inset-y-0 right-0 z-50 w-72 max-w-[85vw] transform border-l border-line bg-surface shadow-lift transition-transform duration-300 ease-out ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-line/60 px-5">
          <span className="font-semibold tracking-tight">Menu</span>
          <button className="btn-ghost h-8 w-8 p-0" onClick={() => setOpen(false)} aria-label="Fermer le menu">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
        <nav className="space-y-1 p-4">
          <Link href="/login" onClick={() => setOpen(false)} className="btn-outline w-full justify-center">
            Connexion
          </Link>
          <Link href="/register" onClick={() => setOpen(false)} className="btn-primary w-full justify-center">
            Créer un compte
          </Link>
          <Link
            href="/privacy"
            onClick={() => setOpen(false)}
            className="mt-2 block rounded-lg px-3 py-2 text-sm text-muted transition-colors hover:bg-raised hover:text-ink"
          >
            Politique de confidentialité
          </Link>
        </nav>
        <p className="absolute bottom-5 w-full px-6 text-center text-xs text-muted">
          SmartAudioBook — Écoute tes livres partout.
        </p>
      </aside>
    </header>
  );
}
