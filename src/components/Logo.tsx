export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2 font-semibold tracking-tight">
      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-accent text-accent-ink">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M12 3v18M3 7v10a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1V7" />
          <path d="M8 7v10M16 7v10" opacity="0.45" />
        </svg>
      </span>
      {!compact && (
        <span>
          Smart<span className="text-accent">Audio</span>Book
        </span>
      )}
    </span>
  );
}

export default Logo;
