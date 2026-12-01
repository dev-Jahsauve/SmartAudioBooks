import { redirect } from 'next/navigation';
import Link from 'next/link';
import AuthForm from '../login/AuthForm';
import { getSessionUser } from '@/lib/api-auth';
import { Logo } from '@/components/Logo';
import ThemeToggle from '@/components/ThemeToggle';

export const dynamic = 'force-dynamic';

export default async function RegisterPage() {
  const user = await getSessionUser();
  if (user) redirect('/library');

  return (
    <div className="relative flex min-h-screen items-center justify-center px-5 py-12">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <Link href="/">
            <Logo />
          </Link>
        </div>
        <div className="card p-6 sm:p-8">
          <h1 className="text-xl font-bold tracking-tight">Créer votre compte</h1>
          <p className="mt-1 text-sm text-muted">
            Le premier compte créé accède à l'ensemble de la plateforme.
          </p>
          <div className="mt-6">
            <AuthForm mode="register" />
          </div>
        </div>
        <p className="mt-6 text-center text-sm text-muted">
          Déjà inscrit ?{' '}
          <Link href="/login" className="font-medium text-accent hover:underline">
            Se connecter
          </Link>
        </p>
        <p className="mt-3 text-center text-xs text-muted">
          En créant un compte, vous acceptez notre{' '}
          <Link href="/privacy" className="text-accent hover:underline">
            politique de confidentialité
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
