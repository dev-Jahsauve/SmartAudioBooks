'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import BookCover from '@/components/BookCover';
import { usePlayer } from '@/components/PlayerProvider';
import { formatDuration } from '@/lib/format';

interface Chapter {
  id: string;
  index: number;
  title: string;
  wordCount: number;
}

interface BookData {
  id: string;
  title: string;
  author: string;
  category: string;
  language: string;
  wordCount: number;
  chapterCount: number;
  coverHue: number;
  source: string;
  visibility: 'private' | 'public';
  isOwner: boolean;
  demo: boolean;
  chapters: Chapter[];
  progress: { chapterIndex: number; position: number; duration: number; mode: string; updatedAt: string } | null;
}

export default function BookPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const player = usePlayer();
  const [data, setData] = useState<BookData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/books/${params.id}`);
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || 'Livre introuvable');
      }
      const d = await res.json();
      setData(d.book);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erreur');
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    load();
  }, [load]);

  async function start(fresh: boolean) {
    if (!data) return;
    const p = fresh ? null : data.progress;
    await player.open(data.id, p ? p.chapterIndex : 0, p ? p.position : 0);
  }

  async function deleteBook() {
    if (!data || !confirm('Supprimer définitivement ce livre et sa progression ?')) return;
    const res = await fetch(`/api/books/${data.id}`, { method: 'DELETE' });
    if (res.ok) {
      if (player.book?.id === data.id) player.close();
      router.push('/library');
    }
  }

  async function toggleVisibility() {
    if (!data) return;
    const res = await fetch(`/api/books/${data.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ visibility: data.visibility === 'public' ? 'private' : 'public' })
    });
    if (res.ok) load();
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl">
        <div className="h-64 animate-pulse rounded-2xl bg-line/60" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-5xl text-center">
        <p className="mt-16 font-medium">{error || 'Livre introuvable'}</p>
      </div>
    );
  }

  const totalSeconds = (data.wordCount / 150) * 60;
  const doneSeconds = data.progress ? data.progress.chapterIndex * 60 + data.progress.position : 0;
  const pct = Math.min(100, Math.round((doneSeconds / Math.max(1, totalSeconds)) * 100));
  const playingThis = player.book?.id === data.id;

  return (
    <div className="mx-auto max-w-5xl">
      <div className="card overflow-hidden">
        <div className="flex flex-col gap-6 p-6 sm:flex-row md:p-8">
          <BookCover title={data.title} author={data.author} hue={data.coverHue} className="h-52 w-36 shrink-0 shadow-lift" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-accent/10 px-2.5 py-0.5 text-xs font-medium text-accent">{data.category}</span>
              <span className="text-xs text-muted">
                {data.language === 'fr' ? 'Français' : data.language === 'en' ? 'Anglais' : 'Autre langue'} · {data.chapterCount} chapitres ·{' '}
                {formatDuration(totalSeconds)} d'écoute
              </span>
            </div>
            <h1 className="mt-3 text-3xl font-bold tracking-tight">{data.title}</h1>
            <p className="mt-1 text-muted">{data.author}</p>

            {data.progress && pct > 0 && (
              <div className="mt-5 max-w-md">
                <div className="flex items-center gap-3">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-line">
                    <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="shrink-0 text-xs text-muted">{pct}%</span>
                </div>
                <p className="mt-1.5 text-xs text-muted">
                  Reprise : chapitre {data.progress.chapterIndex + 1} · il reste{' '}
                  {formatDuration(Math.max(0, totalSeconds - doneSeconds))}
                </p>
              </div>
            )}

            <div className="mt-6 flex flex-wrap gap-2.5">
              {data.progress && pct > 0 && !playingThis ? (
                <button onClick={() => start(false)} className="btn-primary px-6 py-2.5">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                    <path d="M8 5.5v13a1 1 0 0 0 1.5.9l10-6.5a1 1 0 0 0 0-1.7l-10-6.6A1 1 0 0 0 8 5.5Z" />
                  </svg>
                  Reprendre l'écoute
                </button>
              ) : playingThis ? (
                <button onClick={player.toggle} className="btn-primary px-6 py-2.5">
                  {player.playing ? 'Pause' : 'Reprendre la lecture'}
                </button>
              ) : (
                <button onClick={() => start(true)} className="btn-primary px-6 py-2.5">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                    <path d="M8 5.5v13a1 1 0 0 0 1.5.9l10-6.5a1 1 0 0 0 0-1.7l-10-6.6A1 1 0 0 0 8 5.5Z" />
                  </svg>
                  Commencer l'écoute
                </button>
              )}

              {data.isOwner && (
                <>
                  <button onClick={toggleVisibility} className="btn-outline">
                    {data.visibility === 'public' ? 'Rendre privé' : 'Partager publiquement'}
                  </button>
                  <button onClick={deleteBook} className="btn-ghost text-danger hover:bg-danger/10 hover:text-danger">
                    Supprimer
                  </button>
                </>
              )}
            </div>

            {playingThis && (
              <div className="mt-5 flex flex-wrap items-center gap-4 rounded-xl border border-line bg-raised p-4">
                <div className="flex items-center gap-3">
                  <label className="text-xs font-medium text-muted">Vitesse</label>
                  <select
                    className="field w-20 py-1.5"
                    value={player.speed}
                    onChange={(e) => player.setSpeed(Number(e.target.value))}
                  >
                    {[0.75, 1, 1.25, 1.5, 1.75, 2].map((s) => (
                      <option key={s} value={s}>
                        ×{s}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex w-full items-center gap-3 sm:w-auto sm:min-w-56">
                  <label className="text-xs font-medium text-muted">Voix</label>
                  <select className="field w-full sm:w-56 py-1.5" value={player.voice} onChange={(e) => player.setVoice(e.target.value)}>
                    {(player.ttsStatus?.serverAvailable
                      ? player.ttsStatus.voices
                      : [{ id: 'browser:auto', label: 'Voix de votre appareil' }]
                    ).map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.label}
                      </option>
                    ))}
                    <optgroup label="Voix de votre appareil">
                      <option value="browser:auto">Automatique (langue du livre)</option>
                      <option value="__browser_list" disabled>
                        — autres voix détectées —
                      </option>
                    </optgroup>
                  </select>
                </div>
                <div className="flex items-center gap-3">
                  <label className="text-xs font-medium text-muted">Minuteur</label>
                  <select
                    className="field w-32 py-1.5"
                    value={player.sleepRemaining === null ? '' : 'on'}
                    onChange={(e) => {
                      if (e.target.value === '') player.setSleep(null);
                      else {
                        const minutes = Number(
                          (e.target.selectedOptions[0]?.getAttribute('data-minutes') as string) || '15'
                        );
                        player.setSleep(minutes);
                      }
                    }}
                  >
                    <option value="">Désactivé</option>
                    {[5, 10, 15, 30, 60].map((m) => (
                      <option key={m} data-minutes={m} value="on">
                        {m} minutes
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <h2 className="mt-10 px-1 text-lg font-semibold">Chapitres</h2>
      <div className="mt-4 space-y-2">
        {data.chapters.map((ch) => {
          const active = playingThis && player.chapterIndex === ch.index;
          return (
            <button
              key={ch.id}
              onClick={() => (playingThis ? player.goToChapter(ch.index) : player.open(data.id, ch.index, 0))}
              className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left transition-colors ${
                active ? 'border-accent bg-accent/5' : 'border-line bg-surface hover:bg-raised'
              }`}
            >
              <span className="flex min-w-0 items-center gap-3">
                <span className={`w-6 shrink-0 text-right text-xs ${active ? 'text-accent' : 'text-muted'}`}>
                  {ch.index + 1}
                </span>
                <span className={`truncate text-sm font-medium ${active ? 'text-accent' : ''}`}>{ch.title}</span>
              </span>
              <span className="ml-4 shrink-0 text-xs text-muted">{formatDuration((ch.wordCount / 150) * 60)}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
