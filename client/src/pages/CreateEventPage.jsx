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
import { Alert, Badge, Button, Input, TicketCard } from '../components/common';
import cardCreateImg from '../assets/illustrations/card-create.webp';
import vanTreeImg from '../assets/illustrations/van-tree.png';
import doodleBow from '../assets/illustrations/doodle-bow.png';
import doodleGift from '../assets/illustrations/doodle-gift.png';
import doodleHolly from '../assets/illustrations/doodle-holly.png';
import doodleGingerbread from '../assets/illustrations/doodle-gingerbread.png';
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
      <div className={styles.grid}>
        {/* Main Form Column */}
        <form onSubmit={handleSubmit} className={styles.formCol} noValidate>
          <TicketCard
            as="header"
            illustration={cardCreateImg}
            stubTone="pink"
            stubLabel="HOST STUDIO"
            stubSize="sm"
          >
            <div className={styles.topRow}>
              <Link to="/dashboard" className={styles.backLink}>
                <ArrowLeft size={15} aria-hidden="true" />
                Back to Dashboard
              </Link>
              <span className={styles.sealChip}>
                <Sparkles size={13} aria-hidden="true" />
                Host Studio
              </span>
            </div>
            <h1 className={styles.heading}>Create Secret Santa Event</h1>
            <p className={styles.sub}>
              Configure your exchange rules, gift budget, and dates. Invite links and exclusion
              rules will be ready as soon as the event is created.
            </p>
          </TicketCard>

          {error && <Alert tone="error">{error}</Alert>}

          {/* Section 1: Event Information */}
          <TicketCard
            as="section"
            illustration={doodleGift}
            stubTone="cream"
            stubLabel="STEP 01"
            stubSize="sm"
            stubBarcode={false}
          >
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
                className={styles.fieldControl}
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
                  className={styles.fieldControl}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Shipping notes, gift theme, or delivery tips across cities..."
                />
                <div className={styles.charCount}>{description.length} / 500</div>
              </div>
            </div>
          </TicketCard>

          {/* Section 2: Gift Settings */}
          <TicketCard
            as="section"
            illustration={doodleBow}
            stubTone="pink"
            stubLabel="STEP 02"
            stubSize="sm"
            stubBarcode={false}
          >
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
                className={styles.fieldControl}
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
                className={styles.fieldControl}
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
          </TicketCard>

          {/* Section 3: Event Schedule */}
          <TicketCard
            as="section"
            illustration={doodleHolly}
            stubTone="cream"
            stubLabel="STEP 03"
            stubSize="sm"
            stubBarcode={false}
          >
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
                className={styles.fieldControl}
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
                className={styles.fieldControl}
                onChange={(e) => {
                  setExchangeDate(e.target.value);
                  if (fieldErrors.exchangeDate) {
                    setFieldErrors((f) => ({ ...f, exchangeDate: undefined }));
                  }
                }}
                hint="Target date for unboxing or gift delivery."
              />
            </div>
          </TicketCard>

          {/* Section 4: Participation Settings */}
          <TicketCard
            as="section"
            illustration={doodleGingerbread}
            stubTone="rose"
            stubLabel="STEP 04"
            stubSize="sm"
            stubBarcode={false}
          >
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
          </TicketCard>

          <div className={styles.actionBar}>
            <Link to="/events" className={styles.cancelLink}>
              <Button variant="secondary" size="lg" className={styles.secondaryBtn}>
                Cancel
              </Button>
            </Link>
            <Button type="submit" size="lg" loading={submitting} className={styles.submitBtn}>
              Create Event
            </Button>
          </div>
        </form>

        {/* Right Preview & Guidance Column */}
        <aside className={styles.sideCol} aria-label="Event summary preview">
          <TicketCard
            illustration={vanTreeImg}
            stubTone="pink"
            stubLabel="PRIVACY"
            stubSize="sm"
            stubBarcode={false}
          >
            <div className={styles.illustrationTitle}>Ready for Cross-City Gifting</div>
            <p className={styles.illustrationSub}>
              Every match and wishlist stays private — even you as organizer never see who drew
              whom.
            </p>
          </TicketCard>

          <TicketCard
            illustration={doodleGift}
            stubTone="cream"
            stubLabel="VOUCHER"
            stubSize="sm"
          >
            <div className={styles.previewHeader}>
              <span className={styles.previewEyebrow}>Live Event Preview</span>
              <Badge className={styles.openBadge}>OPEN</Badge>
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
          </TicketCard>

          <TicketCard>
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
          </TicketCard>
        </aside>
      </div>
    </div>
  );
}
