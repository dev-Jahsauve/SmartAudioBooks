'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import BookCover from '@/components/BookCover';
import { formatDuration } from '@/lib/format';

interface OngoingItem {
  book: {
    id: string;
    title: string;
    author: string;
    coverHue: number;
    chapterCount: number;
    wordCount: number;
  };
  chapterIndex: number;
  position: number;
  duration: number;
  updatedAt: string;
}

export default function OngoingPage() {
  const [items, setItems] = useState<OngoingItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/progress')
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((d) => setItems(d.items || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-5xl">
      <h1 className="text-2xl font-bold tracking-tight">En cours</h1>
      <p className="mt-1 text-sm text-muted">Reprenez exactement là où vous vous êtes arrêté, sur n’importe quel appareil.</p>

      {loading ? (
        <div className="mt-10 space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-2xl bg-line/60" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="mt-16 text-center">
          <p className="font-medium">Aucune écoute en cours</p>
          <p className="mt-1 text-sm text-muted">
            Lancez la lecture d’un livre : votre progression apparaîtra ici automatiquement.
          </p>
          <Link href="/library" className="btn-outline mt-6">
            Voir ma bibliothèque
          </Link>
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          {items.map((item) => {
            const book = item.book;
            const totalSeconds = (book.wordCount / 150) * 60;
            const doneSeconds = item.chapterIndex * 60 + item.position;
            const pct = Math.min(100, Math.round((doneSeconds / Math.max(1, totalSeconds)) * 100));
            const remaining = Math.max(0, totalSeconds - doneSeconds);
            return (
              <div key={book.id} className="card flex items-center gap-4 p-4">
                <Link href={`/book/${book.id}`} className="shrink-0">
                  <BookCover title={book.title} author={book.author} hue={book.coverHue} className="h-20 w-14" />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link href={`/book/${book.id}`} className="truncate font-semibold hover:underline">
                    {book.title}
                  </Link>
                  <p className="truncate text-sm text-muted">{book.author}</p>
                  <div className="mt-2 flex items-center gap-3">
                    <div className="h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-line">
                      <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="shrink-0 text-xs text-muted">{pct}%</span>
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    Chapitre {item.chapterIndex + 1} · il reste {formatDuration(remaining)}
                  </p>
                </div>
                <Link
                  href={`/book/${book.id}`}
                  className="btn-primary shrink-0"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                    <path d="M8 5.5v13a1 1 0 0 0 1.5.9l10-6.5a1 1 0 0 0 0-1.7l-10-6.6A1 1 0 0 0 8 5.5Z" />
                  </svg>
                  Reprendre
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
