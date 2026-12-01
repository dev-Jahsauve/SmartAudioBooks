'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';

export interface PlayerBook {
  id: string;
  title: string;
  author: string;
  language: string;
  chapters: { id: string; index: number; title: string; text: string; wordCount: number }[];
}

export interface TtsStatus {
  serverAvailable: boolean;
  voices: { id: string; label: string; provider: string }[];
}

export interface PlayerState {
  book: PlayerBook | null;
  chapterIndex: number;
  playing: boolean;
  mode: 'audio' | 'speech';
  position: number;
  duration: number;
  speed: number;
  voice: string;
  sleepRemaining: number | null;
  loading: boolean;
  error: string | null;
  ttsStatus: TtsStatus | null;
}

interface PlayerApi extends PlayerState {
  open(bookId: string, startChapter?: number, startPosition?: number): Promise<void>;
  play(): void;
  pause(): void;
  toggle(): void;
  seek(delta: number): void;
  seekTo(position: number): void;
  goToChapter(index: number): void;
  setSpeed(speed: number): void;
  setVoice(voice: string): void;
  setSleep(minutes: number | null): void;
  close(): void;
}

const PlayerContext = createContext<PlayerApi | null>(null);

const CHARS_PER_SEC_BASE = 14.5;
const MINUTE = 60;

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const [book, setBook] = useState<PlayerBook | null>(null);
  const [chapterIndex, setChapterIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [mode, setMode] = useState<'audio' | 'speech'>('speech');
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [voice, setVoice] = useState('browser:auto');
  const [sleepRemaining, setSleepRemaining] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ttsStatus, setTtsStatus] = useState<TtsStatus | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const charIndexRef = useRef(0);
  const lastSaveRef = useRef(0);
  const resumeAtRef = useRef(0);
  const speedRef = useRef(1);
  const modeRef = useRef<'audio' | 'speech'>('speech');
  const voiceRef = useRef('browser:auto');
  const bookRef = useRef<PlayerBook | null>(null);
  const chapterRef = useRef(0);
  const sleepTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  speedRef.current = speed;
  modeRef.current = mode;
  voiceRef.current = voice;
  bookRef.current = book;
  chapterRef.current = chapterIndex;

  useEffect(() => {
    fetch('/api/tts')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!data) return;
        setTtsStatus(data);
        if (data.serverAvailable && data.voices?.length) {
          setVoice(data.voices[0].id);
          setMode('audio');
          modeRef.current = 'audio';
        }
      })
      .catch(() => {});
  }, []);

  const saveProgress = useCallback((immediate = false) => {
    const b = bookRef.current;
    if (!b) return;
    const now = Date.now();
    if (!immediate && now - lastSaveRef.current < 5000) return;
    lastSaveRef.current = now;
    const text = b.chapters[chapterRef.current]?.text || '';
    const pos = modeRef.current === 'speech' ? charIndexRef.current / (CHARS_PER_SEC_BASE * speedRef.current) : audioRef.current?.currentTime || 0;
    const dur = modeRef.current === 'speech' ? text.length / (CHARS_PER_SEC_BASE * speedRef.current) : audioRef.current?.duration || 0;
    fetch(`/api/books/${b.id}/progress`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      keepalive: immediate,
      body: JSON.stringify({
        chapterIndex: chapterRef.current,
        position: Math.max(0, pos),
        duration: Math.max(0, isFinite(dur) ? dur : 0),
        mode: modeRef.current
      })
    }).catch(() => {});
  }, []);

  const stopEngine = useCallback(() => {
    try {
      window.speechSynthesis.cancel();
    } catch {}
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
  }, []);

  const speakFrom = useCallback(
    (charOffset: number) => {
      const b = bookRef.current;
      if (!b) return;
      const chapter = b.chapters[chapterRef.current];
      if (!chapter) return;
      const text = chapter.text.slice(charOffset);
      const utter = new SpeechSynthesisUtterance(text);
      const s = speedRef.current;
      utter.rate = Math.min(3, Math.max(0.5, s));
      const voices = window.speechSynthesis.getVoices();
      if (voiceRef.current !== 'browser:auto') {
        const v = voices.find((x) => x.voiceURI === voiceRef.current || x.name === voiceRef.current);
        if (v) utter.voice = v;
      } else {
        const lang = b.language === 'en' ? 'en' : 'fr';
        const v =
          voices.find((x) => x.lang.toLowerCase().startsWith(lang)) ||
          voices.find((x) => x.lang.toLowerCase().startsWith('fr')) ||
          voices[0];
        if (v) utter.voice = v;
      }
      charIndexRef.current = charOffset;
      utter.onboundary = (e) => {
        if (typeof e.charIndex === 'number') charIndexRef.current = charOffset + e.charIndex;
      };
      utter.onend = () => {
        if (!bookRef.current) return;
        saveProgress(true);
        const next = chapterRef.current + 1;
        const b2 = bookRef.current;
        if (b2 && next < b2.chapters.length) {
          chapterRef.current = next;
          setChapterIndex(next);
          charIndexRef.current = 0;
          setTimeout(() => {
            if (playingRef.current) speakFromRef.current?.(0);
          }, 250);
        } else {
          setPlaying(false);
        }
      };
      utter.onerror = () => setPlaying(false);
      window.speechSynthesis.speak(utter);
    },
    [saveProgress]
  );

  const playingRef = useRef(false);
  const speakFromRef = useRef<(offset: number) => void>(speakFrom);
  speakFromRef.current = speakFrom;

  const startAudioChapter = useCallback(
    async (startPosition: number) => {
      const b = bookRef.current;
      if (!b) return;
      const chapter = b.chapters[chapterRef.current];
      if (!chapter) return;
      setLoading(true);
      setError(null);
      try {
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: chapter.text, voice: voiceRef.current, speed: speedRef.current })
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || 'Génération audio indisponible');
        }
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        audioUrlRef.current = url;
        audioRef.current = audio;
        audio.playbackRate = speedRef.current;
        audio.ontimeupdate = () => {
          if (audioRef.current === audio) {
            setPosition(audio.currentTime);
            setDuration(isFinite(audio.duration) ? audio.duration : 0);
            saveProgress();
          }
        };
        audio.onended = () => {
          saveProgress(true);
          const next = chapterRef.current + 1;
          const b2 = bookRef.current;
          if (b2 && next < b2.chapters.length && playingRef.current) {
            chapterRef.current = next;
            setChapterIndex(next);
            startAudioRef.current?.(0);
          } else {
            setPlaying(false);
          }
        };
        audio.onerror = () => {
          setMode('speech');
          setError('Lecture audio interrompue — poursuite avec la voix de votre appareil.');
          setPlaying(false);
        };
        if (startPosition > 0) {
          audio.addEventListener('loadedmetadata', () => {
            if (audioRef.current === audio && isFinite(audio.duration)) {
              audio.currentTime = Math.min(startPosition, audio.duration - 1);
              setPosition(audio.currentTime);
            }
          });
        }
        await audio.play();
        setLoading(false);
      } catch (e) {
        setLoading(false);
        setMode('speech');
        setError(e instanceof Error ? e.message : 'Voix premium momentanément indisponible — lecture avec la voix de votre appareil.');
        if (playingRef.current) speakFromRef.current?.(Math.round(startPosition * CHARS_PER_SEC_BASE * speedRef.current));
      }
    },
    [saveProgress]
  );

  const startAudioRef = useRef<(pos: number) => Promise<void>>(startAudioChapter);
  startAudioRef.current = startAudioChapter;

  const startCurrentChapter = useCallback(
    (startPosition: number) => {
      stopEngine();
      if (modeRef.current === 'audio' && ttsStatus?.serverAvailable) {
        startAudioRef.current?.(startPosition);
      } else {
        const offset = Math.round(startPosition * CHARS_PER_SEC_BASE * speedRef.current);
        speakFromRef.current?.(Math.max(0, offset));
      }
    },
    [stopEngine, ttsStatus]
  );

  const open = useCallback(
    async (bookId: string, startChapter = 0, startPosition = 0) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/books/${bookId}`);
        if (!res.ok) throw new Error('Livre introuvable');
        const data = await res.json();
        const loaded: PlayerBook = {
          id: data.book.id,
          title: data.book.title,
          author: data.book.author,
          language: data.book.language,
          chapters: data.book.chapters
        };
        stopEngine();
        charIndexRef.current = 0;
        setBook(loaded);
        bookRef.current = loaded;
        const idx = Math.min(startChapter, loaded.chapters.length - 1);
        chapterRef.current = idx;
        setChapterIndex(idx);
        const ch = loaded.chapters[idx];
        const est = ch ? ch.text.length / (CHARS_PER_SEC_BASE * speedRef.current) : 0;
        setPosition(startPosition);
        setDuration(est);
        setPlaying(true);
        playingRef.current = true;
        fetch(`/api/books/${bookId}/play`, { method: 'POST' }).catch(() => {});
        startCurrentChapter(startPosition);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Erreur de chargement');
      } finally {
        setLoading(false);
      }
    },
    [startCurrentChapter, stopEngine]
  );

  const play = useCallback(() => {
    setPlaying(true);
    playingRef.current = true;
    if (modeRef.current === 'audio' && audioRef.current) {
      audioRef.current.play().catch(() => {});
    } else if (modeRef.current === 'speech') {
      const b = bookRef.current;
      const chapter = b?.chapters[chapterRef.current];
      if (chapter) {
        const spoken = charIndexRef.current > 0 ? charIndexRef.current : Math.round(position * CHARS_PER_SEC_BASE * speedRef.current);
        speakFromRef.current?.(Math.max(0, Math.min(spoken, chapter.text.length - 1)));
      }
    }
  }, [position]);

  const pause = useCallback(() => {
    setPlaying(false);
    playingRef.current = false;
    if (modeRef.current === 'audio' && audioRef.current) {
      audioRef.current.pause();
    } else {
      try {
        window.speechSynthesis.pause();
        setTimeout(() => {
          if (!playingRef.current) window.speechSynthesis.cancel();
        }, 120);
      } catch {}
    }
    saveProgress(true);
  }, [saveProgress]);

  const toggle = useCallback(() => {
    if (playing) pause();
    else play();
  }, [playing, play, pause]);

  const seekTo = useCallback(
    (target: number) => {
      const newPos = Math.max(0, target);
      if (modeRef.current === 'audio' && audioRef.current) {
        audioRef.current.currentTime = newPos;
        setPosition(newPos);
        saveProgress(true);
      } else {
        const wasPlaying = playingRef.current;
        try {
          window.speechSynthesis.cancel();
        } catch {}
        setPosition(newPos);
        charIndexRef.current = Math.round(newPos * CHARS_PER_SEC_BASE * speedRef.current);
        if (wasPlaying) setTimeout(() => speakFromRef.current?.(charIndexRef.current), 150);
        saveProgress(true);
      }
    },
    [position, saveProgress]
  );

  const seek = useCallback((delta: number) => seekTo(position + delta), [seekTo, position]);

  const goToChapter = useCallback(
    (index: number) => {
      const b = bookRef.current;
      if (!b || index < 0 || index >= b.chapters.length) return;
      chapterRef.current = index;
      setChapterIndex(index);
      setPosition(0);
      charIndexRef.current = 0;
      if (playingRef.current) {
        startCurrentChapter(0);
      } else {
        const ch = b.chapters[index];
        setDuration(ch ? ch.text.length / (CHARS_PER_SEC_BASE * speedRef.current) : 0);
      }
      saveProgress(true);
    },
    [startCurrentChapter, saveProgress]
  );

  const changeSpeed = useCallback((s: number) => {
    setSpeed(s);
    speedRef.current = s;
    if (modeRef.current === 'audio' && audioRef.current) {
      audioRef.current.playbackRate = s;
    } else if (playingRef.current) {
      try {
        window.speechSynthesis.cancel();
      } catch {}
      setTimeout(() => speakFromRef.current?.(charIndexRef.current), 150);
    }
  }, []);

  const changeVoice = useCallback((v: string) => {
    setVoice(v);
    voiceRef.current = v;
    if (playingRef.current) {
      const pos = modeRef.current === 'speech' ? charIndexRef.current / (CHARS_PER_SEC_BASE * speedRef.current) : audioRef.current?.currentTime || 0;
      startCurrentChapterRef.current?.(pos);
    }
  }, []);

  const startCurrentChapterRef = useRef<(pos: number) => void>(startCurrentChapter);
  startCurrentChapterRef.current = startCurrentChapter;

  const changeMode = useCallback((m: 'audio' | 'speech') => {
    setMode(m);
    modeRef.current = m;
  }, []);

  const close = useCallback(() => {
    stopEngine();
    saveProgress(true);
    setBook(null);
    bookRef.current = null;
    setPlaying(false);
    playingRef.current = false;
    setPosition(0);
    setChapterIndex(0);
    setSleepRemaining(null);
    if (sleepTimerRef.current) {
      clearInterval(sleepTimerRef.current);
      sleepTimerRef.current = null;
    }
  }, [saveProgress, stopEngine]);

  const setSleep = useCallback((minutes: number | null) => {
    if (sleepTimerRef.current) {
      clearInterval(sleepTimerRef.current);
      sleepTimerRef.current = null;
    }
    if (minutes === null) {
      setSleepRemaining(null);
      return;
    }
    setSleepRemaining(minutes * 60);
    sleepTimerRef.current = setInterval(() => {
      setSleepRemaining((prev) => {
        if (prev === null) return null;
        if (prev <= 1) {
          pauseRef.current?.();
          if (sleepTimerRef.current) {
            clearInterval(sleepTimerRef.current);
            sleepTimerRef.current = null;
          }
          return null;
        }
        return prev - 1;
      });
    }, 1000);
  }, []);

  const pauseRef = useRef<() => void>(pause);
  pauseRef.current = pause;

  useEffect(() => {
    const handler = () => saveProgress(true);
    window.addEventListener('beforeunload', handler);
    return () => {
      window.removeEventListener('beforeunload', handler);
      try {
        window.speechSynthesis.cancel();
      } catch {}
    };
  }, [saveProgress]);

  const value = useMemo<PlayerApi>(
    () => ({
      book,
      chapterIndex,
      playing,
      mode,
      position,
      duration,
      speed,
      voice,
      sleepRemaining,
      loading,
      error,
      ttsStatus,
      open,
      play,
      pause,
      toggle,
      seek,
      seekTo,
      goToChapter,
      setSpeed: changeSpeed,
      setVoice: changeVoice,
      setSleep,
      close
    }),
    [
      book, chapterIndex, playing, mode, position, duration, speed, voice, sleepRemaining,
      loading, error, ttsStatus, open, play, pause, toggle, seek, seekTo, goToChapter,
      changeSpeed, changeVoice, setSleep, close
    ]
  );

  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
}

export function usePlayer(): PlayerApi {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error('usePlayer must be used within PlayerProvider');
  return ctx;
}
