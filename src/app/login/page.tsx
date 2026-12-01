import { redirect } from 'next/navigation';
import Link from 'next/link';
import AuthForm from './AuthForm';
import { getSessionUser } from '@/lib/api-auth';
import { Logo } from '@/components/Logo';
import ThemeToggle from '@/components/ThemeToggle';

export const dynamic = 'force-dynamic';

export default async function LoginPage() {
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
          <h1 className="text-xl font-bold tracking-tight">Content de vous revoir</h1>
          <p className="mt-1 text-sm text-muted">Connectez-vous pour retrouver votre bibliothèque.</p>
          <div className="mt-6">
            <AuthForm mode="login" />
          </div>
        </div>
        <p className="mt-6 text-center text-sm text-muted">
          Pas encore de compte ?{' '}
          <Link href="/register" className="font-medium text-accent hover:underline">
            Créer un compte
          </Link>
        </p>
        <p className="mt-3 text-center text-xs text-muted">
          <Link href="/privacy" className="hover:text-ink hover:underline">
            Politique de confidentialité
          </Link>
        </p>
      </div>
    </div>
  );
}
