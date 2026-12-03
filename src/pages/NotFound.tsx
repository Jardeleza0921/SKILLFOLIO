import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { Button } from '../components/ui';
import { useAuth } from '../contexts/AuthContext';

export default function NotFoundPage() {
  const { user } = useAuth();
  return (
    <div className="flex min-h-screen items-center justify-center bg-navy-50 px-4">
      <div className="max-w-md text-center">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-navy-900 text-teal-300">
          <Compass className="h-7 w-7" aria-hidden />
        </span>
        <h1 className="mt-6 font-display text-3xl font-semibold text-navy-900">This page is not in your folio</h1>
        <p className="mt-2 text-sm text-navy-500">
          The link may be outdated or the page may have moved. Head back to a known part of SkillFolio.
        </p>
        <div className="mt-6 flex justify-center gap-2">
          <Link to={user ? (user.role === 'admin' ? '/admin' : '/app') : '/'}>
            <Button>Return to {user ? 'my portal' : 'overview'}</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
