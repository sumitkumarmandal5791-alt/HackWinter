import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/apiClient';

export default function JoinPage() {
  const { inviteCode } = useParams();
  const navigate = useNavigate();

  const [inviteInfo, setInviteInfo] = useState(null);
  const [displayName, setDisplayName] = useState('');
  const [city, setCity] = useState('');
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadInvite() {
      setLoading(true);
      setError('');
      try {
        const res = await api.getInvite(inviteCode);
        if (active) setInviteInfo(res);
      } catch (err) {
        if (active) setError(err.message || 'Could not load invitation.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadInvite();
    return () => {
      active = false;
    };
  }, [inviteCode]);

  async function handleJoin(e) {
    e.preventDefault();
    setError('');
    setJoining(true);
    try {
      await api.joinInvite(inviteCode, {
        ...(displayName.trim() ? { displayName: displayName.trim() } : {}),
        ...(city.trim() ? { city: city.trim() } : {}),
      });
      navigate(`/events/${inviteInfo.event.eventId}`, { replace: true });
    } catch (err) {
      setError(err.message || 'Failed to join event.');
    } finally {
      setJoining(false);
    }
  }

  if (loading) {
    return <div className="text-center py-12 text-stone-500">Loading invitation...</div>;
  }

  if (error && !inviteInfo) {
    return (
      <div className="max-w-md mx-auto mt-8 rounded-xl border border-red-200 bg-red-50 p-6 text-center space-y-3">
        <p className="font-semibold text-red-800">{error}</p>
        <Link to="/events" className="inline-block text-sm font-medium text-red-700 hover:underline">
          Back to My Events
        </Link>
      </div>
    );
  }

  const { event, alreadyJoined } = inviteInfo;

  return (
    <div className="max-w-lg mx-auto mt-6 rounded-2xl border border-stone-200 bg-white p-6 sm:p-8 shadow-sm space-y-5">
      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
          Secret Santa Invitation
        </p>
        <h1 className="text-2xl font-bold text-stone-900">{event.name}</h1>
        <p className="text-sm text-stone-600">
          Budget: {event.currency} {event.budget} · Status: {event.status}
        </p>
        {event.registrationDeadline && (
          <p className="text-xs text-stone-500">
            Join before: {new Date(event.registrationDeadline).toLocaleString()}
          </p>
        )}
      </div>

      {error && (
        <div role="alert" className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {alreadyJoined ? (
        <div className="space-y-3">
          <p className="text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg p-3">
            You have already joined this event.
          </p>
          <Link
            to={`/events/${event.eventId}`}
            className="block w-full text-center py-2.5 rounded-lg bg-red-700 text-white font-semibold text-sm hover:bg-red-800"
          >
            Open Event Dashboard
          </Link>
        </div>
      ) : event.status !== 'OPEN' ? (
        <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">
          Registration is closed because this event is already {event.status}.
        </p>
      ) : (
        <form onSubmit={handleJoin} className="space-y-4">
          <div>
            <label htmlFor="join-name" className="block text-xs font-semibold text-stone-700 mb-1">
              Display Name (optional)
            </label>
            <input
              id="join-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="How other participants see your name"
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="join-city" className="block text-xs font-semibold text-stone-700 mb-1">
              City (helpful for cross-city gift shipping)
            </label>
            <input
              id="join-city"
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g. Pune, Bengaluru, Mumbai"
              className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={joining}
            className="w-full py-2.5 rounded-lg bg-emerald-700 text-white font-semibold text-sm hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
          >
            {joining ? 'Joining...' : 'Join Secret Santa Event'}
          </button>
        </form>
      )}
    </div>
  );
}
