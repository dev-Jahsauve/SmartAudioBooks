export type Role = 'user' | 'admin';

export interface User {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  role: Role;
  banned: boolean;
  createdAt: string;
}

export interface Chapter {
  id: string;
  index: number;
  title: string;
  text: string;
  wordCount: number;
}

export type BookSource = 'pdf' | 'epub' | 'docx' | 'txt' | 'url' | 'text' | 'catalog';

export interface Book {
  id: string;
  userId: string | null;
  title: string;
  author: string;
  category: string;
  language: 'fr' | 'en' | 'other';
  source: BookSource;
  coverHue: number;
  visibility: 'private' | 'public';
  demo: boolean;
  status: 'ready' | 'processing' | 'error';
  wordCount: number;
  playCount: number;
  chapters: Chapter[];
  createdAt: string;
}

export interface Progress {
  bookId: string;
  userId: string;
  chapterIndex: number;
  position: number;
  duration: number;
  mode: 'audio' | 'speech';
  updatedAt: string;
}

export interface LogEntry {
  id: string;
  ts: string;
  level: 'info' | 'warn' | 'error';
  action: string;
  message: string;
  userId: string | null;
  meta?: Record<string, unknown>;
}

export interface SessionPayload {
  sub: string;
  email: string;
  role: Role;
}

export const CATEGORIES = [
  'Fiction',
  'Classique',
  'Développement personnel',
  'Essai',
  'Poésie',
  'Théâtre',
  'Science',
  'Histoire',
  'Autre'
] as const;
