import { useState } from 'react';
import { ArrowRight, Ban, Trash2 } from 'lucide-react';
import { Alert, Button, Card, CardDescription, CardHeader, CardTitle, EmptyState, Input } from './common';
import styles from './RestrictionManager.module.css';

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
  const activeParticipants = participants.filter((p) => p.status === 'ACTIVE');
  const [giverId, setGiverId] = useState('');
  const [receiverId, setReceiverId] = useState('');
  const [bidirectional, setBidirectional] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const nameById = new Map(participants.map((p) => [p.userId, p.displayName]));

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

  return (
    <Card as="section" aria-labelledby="exclusions-heading">
      <CardHeader>
        <div>
          <CardTitle id="exclusions-heading">Exclusion Rules</CardTitle>
          <CardDescription>
            Prevent specific pairs (such as couples, siblings, or last year&apos;s match) from drawing each other.
          </CardDescription>
        </div>
      </CardHeader>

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

      {restrictions.length === 0 ? (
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
          {restrictions.map((rule) => (
            <li key={rule.restrictionId} className={styles.row}>
              <span className={styles.ruleText}>
                <strong>{nameById.get(rule.giverId) || rule.giverId}</strong>
                <ArrowRight size={14} className={styles.muted} aria-hidden="true" />
                <span className={styles.muted}>cannot gift</span>
                <strong>{nameById.get(rule.receiverId) || rule.receiverId}</strong>
              </span>
              {!locked && (
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label="Remove exclusion rule"
                  onClick={() => onDelete(rule.restrictionId)}
                >
                  <Trash2 size={14} aria-hidden="true" />
                  Remove
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
