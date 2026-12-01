import Link from 'next/link';
import LandingNav from '@/components/LandingNav';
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
    title: 'Suivi & gestion',
    body: 'Statistiques, comptes et activité récente — tout est centralisé, clair et sécurisé.'
  }
];

const shelfBooks = [
  { label: 'Contes', hue: 152 },
  { label: 'Poésie', hue: 208 },
  { label: 'Roman', hue: 22 },
  { label: 'Théâtre', hue: 268 },
  { label: 'Essai', hue: 95 }
];

function DemoShelf() {
  return (
    <div className="mt-16 flex items-end justify-center gap-3 sm:gap-4" aria-hidden>
      {shelfBooks.map((b, i) => (
        <div
          key={b.label}
          className={`h-36 w-24 sm:h-48 sm:w-32 ${i === 4 ? 'hidden sm:block' : ''}`}
          style={{ transform: `rotate(${(i - 2) * 2}deg)` }}
        >
          <div
            className="animate-float relative flex h-full w-full flex-col justify-end overflow-hidden rounded-lg shadow-lift"
            style={{
              background: `linear-gradient(160deg, hsl(${b.hue} 32% 46%), hsl(${b.hue} 38% 26%))`,
              animationDelay: `${i * 700}ms`
            }}
          >
            <span className="absolute inset-y-0 left-0 w-1 bg-black/20" />
            <span className="absolute right-2.5 top-2.5 h-1.5 w-1.5 rounded-full bg-gold/90" />
            <div className="px-2.5 pb-3">
              <span className="mb-1.5 flex items-end gap-[3px]">
                {[0, 1, 2].map((bar) => (
                  <span
                    key={bar}
                    className="w-[3px] rounded-full bg-white/70"
                    style={{ height: `${6 + bar * 4 + (i % 2) * 3}px` }}
                  />
                ))}
              </span>
              <span className="block truncate text-[11px] font-medium text-white/90 sm:text-xs">{b.label}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function LandingPage() {
  return (
    <div className="min-h-screen">
      <LandingNav />

      <main>
        <section className="mx-auto max-w-6xl px-5 pt-16 pb-14 md:pt-24 md:pb-20">
          <p className="animate-fade-up text-sm font-medium tracking-wide text-accent">
            SmartEbooks · SmartDownload · SmartNotes
          </p>
          <h1 className="animate-fade-up mt-4 max-w-3xl text-4xl font-extrabold leading-tight tracking-tight md:text-6xl">
            Écoute tes livres <span className="text-accent">partout</span>.
          </h1>
          <p className="animate-fade-up mt-6 max-w-2xl text-base text-muted sm:text-lg">
            SmartAudioBook transforme vos documents — PDF, EPUB, DOCX, TXT, pages web — en livres audio
            élégants, chapitrés et synchronisés. Pensé pour le long format et l'écoute au quotidien.
          </p>
          <div className="animate-fade-up mt-9 flex flex-wrap items-center gap-3">
            <Link href="/register" className="btn-primary px-6 py-3 text-base">
              Commencer gratuitement
            </Link>
            <Link href="/login" className="btn-outline px-6 py-3 text-base">
              J'ai déjà un compte
            </Link>
          </div>
          <p className="mt-4 text-xs text-muted">
            Aucune carte bancaire. Votre bibliothèque reste privée.
          </p>
          <DemoShelf />
        </section>

        <section className="border-y border-line/60 bg-surface/60">
          <div className="mx-auto grid max-w-6xl gap-5 px-5 py-14 sm:grid-cols-2 sm:py-16 lg:grid-cols-3">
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

        <section className="mx-auto max-w-6xl px-5 py-16 text-center sm:py-20">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Prêt à écouter votre premier livre ?</h2>
          <p className="mx-auto mt-3 max-w-xl text-muted">
            Importez un document, choisissez une voix, lancez la lecture. C'est tout.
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
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 text-center text-sm text-muted sm:flex-row sm:text-left">
          <p className="font-semibold tracking-tight">
            Smart<span className="-ml-1 text-accent">Audio</span>Book
          </p>
          <div className="flex flex-col items-center gap-2 sm:flex-row sm:gap-4">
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
