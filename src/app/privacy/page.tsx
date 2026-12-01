import Link from 'next/link';
import { Logo } from '@/components/Logo';

export const metadata = {
  title: 'Politique de confidentialité — SmartAudioBook',
  description:
    'Comment SmartAudioBook collecte, utilise et protège vos données : comptes, documents, progression, audio, cookies et services tiers.'
};

const sections = [
  {
    title: '1. Responsable du traitement',
    body: (
      <>
        <p>
          SmartAudioBook est exploité par l&apos;équipe SmartEbooks (écosystème SmartEbooks /
          SmartDownload / SmartNotes). Pour toute question relative à vos données :
          contactez l&apos;exploitant de l&apos;instance que vous utilisez ou l&apos;adresse de
          contact indiquée sur la page d&apos;accueil.
        </p>
        <p>
          L&apos;application est hébergée sur Vercel (ou l&apos;hébergeur configuré par
          l&apos;exploitant). Les coordonnées complètes du responsable doivent être renseignées par
          l&apos;exploitant lors de la mise en production commerciale.
        </p>
      </>
    )
  },
  {
    title: '2. Données collectées',
    body: (
      <ul className="list-disc space-y-1.5 pl-5">
        <li>
          <strong>Compte</strong> : nom, adresse email, mot de passe (stocké uniquement sous forme
          de hachage bcrypt — jamais en clair), date de création, rôle.
        </li>
        <li>
          <strong>Documents</strong> : le <em>texte extrait</em> des documents que vous importez
          (PDF, EPUB, DOCX, TXT, pages web, texte collé), ainsi que le titre, l&apos;auteur et la
          catégorie associés. Les fichiers bruts ne sont pas conservés.
        </li>
        <li>
          <strong>Progression de lecture</strong> : chapitre, position, temps d&apos;écoute, par
          livre.
        </li>
        <li>
          <strong>Journal d&apos;audit</strong> : événements techniques (connexions, imports,
          générations audio, actions d&apos;administration), conservés 1 000 entrées maximum.
        </li>
        <li>
          <strong>Aucune donnée de paiement</strong> n&apos;est collectée à ce stade ; aucun
          traceur analytique ni réseau publicitaire n&apos;est chargé par défaut.
        </li>
      </ul>
    )
  },
  {
    title: '3. Finalités et bases légales',
    body: (
      <ul className="list-disc space-y-1.5 pl-5">
        <li>
          Fournir le service (bibliothèque, conversion en audio, lecteur, synchronisation) —
          exécution du contrat.
        </li>
        <li>
          Sécuriser la plateforme (authentification, prévention des abus, journal d&apos;audit) —
          intérêt légitime.
        </li>
        <li>
          Suggestions dans « Découvrir » (popularité, nouveautés) — intérêt légitime, sans
          profilage publicitaire.
        </li>
      </ul>
    )
  },
  {
    title: '4. Traitement du texte et synthèse vocale (TTS)',
    body: (
      <>
        <p>
          <strong>Mode par défaut</strong> : la lecture utilise la synthèse vocale de votre
          navigateur (Web Speech API). Le texte est traité localement sur votre appareil et n&apos;est
          transmis à aucun service tiers.
        </p>
        <p>
          <strong>Mode serveur (si activé par l&apos;exploitant)</strong> : pour générer un
          fichier audio, le texte du chapitre est transmis au fournisseur TTS configuré —
          OpenAI (api.openai.com) et/ou ElevenLabs (api.elevenlabs.io) — sous forme de requête
          API, avec cache temporaire côté serveur (LRU, 30 Mo maximum). Ces fournisseurs appliquent
          leurs propres politiques de confidentialité. Aucun fichier audio permanent n&apos;est
          stocké en v0.1.
        </p>
      </>
    )
  },
  {
    title: '5. Cookies et stockage local',
    body: (
      <ul className="list-disc space-y-1.5 pl-5">
        <li>
          <code className="rounded bg-raised px-1.5 py-0.5 text-xs">sab_session</code> — cookie
          essentiel d&apos;authentification (JWT signé, httpOnly), durée 7 jours. Aucun consentement
          n&apos;est requis pour ce cookie strictement nécessaire.
        </li>
        <li>
          <code className="rounded bg-raised px-1.5 py-0.5 text-xs">sab-theme</code> — préférence
          de thème (clair/sombre) stockée en localStorage, à des fins purement fonctionnelles.
        </li>
        <li>
          <strong>Publicité</strong> : désactivée par défaut. Si l&apos;exploitant active Google
          AdSense, des cookies publicitaires peuvent alors être déposés sous la responsabilité de
          Google ; un bandeau de consentement conforme sera ajouté avant activation.
        </li>
        <li>Aucun autre cookie tiers n&apos;est déposé par l&apos;application.</li>
      </ul>
    )
  },
  {
    title: '6. Partage des données',
    body: (
      <ul className="list-disc space-y-1.5 pl-5">
        <li>Vos livres et progressions sont <strong>privés par défaut</strong>.</li>
        <li>
          Un livre n&apos;apparaît publiquement dans « Découvrir » que si vous choisissez
          explicitement « Partager publiquement ».
        </li>
        <li>
          Prestataires techniques potentiels : hébergeur (Vercel), fournisseur TTS si activé
          (OpenAI/ElevenLabs), police Google Fonts. Aucune revente de données, aucun partage
          publicitaire par défaut.
        </li>
      </ul>
    )
  },
  {
    title: '7. Conservation et suppression',
    body: (
      <ul className="list-disc space-y-1.5 pl-5">
        <li>
          Données de compte et livres : conservées tant que votre compte existe. La suppression
          d&apos;un livre efface son texte et sa progression.
        </li>
        <li>Journal d&apos;audit : 1 000 derniers événements maximum (fenêtre glissante).</li>
        <li>
          Cache audio : temporaire (mémoire serveur, purgé automatiquement, 30 Mo max) ou cache
          navigateur le temps de la session.
        </li>
        <li>
          Sur une instance sans base de données persistante, les données vivent en mémoire et sont
          effacées à l&apos;arrêt de l&apos;instance.
        </li>
      </ul>
    )
  },
  {
    title: '8. Vos droits',
    body: (
      <p>
        Conformément au RGPD et à la loi Informatique et Libertés : accès, rectification,
        effacement, portabilité et opposition. La suppression de vos livres est disponible en
        libre-service depuis la page de chaque livre ; pour l&apos;export ou la suppression de
        votre compte, contactez l&apos;administrateur de l&apos;instance (console
        d&apos;administration dédiée). Vous pouvez également introduire une réclamation auprès de
        la CNIL.
      </p>
    )
  },
  {
    title: '9. Sécurité',
    body: (
      <ul className="list-disc space-y-1.5 pl-5">
        <li>Mots de passe hachés (bcrypt), sessions JWT signées en cookie httpOnly.</li>
        <li>Chiffrement en transit (HTTPS) assuré par l&apos;hébergeur.</li>
        <li>Imports URL filtrés (anti-SSRF), uploads limités, en-têtes de sécurité renforcés.</li>
        <li>Journalisation des accès et des échecs d&apos;authentification.</li>
      </ul>
    )
  },
  {
    title: '10. Modifications',
    body: (
      <p>
        Cette politique peut être mise à jour pour refléter l&apos;évolution du service ; la date
        de dernière mise à jour figure ci-dessous. Les changements substantiels seront signalés
        dans l&apos;application.
      </p>
    )
  }
];

export default function PrivacyPage() {
  return (
    <div className="min-h-screen">
      <header className="border-b border-line/60 bg-canvas/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-5">
          <Link href="/">
            <Logo />
          </Link>
          <Link href="/" className="btn-ghost">
            Retour
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-5 py-14">
        <p className="text-sm font-medium text-accent">SmartAudioBook</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">
          Politique de confidentialité
        </h1>
        <p className="mt-3 text-sm text-muted">
          Dernière mise à jour : décembre 2026 · Version 1.0
        </p>

        <div className="mt-10 space-y-10">
          {sections.map((s) => (
            <section key={s.title}>
              <h2 className="text-lg font-semibold">{s.title}</h2>
              <div className="mt-3 space-y-3 text-sm leading-relaxed text-muted">{s.body}</div>
            </section>
          ))}
        </div>

        <div className="mt-14 rounded-2xl border border-line bg-surface p-6 text-sm text-muted">
          <p>
            Cette politique s&apos;applique à la plateforme SmartAudioBook. Elle résume
            nos pratiques de manière lisible ; elle ne remplace pas les conseils juridiques
            spécifiques à votre exploitation commerciale, que l&apos;exploitant doit valider avant
            toute mise sur le marché.
          </p>
        </div>
      </main>

      <footer className="border-t border-line/60 py-8">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-5 text-sm text-muted">
          <Logo compact />
          <Link href="/" className="hover:text-ink">
            smartaudiobook
          </Link>
        </div>
      </footer>
    </div>
  );
}
