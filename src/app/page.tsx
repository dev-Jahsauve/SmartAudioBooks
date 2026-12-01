import Link from 'next/link';
import { Logo } from '@/components/Logo';
import AdSlot from '@/components/AdSlot';

const features = [
  {
    title: 'Import universel',
    body: 'PDF, EPUB, DOCX, TXT, page web ou simple copier-coller : votre texte devient un livre structuré en chapitres.'
  },
  {
    title: 'Lecteur intelligent',
    body: 'Voix naturelles, vitesse ajustable, minuteur de sommeil, retour de 15 s et reprise exacte là où vous vous êtes arrêté.'
  },
  {
    title: 'Progression synchronisée',
    body: 'Chapitre, position et temps restant enregistrés automatiquement, sur tous vos appareils.'
  },
  {
    title: 'Bibliothèque personnelle',
    body: 'Couvertures, catégories, recherche et filtres. Vos documents restent privés et organisés.'
  },
  {
    title: 'Hors ligne',
    body: 'Application installable (PWA) : vos livres vous accompagnent, même sans connexion.'
  },
  {
    title: 'Espace d’administration',
    body: 'Statistiques, comptes et suivi de l’activité — dans un espace simple, clair et sécurisé.'
  }
];

export default function LandingPage() {
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-line/60 bg-canvas/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <Logo />
          <nav className="flex items-center gap-2">
            <Link href="/login" className="btn-ghost">
              Connexion
            </Link>
            <Link href="/register" className="btn-primary">
              Créer un compte
            </Link>
          </nav>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-6xl px-5 pt-20 pb-16 md:pt-28 md:pb-24">
          <p className="animate-fade-up text-sm font-medium tracking-wide text-accent">
            SmartEbooks · SmartDownload · SmartNotes
          </p>
          <h1 className="animate-fade-up mt-4 max-w-3xl text-4xl font-extrabold leading-tight tracking-tight md:text-6xl">
            Écoute tes livres <span className="text-accent">partout</span>.
          </h1>
          <p className="animate-fade-up mt-6 max-w-2xl text-lg text-muted">
            SmartAudioBook transforme vos documents — PDF, EPUB, DOCX, TXT, pages web — en livres audio
            élégants, chapitrés et synchronisés. Une plateforme SaaS complète, pensée pour le long
            format et l’écoute au quotidien.
          </p>
          <div className="animate-fade-up mt-10 flex flex-wrap items-center gap-3">
            <Link href="/register" className="btn-primary px-6 py-3 text-base">
              Commencer gratuitement
            </Link>
            <Link href="/login" className="btn-outline px-6 py-3 text-base">
              J’ai déjà un compte
            </Link>
          </div>
          <p className="mt-4 text-xs text-muted">
            Aucune carte bancaire. Votre bibliothèque reste privée.
          </p>
        </section>

        <section className="border-y border-line/60 bg-surface/60">
          <div className="mx-auto grid max-w-6xl gap-6 px-5 py-16 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f, i) => (
              <div key={f.title} className="card lift p-6 motion-safe:animate-fade-up" style={{ animationDelay: `${i * 50}ms` }}>
                <div className="mb-3 flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-gold" />
                  <h3 className="font-semibold">{f.title}</h3>
                </div>
                <p className="text-sm leading-relaxed text-muted">{f.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-5 py-20 text-center">
          <h2 className="text-3xl font-bold tracking-tight">Prêt à écouter votre premier livre ?</h2>
          <p className="mx-auto mt-3 max-w-xl text-muted">
            Importez un document, choisissez une voix, lancez la lecture. C’est tout.
          </p>
          <Link href="/register" className="btn-primary mt-8 px-8 py-3 text-base">
            Créer mon compte
          </Link>
        </section>

        <div className="pb-8">
          <AdSlot slot="landing-bottom" />
        </div>
      </main>

      <footer className="border-t border-line/60 py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 text-sm text-muted sm:flex-row">
          <Logo compact />
          <div className="flex items-center gap-4">
            <Link href="/privacy" className="hover:text-ink">
              Politique de confidentialité
            </Link>
            <p>© {new Date().getFullYear()} SmartAudioBook — Écosystème SmartEbooks</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

