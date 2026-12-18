import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/apiClient';

const STATUS_BADGE = {
  OPEN: 'bg-emerald-100 text-emerald-800',
  DRAWN: 'bg-red-100 text-red-800',
  COMPLETED: 'bg-stone-200 text-stone-700',
};

export default function EventsPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);

  const [name, setName] = useState('');
  const [budget, setBudget] = useState('500');
  const [currency, setCurrency] = useState('INR');
  const [registrationDeadline, setRegistrationDeadline] = useState('');
  const [exchangeDate, setExchangeDate] = useState('');
  const [organizerParticipates, setOrganizerParticipates] = useState(true);
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState('');

  async function loadEvents() {
    setLoading(true);
    setError('');
    try {
      const res = await api.listEvents();
      setEvents(res.events || []);
    } catch (err) {
      setError(err.message || 'Could not load events.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadEvents();
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    setFormError('');
    const numBudget = Number(budget);
    if (!Number.isFinite(numBudget) || numBudget <= 0) {
      setFormError('Budget must be a positive number.');
      return;
    }

    setCreating(true);
    try {
      await api.createEvent({
        name: name.trim(),
        budget: numBudget,
        currency: currency.trim().toUpperCase(),
        ...(registrationDeadline ? { registrationDeadline: new Date(registrationDeadline).toISOString() } : {}),
        ...(exchangeDate ? { exchangeDate: new Date(exchangeDate).toISOString() } : {}),
        organizerParticipates,
      });
      setName('');
      setBudget('500');
      setRegistrationDeadline('');
      setExchangeDate('');
      setShowForm(false);
      await loadEvents();
    } catch (err) {
      setFormError(err.message || 'Failed to create event.');
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-white/95 backdrop-blur-md border border-white/60 p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">My Secret Santa Events</h1>
          <p className="text-sm text-stone-600">Create a new exchange or open an event you joined.</p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((prev) => !prev)}
          className="px-4 py-2 rounded-lg bg-red-700 text-white text-sm font-semibold hover:bg-red-800 cursor-pointer"
        >
          {showForm ? 'Cancel' : '+ Create Event'}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm space-y-4"
        >
          <h2 className="text-lg font-bold text-stone-900">Create Secret Santa Event</h2>
          {formError && (
            <div role="alert" className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-800">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="ev-name" className="block text-xs font-semibold text-stone-700 mb-1">
                Event Name *
              </label>
              <input
                id="ev-name"
                type="text"
                required
                minLength={3}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. HackWinter Team Exchange"
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="ev-budget" className="block text-xs font-semibold text-stone-700 mb-1">
                Gift Budget *
              </label>
              <input
                id="ev-budget"
                type="number"
                required
                min="1"
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="ev-currency" className="block text-xs font-semibold text-stone-700 mb-1">
                Currency (ISO code)
              </label>
              <input
                id="ev-currency"
                type="text"
                maxLength={3}
                value={currency}
                onChange={(e) => setCurrency(e.target.value.toUpperCase())}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm uppercase"
              />
            </div>

            <div>
              <label htmlFor="ev-deadline" className="block text-xs font-semibold text-stone-700 mb-1">
                Registration Deadline (optional)
              </label>
              <input
                id="ev-deadline"
                type="datetime-local"
                value={registrationDeadline}
                onChange={(e) => setRegistrationDeadline(e.target.value)}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="ev-exchange" className="block text-xs font-semibold text-stone-700 mb-1">
                Exchange Date (optional)
              </label>
              <input
                id="ev-exchange"
                type="datetime-local"
                value={exchangeDate}
                onChange={(e) => setExchangeDate(e.target.value)}
                className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-sm text-stone-700">
            <input
              type="checkbox"
              checked={organizerParticipates}
              onChange={(e) => setOrganizerParticipates(e.target.checked)}
              className="rounded border-stone-300 text-red-700"
            />
            I am also participating in the gift draw
          </label>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={creating}
              className="px-5 py-2 rounded-lg bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
            >
              {creating ? 'Creating...' : 'Create Event'}
            </button>
          </div>
        </form>
      )}

      {error && (
        <div role="alert" className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-xl bg-white/90 text-center py-12 text-stone-600">Loading your events...</div>
      ) : events.length === 0 ? (
        <div className="rounded-xl border border-dashed border-stone-300 bg-white p-10 text-center space-y-2">
          <p className="font-semibold text-stone-800">No events yet</p>
          <p className="text-sm text-stone-600">
            Create an event above or open an invitation link shared by your organizer.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {events.map((ev) => (
            <Link
              key={ev.eventId}
              to={`/events/${ev.eventId}`}
              className="block rounded-xl border border-stone-200 bg-white p-5 shadow-sm hover:border-red-300 hover:shadow transition space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-bold text-lg text-stone-900">{ev.name}</h2>
                <span
                  className={`shrink-0 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                    STATUS_BADGE[ev.status] || 'bg-stone-100 text-stone-700'
                  }`}
                >
                  {ev.status}
                </span>
              </div>
              <div className="text-sm text-stone-600 flex flex-wrap gap-x-4 gap-y-1">
                <span>
                  Budget: {ev.currency} {ev.budget}
                </span>
                {ev.isOrganizer && <span className="font-medium text-red-700">Organizer</span>}
                {ev.participantStatus === 'DROPPED' && (
                  <span className="font-medium text-amber-700">Withdrawn</span>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
