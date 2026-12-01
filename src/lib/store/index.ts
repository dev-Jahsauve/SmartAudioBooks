import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import type { Book, Chapter, LogEntry, Progress, Role, User } from './types';
import { buildCatalog } from './catalog';
import { remoteConfig, remoteGet, remoteSet } from './remote';

interface DbShape {
  users: Record<string, User>;
  books: Record<string, Book>;
  progress: Record<string, Progress>;
  logs: LogEntry[];
  meta: { seeded: boolean };
}

function emptyDb(): DbShape {
  return { users: {}, books: {}, progress: {}, logs: [], meta: { seeded: false } };
}

export class Store {
  db: DbShape;
  private file: string | null = null;
  private saveTimer: ReturnType<typeof setTimeout> | null = null;
  private remoteTimer: ReturnType<typeof setTimeout> | null = null;
  private hydratePromise: Promise<void> | null = null;
  persistent: boolean;
  remote: boolean;

  constructor() {
    this.db = emptyDb();
    this.persistent = this.tryLoad();
    this.remote = !!remoteConfig();
  }

  private tryLoad(): boolean {
    const dir = process.env.DATA_DIR || '.data';
    try {
      fs.mkdirSync(dir, { recursive: true });
      this.file = path.join(dir, 'db.json');
      if (fs.existsSync(this.file)) {
        const raw = JSON.parse(fs.readFileSync(this.file, 'utf8')) as DbShape;
        this.db = { ...emptyDb(), ...raw };
      }
      return true;
    } catch {
      this.file = null;
      return false;
    }
  }

  save() {
    if (this.saveTimer) clearTimeout(this.saveTimer);
    const file = this.file;
    if (file) {
      this.saveTimer = setTimeout(() => {
        try {
          fs.writeFileSync(file, JSON.stringify(this.db));
        } catch {
          this.file = null;
          this.persistent = false;
        }
      }, 250);
    }
    if (remoteConfig()) {
      if (this.remoteTimer) clearTimeout(this.remoteTimer);
      this.remoteTimer = setTimeout(() => {
        remoteSet(JSON.stringify(this.db)).catch(() => {});
      }, 250);
    }
  }

  async flushRemote(): Promise<void> {
    if (!remoteConfig()) return;
    if (this.remoteTimer) {
      clearTimeout(this.remoteTimer);
      this.remoteTimer = null;
    }
    try {
      await remoteSet(JSON.stringify(this.db));
    } catch {}
  }

  private async hydrate(): Promise<void> {
    if (!remoteConfig()) return;
    try {
      const raw = await remoteGet();
      if (raw) this.db = { ...emptyDb(), ...(JSON.parse(raw) as DbShape) };
    } catch {}
  }

  async ready(): Promise<void> {
    if (!this.hydratePromise) {
      this.hydratePromise = this.hydrate().then(() => this.ensureSeed());
    }
    await this.hydratePromise;
  }

  async reloadFromRemote(): Promise<void> {
    if (!remoteConfig()) return;
    try {
      const raw = await remoteGet();
      if (raw) this.db = { ...emptyDb(), ...(JSON.parse(raw) as DbShape) };
    } catch {}
  }

  id(): string {
    return crypto.randomUUID();
  }

  ensureSeed() {
    if (this.db.meta.seeded) return;
    for (const book of buildCatalog()) {
      this.db.books[book.id] = book;
    }
    this.db.meta.seeded = true;
    this.save();
  }

  createUser(email: string, name: string, passwordHash: string, role: Role): User {
    const user: User = {
      id: this.id(),
      email: email.toLowerCase(),
      name,
      passwordHash,
      role,
      banned: false,
      createdAt: new Date().toISOString()
    };
    this.db.users[user.id] = user;
    this.save();
    return user;
  }

  getUserByEmail(email: string): User | null {
    return Object.values(this.db.users).find((u) => u.email === email.toLowerCase()) || null;
  }

  getUser(id: string): User | null {
    return this.db.users[id] || null;
  }

  listUsers(): User[] {
    return Object.values(this.db.users).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  updateUser(id: string, patch: Partial<Pick<User, 'role' | 'banned' | 'name'>>) {
    const user = this.db.users[id];
    if (!user) return null;
    Object.assign(user, patch);
    this.save();
    return user;
  }

  createBook(book: Omit<Book, 'id' | 'createdAt' | 'playCount'>): Book {
    const full: Book = {
      ...book,
      id: this.id(),
      playCount: 0,
      createdAt: new Date().toISOString()
    };
    this.db.books[full.id] = full;
    this.save();
    return full;
  }

  getBook(id: string): Book | null {
    return this.db.books[id] || null;
  }

  listBooks(opts?: { userId?: string; includePublic?: boolean; demo?: boolean }): Book[] {
    let books = Object.values(this.db.books);
    if (opts?.userId) {
      books = books.filter((b) => b.userId === opts.userId);
    } else if (opts?.includePublic) {
      books = books.filter((b) => b.visibility === 'public' || (opts.userId && b.userId === opts.userId));
    } else if (opts?.demo !== undefined) {
      books = books.filter((b) => b.demo === opts.demo);
    }
    return books.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  updateBook(id: string, patch: Partial<Pick<Book, 'title' | 'category' | 'visibility' | 'status' | 'playCount' | 'coverHue'>>) {
    const book = this.db.books[id];
    if (!book) return null;
    Object.assign(book, patch);
    this.save();
    return book;
  }

  deleteBook(id: string): boolean {
    if (!this.db.books[id]) return false;
    delete this.db.books[id];
    for (const [key, p] of Object.entries(this.db.progress)) {
      if (p.bookId === id) delete this.db.progress[key];
    }
    this.save();
    return true;
  }

  progressKey(bookId: string, userId: string) {
    return `${userId}:${bookId}`;
  }

  setProgress(p: Omit<Progress, 'updatedAt'>): Progress {
    const full: Progress = { ...p, updatedAt: new Date().toISOString() };
    this.db.progress[this.progressKey(p.bookId, p.userId)] = full;
    this.save();
    return full;
  }

  getProgress(bookId: string, userId: string): Progress | null {
    return this.db.progress[this.progressKey(bookId, userId)] || null;
  }

  listProgressForUser(userId: string): Progress[] {
    return Object.values(this.db.progress)
      .filter((p) => p.userId === userId)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  log(level: LogEntry['level'], action: string, message: string, userId?: string | null, meta?: Record<string, unknown>) {
    const entry: LogEntry = {
      id: this.id(),
      ts: new Date().toISOString(),
      level,
      action,
      message,
      userId: userId ?? null,
      meta
    };
    this.db.logs.unshift(entry);
    if (this.db.logs.length > 1000) this.db.logs.length = 1000;
    this.save();
  }

  listLogs(limit = 200): LogEntry[] {
    return this.db.logs.slice(0, limit);
  }

  stats() {
    const books = Object.values(this.db.books);
    const words = books.reduce((sum, b) => sum + b.wordCount, 0);
    return {
      users: Object.keys(this.db.users).length,
      books: books.length,
      catalogBooks: books.filter((b) => b.demo).length,
      userBooks: books.filter((b) => !b.demo).length,
      minutesEstimated: Math.round(words / 150),
      plays: books.reduce((sum, b) => sum + b.playCount, 0),
      logs: this.db.logs.length,
      persistent: this.persistent,
      remote: this.remote
    };
  }
}

const globalForStore = globalThis as unknown as { __sabStore?: Store };

export async function getStore(): Promise<Store> {
  if (!globalForStore.__sabStore) {
    globalForStore.__sabStore = new Store();
  }
  const store = globalForStore.__sabStore;
  await store.ready();
  return store;
}

export type { Book, Chapter, User, Progress, LogEntry, Role };
