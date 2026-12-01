# Architecture — SmartAudioBook

## 1. Principes

- **Monolithe modulaire** : un seul déploiement Next.js, modules aux frontières nettes. Aucune microservice prématurée ; chaque module est isolé derrière une interface pour être extractible plus tard.
- **Dégradation gracieuse** : chaque dépendance externe (TTS, base de données) possède un repli fonctionnel.
- **Aucune donnée fictive présentée comme réelle** : le catalogue « Découvrir » contient uniquement des œuvres du domaine public, marquées `demo: true`.

## 2. Modules

| # | Module | Emplacement | Responsabilité |
|---|--------|-------------|----------------|
| 1 | Interface utilisateur | `src/app`, `src/components` | Pages, navigation, design system Tailwind |
| 2 | Authentification | `src/lib/session.ts`, `src/lib/password.ts`, `src/app/api/auth/*`, `src/middleware.ts` | JWT HS256 en cookie httpOnly, bcrypt, protection Edge |
| 3 | Utilisateurs | `src/lib/store` | Comptes, rôles, suspension |
| 4 | Bibliothèque documentaire | `src/app/(app)/library`, `src/app/api/books` | Imports, métadonnées, recherche, filtres |
| 5 | Extraction de texte | `src/lib/extract.ts` | PDF (pdf-parse), EPUB (spine OPF), DOCX (OOXML), HTML, TXT |
| 6 | Découpage en chapitres | `src/lib/store/catalog.ts` (`makeChapters`) | Détection de titres (« Chapitre X »), repli par découpage sémantique |
| 7 | Génération TTS | `src/lib/tts.ts`, `src/app/api/tts` | Couche multi-fournisseurs, cache LRU, quotas |
| 8 | Lecteur audio | `src/components/PlayerProvider.tsx`, `PlayerBar.tsx` | Moteur audio (`<audio>`) + moteur vocal (Web Speech), position, vitesse, minuteur |
| 9 | Hors ligne | `public/sw.js`, `public/manifest.json` | PWA installable, cache statique, repli hors connexion |
| 10 | Intelligence | Progression synchronisée + recommandations (popularité, nouveautés) | Prêt pour extension (embeddings, résumés) |
| 11 | Administration | `src/app/(app)/admin`, `src/app/api/admin/*` | Statistiques, comptes, rôles |
| 12 | Supervision | `src/lib/store` (journal), `src/app/api/healthz`, admin | Audit log (1 000 dernières entrées), sonde de santé |
| 13 | Sécurité | `middleware.ts`, `next.config.mjs`, `extract.ts` | Sessions, rôles, anti-SSRF, en-têtes, quotas |
| 14 | API externes | `src/lib/tts.ts`, `extract.ts` | OpenAI / ElevenLabs, fetch URL sécurisé |

## 3. Couche données

`Store` (`src/lib/store/index.ts`) est la seule porte d'accès aux données :

- **Local** : persistance fichier `.data/db.json` (écriture différée 250 ms).
- **Serverless** : mémoire (filesystem éphémère) — l'app reste fonctionnelle ; l'interface est prête pour un adaptateur Postgres/Redis à implémenter avec les mêmes méthodes.

Types : `User`, `Book`, `Chapter`, `Progress`, `LogEntry` (`src/lib/store/types.ts`).

## 4. Flux principaux

### Import d'un document
```
Client (UploadPanel) → POST /api/books
  → extraction (pdf/epub/docx/html/txt)
  → détection de langue
  → makeChapters() : titres détectés sinon découpage ~2 400 caractères
  → Store.createBook (privé par défaut)
```

### Écoute
```
Page livre → player.open(bookId, chapitre, position)
  → GET /api/books/:id (chapitres + progression)
  → GET /api/tts (fournisseurs disponibles)
  → si TTS serveur : POST /api/tts → MP3 en flux → <audio>
  → sinon : Web Speech API (voix FR/EN selon langue du livre)
  → position sauvegardée (5 s, pause, changement de chapitre, fermeture)
```

### Progression
```
PUT /api/books/:id/progress → Store.setProgress → « En cours » / reprise
```

## 5. Scalabilité

- Stateless côté serveur (hors Store) → scale-out horizontal immédiat.
- Points d'extraction prévus : Store → base SQL ; TTS → worker asynchrone + stockage objet ; extraction → service dédié.
- Cache audio LRU côté instance ; un CDN/stockage objet remplacera le cache quand le volume le justifiera.

## 6. Design

- Palette claire/sombre pilotée par variables CSS (`--c-*`), thème par classe `.dark` sur `<html>` sans flash (script inline).
- Accent vert sauge/turquoise, signature dorée discrète de l'écosystème SmartEbooks (point doré sur les couvertures et l'icône).
- Composants : `.btn`, `.card`, `.field` (globals.css) — cohérence et sobriété, mobile-first.
