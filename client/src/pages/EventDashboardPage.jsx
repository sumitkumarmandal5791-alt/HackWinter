import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Check,
  Copy,
  LogOut,
  Shuffle,
  Users,
  Wallet,
} from 'lucide-react';
import { api } from '../api/apiClient';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Modal,
} from '../components/common';
import RevealCard from '../components/RevealCard';
import WishlistPanel from '../components/WishlistPanel';
import RestrictionManager from '../components/RestrictionManager';
import { formatCurrency, formatDateTime, statusBadgeTone } from '../utils/formatters';
import styles from './EventDashboardPage.module.css';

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

  const [pendingRedrawUserId, setPendingRedrawUserId] = useState(null);
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [completing, setCompleting] = useState(false);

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
      setActionMsg(`Draw generated cleanly for ${res.participantCount} participants.`);
      await loadAll();
    } catch (err) {
      setError(err.message || 'Draw failed.');
    } finally {
      setRunningDraw(false);
    }
  }

  async function handleCompleteEvent() {
    setError('');
    setActionMsg('');
    setCompleting(true);
    try {
      await api.completeEvent(eventId);
      setActionMsg('Exchange marked as completed.');
      await loadAll();
    } catch (err) {
      setError(err.message || 'Could not mark event completed.');
    } finally {
      setCompleting(false);
    }
  }

  async function handleLeaveEvent() {
    setError('');
    setActionMsg('');
    setLeaving(true);
    try {
      const res = await api.leaveEvent(eventId, false);
      setLeaveConfirmOpen(false);
      setActionMsg(`You left this event (${res.strategy}).`);
      await loadAll();
    } catch (err) {
      setLeaveConfirmOpen(false);
      setError(err.message || 'Could not leave event.');
    } finally {
      setLeaving(false);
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
    return <div className={styles.loading}>Loading event dashboard...</div>;
  }

  if (error && !dashboard) {
    return <Alert tone="error">{error}</Alert>;
  }

  const { event, isOrganizer, myParticipation, participants } = dashboard;
  const activeCount = participants.filter((p) => p.status === 'ACTIVE').length;
  const inviteLink = `${window.location.origin}/join/${event.inviteCode}`;

  return (
    <div className={styles.page}>
      <div>
        <Link to="/events" className={styles.backLink}>
          <ArrowLeft size={16} aria-hidden="true" />
          Back to My Events
        </Link>
      </div>

      {/* Event Summary Card */}
      <Card as="section">
        <div className={styles.headerRow}>
          <div>
            <div className={styles.titleRow}>
              <h1 className={styles.title}>{event.name}</h1>
              <Badge tone={statusBadgeTone(event.status)}>{event.status}</Badge>
              {isOrganizer && <Badge tone="forest">Organizer</Badge>}
            </div>
            {event.description && <p className={styles.description}>{event.description}</p>}

            <div className={styles.metaStrip}>
              <span className={styles.metaItem}>
                <Wallet size={15} aria-hidden="true" />
                Budget:{' '}
                <span className={styles.mono}>
                  {formatCurrency(event.budget, event.currency)}
                </span>
              </span>
              <span className={styles.metaItem}>
                <Users size={15} aria-hidden="true" />
                {activeCount} active participant{activeCount === 1 ? '' : 's'}
              </span>
              {event.registrationDeadline && (
                <span className={styles.metaItem}>
                  <Calendar size={15} aria-hidden="true" />
                  Closes {formatDateTime(event.registrationDeadline)}
                </span>
              )}
              {event.exchangeDate && (
                <span className={styles.metaItem}>
                  <Calendar size={15} aria-hidden="true" />
                  Exchange {formatDateTime(event.exchangeDate)}
                </span>
              )}
            </div>
          </div>

          {isOrganizer && event.status === 'OPEN' && (
            <Button
              variant="festive"
              loading={runningDraw}
              disabled={activeCount < 3}
              onClick={handleRunDraw}
            >
              <Shuffle size={16} aria-hidden="true" />
              Run Secret Santa Draw
            </Button>
          )}
          {isOrganizer && event.status === 'DRAWN' && (
            <Button
              variant="secondary"
              loading={completing}
              onClick={handleCompleteEvent}
            >
              <Check size={16} aria-hidden="true" />
              Mark Completed
            </Button>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '1rem' }}>
          {event.lastRematchedAt && event.status === 'DRAWN' && (
            <Alert tone="info">
              Assignments were adjusted after a participant withdrawal on{' '}
              {formatDateTime(event.lastRematchedAt)}. Open your match card below to confirm your
              current recipient.
            </Alert>
          )}
          {error && <Alert tone="error">{error}</Alert>}
          {actionMsg && <Alert tone="success">{actionMsg}</Alert>}
        </div>
      </Card>

      {/* Secret Santa Reveal (prominent when DRAWN/COMPLETED) */}
      {myParticipation?.status === 'ACTIVE' && event.status !== 'OPEN' && (
        <RevealCard
          matchData={matchData}
          loading={matchLoading}
          error={matchError}
          onRetry={loadAll}
        />
      )}

      {/* Two-Column Workspace */}
      <div className={styles.layoutGrid}>
        <div className={styles.mainCol}>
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

        <div className={styles.sideCol}>
          {event.status === 'OPEN' && (
            <Card as="section">
              <CardHeader>
                <div>
                  <CardTitle>Invite Participants</CardTitle>
                  <CardDescription>
                    Share this code or link so friends can join before the draw.
                  </CardDescription>
                </div>
              </CardHeader>

              <div className={styles.inviteBox}>
                <div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                    Invitation Code
                  </div>
                  <div className={styles.inviteCode}>{event.inviteCode}</div>
                </div>
                <div className={styles.inviteUrl}>{inviteLink}</div>
                <div>
                  <Button variant="secondary" size="sm" onClick={handleCopyInvite}>
                    {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                    {copied ? 'Link Copied' : 'Copy Invite Link'}
                  </Button>
                </div>
              </div>

              {isOrganizer && activeCount < 3 && (
                <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: '0.75rem' }}>
                  At least 3 active participants are needed to run the draw ({3 - activeCount} more
                  to go).
                </p>
              )}
            </Card>
          )}

          <Card as="section" aria-labelledby="participants-heading">
            <CardHeader>
              <div>
                <CardTitle id="participants-heading">
                  Participants ({activeCount} active)
                </CardTitle>
                <CardDescription>
                  Individual wishlist items and assignments remain private.
                </CardDescription>
              </div>
              {myParticipation?.status === 'ACTIVE' && event.status !== 'COMPLETED' && (
                <Button variant="ghost" size="sm" onClick={() => setLeaveConfirmOpen(true)}>
                  <LogOut size={14} aria-hidden="true" />
                  Leave
                </Button>
              )}
            </CardHeader>

            {participants.length === 0 ? (
              <EmptyState
                icon={Users}
                title="No participants yet"
                description="Share the invite link above so people can join."
              />
            ) : (
              <ul className={styles.roster}>
                {participants.map((p) => (
                  <li key={p.userId} className={styles.rosterRow}>
                    <div className={styles.memberInfo}>
                      <span className={styles.memberName}>{p.displayName}</span>
                      {p.city && <span className={styles.memberCity}>({p.city})</span>}
                      {p.status === 'DROPPED' && <Badge tone="red">Withdrawn</Badge>}
                      {p.status === 'ACTIVE' && p.hasWishlist && (
                        <Badge tone="forest">Wishlist ready</Badge>
                      )}
                    </div>

                    {isOrganizer && p.status === 'ACTIVE' && event.status !== 'COMPLETED' && (
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => handleRemoveParticipant(p.userId, false)}
                      >
                        Remove
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      {/* Organizer Full Redraw Confirmation Modal */}
      <Modal
        open={Boolean(pendingRedrawUserId)}
        title="Full Redraw Confirmation Required"
        onClose={() => setPendingRedrawUserId(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setPendingRedrawUserId(null)}>
              Cancel
            </Button>
            <Button
              variant="festive"
              onClick={() => handleRemoveParticipant(pendingRedrawUserId, true)}
            >
              Confirm Full Redraw
            </Button>
          </>
        }
      >
        <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
          Removing this participant cannot be repaired locally without violating an exclusion rule.
          Confirming will generate new Secret Santa assignments for all remaining active
          participants.
        </p>
      </Modal>

      {/* Self-Withdrawal Confirmation Modal */}
      <Modal
        open={leaveConfirmOpen}
        title="Leave Secret Santa Event?"
        onClose={() => setLeaveConfirmOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setLeaveConfirmOpen(false)}>
              Stay in Event
            </Button>
            <Button variant="danger" loading={leaving} onClick={handleLeaveEvent}>
              Confirm Leave
            </Button>
          </>
        }
      >
        <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary)' }}>
          {event.status === 'DRAWN'
            ? 'Because the draw has already run, leaving will trigger controlled rematching so your Secret Santa recipient still receives a gift.'
            : 'You will be marked as withdrawn from this event before the draw.'}
        </p>
      </Modal>
    </div>
  );
}
