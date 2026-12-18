import { useState } from 'react';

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
    <section aria-labelledby="exclusions-heading" className="rounded-xl border border-stone-200 bg-white p-6 space-y-4">
      <div>
        <h2 id="exclusions-heading" className="text-lg font-bold text-stone-900">
          Exclusion Rules
        </h2>
        <p className="text-sm text-stone-600">
          Prevent specific pairs (such as couples, siblings, or last year&apos;s match) from drawing each other.
        </p>
      </div>

      {error && (
        <div role="alert" className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {!locked && (
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end bg-stone-50 p-4 rounded-lg border border-stone-200">
          <div>
            <label htmlFor="ex-giver" className="block text-xs font-semibold text-stone-700 mb-1">
              Person A
            </label>
            <select
              id="ex-giver"
              value={giverId}
              onChange={(e) => setGiverId(e.target.value)}
              className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">Select participant...</option>
              {activeParticipants.map((p) => (
                <option key={p.userId} value={p.userId}>
                  {p.displayName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="ex-receiver" className="block text-xs font-semibold text-stone-700 mb-1">
              Cannot Gift Person B
            </label>
            <select
              id="ex-receiver"
              value={receiverId}
              onChange={(e) => setReceiverId(e.target.value)}
              className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">Select participant...</option>
              {activeParticipants.map((p) => (
                <option key={p.userId} value={p.userId}>
                  {p.displayName}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-2">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-stone-700">
              <input
                type="checkbox"
                checked={bidirectional}
                onChange={(e) => setBidirectional(e.target.checked)}
                className="rounded border-stone-300 text-red-700"
              />
              Mutual (A ↔ B)
            </label>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 rounded-lg bg-stone-900 text-white text-sm font-semibold hover:bg-stone-800 disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Adding...' : 'Add Exclusion'}
            </button>
          </div>
        </form>
      )}

      {restrictions.length === 0 ? (
        <p className="text-sm text-stone-500">No exclusion rules configured yet.</p>
      ) : (
        <ul className="divide-y divide-stone-200 rounded-lg border border-stone-200">
          {restrictions.map((rule) => (
            <li key={rule.restrictionId} className="px-4 py-2.5 flex items-center justify-between text-sm">
              <span>
                <strong className="text-stone-900">{nameById.get(rule.giverId) || rule.giverId}</strong>
                <span className="text-stone-500 mx-2">cannot gift</span>
                <strong className="text-stone-900">{nameById.get(rule.receiverId) || rule.receiverId}</strong>
              </span>
              {!locked && (
                <button
                  type="button"
                  onClick={() => onDelete(rule.restrictionId)}
                  className="text-xs font-medium text-red-700 hover:underline cursor-pointer"
                >
                  Remove
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
