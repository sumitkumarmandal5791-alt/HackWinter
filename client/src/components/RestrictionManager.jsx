import { useMemo, useState } from 'react';
import { ArrowLeftRight, ArrowRight, Ban, ShieldCheck, Trash2 } from 'lucide-react';
import { Alert, Badge, Button, CardDescription, CardHeader, CardTitle, EmptyState, Input, TicketCard } from './common';
import doodleHolly from '../assets/illustrations/doodle-holly.png';
import styles from './RestrictionManager.module.css';

/**
 * Group directed exclusion rules so mutual pairs (A->B and B->A) display as one clean rule.
 */
function groupRestrictions(restrictions) {
  const byKey = new Map();
  for (const r of restrictions) {
    byKey.set(`${r.giverId}#${r.receiverId}`, r);
  }

  const visited = new Set();
  const grouped = [];
  for (const r of restrictions) {
    const key = `${r.giverId}#${r.receiverId}`;
    if (visited.has(key)) continue;

    const reverseKey = `${r.receiverId}#${r.giverId}`;
    const reverse = byKey.get(reverseKey);
    if (reverse) {
      visited.add(key);
      visited.add(reverseKey);
      grouped.push({
        id: `${r.restrictionId}::mutual`,
        giverId: r.giverId,
        receiverId: r.receiverId,
        mutual: true,
        restrictionIds: [r.restrictionId, reverse.restrictionId],
      });
    } else {
      visited.add(key);
      grouped.push({
        id: r.restrictionId,
        giverId: r.giverId,
        receiverId: r.receiverId,
        mutual: false,
        restrictionIds: [r.restrictionId],
      });
    }
  }
  return grouped;
}

/**
 * Fast client-side feasibility preview so organizers see impossible rules before clicking Run Draw.
 */
function checkLocalFeasibility(activeParticipants, restrictions) {
  if (activeParticipants.length < 3) return { status: 'waiting' };

  const activeSet = new Set(activeParticipants.map((p) => p.userId));
  const blocked = new Set(
    restrictions
      .filter((r) => activeSet.has(r.giverId) && activeSet.has(r.receiverId))
      .map((r) => `${r.giverId}#${r.receiverId}`)
  );

  const blockedGivers = [];
  const unreachableReceivers = [];

  for (const giver of activeParticipants) {
    const hasOut = activeParticipants.some(
      (r) => r.userId !== giver.userId && !blocked.has(`${giver.userId}#${r.userId}`)
    );
    if (!hasOut) blockedGivers.push(giver.displayName);

    const hasIn = activeParticipants.some(
      (g) => g.userId !== giver.userId && !blocked.has(`${g.userId}#${giver.userId}`)
    );
    if (!hasIn) unreachableReceivers.push(giver.displayName);
  }

  if (blockedGivers.length > 0 || unreachableReceivers.length > 0) {
    return { status: 'impossible', blockedGivers, unreachableReceivers };
  }
  return { status: 'ok' };
}

/**
 * Organizer-only exclusion manager (active while event status is OPEN).
 */
export default function RestrictionManager({
  participants,
  restrictions,
  locked,
  onAdd,
  onDelete,
}) {
  const activeParticipants = useMemo(
    () => participants.filter((p) => p.status === 'ACTIVE'),
    [participants]
  );
  const [giverId, setGiverId] = useState('');
  const [receiverId, setReceiverId] = useState('');
  const [bidirectional, setBidirectional] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState('');

  const nameById = useMemo(
    () => new Map(participants.map((p) => [p.userId, p.displayName])),
    [participants]
  );

  const groupedRules = useMemo(() => groupRestrictions(restrictions), [restrictions]);
  const feasibility = useMemo(
    () => checkLocalFeasibility(activeParticipants, restrictions),
    [activeParticipants, restrictions]
  );

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!giverId || !receiverId) {
      setError('Select both participants.');
      return;
    }
    if (giverId === receiverId) {
      setError('Self-exclusions are already enforced automatically.');
      return;
    }

    setSubmitting(true);
    try {
      await onAdd({ giverId, receiverId, bidirectional });
      setGiverId('');
      setReceiverId('');
    } catch (err) {
      setError(err.message || 'Failed to add exclusion rule.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteGroup(group) {
    setError('');
    setDeletingId(group.id);
    try {
      for (const id of group.restrictionIds) {
        await onDelete(id);
      }
    } catch (err) {
      setError(err.message || 'Could not remove exclusion rule.');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <TicketCard
      as="section"
      aria-labelledby="exclusions-heading"
      illustration={doodleHolly}
      stubTone="cream"
      stubLabel="RULES"
      stubSize="sm"
    >
      <CardHeader>
        <div>
          <CardTitle id="exclusions-heading">Exclusion Rules</CardTitle>
          <CardDescription>
            Prevent specific pairs (such as couples, siblings, or last year&apos;s match) from drawing each other.
          </CardDescription>
        </div>
        {!locked && feasibility.status === 'ok' && (
          <Badge tone="forest">
            <ShieldCheck size={13} aria-hidden="true" />
            Rules feasible
          </Badge>
        )}
      </CardHeader>

      {!locked && feasibility.status === 'impossible' && (
        <div className={styles.feasibilityBar}>
          <Alert tone="warning">
            <strong>Draw blocked by exclusions:</strong>{' '}
            {feasibility.blockedGivers.length > 0 && (
              <span>{feasibility.blockedGivers.join(', ')} has no allowed recipients. </span>
            )}
            {feasibility.unreachableReceivers.length > 0 && (
              <span>{feasibility.unreachableReceivers.join(', ')} cannot receive from anyone.</span>
            )}
          </Alert>
        </div>
      )}

      {error && (
        <div style={{ marginBottom: '0.9rem' }}>
          <Alert tone="error">{error}</Alert>
        </div>
      )}

      {!locked && (
        <form onSubmit={handleSubmit} className={styles.formGrid}>
          <Input
            id="ex-giver"
            as="select"
            label="Person A"
            value={giverId}
            onChange={(e) => setGiverId(e.target.value)}
          >
            <option value="">Select participant...</option>
            {activeParticipants.map((p) => (
              <option key={p.userId} value={p.userId}>
                {p.displayName}
              </option>
            ))}
          </Input>

          <Input
            id="ex-receiver"
            as="select"
            label="Cannot Gift Person B"
            value={receiverId}
            onChange={(e) => setReceiverId(e.target.value)}
          >
            <option value="">Select participant...</option>
            {activeParticipants.map((p) => (
              <option key={p.userId} value={p.userId}>
                {p.displayName}
              </option>
            ))}
          </Input>

          <div className={styles.submitCol}>
            <label className={styles.checkboxRow}>
              <input
                type="checkbox"
                checked={bidirectional}
                onChange={(e) => setBidirectional(e.target.checked)}
              />
              <span>Mutual (A ↔ B)</span>
            </label>
            <Button type="submit" loading={submitting}>
              Add Exclusion
            </Button>
          </div>
        </form>
      )}

      {groupedRules.length === 0 ? (
        <EmptyState
          icon={Ban}
          title="No exclusion rules yet"
          description={
            locked
              ? 'Exclusions are locked because the draw has already run.'
              : 'Add rules above if certain people must not be paired.'
          }
        />
      ) : (
        <ul className={styles.list}>
          {groupedRules.map((group) => (
            <li key={group.id} className={styles.row}>
              <span className={styles.ruleText}>
                <strong>{nameById.get(group.giverId) || group.giverId}</strong>
                {group.mutual ? (
                  <>
                    <ArrowLeftRight size={14} className={styles.muted} aria-hidden="true" />
                    <span className={styles.muted}>cannot draw each other</span>
                  </>
                ) : (
                  <>
                    <ArrowRight size={14} className={styles.muted} aria-hidden="true" />
                    <span className={styles.muted}>cannot gift</span>
                  </>
                )}
                <strong>{nameById.get(group.receiverId) || group.receiverId}</strong>
                {group.mutual && <Badge tone="neutral">Mutual</Badge>}
              </span>
              {!locked && (
                <Button
                  variant="ghost"
                  size="sm"
                  loading={deletingId === group.id}
                  aria-label="Remove exclusion rule"
                  onClick={() => handleDeleteGroup(group)}
                >
                  <Trash2 size={14} aria-hidden="true" />
                  Remove
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </TicketCard>
  );
}
