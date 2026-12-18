import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api/apiClient';
import RevealCard from '../components/RevealCard';
import WishlistPanel from '../components/WishlistPanel';
import RestrictionManager from '../components/RestrictionManager';

export default function EventDashboardPage() {
  const { eventId } = useParams();

  const [dashboard, setDashboard] = useState(null);
  const [restrictions, setRestrictions] = useState([]);
  const [wishlistItems, setWishlistItems] = useState([]);
  const [matchData, setMatchData] = useState(null);
  const [matchError, setMatchError] = useState('');
  const [matchLoading, setMatchLoading] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMsg, setActionMsg] = useState('');
  const [copied, setCopied] = useState(false);
  const [runningDraw, setRunningDraw] = useState(false);

  // Confirmation modal state for organizer-forced redraw after dropout
  const [pendingRedrawUserId, setPendingRedrawUserId] = useState(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getEvent(eventId);
      setDashboard(data);

      const tasks = [];
      if (data.isOrganizer) {
        tasks.push(
          api.listRestrictions(eventId).then((r) => setRestrictions(r.restrictions || []))
        );
      }
      if (data.myParticipation) {
        tasks.push(
          api.getMyWishlist(eventId).then((w) => setWishlistItems(w.items || []))
        );
      }
      if (data.myParticipation?.status === 'ACTIVE' && data.event.status !== 'OPEN') {
        setMatchLoading(true);
        setMatchError('');
        tasks.push(
          api
            .getMyMatch(eventId)
            .then((m) => setMatchData(m))
            .catch((err) => setMatchError(err.message || 'Could not load your match.'))
            .finally(() => setMatchLoading(false))
        );
      } else {
        setMatchData(null);
      }

      await Promise.all(tasks);
    } catch (err) {
      setError(err.message || 'Failed to load event.');
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function handleCopyInvite() {
    if (!dashboard?.event?.inviteCode) return;
    const url = `${window.location.origin}/join/${dashboard.event.inviteCode}`;
    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleRunDraw() {
    setError('');
    setActionMsg('');
    setRunningDraw(true);
    try {
      const res = await api.runDraw(eventId);
      setActionMsg(`Draw completed for ${res.participantCount} participants!`);
      await loadAll();
    } catch (err) {
      setError(err.message || 'Draw failed.');
    } finally {
      setRunningDraw(false);
    }
  }

  async function handleLeaveEvent() {
    setError('');
    setActionMsg('');
    try {
      const res = await api.leaveEvent(eventId, false);
      setActionMsg(`You left the event (${res.action}).`);
      await loadAll();
    } catch (err) {
      setError(err.message || 'Could not leave event.');
    }
  }

  async function handleRemoveParticipant(userId, confirmRedraw = false) {
    setError('');
    setActionMsg('');
    try {
      const res = await api.removeParticipant(eventId, userId, confirmRedraw);
      setPendingRedrawUserId(null);
      setActionMsg(`Participant removed (${res.strategy}).`);
      await loadAll();
    } catch (err) {
      if (err.code === 'REDRAW_REQUIRED') {
        setPendingRedrawUserId(userId);
      } else {
        setError(err.message || 'Failed to remove participant.');
      }
    }
  }

  if (loading) {
    return <div className="text-center py-12 text-stone-500">Loading event dashboard...</div>;
  }

  if (error && !dashboard) {
    return (
      <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-800">
        {error}
      </div>
    );
  }

  const { event, isOrganizer, myParticipation, participants } = dashboard;
  const activeCount = participants.filter((p) => p.status === 'ACTIVE').length;
  const inviteLink = `${window.location.origin}/join/${event.inviteCode}`;

  return (
    <div className="space-y-6">
      {/* Event Header */}
      <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-bold text-stone-900">{event.name}</h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-stone-100 text-stone-800">
                {event.status}
              </span>
            </div>
            <p className="text-sm text-stone-600 mt-1">
              Budget: {event.currency} {event.budget} · Active participants: {activeCount}
              {event.exchangeDate ? ` · Exchange: ${new Date(event.exchangeDate).toLocaleDateString()}` : ''}
            </p>
          </div>

          {isOrganizer && event.status === 'OPEN' && (
            <button
              type="button"
              onClick={handleRunDraw}
              disabled={runningDraw || activeCount < 3}
              className="px-5 py-2.5 rounded-lg bg-red-700 text-white text-sm font-semibold hover:bg-red-800 disabled:opacity-50 cursor-pointer"
            >
              {runningDraw ? 'Running Draw...' : 'Run Secret Santa Draw'}
            </button>
          )}
        </div>

        {event.status === 'OPEN' && (
          <div className="flex flex-wrap items-center gap-2 bg-stone-50 border border-stone-200 rounded-lg p-3">
            <span className="text-xs font-semibold text-stone-700">Invite link:</span>
            <code className="text-xs text-stone-700 break-all flex-1">{inviteLink}</code>
            <button
              type="button"
              onClick={handleCopyInvite}
              className="px-3 py-1 rounded-md bg-stone-900 text-white text-xs font-medium hover:bg-stone-800 cursor-pointer"
            >
              {copied ? 'Copied!' : 'Copy Link'}
            </button>
          </div>
        )}

        {event.lastRematchedAt && event.status === 'DRAWN' && (
          <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-sm text-amber-900">
            Assignments were adjusted after a participant withdrawal on{' '}
            {new Date(event.lastRematchedAt).toLocaleString()}. Check your Secret Santa card below for your current match.
          </div>
        )}

        {error && (
          <div role="alert" className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-800">
            {error}
          </div>
        )}
        {actionMsg && (
          <div role="status" className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-sm text-emerald-800">
            {actionMsg}
          </div>
        )}
      </section>

      {/* Redraw Confirmation Prompt */}
      {pendingRedrawUserId && (
        <div role="alertdialog" aria-modal="true" className="rounded-xl border-2 border-amber-400 bg-amber-50 p-5 space-y-3">
          <h2 className="font-bold text-amber-950">Full Redraw Confirmation Required</h2>
          <p className="text-sm text-amber-900">
            Removing this participant cannot be repaired locally without violating exclusion rules.
            Confirming will re-draw assignments for all remaining active participants.
          </p>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => handleRemoveParticipant(pendingRedrawUserId, true)}
              className="px-4 py-2 rounded-lg bg-red-700 text-white text-sm font-semibold hover:bg-red-800 cursor-pointer"
            >
              Confirm Full Redraw
            </button>
            <button
              type="button"
              onClick={() => setPendingRedrawUserId(null)}
              className="px-4 py-2 rounded-lg bg-white border border-stone-300 text-stone-700 text-sm font-medium cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Secret Santa Match Reveal */}
      {myParticipation?.status === 'ACTIVE' && event.status !== 'OPEN' && (
        <RevealCard
          matchData={matchData}
          loading={matchLoading}
          error={matchError}
          onRetry={loadAll}
        />
      )}

      {/* Private Wishlist */}
      {myParticipation && (
        <WishlistPanel
          initialItems={wishlistItems}
          disabled={event.status === 'COMPLETED' || myParticipation.status !== 'ACTIVE'}
          onSave={async (items) => {
            const res = await api.updateMyWishlist(eventId, items);
            setWishlistItems(res.items || []);
            await loadAll();
          }}
        />
      )}

      {/* Participants List */}
      <section aria-labelledby="participants-heading" className="rounded-xl border border-stone-200 bg-white p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 id="participants-heading" className="text-lg font-bold text-stone-900">
            Participants ({activeCount} active)
          </h2>
          {myParticipation?.status === 'ACTIVE' && event.status !== 'COMPLETED' && (
            <button
              type="button"
              onClick={handleLeaveEvent}
              className="text-xs font-semibold text-red-700 hover:underline cursor-pointer"
            >
              Leave Event
            </button>
          )}
        </div>

        <ul className="divide-y divide-stone-200 rounded-lg border border-stone-200">
          {participants.map((p) => (
            <li key={p.userId} className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm">
              <div className="flex items-center gap-2.5">
                <span className="font-medium text-stone-900">{p.displayName}</span>
                {p.city && <span className="text-xs text-stone-500">({p.city})</span>}
                {p.status === 'DROPPED' && (
                  <span className="px-2 py-0.5 rounded bg-stone-200 text-stone-700 text-xs">
                    Withdrawn
                  </span>
                )}
                {p.status === 'ACTIVE' && p.hasWishlist && (
                  <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 text-xs">
                    Wishlist ready
                  </span>
                )}
              </div>

              {isOrganizer && p.status === 'ACTIVE' && event.status !== 'COMPLETED' && (
                <button
                  type="button"
                  onClick={() => handleRemoveParticipant(p.userId, false)}
                  className="text-xs font-medium text-red-700 hover:underline cursor-pointer"
                >
                  Remove
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>

      {/* Organizer Exclusions */}
      {isOrganizer && (
        <RestrictionManager
          participants={participants}
          restrictions={restrictions}
          locked={event.status !== 'OPEN'}
          onAdd={async (rule) => {
            await api.createRestriction(eventId, rule);
            const r = await api.listRestrictions(eventId);
            setRestrictions(r.restrictions || []);
          }}
          onDelete={async (restrictionId) => {
            await api.deleteRestriction(eventId, restrictionId);
            setRestrictions((prev) => prev.filter((r) => r.restrictionId !== restrictionId));
          }}
        />
      )}
    </div>
  );
}
