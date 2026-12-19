import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  FileText,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import { api } from '../api/apiClient';
import { useToast } from '../context/ToastContext';
import { Alert, Badge, Button, Card, Input } from '../components/common';
import { formatCurrency, formatDateTime } from '../utils/formatters';
import styles from './CreateEventPage.module.css';

const CURRENCY_OPTIONS = [
  { code: 'INR', label: 'INR — Indian Rupee (₹)' },
  { code: 'USD', label: 'USD — US Dollar ($)' },
  { code: 'EUR', label: 'EUR — Euro (€)' },
  { code: 'GBP', label: 'GBP — British Pound (£)' },
  { code: 'AUD', label: 'AUD — Australian Dollar (A$)' },
  { code: 'CAD', label: 'CAD — Canadian Dollar (C$)' },
  { code: 'SGD', label: 'SGD — Singapore Dollar (S$)' },
];

function FestiveParcelIllustration() {
  return (
    <svg
      width="56"
      height="56"
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <rect x="10" y="24" width="44" height="32" rx="6" fill="#FAF7F2" stroke="#1B4332" strokeWidth="2.5" />
      <rect x="7" y="18" width="50" height="10" rx="4" fill="#FFFFFF" stroke="#1B4332" strokeWidth="2.5" />
      <rect x="28" y="18" width="8" height="38" fill="#A62639" />
      <path d="M32 18c-5 0-11-3.5-11-8s5-5 8-2c1.5 1.5 2.5 4.5 3 10Z" fill="#B68D1B" />
      <path d="M32 18c5 0 11-3.5 11-8s-5-5-8-2c-1.5 1.5-2.5 4.5-3 10Z" fill="#B68D1B" />
    </svg>
  );
}

export default function CreateEventPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [budget, setBudget] = useState('500');
  const [currency, setCurrency] = useState('INR');
  const [registrationDeadline, setRegistrationDeadline] = useState('');
  const [exchangeDate, setExchangeDate] = useState('');
  const [organizerParticipates, setOrganizerParticipates] = useState(true);

  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  function validateForm() {
    const errs = {};
    const cleanName = name.trim();
    if (cleanName.length < 3) {
      errs.name = 'Event name must be at least 3 characters.';
    }

    const numBudget = Number(budget);
    if (!Number.isFinite(numBudget) || numBudget <= 0 || numBudget > 1000000) {
      errs.budget = 'Enter a gift budget between 1 and 1,000,000.';
    }

    if (!/^[A-Z]{3}$/.test(currency)) {
      errs.currency = 'Select a valid currency.';
    }

    if (registrationDeadline && Date.parse(registrationDeadline) < Date.now() - 60_000) {
      errs.registrationDeadline = 'Registration deadline should be in the future.';
    }

    if (registrationDeadline && exchangeDate) {
      if (Date.parse(exchangeDate) < Date.parse(registrationDeadline)) {
        errs.exchangeDate = 'Exchange date must be on or after the registration deadline.';
      }
    }

    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!validateForm()) {
      setError('Please review the highlighted fields before creating your event.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        ...(description.trim() ? { description: description.trim() } : {}),
        budget: Number(budget),
        currency,
        ...(registrationDeadline
          ? { registrationDeadline: new Date(registrationDeadline).toISOString() }
          : {}),
        ...(exchangeDate ? { exchangeDate: new Date(exchangeDate).toISOString() } : {}),
        organizerParticipates,
      };
      const res = await api.createEvent(payload);
      showToast('Secret Santa event created.');
      navigate(`/events/${res.event.eventId}`, { replace: true });
    } catch (err) {
      setError(err.message || 'Failed to create event.');
    } finally {
      setSubmitting(false);
    }
  }

  const parsedBudget = Number(budget);
  const previewBudget =
    Number.isFinite(parsedBudget) && parsedBudget > 0
      ? formatCurrency(parsedBudget, currency)
      : 'Not set';

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <Link to="/dashboard" className={styles.backLink}>
            <ArrowLeft size={16} aria-hidden="true" />
            Back to Dashboard
          </Link>
        </div>
        <h1 className={styles.heading}>Create Secret Santa Event</h1>
        <p className={styles.sub}>
          Configure your exchange rules, gift budget, and dates. Invite links and exclusion rules
          will be ready as soon as the event is created.
        </p>
      </div>

      <div className={styles.grid}>
        {/* Main Form Column */}
        <form onSubmit={handleSubmit} className={styles.formCol} noValidate>
          {error && <Alert tone="error">{error}</Alert>}

          {/* Section 1: Event Information */}
          <Card as="section" className={styles.sectionCard}>
            <div className={styles.sectionHead}>
              <span className={styles.sectionIcon}>
                <FileText size={18} aria-hidden="true" />
              </span>
              <div>
                <h2 className={styles.sectionTitle}>Event Information</h2>
                <p className={styles.sectionDesc}>
                  Give your exchange a clear title and helpful instructions for participants.
                </p>
              </div>
            </div>

            <div className={styles.fieldsStack}>
              <Input
                id="ev-name"
                label="Event Name *"
                type="text"
                required
                minLength={3}
                maxLength={100}
                value={name}
                error={fieldErrors.name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (fieldErrors.name) setFieldErrors((f) => ({ ...f, name: undefined }));
                }}
                placeholder="e.g. Engineering Winter Exchange"
                hint="Visible to everyone invited via your link (3–100 characters)."
              />

              <div>
                <Input
                  id="ev-description"
                  as="textarea"
                  label="Description (optional)"
                  maxLength={500}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Shipping notes, gift theme, or delivery tips across cities..."
                />
                <div className={styles.charCount}>{description.length} / 500</div>
              </div>
            </div>
          </Card>

          {/* Section 2: Gift Settings */}
          <Card as="section" className={styles.sectionCard}>
            <div className={styles.sectionHead}>
              <span className={styles.sectionIcon}>
                <Wallet size={18} aria-hidden="true" />
              </span>
              <div>
                <h2 className={styles.sectionTitle}>Gift Settings</h2>
                <p className={styles.sectionDesc}>
                  Set a fair spending limit and currency for everyone in the group.
                </p>
              </div>
            </div>

            <div className={styles.row2}>
              <Input
                id="ev-budget"
                label="Gift Budget *"
                type="number"
                required
                min="1"
                max="1000000"
                value={budget}
                error={fieldErrors.budget}
                onChange={(e) => {
                  setBudget(e.target.value);
                  if (fieldErrors.budget) setFieldErrors((f) => ({ ...f, budget: undefined }));
                }}
                hint="Recommended limit per gift."
              />

              <Input
                id="ev-currency"
                as="select"
                label="Currency *"
                value={currency}
                error={fieldErrors.currency}
                onChange={(e) => setCurrency(e.target.value)}
                hint="Displayed alongside wishlists and budgets."
              >
                {CURRENCY_OPTIONS.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </Input>
            </div>
          </Card>

          {/* Section 3: Event Schedule */}
          <Card as="section" className={styles.sectionCard}>
            <div className={styles.sectionHead}>
              <span className={styles.sectionIcon}>
                <Calendar size={18} aria-hidden="true" />
              </span>
              <div>
                <h2 className={styles.sectionTitle}>Event Schedule</h2>
                <p className={styles.sectionDesc}>
                  Optional deadlines help cross-city participants join and ship gifts on time.
                </p>
              </div>
            </div>

            <div className={styles.row2}>
              <Input
                id="ev-deadline"
                label="Registration Deadline (optional)"
                type="datetime-local"
                value={registrationDeadline}
                error={fieldErrors.registrationDeadline}
                onChange={(e) => {
                  setRegistrationDeadline(e.target.value);
                  if (fieldErrors.registrationDeadline) {
                    setFieldErrors((f) => ({ ...f, registrationDeadline: undefined }));
                  }
                }}
                hint="Invite links stop accepting new joins after this time."
              />

              <Input
                id="ev-exchange"
                label="Exchange Date (optional)"
                type="datetime-local"
                min={registrationDeadline || undefined}
                value={exchangeDate}
                error={fieldErrors.exchangeDate}
                onChange={(e) => {
                  setExchangeDate(e.target.value);
                  if (fieldErrors.exchangeDate) {
                    setFieldErrors((f) => ({ ...f, exchangeDate: undefined }));
                  }
                }}
                hint="Target date for unboxing or gift delivery."
              />
            </div>
          </Card>

          {/* Section 4: Participation Settings */}
          <Card as="section" className={styles.sectionCard}>
            <div className={styles.sectionHead}>
              <span className={styles.sectionIcon}>
                <Users size={18} aria-hidden="true" />
              </span>
              <div>
                <h2 className={styles.sectionTitle}>Participation Settings</h2>
                <p className={styles.sectionDesc}>
                  Choose whether you want to be included in the Secret Santa draw yourself.
                </p>
              </div>
            </div>

            <label
              className={`${styles.toggleCard} ${
                organizerParticipates ? styles.toggleCardChecked : ''
              }`}
            >
              <input
                type="checkbox"
                checked={organizerParticipates}
                onChange={(e) => setOrganizerParticipates(e.target.checked)}
              />
              <div>
                <div className={styles.toggleTitle}>I am also participating in the gift draw</div>
                <p className={styles.toggleDesc}>
                  {organizerParticipates
                    ? 'You will be added to the participant list, can save a wishlist, and will receive a Secret Santa match.'
                    : 'You will manage invites, exclusions, and the draw without giving or receiving a gift.'}
                </p>
              </div>
            </label>
          </Card>

          <div className={styles.actionBar}>
            <Link to="/events">
              <Button variant="secondary" size="lg">
                Cancel
              </Button>
            </Link>
            <Button type="submit" size="lg" loading={submitting}>
              Create Event
            </Button>
          </div>
        </form>

        {/* Right Preview & Guidance Column */}
        <aside className={styles.sideCol} aria-label="Event summary preview">
          <div className={styles.illustrationWrap}>
            <FestiveParcelIllustration />
            <div>
              <div className={styles.illustrationTitle}>Ready for Cross-City Gifting</div>
              <p className={styles.illustrationSub}>
                Every match and wishlist stays private in AWS DynamoDB — even you as organizer
                never see who drew whom.
              </p>
            </div>
          </div>

          <Card>
            <div className={styles.previewHeader}>
              <span className={styles.previewEyebrow}>Live Event Preview</span>
              <Badge tone="gold">OPEN</Badge>
            </div>

            <div className={styles.previewBox}>
              <div className={styles.previewName}>
                {name.trim() ? (
                  name.trim()
                ) : (
                  <span className={styles.previewPlaceholder}>Your event name appears here</span>
                )}
              </div>

              {description.trim() && (
                <p className={styles.previewDesc}>{description.trim()}</p>
              )}

              <div className={styles.previewMeta}>
                <div className={styles.previewRow}>
                  <Wallet size={14} aria-hidden="true" />
                  <span>
                    Budget: <span className={styles.mono}>{previewBudget}</span>
                  </span>
                </div>
                <div className={styles.previewRow}>
                  <Calendar size={14} aria-hidden="true" />
                  <span>
                    Registration closes:{' '}
                    {registrationDeadline
                      ? formatDateTime(new Date(registrationDeadline).toISOString())
                      : 'No deadline set'}
                  </span>
                </div>
                <div className={styles.previewRow}>
                  <Sparkles size={14} aria-hidden="true" />
                  <span>
                    Exchange date:{' '}
                    {exchangeDate
                      ? formatDateTime(new Date(exchangeDate).toISOString())
                      : 'Flexible'}
                  </span>
                </div>
                <div className={styles.previewRow}>
                  <Users size={14} aria-hidden="true" />
                  <span>
                    Organizer role:{' '}
                    <strong>
                      {organizerParticipates ? 'Organizer & Participant' : 'Organizer Only'}
                    </strong>
                  </span>
                </div>
              </div>
            </div>
          </Card>

          <Card>
            <h2 className={styles.sectionTitle} style={{ marginBottom: '0.75rem' }}>
              What Happens Next
            </h2>
            <ul className={styles.tipsList}>
              <li className={styles.tipItem}>
                <CheckCircle2 size={16} className={styles.tipIcon} aria-hidden="true" />
                <span>Share your generated invitation link or code with friends and teammates.</span>
              </li>
              <li className={styles.tipItem}>
                <CheckCircle2 size={16} className={styles.tipIcon} aria-hidden="true" />
                <span>Add optional mutual or one-way exclusion rules once 3+ people have joined.</span>
              </li>
              <li className={styles.tipItem}>
                <CheckCircle2 size={16} className={styles.tipIcon} aria-hidden="true" />
                <span>Run the draw — each person reveals only their own recipient and wishlist.</span>
              </li>
            </ul>
          </Card>
        </aside>
      </div>
    </div>
  );
}
