import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { api } from '../api/apiClient';
import { Alert, Button, Card, Input } from '../components/common';
import styles from './CreateEventPage.module.css';

export default function CreateEventPage() {
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [budget, setBudget] = useState('500');
  const [currency, setCurrency] = useState('INR');
  const [registrationDeadline, setRegistrationDeadline] = useState('');
  const [exchangeDate, setExchangeDate] = useState('');
  const [organizerParticipates, setOrganizerParticipates] = useState(true);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const cleanName = name.trim();
    if (cleanName.length < 3) {
      setError('Event name must be at least 3 characters.');
      return;
    }

    const numBudget = Number(budget);
    if (!Number.isFinite(numBudget) || numBudget <= 0) {
      setError('Gift budget must be a positive number.');
      return;
    }

    const cleanCurrency = currency.trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(cleanCurrency)) {
      setError('Currency must be a 3-letter code such as INR or USD.');
      return;
    }

    if (registrationDeadline && exchangeDate) {
      if (Date.parse(exchangeDate) < Date.parse(registrationDeadline)) {
        setError('Exchange date must be on or after the registration deadline.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const payload = {
        name: cleanName,
        ...(description.trim() ? { description: description.trim() } : {}),
        budget: numBudget,
        currency: cleanCurrency,
        ...(registrationDeadline
          ? { registrationDeadline: new Date(registrationDeadline).toISOString() }
          : {}),
        ...(exchangeDate ? { exchangeDate: new Date(exchangeDate).toISOString() } : {}),
        organizerParticipates,
      };
      const res = await api.createEvent(payload);
      navigate(`/events/${res.event.eventId}`, { replace: true });
    } catch (err) {
      setError(err.message || 'Failed to create event.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className={styles.page}>
      <div>
        <Link to="/dashboard" className={styles.backLink}>
          <ArrowLeft size={16} aria-hidden="true" />
          Back to Dashboard
        </Link>
        <h1 className={styles.heading} style={{ marginTop: '0.5rem' }}>
          Create Secret Santa Event
        </h1>
        <p className={styles.sub}>
          Set your gift budget and schedule, then invite participants with a unique link.
        </p>
      </div>

      <Card>
        <form onSubmit={handleSubmit} className={styles.form}>
          {error && <Alert tone="error">{error}</Alert>}

          <Input
            id="ev-name"
            label="Event Name *"
            type="text"
            required
            minLength={3}
            maxLength={100}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Engineering Winter Exchange"
          />

          <Input
            id="ev-description"
            as="textarea"
            label="Description (optional)"
            maxLength={500}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Shipping notes, theme ideas, or exchange instructions..."
          />

          <div className={styles.row2}>
            <Input
              id="ev-budget"
              label="Gift Budget *"
              type="number"
              required
              min="1"
              max="1000000"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
            />

            <Input
              id="ev-currency"
              label="Currency (ISO Code)"
              type="text"
              mono
              maxLength={3}
              value={currency}
              onChange={(e) => setCurrency(e.target.value.toUpperCase())}
              placeholder="INR"
            />
          </div>

          <div className={styles.row2}>
            <Input
              id="ev-deadline"
              label="Registration Deadline (optional)"
              type="datetime-local"
              value={registrationDeadline}
              onChange={(e) => setRegistrationDeadline(e.target.value)}
            />

            <Input
              id="ev-exchange"
              label="Exchange Date (optional)"
              type="datetime-local"
              value={exchangeDate}
              onChange={(e) => setExchangeDate(e.target.value)}
            />
          </div>

          <label className={styles.checkboxRow}>
            <input
              type="checkbox"
              checked={organizerParticipates}
              onChange={(e) => setOrganizerParticipates(e.target.checked)}
            />
            <span>I am also participating in the gift draw</span>
          </label>

          <div className={styles.footer}>
            <Link to="/events">
              <Button variant="secondary">Cancel</Button>
            </Link>
            <Button type="submit" loading={submitting}>
              Create Event
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
