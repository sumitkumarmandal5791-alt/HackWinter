import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Check,
  Clock,
  Copy,
  LogOut,
  MessageSquareShare,
  Shuffle,
  Trash2,
  Users,
  Wallet,
} from 'lucide-react';
import { api } from '../api/apiClient';
import { useToast } from '../context/ToastContext';
import {
  Alert,
  Avatar,
  Badge,
  Button,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Modal,
  SkeletonCard,
  TicketCard,
} from '../components/common';
import welcomeSantaImg from '../assets/illustrations/welcome-santa.webp';
import vanTreeImg from '../assets/illustrations/van-tree.png';
import doodleGift from '../assets/illustrations/doodle-gift.png';
import RevealCard from '../components/RevealCard';
import WishlistPanel from '../components/WishlistPanel';
import RestrictionManager from '../components/RestrictionManager';
import {
  formatCountdownLabel,
  formatCurrency,
  formatDateTime,
  statusBadgeTone,
} from '../utils/formatters';
import styles from './EventDashboardPage.module.css';

export default function EventDashboardPage() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialWishlistTab = searchParams.get('tab') === 'explore' ? 'explore' : 'wishlist';
  const { showToast } = useToast();

  const [dashboard, setDashboard] = useState(null);
  const [restrictions, setRestrictions] = useState([]);
  const [wishlistItems, setWishlistItems] = useState([]);
  const [matchData, setMatchData] = useState(null);
  const [matchError, setMatchError] = useState('');
  const [matchLoading, setMatchLoading] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedMessage, setCopiedMessage] = useState(false);
  const [runningDraw, setRunningDraw] = useState(false);
  const [drawConfirmOpen, setDrawConfirmOpen] = useState(false);

  const [pendingRedrawUserId, setPendingRedrawUserId] = useState(null);
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [matchRevealed, setMatchRevealed] = useState(false);

  const snapshotRef = useRef(null);
  const inFlightRef = useRef(false);

  function buildSnapshot(data) {
    const activeById = new Map();
    for (const p of data.participants || []) {
      if (p.status === 'ACTIVE') {
        activeById.set(p.userId, {
          displayName: p.displayName,
          hasWishlist: Boolean(p.hasWishlist),
        });
      }
    }
    return {
      status: data.event?.status,
      lastRematchedAt: data.event?.lastRematchedAt || null,
      activeById,
    };
  }

  function announceDiff(prev, nextData) {
    if (!prev) return;
    const next = buildSnapshot(nextData);
    const myId = nextData.myParticipation?.userId;

    for (const [uid, info] of next.activeById.entries()) {
      if (!prev.activeById.has(uid) && uid !== myId) {
        showToast(`${info.displayName} joined the Secret Santa exchange!`, 'info');
      } else if (prev.activeById.has(uid) && uid !== myId) {
        const oldInfo = prev.activeById.get(uid);
        if (!oldInfo.hasWishlist && info.hasWishlist) {
          showToast(`${info.displayName} saved their wishlist.`, 'info');
        }
      }
    }

    for (const [uid, oldInfo] of prev.activeById.entries()) {
      if (!next.activeById.has(uid) && uid !== myId) {
        showToast(`${oldInfo.displayName} left or was removed from the exchange.`, 'info');
      }
    }

    if (prev.status === 'OPEN' && next.status === 'DRAWN') {
      showToast('Secret Santa draw generated! Tap to reveal your match.');
    } else if (prev.status === 'DRAWN' && next.status === 'OPEN') {
      showToast('Draw was reopened because fewer than 3 active participants remain.', 'info');
    } else if (next.lastRematchedAt && next.lastRematchedAt !== prev.lastRematchedAt) {
      showToast('Assignments were updated after a withdrawal — check your reveal card!', 'info');
    } else if (prev.status !== 'COMPLETED' && next.status === 'COMPLETED') {
      showToast('This Secret Santa exchange has been marked complete!');
    }
  }

  const loadAll = useCallback(
    async ({ silent = false, notifyChanges = false } = {}) => {
      if (inFlightRef.current && silent) return;
      inFlightRef.current = true;

      if (!silent) {
        setLoading(true);
        setError('');
      }

      try {
        const data = await api.getEvent(eventId);
        if (notifyChanges && snapshotRef.current) {
          announceDiff(snapshotRef.current, data);
        }
        snapshotRef.current = buildSnapshot(data);
        setDashboard(data);

        const myId = data.myParticipation?.userId;
        if (data.event?.status === 'OPEN') {
          setMatchRevealed(false);
        } else if (myId) {
          try {
            const revealKey = `santa_match_revealed_${eventId}_${myId}_${data.event?.lastRematchedAt || 'initial'}`;
            setMatchRevealed(localStorage.getItem(revealKey) === 'true');
          } catch {
            // ignore storage errors
          }
        }

        const tasks = [];
        if (data.isOrganizer) {
          tasks.push(
            api.listRestrictions(eventId).then((r) => setRestrictions(r.restrictions || []))
          );
        }
        if (data.myParticipation && !silent) {
          tasks.push(
            api.getMyWishlist(eventId).then((w) => setWishlistItems(w.items || []))
          );
        }
        if (data.myParticipation?.status === 'ACTIVE' && data.event.status !== 'OPEN') {
          if (!silent) {
            setMatchLoading(true);
            setMatchError('');
          }
          tasks.push(
            api
              .getMyMatch(eventId)
              .then((m) => {
                setMatchData(m);
                setMatchError('');
              })
              .catch((err) => setMatchError(err.message || 'Could not load your match.'))
              .finally(() => setMatchLoading(false))
          );
        } else {
          setMatchData(null);
        }

        await Promise.all(tasks);
      } catch (err) {
        if (!silent) {
          setError(err.message || 'Failed to load event.');
        }
      } finally {
        inFlightRef.current = false;
        if (!silent) {
          setLoading(false);
        }
      }
    },
    [eventId, showToast]
  );

  useEffect(() => {
    snapshotRef.current = null;
    loadAll({ silent: false, notifyChanges: false });
  }, [loadAll]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        loadAll({ silent: true, notifyChanges: true });
      }
    }, 5000);

    const handleVisibleOrFocus = () => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        loadAll({ silent: true, notifyChanges: true });
      }
    };

    window.addEventListener('focus', handleVisibleOrFocus);
    document.addEventListener('visibilitychange', handleVisibleOrFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', handleVisibleOrFocus);
      document.removeEventListener('visibilitychange', handleVisibleOrFocus);
    };
  }, [loadAll]);

  async function handleCopyInvite() {
    if (!dashboard?.event?.inviteCode) return;
    const url = `${window.location.origin}/join/${dashboard.event.inviteCode}`;
    await navigator.clipboard.writeText(url);
    setCopiedLink(true);
    showToast('Invite link copied to clipboard.');
    setTimeout(() => setCopiedLink(false), 2000);
  }

  async function handleCopyInviteMessage() {
    if (!dashboard?.event?.inviteCode) return;
    const { event } = dashboard;
    const url = `${window.location.origin}/join/${event.inviteCode}`;
    const deadlinePart = event.registrationDeadline
      ? ` Please join before ${formatDateTime(event.registrationDeadline)}.`
      : '';
    const msg = `You're invited to "${event.name}" Secret Santa! Budget: ${formatCurrency(
      event.budget,
      event.currency
    )}.${deadlinePart} Join here: ${url}`;
    await navigator.clipboard.writeText(msg);
    setCopiedMessage(true);
    showToast('Ready-to-send invite message copied.');
    setTimeout(() => setCopiedMessage(false), 2000);
  }

  async function handleRunDraw() {
    setError('');
    setRunningDraw(true);
    try {
      const res = await api.runDraw(eventId);
      setDrawConfirmOpen(false);
      showToast(`Draw generated for ${res.participantCount} participants.`);
      await loadAll({ silent: true, notifyChanges: false });
    } catch (err) {
      setDrawConfirmOpen(false);
      setError(err.message || 'Draw failed.');
    } finally {
      setRunningDraw(false);
    }
  }

  async function handleCompleteEvent() {
    setError('');
    setCompleting(true);
    try {
      await api.completeEvent(eventId);
      showToast('Exchange marked as completed.');
      await loadAll({ silent: true, notifyChanges: false });
    } catch (err) {
      setError(err.message || 'Could not mark event completed.');
    } finally {
      setCompleting(false);
    }
  }

  async function handleDeleteEvent() {
    setError('');
    setDeleting(true);
    try {
      await api.deleteEvent(eventId);
      setDeleteConfirmOpen(false);
      showToast('Event deleted permanently.', 'info');
      navigate('/events', { replace: true });
    } catch (err) {
      setDeleteConfirmOpen(false);
      setError(err.message || 'Could not delete event.');
    } finally {
      setDeleting(false);
    }
  }

  async function handleLeaveEvent() {
    setError('');
    setLeaving(true);
    try {
      const res = await api.leaveEvent(eventId, false);
      setLeaveConfirmOpen(false);
      showToast(`You left this event (${res.strategy}).`, 'info');
      await loadAll({ silent: true, notifyChanges: false });
    } catch (err) {
      setLeaveConfirmOpen(false);
      setError(err.message || 'Could not leave event.');
    } finally {
      setLeaving(false);
    }
  }

  async function handleRemoveParticipant(userId, confirmRedraw = false) {
    setError('');
    try {
      const res = await api.removeParticipant(eventId, userId, confirmRedraw);
      setPendingRedrawUserId(null);
      showToast(`Participant removed (${res.strategy}).`, 'info');
      await loadAll({ silent: true, notifyChanges: false });
    } catch (err) {
      if (err.code === 'REDRAW_REQUIRED') {
        setPendingRedrawUserId(userId);
      } else {
        setError(err.message || 'Failed to remove participant.');
      }
    }
  }

  if (loading) {
    return (
      <div className={styles.page}>
        <SkeletonCard lines={3} />
        <div className={styles.layoutGrid}>
          <SkeletonCard lines={4} />
          <SkeletonCard lines={4} />
        </div>
      </div>
    );
  }

  if (error && !dashboard) {
    return <Alert tone="error">{error}</Alert>;
  }

  const { event, isOrganizer, myParticipation, participants } = dashboard;
  const activeMembers = participants.filter((p) => p.status === 'ACTIVE');
  const activeCount = activeMembers.length;
  const wishlistReadyCount = activeMembers.filter((p) => p.hasWishlist).length;
  const readinessPct = activeCount > 0 ? Math.round((wishlistReadyCount / activeCount) * 100) : 0;

  let overallProgressPct = 0;
  let progressStageLabel = 'Exchange progress · Invite & Wishlists';
  if (event.status === 'COMPLETED') {
    overallProgressPct = 100;
    progressStageLabel = 'Exchange progress · Exchange Complete';
  } else if (event.status === 'DRAWN') {
    overallProgressPct = matchRevealed ? 88 : 72;
    progressStageLabel = matchRevealed
      ? 'Exchange progress · Secret Match Revealed'
      : 'Exchange progress · Draw Ready (Tap to reveal)';
  } else {
    const joinScore = (Math.min(activeCount, 3) / 3) * 25;
    const wishlistScore = (readinessPct / 100) * 20;
    overallProgressPct = Math.round(joinScore + wishlistScore);
  }

  function handleMatchRevealed() {
    setMatchRevealed(true);
    const myId = myParticipation?.userId;
    if (myId) {
      try {
        const revealKey = `santa_match_revealed_${eventId}_${myId}_${event.lastRematchedAt || 'initial'}`;
        localStorage.setItem(revealKey, 'true');
      } catch {
        // ignore storage errors
      }
    }
  }
  const inviteLink = `${window.location.origin}/join/${event.inviteCode}`;
  const exchangeCountdown = formatCountdownLabel(event.exchangeDate, 'Exchange in');
  const deadlineCountdown = formatCountdownLabel(event.registrationDeadline, 'Closes in');

  let nextStepGuidance = '';
  if (event.status === 'OPEN') {
    if (myParticipation?.status === 'ACTIVE' && !myParticipation.hasWishlist) {
      nextStepGuidance =
        'Add at least one idea to your private wishlist below before the organizer runs the draw.';
    } else if (isOrganizer && activeCount < 3) {
      nextStepGuidance = `Invite ${3 - activeCount} more participant${3 - activeCount === 1 ? '' : 's'} to unlock the Secret Santa draw.`;
    } else if (isOrganizer && activeCount >= 3) {
      nextStepGuidance =
        'Minimum participants reached. Review exclusion rules below, then run the Secret Santa draw.';
    }
  }

  return (
    <div className={styles.page}>
      <div>
        <Link to="/events" className={styles.backLink}>
          <ArrowLeft size={16} aria-hidden="true" />
          Back to My Events
        </Link>
      </div>

      {/* Event Summary & Progress Stepper */}
      <TicketCard
        as="section"
        illustration={welcomeSantaImg}
        stubTone="pink"
        stubLabel="EXCHANGE"
        stubSize="lg"
      >
        <div className={styles.headerRow}>
          <div>
            <div className={styles.titleRow}>
              <h1 className={styles.title}>{event.name}</h1>
              <Badge tone={statusBadgeTone(event.status)}>{event.status}</Badge>
              {isOrganizer && <Badge tone="forest">Organizer</Badge>}
              {event.status === 'OPEN' && deadlineCountdown && (
                <Badge tone="gold">
                  <Clock size={12} aria-hidden="true" />
                  {deadlineCountdown}
                </Badge>
              )}
              {event.status === 'DRAWN' && exchangeCountdown && (
                <Badge tone="forest">
                  <Clock size={12} aria-hidden="true" />
                  {exchangeCountdown}
                </Badge>
              )}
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
            </div>

            {(event.registrationDeadline || event.exchangeDate) && (
              <div className={styles.dateScheduleRow}>
                {event.registrationDeadline && (
                  <div className={`${styles.dateChip} ${styles.dateChipDeadline}`}>
                    <Calendar size={14} className={styles.dateChipIcon} aria-hidden="true" />
                    <div className={styles.dateChipText}>
                      <span className={styles.dateChipLabel}>Registration Closes</span>
                      <span className={styles.dateChipValue}>
                        {formatDateTime(event.registrationDeadline)}
                      </span>
                    </div>
                  </div>
                )}
                {event.exchangeDate && (
                  <div className={`${styles.dateChip} ${styles.dateChipReveal}`}>
                    <Clock size={14} className={styles.dateChipIcon} aria-hidden="true" />
                    <div className={styles.dateChipText}>
                      <span className={styles.dateChipLabel}>Reveal &amp; Exchange</span>
                      <span className={styles.dateChipValue}>
                        {formatDateTime(event.exchangeDate)}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {isOrganizer && (
            <div className={styles.headerActions}>
              {event.status === 'OPEN' && (
                <Button
                  variant="festive"
                  loading={runningDraw}
                  disabled={activeCount < 3}
                  onClick={() => setDrawConfirmOpen(true)}
                >
                  <Shuffle size={16} aria-hidden="true" />
                  Run Secret Santa Draw
                </Button>
              )}
              {event.status === 'DRAWN' && (
                <Button variant="secondary" loading={completing} onClick={handleCompleteEvent}>
                  <Check size={16} aria-hidden="true" />
                  Mark Completed
                </Button>
              )}
              <Button
                variant="danger"
                onClick={() => setDeleteConfirmOpen(true)}
                aria-label="Delete Event"
              >
                <Trash2 size={16} aria-hidden="true" />
                Delete Event
              </Button>
            </div>
          )}
        </div>

        {/* 3-Step Visual Lifecycle Stepper */}
        <div className={styles.stepper} aria-label="Event progress">
          <div
            className={`${styles.step} ${event.status === 'OPEN' ? styles.stepActive : styles.stepDone
              }`}
          >
            <span className={styles.stepNum}>
              {event.status !== 'OPEN' ? <Check size={13} aria-hidden="true" /> : '1'}
            </span>
            <div>
              <div className={styles.stepTitle}>Invite &amp; Wishlists</div>
              <div className={styles.stepSub}>{activeCount}/3 min joined</div>
            </div>
          </div>

          <div
            className={`${styles.step} ${event.status === 'DRAWN'
              ? styles.stepActive
              : event.status === 'COMPLETED'
                ? styles.stepDone
                : ''
              }`}
          >
            <span className={styles.stepNum}>
              {event.status === 'COMPLETED' ? <Check size={13} aria-hidden="true" /> : '2'}
            </span>
            <div>
              <div className={styles.stepTitle}>Secret Draw &amp; Reveal</div>
              <div className={styles.stepSub}>
                {event.status === 'OPEN'
                  ? 'Waiting on organizer'
                  : event.status === 'COMPLETED'
                    ? 'All matches revealed'
                    : matchRevealed
                      ? 'Secret match revealed'
                      : 'Draw ready · Tap to reveal'}
              </div>
            </div>
          </div>

          <div
            className={`${styles.step} ${event.status === 'COMPLETED' ? styles.stepActive : ''
              }`}
          >
            <span className={styles.stepNum}>3</span>
            <div>
              <div className={styles.stepTitle}>Exchange Complete</div>
              <div className={styles.stepSub}>
                {event.status === 'COMPLETED' ? 'Archived' : 'Gifts delivered'}
              </div>
            </div>
          </div>
        </div>

        {/* Dynamic Event Lifecycle Progress Bar */}
        {activeCount > 0 && (
          <div className={styles.readinessBar}>
            <div className={styles.readinessTop}>
              <span>{progressStageLabel}</span>
              <span>
                {overallProgressPct}% · {wishlistReadyCount} of {activeCount} ready
              </span>
            </div>
            <div
              className={styles.track}
              role="progressbar"
              aria-label="Event exchange progress"
              aria-valuenow={overallProgressPct}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div className={styles.fill} style={{ width: `${overallProgressPct}%` }} />
            </div>
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '1rem' }}>
          {nextStepGuidance && <Alert tone="info">{nextStepGuidance}</Alert>}
          {event.lastRematchedAt && event.status === 'DRAWN' && (
            <Alert tone="info">
              Assignments were adjusted after a participant withdrawal on{' '}
              {formatDateTime(event.lastRematchedAt)}. Open your match card below to confirm your
              current recipient.
            </Alert>
          )}
          {error && <Alert tone="error">{error}</Alert>}
        </div>
      </TicketCard>

      {/* Secret Santa Reveal (prominent when DRAWN/COMPLETED) */}
      {myParticipation?.status === 'ACTIVE' && event.status !== 'OPEN' && (
        <RevealCard
          matchData={matchData}
          loading={matchLoading}
          error={matchError}
          onRetry={() => loadAll({ silent: true, notifyChanges: false })}
          onReveal={handleMatchRevealed}
        />
      )}

      {/* Two-Column Workspace */}
      <div className={styles.layoutGrid}>
        <div className={styles.mainCol}>
          {myParticipation && (
            <WishlistPanel
              initialItems={wishlistItems}
              initialTab={initialWishlistTab}
              eventBudget={event.budget}
              eventCurrency={event.currency}
              disabled={event.status === 'COMPLETED' || myParticipation.status !== 'ACTIVE'}
              onSave={async (items) => {
                const res = await api.updateMyWishlist(eventId, items);
                setWishlistItems(res.items || []);
                showToast('Private wishlist saved.');
                await loadAll({ silent: true, notifyChanges: false });
              }}
              onAddItem={async (item) => {
                const res = await api.addWishlistItem(eventId, item);
                setWishlistItems(res.items || []);
                showToast(`Added "${item.title}" to your private wishlist.`);
                await loadAll({ silent: true, notifyChanges: false });
                return res.items || [];
              }}
              onRemoveItem={async (itemId) => {
                const res = await api.deleteWishlistItem(eventId, itemId);
                setWishlistItems(res.items || []);
                showToast('Item removed from wishlist.', 'info');
                await loadAll({ silent: true, notifyChanges: false });
                return res.items || [];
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
                showToast('Exclusion rule added.');
              }}
              onDelete={async (restrictionId) => {
                await api.deleteRestriction(eventId, restrictionId);
                setRestrictions((prev) => prev.filter((r) => r.restrictionId !== restrictionId));
                showToast('Exclusion rule removed.', 'info');
              }}
            />
          )}
        </div>

        <div className={styles.sideCol}>
          {event.status === 'OPEN' && (
            <TicketCard
              as="section"
              illustration={doodleGift}
              stubTone="cream"
              stubLabel="INVITE"
              stubSize="sm"
            >
              <CardHeader>
                <div>
                  <CardTitle>Invite Participants</CardTitle>
                  <CardDescription>
                    Share the link or copy a ready-to-send message for WhatsApp or Slack.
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
                <div className={styles.inviteActions}>
                  <Button variant="secondary" size="sm" onClick={handleCopyInvite}>
                    {copiedLink ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                    {copiedLink ? 'Link Copied' : 'Copy Link'}
                  </Button>
                  <Button variant="secondary" size="sm" onClick={handleCopyInviteMessage}>
                    {copiedMessage ? (
                      <Check size={14} aria-hidden="true" />
                    ) : (
                      <MessageSquareShare size={14} aria-hidden="true" />
                    )}
                    {copiedMessage ? 'Message Copied' : 'Copy Invite Message'}
                  </Button>
                </div>
              </div>
            </TicketCard>
          )}

          <TicketCard
            as="section"
            aria-labelledby="participants-heading"
            illustration={vanTreeImg}
            stubTone="sage"
            stubLabel="ROSTER"
            stubSize="sm"
          >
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
                      <Avatar name={p.displayName} size="sm" />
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
          </TicketCard>
        </div>
      </div>

      {/* Pre-Draw Summary Confirmation Modal */}
      <Modal
        open={drawConfirmOpen}
        title="Ready to Run Secret Santa Draw?"
        onClose={() => setDrawConfirmOpen(false)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDrawConfirmOpen(false)}>
              Cancel
            </Button>
            <Button variant="festive" loading={runningDraw} onClick={handleRunDraw}>
              Generate Secret Santa Draw
            </Button>
          </>
        }
      >
        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
          Running the draw locks new registrations and exclusion rules. Matches are encrypted and
          revealed privately to each participant only.
        </p>
        <div className={styles.summaryList}>
          <div>
            <div className={styles.summaryLabel}>Active Participants</div>
            <div className={styles.summaryVal}>{activeCount}</div>
          </div>
          <div>
            <div className={styles.summaryLabel}>Wishlists Ready</div>
            <div className={styles.summaryVal}>
              {wishlistReadyCount} / {activeCount}
            </div>
          </div>
          <div>
            <div className={styles.summaryLabel}>Exclusion Rules</div>
            <div className={styles.summaryVal}>{restrictions.length}</div>
          </div>
          <div>
            <div className={styles.summaryLabel}>Gift Budget</div>
            <div className={styles.summaryVal}>
              {formatCurrency(event.budget, event.currency)}
            </div>
          </div>
        </div>
        {wishlistReadyCount < activeCount && (
          <Alert tone="warning">
            {activeCount - wishlistReadyCount} participant(s) haven&apos;t added a wishlist yet.
            They can still add items after the draw.
          </Alert>
        )}
      </Modal>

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

      {/* Delete Event Confirmation Modal */}
      <Modal
        open={deleteConfirmOpen}
        title={`Delete "${event.name}"?`}
        onClose={() => {
          if (!deleting) setDeleteConfirmOpen(false);
        }}
        footer={
          <>
            <Button
              variant="secondary"
              disabled={deleting}
              onClick={() => setDeleteConfirmOpen(false)}
            >
              Cancel
            </Button>
            <Button variant="danger" loading={deleting} onClick={handleDeleteEvent}>
              Confirm Delete
            </Button>
          </>
        }
      >
        <p style={{ fontSize: '0.92rem', color: 'var(--text-secondary)', margin: 0 }}>
          Deleting this event permanently removes all participant records, exclusion rules,
          wishlists, and Secret Santa assignments. This cannot be undone.
        </p>
      </Modal>
    </div>
  );
}
