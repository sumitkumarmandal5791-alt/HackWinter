import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import heroImage from '../assets/secret-santa-hero.jpg';

export default function Layout({ children }) {
  const { user, logout, isConfigured } = useAuth();

  return (
    <div
      data-testid="app-page-background"
      style={{ backgroundImage: `url(${heroImage})` }}
      className="min-h-screen flex flex-col bg-cover bg-center bg-fixed text-stone-900 relative"
    >
      <div aria-hidden="true" className="fixed inset-0 bg-black/25 pointer-events-none" />

      <header className="relative z-10 bg-red-800/85 backdrop-blur-md text-white shadow-sm border-b border-white/15">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2 font-bold text-lg tracking-tight">
            <span aria-hidden="true" className="text-2xl">
              🎁
            </span>
            <span>Secret Santa, Sorted</span>
          </Link>

          {user ? (
            <nav aria-label="Primary" className="flex items-center gap-3 text-sm font-medium">
              <NavLink
                to="/events"
                className={({ isActive }) =>
                  `px-3 py-1.5 rounded-md transition ${
                    isActive ? 'bg-red-950/70 text-white' : 'text-red-50 hover:bg-red-900/60'
                  }`
                }
              >
                My Events
              </NavLink>
              <NavLink
                to="/profile"
                className={({ isActive }) =>
                  `px-3 py-1.5 rounded-md transition ${
                    isActive ? 'bg-red-950/70 text-white' : 'text-red-50 hover:bg-red-900/60'
                  }`
                }
              >
                Profile
              </NavLink>
              <button
                type="button"
                onClick={logout}
                className="px-3 py-1.5 rounded-md bg-white/15 hover:bg-white/25 transition cursor-pointer"
              >
                Sign Out
              </button>
            </nav>
          ) : (
            <nav aria-label="Guest" className="flex items-center gap-2 text-sm font-medium">
              <Link
                to="/login"
                className="px-3.5 py-1.5 rounded-full border border-white/50 text-white hover:bg-white/10 transition"
              >
                Log in
              </Link>
              <Link
                to="/login"
                className="px-3.5 py-1.5 rounded-full bg-white text-red-700 font-semibold hover:bg-red-50 transition"
              >
                Join
              </Link>
            </nav>
          )}
        </div>
      </header>

      {!isConfigured && (
        <div
          role="alert"
          className="relative z-10 bg-amber-50/95 backdrop-blur-sm border-b border-amber-300 text-amber-900 px-4 py-2.5 text-sm"
        >
          <div className="max-w-5xl mx-auto">
            <strong>Configuration incomplete:</strong> Set{' '}
            <code className="font-mono bg-amber-100 px-1 rounded">VITE_AWS_REGION</code>,{' '}
            <code className="font-mono bg-amber-100 px-1 rounded">VITE_COGNITO_USER_POOL_ID</code>,{' '}
            <code className="font-mono bg-amber-100 px-1 rounded">VITE_COGNITO_CLIENT_ID</code>, and{' '}
            <code className="font-mono bg-amber-100 px-1 rounded">VITE_API_URL</code> in{' '}
            <code className="font-mono">client/.env</code> after deploying the SAM backend.
          </div>
        </div>
      )}

      <main className="relative z-10 flex-1 max-w-5xl w-full mx-auto px-4 py-6">{children}</main>

      <footer className="relative z-10 border-t border-white/15 bg-black/45 backdrop-blur-md text-center text-xs text-white/85 py-4">
        Privacy-preserving Secret Santa · Assignments are isolated per participant
      </footer>
    </div>
  );
}
