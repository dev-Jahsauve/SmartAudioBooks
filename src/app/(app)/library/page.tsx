'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import BookCover from '@/components/BookCover';
import UploadPanel from '@/components/UploadPanel';
import AdSlot from '@/components/AdSlot';
import { formatDuration } from '@/lib/format';
import { CATEGORIES } from '@/lib/store/types';

interface BookItem {
  id: string;
  title: string;
  author: string;
  category: string;
  language: string;
  wordCount: number;
  chapterCount: number;
  coverHue: number;
  source: string;
  createdAt: string;
  progress?: { chapterIndex: number; position: number; duration: number } | null;
}

export default function LibraryPage() {
  const [books, setBooks] = useState<BookItem[]>([]);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('Toutes');
  const [showUpload, setShowUpload] = useState(false);
  const [loading, setLoading] = useState(true);

  async function load() {
    const res = await fetch('/api/books?scope=mine');
    if (res.ok) {
      const data = await res.json();
      setBooks(data.books || []);
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return books.filter((b) => {
      const matchesQuery = !q || b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q);
      const matchesCategory = category === 'Toutes' || b.category === category;
      return matchesQuery && matchesCategory;
    });
  }, [books, query, category]);

  const usedCategories = useMemo(
    () => Array.from(new Set(books.map((b) => b.category))).filter((c) => c),
    [books]
  );

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Bibliothèque</h1>
          <p className="mt-1 text-sm text-muted">
            {books.length === 0
              ? 'Importez votre premier document pour commencer.'
              : `${books.length} livre${books.length > 1 ? 's' : ''} dans votre bibliothèque.`}
          </p>
        </div>
        <button onClick={() => setShowUpload(!showUpload)} className="btn-primary">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <path d="M12 5v14M5 12h14" />
          </svg>
          Ajouter un livre
        </button>
      </div>

      {showUpload && (
        <div className="mt-6">
          <UploadPanel
            onCreated={() => {
              setShowUpload(false);
              load();
            }}
            onCancel={() => setShowUpload(false)}
          />
        </div>
      )}

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <div className="relative">
          <svg className="absolute left-3 top-2.5 text-muted" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher un titre ou un auteur…"
            className="field w-72 pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {['Toutes', ...usedCategories].map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                category === c ? 'bg-accent text-accent-ink' : 'border border-line text-muted hover:text-ink'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="mt-12 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="aspect-[2/3] animate-pulse rounded-xl bg-line/60" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-16 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-accent/10 text-accent">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V4a2 2 0 0 0-2-2H6.5A2.5 2.5 0 0 0 4 4.5v15Z" />
            </svg>
          </div>
          <p className="mt-4 font-medium">
            {books.length === 0 ? 'Votre bibliothèque est vide' : 'Aucun résultat pour cette recherche'}
          </p>
          <p className="mt-1 text-sm text-muted">
            {books.length === 0
              ? 'Importez un PDF, un EPUB, un DOCX, un TXT, une page web, ou collez du texte.'
              : 'Essayez un autre titre, un autre auteur ou une autre catégorie.'}
          </p>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {filtered.map((book) => (
            <Link key={book.id} href={`/book/${book.id}`} className="group animate-fade-up">
              <div className="transition-transform duration-200 group-hover:-translate-y-1">
                <BookCover
                  title={book.title}
                  author={book.author}
                  hue={book.coverHue}
                  className="aspect-[2/3] w-full shadow-soft"
                />
              </div>
              <div className="mt-2.5 px-0.5">
                <p className="truncate text-sm font-medium">{book.title}</p>
                <p className="truncate text-xs text-muted">
                  {book.author} · {book.chapterCount} ch.
                </p>
                {book.progress ? (
                  <p className="mt-1 text-xs font-medium text-accent">
                    {Math.min(99, Math.round(((book.progress.chapterIndex * 60 + book.progress.position) /
                      Math.max(1, book.wordCount)) * 100))}% · repr.
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-muted">{formatDuration((book.wordCount / 150) * 60)} d'écoute</p>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}

      {filtered.length > 0 && <AdSlot slot="library-bottom" className="mt-14" />}
    </div>
  );
}
