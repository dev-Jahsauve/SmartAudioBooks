interface Props {
  title: string;
  author: string;
  hue: number;
  className?: string;
}

export default function BookCover({ title, author, hue, className = '' }: Props) {
  const initials = title
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden rounded-xl p-4 ${className}`}
      style={{
        background: `linear-gradient(150deg, hsl(${hue} 32% 46%), hsl(${(hue + 35) % 360} 38% 28%))`
      }}
    >
      <span className="absolute right-3 top-3 h-1.5 w-1.5 rounded-full" style={{ background: 'rgb(var(--c-gold))' }} />
      <span className="text-2xl font-extrabold tracking-tight text-white/90">{initials || 'SA'}</span>
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-white">{title}</p>
        <p className="truncate text-xs text-white/70">{author}</p>
      </div>
    </div>
  );
}
