export function formatDuration(seconds: number): string {
  if (!isFinite(seconds) || seconds <= 0) return '0 min';
  const totalMinutes = Math.round(seconds / 60);
  if (totalMinutes < 60) return `${totalMinutes} min`;
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return m ? `${h} h ${m.toString().padStart(2, '0')}` : `${h} h`;
}

export function formatClock(seconds: number): string {
  if (!isFinite(seconds) || seconds < 0) seconds = 0;
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function estimateDurationSeconds(wordCount: number): number {
  return Math.round((wordCount / 150) * 60);
}

export function estimateChapterDurationSeconds(text: string): number {
  const words = text.split(/\s+/).filter(Boolean).length;
  return estimateDurationSeconds(words);
}
