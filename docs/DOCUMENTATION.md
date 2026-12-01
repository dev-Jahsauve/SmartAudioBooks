# SmartAudioBook — Documentation complète

> **Écoute tes livres partout.**
> Plateforme SaaS de conversion de documents en livres audio.
> Version documentée : v0.1 — 2026

📄 **Téléchargement direct** : cette documentation est téléchargeable depuis le dépôt —
[docs/DOCUMENTATION.md (fichier brut)](../../raw/main/docs/DOCUMENTATION.md) → clic droit *Enregistrer sous*.

---

## Sommaire

1. [Présentation](#1-présentation)
2. [Guide utilisateur](#2-guide-utilisateur)
3. [Guide administrateur](#3-guide-administrateur)
4. [Installation locale](#4-installation-locale)
5. [Déploiement Vercel](#5-déploiement-vercel)
6. [Référence API](#6-référence-api)
7. [Sécurité](#7-sécurité)
8. [Architecture technique](#8-architecture-technique)
9. [Dépannage / FAQ](#9-dépannage--faq)
10. [Feuille de route](#10-feuille-de-route)

---

## 1. Présentation

SmartAudioBook transforme vos documents (PDF, EPUB, DOCX, TXT, pages web, texte collé) en **livres audio chapitrés**, avec :

- une bibliothèque personnelle (couvertures, catégories, recherche, filtres) ;
- un lecteur intelligent (voix, vitesse, minuteur de sommeil, reprise exacte) ;
- une progression synchronisée entre appareils ;
- un catalogue public de livres du domaine public ;
- une console d'administration (stats, comptes, journal d'audit) ;
- une application PWA installable, mode clair/sombre, responsive mobile-first.

**Trois moteurs de lecture audio** :

| Moteur | Prérequis | Qualité |
|---|---|---|
| Web Speech API (navigateur) | aucun — actif par défaut | dépend du système |
| OpenAI TTS (`gpt-4o-mini-tts`) | variable `OPENAI_API_KEY` | voix naturelles FR/EN |
| ElevenLabs (multilingue v2) | variable `ELEVENLABS_API_KEY` | voix premium FR/EN |

---

## 2. Guide utilisateur

### 2.1 Créer un compte

1. Page d'accueil → **Créer un compte**.
2. Renseignez nom, email, mot de passe (8 caractères minimum).
3. Vous arrivez dans votre bibliothèque.
> Le tout premier compte créé sur une instance devient **administrateur**.

### 2.2 Ajouter un livre

Depuis **Bibliothèque → Ajouter un livre**, trois onglets :

- **Fichier** : glissez un PDF, EPUB, DOCX, TXT ou MD (15 Mo max).
- **URL web** : collez l'adresse d'une page ou d'un PDF public (http/https uniquement ; adresses internes/privées bloquées).
- **Coller un texte** : collez directement votre contenu (100 caractères minimum).

Renseignez titre, auteur et catégorie (facultatifs — déduits automatiquement sinon). L'extraction et le découpage en chapitres sont automatiques.

### 2.3 Écouter

1. Cliquez sur une couverture → page du livre.
2. **Commencer l'écoute** (ou **Reprendre l'écoute** si une progression existe).
3. Pendant la lecture :
   - ▶️/⏸️ lecture et pause (mini-lecteur en bas de page, persistant pendant la navigation) ;
   - ±15 secondes ;
   - vitesse ×0,75 → ×2 (menu Vitesse) ;
   - sélection de voix (menu Voix — voix du fournisseur si configuré, sinon voix système) ;
   - **Minuteur de sommeil** : 5 / 10 / 15 / 30 / 60 minutes — la lecture se met en pause automatiquement ;
   - chapitre précédent/suivant depuis la liste des chapitres.

La position est sauvegardée automatiquement (toutes les 5 secondes, à la pause, au changement de chapitre et à la fermeture du lecteur).

### 2.4 En cours

L'onglet **En cours** liste vos lectures avec progression, temps restant et bouton **Reprendre** — synchronisé entre tous vos appareils.

### 2.5 Découvrir

Catalogue public de livres **réellement libres de droits** (La Fontaine, Molière, Poe, Shelley, H. G. Wells…) : populaires, nouveautés, catégories. Les livres que vous marquez « publics » y apparaissent également.

### 2.6 Organiser

- Recherche par titre/auteur, filtres par catégorie dans la bibliothèque.
- Page du livre → **Rendre privé / Partager publiquement**, **Supprimer**.

---

## 3. Guide administrateur

Accès : menu latéral → **Administration** (réservé au rôle admin).

- **Statistiques** : utilisateurs, livres (totaux/importés), minutes d'écoute estimées, lancements de lecture, entrées de journal.
- **Comptes** : changer un rôle (Utilisateur/Admin), suspendre ou réactiver un compte (vous ne pouvez pas modifier votre propre compte).
- **Journal d'audit** : 1 000 derniers événements — connexions (et échecs), inscriptions, imports, générations TTS, actions admin.
- **État des services** : mode de stockage actif, fournisseur TTS détecté, taille du catalogue.

Sonde de supervision machine : `GET /api/healthz` → `{ ok, storage, uptimeSeconds }`.

---

## 4. Installation locale

Prérequis : Node.js ≥ 18.17.

```bash
git clone https://github.com/dev-Jahsauve/SmartAudioBooks.git
cd SmartAudioBooks
cp .env.example .env.local
npm install
npm run dev        # http://localhost:3000
```

Variables locales (`.env.local`) :

| Variable | Obligatoire | Rôle |
|---|---|---|
| `SESSION_SECRET` | ✅ prod | Clé de signature des sessions JWT (`openssl rand -base64 48`) |
| `ADMIN_EMAILS` | — | Emails qui obtiennent le rôle admin à l'inscription (virgules) |
| `DATA_DIR` | — | Dossier de persistance (défaut `.data`) |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | — | Persistance distante (injectées automatiquement par Vercel via Storage → Upstash Redis) |
| `OPENAI_API_KEY` | — | TTS serveur OpenAI |
| `OPENAI_TTS_BASE_URL` / `OPENAI_TTS_MODEL` | — | Endpoint/modèle TTS (compatibles avec tout service « OpenAI-compatible ») |
| `ELEVENLABS_API_KEY` / `ELEVENLABS_VOICE_ID` | — | TTS serveur ElevenLabs |
| `NEXT_PUBLIC_ADSENSE_CLIENT` | — | Identifiant Google AdSense (`ca-pub-…`) — **aucune publicité n'est affichée sans cette variable** |

Scripts : `npm run dev` · `npm run build` · `npm start`.

---

## 5. Déploiement Vercel

1. [vercel.com/new](https://vercel.com/new) → importer `dev-Jahsauve/SmartAudioBooks`.
2. Variables d'environnement :
   - `SESSION_SECRET` — **obligatoire** (chaîne aléatoire longue) ;
   - `ADMIN_EMAILS` — recommandé ;
   - `OPENAI_API_KEY` ou `ELEVENLABS_API_KEY` — optionnel (TTS serveur).
3. **Deploy** — le build ne requiert aucune base de données.

### Persistance des données

| Environnement | Stockage | Effet |
|---|---|---|
| Local | `.data/db.json` | Persistance complète |
| Vercel (sans base) | Mémoire | Tout fonctionne, mais comptes/livres réinitialisés à chaque instance froide |
| Vercel + Upstash Redis | Redis (REST) | Persistance complète |
| Vercel + base SQL | À brancher | Persistance complète |

**Brancher Upstash Redis (recommandé, gratuit)** : dans Vercel → onglet **Storage** → **Marketplace** → **Upstash Redis** → plan gratuit → connecter le projet → redéployer. Les variables `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` sont injectées automatiquement ; l'application détecte la base au démarrage et persiste comptes, livres et progression.

Pour une base relationnelle : implémenter l'interface `Store` (`src/lib/store/index.ts`) avec les mêmes méthodes via **Vercel Postgres**, **Neon** ou **Supabase** — la couche est volontairement isolée pour que l'adaptateur soit un simple fichier supplémentaire.

---

## 6. Référence API

Toutes les routes (sauf `healthz`) exigent le cookie de session `sab_session`.

| Méthode | Route | Description |
|---|---|---|
| POST | `/api/auth/register` | Inscription `{ name, email, password }` — 1er compte = admin |
| POST | `/api/auth/login` | Connexion `{ email, password }` |
| POST | `/api/auth/logout` | Déconnexion |
| GET | `/api/auth/me` | Utilisateur courant |
| GET | `/api/books?scope=mine\|public` | Mes livres / catalogue public |
| POST | `/api/books` | Import — `multipart/form-data` (fichier) ou JSON `{ mode: 'url'\|'text', … }` |
| GET | `/api/books/:id` | Détail + chapitres + progression |
| PATCH | `/api/books/:id` | `{ title?, category?, visibility? }` |
| DELETE | `/api/books/:id` | Suppression (propriétaire/admin, hors catalogue) |
| GET/PUT | `/api/books/:id/progress` | Progression — PUT `{ chapterIndex, position, duration, mode }` |
| POST | `/api/books/:id/play` | Incrément de lecture |
| GET | `/api/progress` | Dernières progressions (« En cours ») |
| GET | `/api/tts` | Voix + fournisseurs disponibles |
| POST | `/api/tts` | Synthèse `{ text, voice, speed }` → flux MP3 (501 = repli navigateur) |
| GET | `/api/admin/stats` | Statistiques (admin) |
| GET/PATCH | `/api/admin/users` | Liste / modification comptes (admin) |
| GET | `/api/admin/logs` | Journal d'audit (admin) |
| GET | `/api/healthz` | Sonde publique |

Codes d'erreur : `400` requête invalide · `401` non authentifié · `403` accès refusé / compte suspendu · `404` introuvable · `409` email déjà utilisé · `413` fichier > 15 Mo · `422` texte insuffisant · `501` TTS serveur non configuré.

---

## 7. Sécurité

- **Sessions** : JWT HS256 (`jose`), cookie `sab_session` `httpOnly` + `SameSite=Lax` + `Secure` en production, expiration 7 jours.
- **Mots de passe** : bcrypt, coût 10 ; jamais stockés ni journalisés en clair.
- **Contrôle d'accès** : middleware Edge sur toutes les routes protégées + vérification de rôle pour `/admin` et les routes `/api/admin/*` ; chaque route API revérifie la session et la propriété des ressources.
- **Anti-SSRF** : imports URL restreints à http/https, blocage de `localhost`, plages privées (10/8, 172.16/12, 192.168/16, 169.254/16), `::1` et endpoints metadata ; timeout 15 s.
- **Uploads** : 15 Mo max, types contrôlés par extension et MIME, textes plafonnés à 2 M caractères.
- **En-têtes HTTP** (appliqués dans `next.config.mjs`) : `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` restrictive.
- **Journalisation** : échecs d'authentification, imports, TTS et actions admin tracés dans le journal d'audit.
- **Secrets** : jamais côté client ; `.env*` exclu du dépôt (voir `.gitignore`).

### 7.1 Confidentialité

La politique de confidentialité complète est publiée sur la page publique **`/privacy`** (RGPD) : données collectées (compte, textes importés, progression, journal), finalités, traitement TTS (local par défaut, fournisseurs tiers si activés), cookies (`sab_session`, `sab-theme`), partage, conservation, droits utilisateurs. À compléter par les coordonnées du responsable de traitement avant exploitation commerciale.

---

## 7 bis. Publicités (politique anti-intrusion)

La monétisation est **désactivée par défaut** : aucune publicité n'est servie tant que `NEXT_PUBLIC_ADSENSE_CLIENT` n'est pas défini.

Quand elle est activée, la politique est stricte :

| Règle | Application |
|---|---|
| Jamais de popup, pop-under ou interstitiel | Aucun code de ce type dans l'application |
| Jamais dans le lecteur ni pendant l'écoute | Aucun slot sur `/book/[id]`, dans le mini-lecteur ou sur `/admin` |
| Jamais en milieu de contenu | Slots uniquement **sous** les listes (bibliothèque, découverte) et en pied de landing |
| Pas de décalage de mise en page (CLS) | Hauteur de slot réservée (≥ 90 px) avant chargement |
| Chargement différé | Script AdSense en `lazyOnload`, après le contenu |
| Signalétique claire | Chaque slot est étiqueté « Publicité » |
| Désactivation immédiate | Supprimer la variable d'environnement suffit |

Emplacements (3 max) : `landing-bottom`, `library-bottom`, `discover-bottom` (composant `src/components/AdSlot.tsx`).

## 8. Architecture technique

Résumé — détails dans [ARCHITECTURE.md](ARCHITECTURE.md).

```
Navigateur (PWA, React)
  ├── Pages : Landing · Login/Register · Bibliothèque · En cours · Découvrir · Livre · Admin
  ├── PlayerProvider : moteur audio <audio> (MP3 serveur) OU Web Speech API
  └── AppShell : navigation, thème, mini-lecteur persistant
        │
        ▼  fetch (cookie de session)
Routes API Next.js (runtime Node.js)
  ├── auth/*      : register, login, logout, me        (JWT + bcrypt)
  ├── books/*     : import, détail, progression, play  (extraction + chapitrage)
  ├── tts         : status + synthèse                  (OpenAI / ElevenLabs / cache LRU)
  ├── admin/*     : stats, users, logs                 (rôle admin requis)
  └── healthz     : supervision
        │
        ▼
Store (src/lib/store) — interface unique de données
  ├── local : fichier .data/db.json (écriture différée)
  └── serverless : mémoire (adaptateur SQL prévu)
```

Modules : interface utilisateur · auth · utilisateurs · bibliothèque · extraction (PDF/EPUB/DOCX/HTML/TXT) · chapitrage · TTS · lecteur · hors ligne (service worker) · recommandations · admin · supervision · sécurité · API externes.

---

## 9. Dépannage / FAQ

**Le livre ne « parle » pas.**
Sans clé TTS configurée, la lecture utilise la voix du navigateur : elle nécessite un navigateur à jour (Chrome/Edge/Safari) et, sur mobile, une interaction (le bouton Lecture suffit). Vérifiez que le volume du système n'est pas coupé.

**« Aucun fournisseur TTS configuré »** — normal sans clé API : le lecteur bascule automatiquement sur la voix du navigateur. Ajoutez `OPENAI_API_KEY` ou `ELEVENLABS_API_KEY` pour des voix naturelles.

**Import PDF vide (422).** Le PDF est probablement scanné (images sans couche texte). L'OCR arrive en v0.2 — en attendant, copiez-collez le texte.

**Ma bibliothèque est vide après redéploiement Vercel.** Instance froide + stockage mémoire : branchez une base persistante (section 5).

**Comment redeviens-je admin ?** Le 1er compte d'une instance est admin ; sinon ajoutez votre email à `ADMIN_EMAILS` **avant** de créer le compte, ou faites-vous promouvoir par un admin existant.

**PWA : installation.** Chrome/Edge : icône « Installer » dans la barre d'adresse. iOS Safari : Partager → « Sur l'écran d'accueil ».

**Comment activer/désactiver les publicités ?** Ajoutez ou retirez simplement la variable `NEXT_PUBLIC_ADSENSE_CLIENT` puis redéployez — sans elle, aucun script publicitaire n'est même chargé.

---

## 10. Feuille de route

| Version | Contenu |
|---|---|
| v0.1 ✅ | Bibliothèque, extraction, chapitrage, lecteur (2 moteurs), progression, admin, audit, PWA |
| v0.2 | Adaptateur Postgres (persistance production), stockage objet pour l'audio généré, OCR pour les PDF scannés |
| v0.3 | Paiement/abonnements, quotas par plan, envoi asynchrone des générations longues (worker + file) |
| v0.4 | Recommandations par embeddings, résumés IA par chapitre, mode hors ligne des livres écoutés (cache complet) |
