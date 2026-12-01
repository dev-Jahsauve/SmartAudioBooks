'use client';

import { useEffect, useRef, useState } from 'react';

interface Answer {
  match: string[];
  label: string;
  reply: string;
}

const ANSWERS: Answer[] = [
  {
    match: ['upload', 'fichier', 'import', 'taille', 'limite', 'mo', 'pdf', 'epub', 'docx'],
    label: 'Importer un fichier',
    reply:
      "Pour importer : Bibliothèque → « Ajouter un livre » → onglet Fichier. Formats acceptés : PDF, EPUB, DOCX, TXT, MD. Limite actuelle : 4 Mo par fichier (version gratuite). Pour un document plus long, utilisez « Recherche en ligne », « URL web » ou « Coller un texte » : ces méthodes n'ont pas cette limite."
  },
  {
    match: ['audio', 'convertir', 'lecture', 'voix', 'tts', 'écouter', 'ecouter'],
    label: 'Conversion en audio',
    reply:
      "C'est le cœur de l'app : après l'import, ouvrez le livre et lancez la lecture. La conversion est automatique, chapitre par chapitre, avec les voix du navigateur (gratuit, français et anglais). Vous pouvez choisir la voix, régler la vitesse, utiliser le minuteur de sommeil et reprendre où vous en étiez."
  },
  {
    match: ['recherche', 'référence', 'reference', 'wikisource', 'domaine public', 'trouver un livre'],
    label: 'Recherche en ligne',
    reply:
      "Onglet « Recherche en ligne » : tapez un titre ou un auteur (ex. Maupassant, Hugo). Les résultats viennent de Wikisource (domaine public), avec une estimation de durée d'écoute. Un clic sur « Importer » crée le livre prêt à écouter, sans limite de taille."
  },
  {
    match: ['gratuit', 'prix', 'payant', 'abonnement', 'coût', 'cout'],
    label: 'Tarifs',
    reply:
      "Toutes les fonctions actuelles sont gratuites et illimitées : import, conversion audio, lecteur, hors ligne. Des options premium (voix ultra-réalistes type ElevenLabs) pourront être ajoutées plus tard avec des clés API, mais rien n'est requis pour utiliser l'app."
  },
  {
    match: ['connexion', 'compte', 'mot de passe', 'inscription', 'login'],
    label: 'Compte & connexion',
    reply:
      "Créez un compte avec email + mot de passe (page « Créer un compte »). Votre session reste active 7 jours sur l'app. Si la connexion échoue, vérifiez le mot de passe exact ; les données de votre bibliothèque sont sauvegardées automatiquement."
  },
  {
    match: ['données', 'donnees', 'privé', 'prive', 'confidentialité', 'confidentialite', 'sécurité', 'securite', 'rgpd'],
    label: 'Vos données',
    reply:
      "Vos livres sont privés par défaut et sauvegardés de façon sécurisée. Rien n'est partagé sans votre action (visibility « public »). Aucune revente de données. Détails dans la page « Politique de confidentialité » en bas de la page d'accueil."
  },
  {
    match: ['hors ligne', 'offline', 'pwa', 'installer', 'application', 'téléphone', 'telephone'],
    label: 'Installer l\'app',
    reply:
      "SmartAudioBook est une PWA : sur téléphone (Safari/Chrome), menu → « Ajouter à l'écran d'accueil ». Vous pourrez ensuite l'ouvrir comme une vraie app, et vos lectures déjà générées restent accessibles hors ligne."
  },
  {
    match: ['pub', 'publicité', 'publicite', 'ads'],
    label: 'Publicités',
    reply:
      "Les publicités éventuelles sont discrètes et placées hors du lecteur : elles ne gênent jamais l'écoute. Aucune pub n'est affichée pendant une lecture en cours."
  }
];

const FALLBACK =
  "Je peux vous aider sur : l'import de fichiers, la conversion en audio, la recherche en ligne de livres du domaine public, les comptes, vos données, l'installation sur téléphone et les publicités. Tapez un mot-clé ou choisissez une question ci-dessous.";

export default function Assistant() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<{ role: 'bot' | 'user'; text: string }[]>([
    {
      role: 'bot',
      text: 'Bonjour 👋 Je suis votre assistant SmartAudioBook. Posez votre question ou choisissez un sujet ci-dessous.'
    }
  ]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, open]);

  function replyFor(question: string): string {
    const q = question.toLowerCase();
    let best: Answer | null = null;
    let bestScore = 0;
    for (const a of ANSWERS) {
      const score = a.match.filter((m) => q.includes(m)).length;
      if (score > bestScore) {
        bestScore = score;
        best = a;
      }
    }
    return best ? best.reply : FALLBACK;
  }

  function ask(question: string) {
    const q = question.trim();
    if (!q) return;
    setMessages((m) => [...m, { role: 'user', text: q }]);
    setInput('');
    window.setTimeout(() => {
      setMessages((m) => [...m, { role: 'bot', text: replyFor(q) }]);
    }, 350);
  }

  return (
    <>
      <button
        onClick={() => setOpen((o) => !o)}
        className="lift fixed bottom-24 right-4 z-40 flex h-12 items-center gap-2 rounded-full bg-accent px-4 text-sm font-medium text-accent-ink shadow-lift md:bottom-6 md:right-6"
        aria-label={open ? 'Fermer l’assistance' : 'Ouvrir l’assistance'}
        aria-expanded={open}
      >
        {open ? (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        ) : (
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M21 12a8 8 0 0 1-8 8H5l-2 2V12a8 8 0 0 1 8-8h2a8 8 0 0 1 8 8Z" />
            <path d="M9 11h6M9 14h3" />
          </svg>
        )}
        <span className="hidden sm:inline">Besoin d’aide ?</span>
      </button>

      {open && (
        <div className="animate-fade-in fixed bottom-36 right-4 z-40 flex max-h-[26rem] w-[min(22rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-lift md:bottom-20 md:right-6">
          <div className="border-b border-line px-4 py-3">
            <p className="text-sm font-semibold">Assistance SmartAudioBook</p>
            <p className="text-xs text-muted">Réponses immédiates · 24h/24</p>
          </div>
          <div ref={scrollRef} className="flex-1 space-y-2.5 overflow-y-auto px-4 py-3">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`max-w-[85%] rounded-xl px-3 py-2 text-xs leading-relaxed ${
                  m.role === 'bot'
                    ? 'bg-raised text-ink'
                    : 'ml-auto bg-accent text-accent-ink'
                }`}
              >
                {m.text}
              </div>
            ))}
            <div className="flex flex-wrap gap-1.5 pt-1">
              {ANSWERS.slice(0, 4).map((a) => (
                <button
                  key={a.label}
                  onClick={() => ask(a.label)}
                  className="rounded-full border border-line px-2.5 py-1 text-[11px] text-muted transition-colors hover:border-accent/50 hover:text-ink"
                >
                  {a.label}
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-2 border-t border-line p-3">
            <input
              className="field h-9 text-xs"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && ask(input)}
              placeholder="Tapez votre question…"
              aria-label="Votre question"
            />
            <button onClick={() => ask(input)} className="btn-primary h-9 shrink-0 px-3 text-xs" aria-label="Envoyer">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7Z" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </>
  );
}
