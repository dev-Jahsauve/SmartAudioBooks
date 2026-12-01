'use client';

import Link from 'next/link';
import { usePlayer } from './PlayerProvider';
import { formatClock, formatDuration } from '@/lib/format';

export default function PlayerBar() {
  const player = usePlayer();
  const { book, chapterIndex, playing, position, duration, sleepRemaining } = player;
  if (!book) return null;

  const chapter = book.chapters[chapterIndex];
  const pct = duration > 0 ? Math.min(100, (position / duration) * 100) : 0;
  const remaining = Math.max(0, duration - position);

  return (
    <div className="animate-player-in fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 shadow-lift backdrop-blur">
      <div className="mx-auto max-w-5xl px-3 py-2.5 sm:px-4 sm:py-3">
        <div className="flex items-center gap-3">
          <div
            className="hidden h-11 w-11 shrink-0 rounded-lg sm:block"
            style={{
              background: `linear-gradient(135deg, hsl(${(book.title.length * 37) % 360} 30% 45%), hsl(${(book.title.length * 37 + 40) % 360} 35% 30%))`
            }}
          />
          <div className="min-w-0 flex-1">
            <Link href={`/book/${book.id}`} className="truncate text-sm font-semibold hover:underline">
              {book.title}
            </Link>
            <p className="truncate text-xs text-muted">
              {chapter ? `Ch. ${chapterIndex + 1} · ${chapter.title}` : ''}
              {sleepRemaining !== null && ` · Sommeil ${formatClock(sleepRemaining)}`}
            </p>
          </div>

          <div className="flex items-center gap-1">
            <button onClick={() => player.seek(-15)} className="btn-ghost h-9 w-9 p-0" title="Reculer de 15 s" aria-label="Reculer de 15 secondes">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M3 12a9 9 0 1 0 9-9m0 9H3m9-9-3-3m3 3-3 3" transform="rotate(180 12 12)" />
                <text x="12" y="15.5" fontSize="7" textAnchor="middle" fill="currentColor" stroke="none">15</text>
              </svg>
            </button>
            <button
              onClick={player.toggle}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-accent text-accent-ink transition-opacity hover:opacity-90"
              disabled={player.loading}
              aria-label={playing ? 'Pause' : 'Lecture'}
            >
              {player.loading ? (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
              ) : playing ? (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                  <rect x="6" y="4" width="4" height="16" rx="1" />
                  <rect x="14" y="4" width="4" height="16" rx="1" />
                </svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                  <path d="M8 5.5v13a1 1 0 0 0 1.5.9l10-6.5a1 1 0 0 0 0-1.7l-10-6.6A1 1 0 0 0 8 5.5Z" />
                </svg>
              )}
            </button>
            <button onClick={() => player.seek(15)} className="btn-ghost h-9 w-9 p-0" title="Avancer de 15 s" aria-label="Avancer de 15 secondes">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M3 12a9 9 0 1 0 9-9m0 9H3m9-9-3-3m3 3-3 3" />
                <text x="12" y="15.5" fontSize="7" textAnchor="middle" fill="currentColor" stroke="none">15</text>
              </svg>
            </button>
          </div>

          <div className="hidden min-w-0 w-40 text-right sm:block">
            <p className="text-xs text-muted">
              {formatClock(position)} · reste {formatDuration(remaining)}
            </p>
          </div>

          <button onClick={player.close} className="btn-ghost h-8 w-8 p-0 text-muted" title="Fermer le lecteur" aria-label="Fermer le lecteur">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        <button
          type="button"
          className="mt-2.5 block h-4 w-full cursor-pointer"
          aria-label="Position dans le chapitre"
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
            player.seekTo(ratio * duration);
          }}
        >
          <span className="block h-1 w-full overflow-hidden rounded-full bg-line transition-colors hover:bg-line/70">
            <span className="block h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${pct}%` }} />
          </span>
        </button>

        {player.error && (
          <p className="mt-2 truncate text-xs text-danger">{player.error}</p>
        )}
      </div>
    </div>
  );
}
