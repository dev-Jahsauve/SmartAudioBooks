'use client';

import { useEffect, useState } from 'react';

interface Stats {
  users: number;
  books: number;
  catalogBooks: number;
  userBooks: number;
  minutesEstimated: number;
  plays: number;
  logs: number;
  persistent: boolean;
}
interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: string;
  banned: boolean;
  createdAt: string;
  bookCount: number;
}
interface LogItem {
  id: string;
  ts: string;
  level: string;
  action: string;
  message: string;
  userId: string | null;
}
interface TtsStatus {
  serverAvailable: boolean;
  voices: { id: string; label: string; provider: string }[];
}

export default function AdminPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [logs, setLogs] = useState<LogItem[]>([]);
  const [tts, setTts] = useState<TtsStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [me, setMe] = useState<string>('');

  async function load() {
    const [s, u, l, t, m] = await Promise.all([
      fetch('/api/admin/stats').then((r) => r.json()).catch(() => null),
      fetch('/api/admin/users').then((r) => r.json()).catch(() => ({ users: [] })),
      fetch('/api/admin/logs').then((r) => r.json()).catch(() => ({ logs: [] })),
      fetch('/api/tts').then((r) => r.json()).catch(() => null),
      fetch('/api/auth/me').then((r) => r.json()).catch(() => ({ user: null }))
    ]);
    if (s?.stats) setStats(s.stats);
    else setError('Accès administrateur requis');
    setUsers(u.users || []);
    setLogs(l.logs || []);
    setTts(t);
    if (m?.user) setMe(m.user.id);
  }

  useEffect(() => {
    load();
  }, []);

  async function patchUser(id: string, patch: Record<string, unknown>) {
    await fetch('/api/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, ...patch })
    });
    load();
  }

  if (error) {
    return (
      <div className="mx-auto max-w-3xl text-center">
        <p className="mt-16 font-medium">{error}</p>
      </div>
    );
  }

  const cards = stats
    ? [
        { label: 'Utilisateurs', value: stats.users },
        { label: 'Livres totaux', value: stats.books },
        { label: 'Livres importés', value: stats.userBooks },
        { label: 'Minutes d’écoute estimées', value: stats.minutesEstimated.toLocaleString('fr-FR') },
        { label: 'Lancements de lecture', value: stats.plays },
        { label: 'Entrées de journal', value: stats.logs }
      ]
    : [];

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-2xl font-bold tracking-tight">Administration</h1>
      <p className="mt-1 text-sm text-muted">Supervision de la plateforme : comptes, catalogue, journal d’audit et état des services.</p>

      <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {cards.map((c) => (
          <div key={c.label} className="card p-4">
            <p className="text-2xl font-bold tracking-tight">{c.value}</p>
            <p className="mt-1 text-xs leading-tight text-muted">{c.label}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="card p-5">
          <h2 className="text-sm font-semibold">État des services</h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li className="flex items-center justify-between">
              <span className="text-muted">Stockage des données</span>
              <span className={`font-medium ${stats?.persistent ? 'text-accent' : 'text-danger'}`}>
                {stats?.persistent ? 'Fichier persistant' : 'Mémoire (sans clé DB)'}
              </span>
            </li>
            <li className="flex items-center justify-between">
              <span className="text-muted">TTS serveur</span>
              <span className={`font-medium ${tts?.serverAvailable ? 'text-accent' : 'text-muted'}`}>
                {tts?.serverAvailable
                  ? `${tts.voices.filter((v) => v.provider !== 'browser').length} voix (API)`
                  : 'Voix navigateur (Web Speech)'}
              </span>
            </li>
            <li className="flex items-center justify-between">
              <span className="text-muted">Catalogue public</span>
              <span className="font-medium">{stats?.catalogBooks} livres (domaine public)</span>
            </li>
          </ul>
        </div>
        <div className="card p-5">
          <h2 className="text-sm font-semibold">Sécurité</h2>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            <li>Sessions : JWT signé HS256, cookie httpOnly</li>
            <li>Mots de passe : hachage bcrypt (coût 10)</li>
            <li>En-têtes : X-Frame-Options, nosniff, Referrer-Policy</li>
            <li>Imports URL : adresses privées bloquées (anti-SSRF)</li>
          </ul>
        </div>
      </div>

      <h2 className="mt-10 px-1 text-lg font-semibold">Comptes</h2>
      <div className="card mt-4 overflow-x-auto">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs uppercase tracking-wide text-muted">
              <th className="px-4 py-3">Utilisateur</th>
              <th className="px-4 py-3">Rôle</th>
              <th className="px-4 py-3">Livres</th>
              <th className="px-4 py-3">Statut</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-b border-line/60 last:border-0">
                <td className="px-4 py-3">
                  <p className="font-medium">{u.name}</p>
                  <p className="text-xs text-muted">{u.email}</p>
                </td>
                <td className="px-4 py-3">
                  <select
                    className="field w-28 py-1 text-xs"
                    value={u.role}
                    disabled={u.id === me}
                    onChange={(e) => patchUser(u.id, { role: e.target.value })}
                  >
                    <option value="user">Utilisateur</option>
                    <option value="admin">Admin</option>
                  </select>
                </td>
                <td className="px-4 py-3">{u.bookCount}</td>
                <td className="px-4 py-3">
                  <span className={`text-xs font-medium ${u.banned ? 'text-danger' : 'text-accent'}`}>
                    {u.banned ? 'Suspendu' : 'Actif'}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <button
                    className="btn-ghost h-7 px-2 text-xs"
                    disabled={u.id === me}
                    onClick={() => patchUser(u.id, { banned: !u.banned })}
                  >
                    {u.banned ? 'Réactiver' : 'Suspendre'}
                  </button>
                </td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-muted">
                  Aucun utilisateur enregistré.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <h2 className="mt-10 px-1 text-lg font-semibold">Journal d’audit</h2>
      <div className="card mt-4 overflow-hidden">
        <ul className="max-h-96 divide-y divide-line/60 overflow-y-auto text-sm">
          {logs.map((l) => (
            <li key={l.id} className="flex items-start gap-3 px-4 py-2.5">
              <span
                className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${
                  l.level === 'error' ? 'bg-danger' : l.level === 'warn' ? 'bg-gold' : 'bg-accent'
                }`}
              />
              <div className="min-w-0 flex-1">
                <p className="truncate">
                  <span className="font-mono text-xs text-muted">{l.action}</span> — {l.message}
                </p>
              </div>
              <span className="shrink-0 text-xs text-muted">{new Date(l.ts).toLocaleString('fr-FR')}</span>
            </li>
          ))}
          {logs.length === 0 && <li className="px-4 py-6 text-center text-muted">Aucun événement enregistré.</li>}
        </ul>
      </div>
    </div>
  );
}
