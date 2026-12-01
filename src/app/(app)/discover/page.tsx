'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import BookCover from '@/components/BookCover';
import { formatDuration } from '@/lib/format';
import AdSlot from '@/components/AdSlot';

interface BookItem {
  id: string;
  title: string;
  author: string;
  category: string;
  language: string;
  wordCount: number;
  chapterCount: number;
  coverHue: number;
  playCount: number;
  createdAt: string;
  ownerName?: string | null;
  demo: boolean;
}

type Tab = 'populaires' | 'nouveautes' | 'categories';

export default function DiscoverPage() {
  const [books, setBooks] = useState<BookItem[]>([]);
  const [tab, setTab] = useState<Tab>('populaires');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/books?scope=public')
      .then((r) => (r.ok ? r.json() : { books: [] }))
      .then((d) => setBooks(d.books || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const categories = useMemo(
    () => Array.from(new Set(books.map((b) => b.category))).sort(),
    [books]
  );

  const visible = useMemo(() => {
    if (tab === 'populaires') return [...books].sort((a, b) => b.playCount - a.playCount).slice(0, 12);
    if (tab === 'nouveautes') return [...books].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 12);
    if (!activeCategory) return books;
    return books.filter((b) => b.category === activeCategory);
  }, [books, tab, activeCategory]);

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-2xl font-bold tracking-tight">Découvrir</h1>
      <p className="mt-1 text-sm text-muted">
        Catalogue de livres gratuits, partagé par la plateforme. Vos livres personnels restent dans votre bibliothèque.
      </p>

      <div className="mt-6 flex flex-wrap gap-1.5">
        {(
          [
            { id: 'populaires', label: 'Populaires' },
            { id: 'nouveautes', label: 'Nouveautés' },
            { id: 'categories', label: 'Catégories' }
          ] as { id: Tab; label: string }[]
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => {
              setTab(t.id);
              if (t.id !== 'categories') setActiveCategory(null);
            }}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
              tab === t.id ? 'bg-accent text-accent-ink' : 'border border-line text-muted hover:text-ink'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'categories' && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          <button
            onClick={() => setActiveCategory(null)}
            className={`rounded-full px-3 py-1.5 text-xs font-medium ${
              !activeCategory ? 'bg-ink text-canvas' : 'border border-line text-muted hover:text-ink'
            }`}
          >
            Tout
          </button>
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setActiveCategory(c)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium ${
                activeCategory === c ? 'bg-ink text-canvas' : 'border border-line text-muted hover:text-ink'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="mt-10 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="aspect-[2/3] animate-pulse rounded-xl bg-line/60" />
          ))}
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {visible.map((book) => (
            <Link key={book.id} href={`/book/${book.id}`} className="group animate-fade-up">
              <div className="transition-transform duration-200 group-hover:-translate-y-1">
                <BookCover title={book.title} author={book.author} hue={book.coverHue} className="aspect-[2/3] w-full shadow-soft" />
              </div>
              <div className="mt-2.5 px-0.5">
                <p className="truncate text-sm font-medium">{book.title}</p>
                <p className="truncate text-xs text-muted">{book.author}</p>
                <p className="mt-1 text-xs text-muted">
                  {book.category} · {formatDuration((book.wordCount / 150) * 60)}
                </p>
                {book.ownerName && (
                  <p className="mt-0.5 text-xs text-accent">Partagé par {book.ownerName}</p>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}

      {!loading && visible.length > 0 && <AdSlot slot="discover-bottom" className="mt-14" />}
    </div>
  );
}
