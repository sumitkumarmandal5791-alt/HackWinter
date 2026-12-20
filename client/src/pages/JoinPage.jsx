import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Calendar, Wallet } from 'lucide-react';
import { api } from '../api/apiClient';
import { Alert, Badge, Button, Input, TicketCard } from '../components/common';
import cardJoinImg from '../assets/illustrations/card-join.webp';
import doodleHolly from '../assets/illustrations/doodle-holly.png';
import { formatCurrency, formatDateTime, statusBadgeTone } from '../utils/formatters';
import styles from './JoinPage.module.css';

export default function JoinPage() {
  const { inviteCode: routeCode } = useParams();
  const navigate = useNavigate();

  const [codeInput, setCodeInput] = useState(routeCode || '');
  const [inviteInfo, setInviteInfo] = useState(null);
  const [displayName, setDisplayName] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');

  const [loading, setLoading] = useState(Boolean(routeCode));
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setCodeInput(routeCode || '');
    if (!routeCode) {
      setInviteInfo(null);
      setLoading(false);
      return;
    }

    let active = true;
    async function loadInvite() {
      setLoading(true);
      setError('');
      try {
        const res = await api.getInvite(routeCode);
        if (active) setInviteInfo(res);
      } catch (err) {
        if (active) {
          setInviteInfo(null);
          setError(err.message || 'Invitation code not found.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadInvite();
    return () => {
      active = false;
    };
  }, [routeCode]);

  function handleLookup(e) {
    e.preventDefault();
    setError('');
    const raw = codeInput.trim();
    if (!raw) {
      setError('Enter an invitation code or link.');
      return;
    }
    const match = raw.match(/\/join\/([^/?#]+)/i);
    const extracted = match ? match[1] : raw;
    navigate(`/join/${encodeURIComponent(extracted)}`);
  }

  async function handleJoin(e) {
    e.preventDefault();
    if (!routeCode) return;
    setError('');
    setJoining(true);
    try {
      await api.joinInvite(routeCode, {
        ...(displayName.trim() ? { displayName: displayName.trim() } : {}),
        ...(city.trim() ? { city: city.trim() } : {}),
        ...(address.trim() ? { address: address.trim() } : {}),
      });
      navigate(`/events/${inviteInfo.event.eventId}`, { replace: true });
    } catch (err) {
      setError(err.message || 'Could not join event.');
    } finally {
      setJoining(false);
    }
  }

  return (
    <div className={styles.page}>
      <div>
        <h1 className={styles.heading}>Join an Event</h1>
        <p className={styles.sub}>
          Enter an invitation code or paste the invite link shared by your organizer.
        </p>
      </div>

      <TicketCard
        illustration={doodleHolly}
        stubTone="cream"
        stubLabel="LOOKUP"
        stubSize="sm"
        stubBarcode={false}
      >
        <form onSubmit={handleLookup} className={styles.lookupForm}>
          <Input
            id="invite-lookup-code"
            label="Invitation Code or Link"
            mono
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value)}
            placeholder="e.g. aB3xK9mP"
          />
          <div>
            <Button type="submit" variant="secondary" loading={loading}>
              Look Up Event
            </Button>
          </div>
        </form>
      </TicketCard>

      {error && <Alert tone="error">{error}</Alert>}

      {inviteInfo && (
        <TicketCard
          illustration={cardJoinImg}
          illustrationAlt="Reindeer and snowman holding a Secret Santa invitation"
          stubTone="sage"
          stubLabel="INVITE"
          stubSize="lg"
        >
          <div className={styles.previewHeader}>
            <div>
              <h2 className={styles.eventName}>{inviteInfo.event.name}</h2>
              {inviteInfo.event.description && (
                <p className={styles.desc}>{inviteInfo.event.description}</p>
              )}
            </div>
            <Badge tone={statusBadgeTone(inviteInfo.event.status)}>
              {inviteInfo.event.status}
            </Badge>
          </div>

          <div className={styles.metaGrid}>
            <div className={styles.metaRow}>
              <Wallet size={15} aria-hidden="true" />
              <span>
                Gift budget:{' '}
                <strong>
                  {formatCurrency(inviteInfo.event.budget, inviteInfo.event.currency)}
                </strong>
              </span>
            </div>
            {inviteInfo.event.registrationDeadline && (
              <div className={styles.metaRow}>
                <Calendar size={15} aria-hidden="true" />
                <span>
                  Registration closes:{' '}
                  {formatDateTime(inviteInfo.event.registrationDeadline)}
                </span>
              </div>
            )}
            {inviteInfo.event.exchangeDate && (
              <div className={styles.metaRow}>
                <Calendar size={15} aria-hidden="true" />
                <span>Exchange date: {formatDateTime(inviteInfo.event.exchangeDate)}</span>
              </div>
            )}
          </div>

          {inviteInfo.alreadyJoined ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <Alert tone="success">You are already registered for this event.</Alert>
              <Link to={`/events/${inviteInfo.event.eventId}`}>
                <Button fullWidth>Open Event Dashboard</Button>
              </Link>
            </div>
          ) : inviteInfo.event.status !== 'OPEN' ? (
            <Alert tone="warning">
              Registration is closed because this event is already {inviteInfo.event.status}.
            </Alert>
          ) : (
            <form onSubmit={handleJoin} className={styles.joinForm}>
              <Input
                id="join-display-name"
                label="Display Name (optional)"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="How participants will see your name"
              />
              <Input
                id="join-city"
                label="City (for cross-city gift shipping)"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Pune, Bengaluru, Mumbai"
              />
              <Input
                id="join-address"
                as="textarea"
                label="Delivery / Shipping Address (optional)"
                maxLength={240}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="House/Flat No., Street, Landmark, PIN Code (only visible to your Secret Santa)"
              />
              <Button type="submit" loading={joining} fullWidth>
                Join Secret Santa Event
              </Button>
            </form>
          )}
        </TicketCard>
      )}
    </div>
  );
}
