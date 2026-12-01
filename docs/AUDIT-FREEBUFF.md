# Audit de plateforme — SmartAudioBook sur Freebuff

> Conformément au cahier des charges, analyse des capacités réelles de la plateforme cible **avant** de figer l'architecture.
>
> ⚠️ Note de transparence : ce projet a été développé dans un environnement de build externe (sandbox de développement), pas à l'intérieur de Freebuff lui-même. L'audit ci-dessous s'appuie sur les capacités connues et documentées de Freebuff (hébergement d'apps web Next.js/React avec variables d'environnement) ; chaque point a été conçu pour rester vrai sur **Vercel**, la cible de déploiement déclarée. À re-vérifier après un premier déploiement si vous déployez également depuis Freebuff.

Légende : ✅ Natif · 🔧 Réalisable avec code personnalisé · 🌐 Dépend d'un service externe · ⚠️ Limité

## Capacités

| Capacité | Verdict | Détail / implémentation retenue |
|---|---|---|
| Frontend | ✅ | Next.js 14 App Router + React 18 + Tailwind 3 — framework standard supporté nativement |
| Backend | 🔧 | Routes API Next.js (`src/app/api/**`) en runtime Node.js — aucun serveur séparé requis |
| Base de données | ⚠️ → 🌐 | Aucune BDD native. Couche `Store` isolée : persistance fichier en local, mémoire en serverless. Adaptateur Postgres (Vercel Postgres / Neon / Supabase) prévu via interface unique |
| Authentification | 🔧 | Implémentée sans dépendance lourde : JWT HS256 (`jose`) en cookie httpOnly + bcrypt — pas d'OAuth externe requis |
| Stockage de fichiers | ⚠️ | Filesystem éphémère en serverless. Choix retenu : le **texte extrait** est stocké en base (Store), pas les fichiers bruts — supprime le besoin de stockage objet en v0.1 |
| Intégrations API | 🔧 | `fetch` natif côté serveur, timeouts, journalisation |
| Traitements asynchrones | ⚠️ | Pas de workers persistants en serverless. Génération TTS à la demande + cache ; tâches de fond à reporter sur un worker externe (Vercel Cron / file) en v0.2 |
| Connexion fournisseurs TTS | 🌐 | OpenAI (`OPENAI_API_KEY`) et ElevenLabs (`ELEVENLABS_API_KEY`) derrière une couche unique ; **repli automatique** sur la Web Speech API du navigateur si aucune clé |
| Stockage audio | ⚠️ | Cache mémoire LRU 30 Mo + flux à la volée ; le stockage permanent passera par un stockage objet en production |
| PWA | 🔧 | Manifest + service worker (`public/`), installable, cache statique hors ligne |
| Variables d'environnement | ✅ | `.env.local` en dev, variables du dashboard en prod (`SESSION_SECRET`, clés TTS, `ADMIN_EMAILS`) |
| Déploiement | ✅ | Build Next.js standard (`npm run build`), zéro dépendance de base au build |
| Limites de ressources | ⚠️ | Uploads plafonnés 15 Mo, textes ≤ 2 M caractères, TTS ≤ 4 000 caractères/requête, `maxDuration` 60 s sur les routes lourdes |

## Architecture retenue

Compte tenu de cet audit, l'architecture est un **monolithe modulaire Next.js** (voir [ARCHITECTURE.md](ARCHITECTURE.md)) :

1. Tout ce qui est natif ou réalisable en code est fait en interne (auth, extraction, chapitrage, lecteur, admin, supervision).
2. Ce qui dépend de l'extérieur (TTS premium, base persistante, stockage objet) est isolé derrière des interfaces avec repli fonctionnel — l'application est **complète et utilisable sans aucune clé API**.
3. Les limites serverless sont traitées par quotas explicites et par une couche Store extractible vers une vraie base dès que nécessaire.

## Décisions notables

- **Pas d'ORM au lancement** : le modèle de données est petit et l'adaptateur Store suffit ; l'ORM s'ajoutera avec la base.
- **Web Speech API comme défaut** : garantit un TTS réel et gratuit partout, sans clé ; les fournisseurs serveur apportent des voix naturelles quand ils sont configurés.
- **Texte stocké, pas les fichiers** : économise un service de stockage objet et rend possible la re-génération audio à tout moment.
