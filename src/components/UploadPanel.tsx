'use client';

import { useRef, useState } from 'react';

interface Props {
  onCreated: () => void;
  onCancel: () => void;
}

const MAX_FILE_MB = 4;

interface RefResult {
  title: string;
  snippet: string;
  words?: number;
  chapters?: number;
}

export default function UploadPanel({ onCreated, onCancel }: Props) {
  const [tab, setTab] = useState<'file' | 'search' | 'url' | 'text'>('file');
  const [url, setUrl] = useState('');
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [category, setCategory] = useState('Fiction');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<RefResult[] | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [importing, setImporting] = useState<string | null>(null);

  const fileRef = useRef<HTMLInputElement>(null);

  function pickFile(file: File | undefined) {
    setError(null);
    if (!file) return;
    if (file.size > MAX_FILE_MB * 1024 * 1024) {
      const mb = (file.size / (1024 * 1024)).toFixed(1);
      setFileName(null);
      setResults(null);
      if (fileRef.current) fileRef.current.value = '';
      setError(
        `Ce fichier fait ${mb} Mo : la limite est de ${MAX_FILE_MB} Mo sur la version actuelle. Utilisez l'onglet « Recherche en ligne », « URL web » ou « Coller un texte » pour ce document.`
      );
      return;
    }
    setFileName(file.name);
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (fileRef.current && file) fileRef.current.files = e.dataTransfer.files;
    pickFile(file);
  }

  async function submitFile() {
    const file = fileRef.current?.files?.[0];
    if (!file) {
      setError('Choisissez un fichier (PDF, EPUB, DOCX, TXT).');
      return;
    }
    setBusy(true);
    setError(null);
    const form = new FormData();
    form.append('file', file);
    form.append('title', title);
    form.append('author', author);
    form.append('category', category);
    try {
      const res = await fetch('/api/books', { method: 'POST', body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Import impossible');
      onCreated();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Import impossible');
    } finally {
      setBusy(false);
    }
  }

  async function searchReferences() {
    const q = query.trim();
    if (q.length < 2) {
      setSearchError('Tapez au moins 2 caractères (ex. : Maupassant, Bel-Ami…).');
      return;
    }
    setSearching(true);
    setSearchError(null);
    setResults(null);
    try {
      const res = await fetch(`/api/references/search?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Recherche indisponible');
      setResults(data.results || []);
      if (!data.results?.length) setSearchError('Aucun résultat. Essayez un autre mot-clé ou un titre exact.');
    } catch (e) {
      setSearchError(e instanceof Error ? e.message : 'Recherche indisponible');
    } finally {
      setSearching(false);
    }
  }

  async function importReference(r: RefResult) {
    setImporting(r.title);
    setError(null);
    try {
      const wikiUrl = `https://fr.wikisource.org/api/rest_v1/page/html/${encodeURIComponent(r.title.replace(/ /g, '_'))}`;
      const res = await fetch('/api/books', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'url', url: wikiUrl, title: r.title, author: 'Domaine public · Wikisource', category })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Import impossible');
      onCreated();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Import impossible');
    } finally {
      setImporting(null);
    }
  }

  async function submitUrl() {
    if (!url.trim()) {
      setError('Renseignez une URL.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/books', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'url', url, title, author, category })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Import impossible');
      onCreated();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Import impossible');
    } finally {
      setBusy(false);
    }
  }

  async function submitText() {
    if (text.trim().length < 100) {
      setError('Collez au moins quelques phrases (100 caractères minimum).');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/books', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'text', text, title, author, category })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Import impossible');
      onCreated();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Import impossible');
    } finally {
      setBusy(false);
    }
  }

  const tabs = [
    { id: 'file', label: 'Fichier' },
    { id: 'search', label: 'Recherche en ligne' },
    { id: 'url', label: 'URL web' },
    { id: 'text', label: 'Coller un texte' }
  ] as const;

  const showMeta = tab !== 'search';

  return (
    <div className="card p-4 sm:p-6">
      <div className="flex flex-wrap gap-1.5">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all active:scale-[0.98] ${
              tab === t.id ? 'bg-accent text-accent-ink' : 'border border-line text-muted hover:text-ink'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {showMeta && (
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label">Titre du livre</label>
            <input className="field" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Titre (facultatif — déduit sinon)" />
          </div>
          <div>
            <label className="label">Auteur</label>
            <input className="field" value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="Auteur (facultatif)" />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Catégorie</label>
            <select className="field" value={category} onChange={(e) => setCategory(e.target.value)}>
              {['Fiction', 'Classique', 'Développement personnel', 'Essai', 'Poésie', 'Théâtre', 'Science', 'Histoire', 'Autre'].map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>
      )}

      {tab === 'file' && (
        <div className="mt-4">
          <label
            className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-line px-6 py-10 text-center transition-colors hover:border-accent/60"
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="text-muted" aria-hidden>
              <path d="M12 16V4m0 0 4 4m-4-4-4 4M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
            </svg>
            <p className="mt-2 text-sm font-medium">{fileName ? fileName : 'Glissez un fichier ou cliquez'}</p>
            <p className="mt-1 text-xs text-muted">PDF, EPUB, DOCX, TXT, MD — {MAX_FILE_MB} Mo max.</p>
            <input
              ref={fileRef}
              type="file"
              accept=".pdf,.epub,.docx,.txt,.md"
              className="sr-only"
              onChange={(e) => pickFile(e.target.files?.[0])}
            />
          </label>
          <p className="mt-2 text-xs text-muted">
            Document plus long ? Passez par « Recherche en ligne », « URL web » ou « Coller un texte ».
          </p>
        </div>
      )}

      {tab === 'search' && (
        <div className="mt-4">
          <div className="flex gap-2">
            <input
              className="field"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && searchReferences()}
              placeholder="Rechercher un livre ou un auteur… (ex. Maupassant)"
              aria-label="Rechercher un livre gratuit"
            />
            <button onClick={searchReferences} className="btn-primary shrink-0" disabled={searching}>
              {searching ? '…' : 'Rechercher'}
            </button>
          </div>

          {searchError && <p className="mt-3 text-sm text-muted">{searchError}</p>}

          {results && results.length > 0 && (
            <ul className="mt-4 space-y-2">
              {results.map((r) => (
                <li key={r.title} className="rounded-xl border border-line p-3 transition-colors hover:border-accent/40">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{r.title}</p>
                      {r.snippet && <p className="mt-0.5 line-clamp-2 text-xs text-muted">{r.snippet}</p>}
                      {r.chapters && r.chapters > 1 ? (
                        <p className="mt-1 text-xs text-accent">
                          Livre complet · {r.chapters} chapitres · import en 1 clic
                        </p>
                      ) : r.words ? (
                        <p className="mt-1 text-xs text-accent">
                          ≈ {Math.max(1, Math.round(r.words / 150))} min d'écoute · {r.words.toLocaleString('fr-FR')} mots
                        </p>
                      ) : null}
                    </div>
                    <button
                      onClick={() => importReference(r)}
                      className="btn-ghost shrink-0 border border-line text-xs"
                      disabled={importing === r.title}
                    >
                      {importing === r.title ? 'Import…' : 'Importer'}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <p className="mt-3 text-xs text-muted">
            Source : Wikisource, une bibliothèque de livres gratuits et libres de droits. L'import crée directement un livre prêt à écouter.
          </p>
        </div>
      )}

      {tab === 'url' && (
        <div className="mt-4">
          <label className="label">URL de la page ou du PDF</label>
          <input
            className="field"
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://exemple.com/article-ou-document.pdf"
          />
          <p className="mt-2 text-xs text-muted">
            Les adresses internes et privées sont bloquées pour votre sécurité.
          </p>
        </div>
      )}

      {tab === 'text' && (
        <div className="mt-4">
          <label className="label">Texte</label>
          <textarea
            className="field min-h-40"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Collez ici le contenu de votre document…"
          />
        </div>
      )}

      {error && (
        <p className="mt-4 rounded-lg border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>
      )}

      {showMeta && (
        <div className="mt-5 flex justify-end gap-2">
          <button onClick={onCancel} className="btn-ghost">
            Annuler
          </button>
          <button
            onClick={() => (tab === 'file' ? submitFile() : tab === 'url' ? submitUrl() : submitText())}
            className="btn-primary"
            disabled={busy}
          >
            {busy ? 'Extraction en cours…' : 'Importer et analyser'}
          </button>
        </div>
      )}
    </div>
  );
}
