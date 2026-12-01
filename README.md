# SmartAudioBook

> **Écoute tes livres partout.**
> Plateforme SaaS de conversion de documents en livres audio — écosystème SmartEbooks / SmartDownload / SmartNotes.

![Stack](https://img.shields.io/badge/Next.js-14-black) ![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue) ![Tailwind](https://img.shields.io/badge/Tailwind-3-38bdf8)

## Vue d'ensemble

SmartAudioBook transforme vos documents (PDF, EPUB, DOCX, TXT, pages web, texte collé) en livres audio chapitrés, avec bibliothèque personnelle, lecteur intelligent, progression synchronisée, console d'administration et supervision.

- **Documentation complète (téléchargeable)** → [docs/DOCUMENTATION.md](docs/DOCUMENTATION.md)
- **Politique de confidentialité** → page publique [`/privacy`](src/app/privacy/page.tsx)
- **Architecture** : monolithe modulaire Next.js (App Router) → [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- **Audit de la plateforme cible** → [docs/AUDIT-PLATEFORME.md](docs/AUDIT-PLATEFORME.md)

## Fonctionnalités

### Utilisateur
- **Bibliothèque** : import PDF / EPUB / DOCX / TXT / MD, URL web, copier-coller ; extraction automatique, découpage en chapitres, couvertures générées, catégories, recherche, filtres, suppression.
- **En cours** : reprise exacte (chapitre + position), temps restant, synchronisation inter-appareils.
- **Découvrir** : catalogue du domaine public (livres réellement libres de droits, jamais de fausses données), populaires / nouveautés / catégories.

### Lecteur audio
- Vraie lecture audio : fichiers MP3 générés par l'API TTS (OpenAI ou ElevenLabs) si configurée.
- Sans clé API : synthèse vocale **navigateur** (Web Speech API) — l'application reste 100 % fonctionnelle.
- Lecture / pause, ±15 s, chapitre précédent / suivant, vitesse ×0,75 → ×2, sélection de voix, minuteur de sommeil, mini-lecteur persistant pendant la navigation, sauvegarde automatique de la position.

### Administration (`/admin`)
- Statistiques : utilisateurs, livres, minutes estimées, lectures.
- Gestion des comptes : rôle, suspension.
- Journal d'audit : authentification, imports, TTS, actions admin.
- État des services : stockage, fournisseur TTS actif.

### Plateforme
- **PWA installable** : icônes adaptées (192/512 + maskable), écran de démarrage, cache hors ligne (pages + ressources statiques), fallback réseau → cache.
- **Publicité non intrusive** (désactivée par défaut) : slots discrets sous le contenu, jamais de popup/interstitiel, jamais pendant l'écoute — voir la politique dans la documentation.
- Mode clair / sombre, responsive mobile-first.
- `GET /api/healthz` : sonde de supervision.

## Démarrage local

```bash
cp .env.example .env.local   # renseignez SESSION_SECRET (openssl rand -base64 48)
npm install
npm run dev                  # http://localhost:3000
```

Le premier compte créé devient **administrateur**.

## Déploiement Vercel

1. Importez le dépôt sur https://vercel.com/new .
2. Variables d'environnement minimum :
   - `SESSION_SECRET` — chaîne aléatoire longue (obligatoire) ;
   - `ADMIN_EMAILS` — votre email (rôle admin à l'inscription) ;
   - optionnel : `OPENAI_API_KEY` ou `ELEVENLABS_API_KEY` pour le TTS serveur.
3. Déployez. `next build` n'a besoin d'aucune base de données.

### Persistance des données

En local, les données sont stockées dans `.data/db.json`. Sur Vercel (filesystem éphémère), sans configuration supplémentaire elles vivent en mémoire : l'application fonctionne intégralement mais les comptes et livres sont réinitialisés à chaque instance froide.

**Persistance immédiate (recommandé)** : créez une base **Upstash Redis** depuis Vercel → onglet **Storage** → Marketplace (plan gratuit) → connectez le projet → redéployez. Les variables `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` sont injectées automatiquement et toutes les données (comptes, livres, progression) deviennent persistantes, sans aucune autre configuration.

Pour une base relationnelle (Vercel Postgres / Neon / Supabase), implémenter l'interface `Store` (`src/lib/store/index.ts`) avec les mêmes méthodes — la couche est volontairement isolée pour que l'adaptateur soit un simple fichier supplémentaire.

## TTS

| Fournisseur | Variables | Statut sans clé |
|---|---|---|
| OpenAI (`gpt-4o-mini-tts`, voix FR/EN) | `OPENAI_API_KEY` (+ `OPENAI_TTS_BASE_URL`, `OPENAI_TTS_MODEL`) | bascule navigateur |
| ElevenLabs (multilingue v2) | `ELEVENLABS_API_KEY` (+ `ELEVENLABS_VOICE_ID`) | bascule navigateur |
| Web Speech API | aucune | actif par défaut |
| Publicité (AdSense) | `NEXT_PUBLIC_ADSENSE_CLIENT` | désactivée (aucune pub affichée) |

Cache audio serveur LRU (30 Mo), détection des contenus déjà générés, reprise automatique vers la voix navigateur en cas d'échec.

## Sécurité

- Sessions JWT HS256 signées (`jose`), cookie `httpOnly` + `SameSite=Lax` + `Secure` en production.
- Mots de passe hachés bcrypt (coût 10), jamais stockés en clair.
- Middleware Edge : routes protégées + contrôle de rôle pour `/admin`.
- Imports URL : protocole restreint http/https, blocage des hôtes privés et metadata (anti-SSRF), timeout 15 s.
- En-têtes de sécurité : `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`.
- Uploads limités (15 Mo), quotas de taille de texte, journalisation des échecs.

## Structure

```
src/
  app/
    (app)/            # espace authentifié : library, ongoing, discover, book/[id], admin
    api/              # auth, books, progress, tts, admin, healthz
    login/ register/  # pages d'authentification
    page.tsx          # landing publique
  components/         # AppShell, PlayerProvider (lecteur), PlayerBar, BookCover, UploadPanel…
  lib/
    store/            # couche données (types, store adaptatif, catalogue du domaine public)
    extract.ts        # extraction PDF / EPUB / DOCX / HTML / TXT
    tts.ts            # couche d'intégration TTS multi-fournisseurs
    session.ts        # JWT
    password.ts       # bcrypt
    api-auth.ts       # garde d'authentification des routes
  middleware.ts       # protection des routes + rôles
```

## Limites connues (v0.1)

- Persistance mémoire sur Vercel sans base branchée (voir ci-dessus).
- TTS serveur limité à 4 000 caractères par requête.
- Les voix navigateur dépendent du système de l'appareil (qualité variable selon la plateforme).
