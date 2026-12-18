import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

export default function LandingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [inviteInput, setInviteInput] = useState('');

  function handleJoinSubmit(e) {
    e.preventDefault();
    const raw = inviteInput.trim();
    if (!raw) return;

    // Accept either a raw invite code or a full invite URL containing /join/<code>
    const match = raw.match(/\/join\/([^/?#]+)/i);
    const code = match ? match[1] : raw;
    navigate(`/join/${encodeURIComponent(code)}`);
  }

  return (
    <div className="min-h-[75vh] flex flex-col justify-end space-y-6 py-4">
      <div className="rounded-3xl bg-black/45 backdrop-blur-sm border border-white/20 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6 shadow-xl">
        <div className="space-y-2 max-w-xl text-white">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight drop-shadow">
            Secret Santa, Sorted
          </h1>
          <p className="text-sm sm:text-base text-stone-100">
            Organize private gift exchanges across cities with exclusion rules, private wishlists,
            tap-to-reveal matches, and safe late-dropout rematching.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            to={user ? '/events' : '/login'}
            className="px-6 py-3 rounded-full bg-white text-red-700 font-bold text-sm shadow-md hover:bg-red-50 transition"
          >
            {user ? 'Go to My Events' : 'Create Secret Santa'}
          </Link>
          {!user && (
            <Link
              to="/login"
              className="px-6 py-3 rounded-full bg-black/40 border border-white/60 text-white font-semibold text-sm hover:bg-black/60 transition"
            >
              Log in
            </Link>
          )}
        </div>
      </div>

      <section
        aria-labelledby="join-code-heading"
        className="rounded-2xl bg-white/95 backdrop-blur-md border border-white/60 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md"
      >
        <div>
          <h2 id="join-code-heading" className="text-base font-bold text-stone-900">
            Have an invitation link or code?
          </h2>
          <p className="text-xs sm:text-sm text-stone-600">
            Paste your invite code or URL to join an existing Secret Santa event.
          </p>
        </div>

        <form onSubmit={handleJoinSubmit} className="flex gap-2 w-full sm:w-auto">
          <label htmlFor="landing-invite-code" className="sr-only">
            Invitation link or code
          </label>
          <input
            id="landing-invite-code"
            type="text"
            value={inviteInput}
            onChange={(e) => setInviteInput(e.target.value)}
            placeholder="Paste invite link or code"
            className="flex-1 sm:w-64 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-600"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 cursor-pointer"
          >
            Join
          </button>
        </form>
      </section>
    </div>
  );
}
