import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { MapPin, Settings, User } from 'lucide-react';
import { api } from '../api/apiClient';
import { pageVariants } from '../animations/motion/variants';
import { Alert, Badge, Button, Card, Input } from '../components/common';
import styles from './ProfilePage.module.css';

export default function ProfilePage() {
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');

  useEffect(() => {
    api
      .getMe()
      .then((res) => {
        setName(res.user?.name || '');
        setCity(res.user?.city || '');
        setEmail(res.user?.email || '');
      })
      .catch((err) => setError(err.message || 'Could not load profile.'))
      .finally(() => setLoading(false));
  }, []);

  async function handleSave(e) {
    e.preventDefault();
    setError('');
    setSaved('');
    if (!name.trim()) {
      setError('Display name is required.');
      return;
    }

    setSaving(true);
    try {
      await api.updateMe({
        name: name.trim(),
        ...(city.trim() ? { city: city.trim() } : {}),
      });
      setSaved('Profile updated.');
    } catch (err) {
      setError(err.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className={styles.loadingState} role="status">
        Loading profile settings…
      </div>
    );
  }

  return (
    <motion.div
      className={styles.page}
      variants={pageVariants}
      initial="initial"
      animate="animate"
    >
      <div className={styles.header}>
        <div>
          <span className={styles.eyebrow}>
            <Settings size={13} aria-hidden="true" />
            Account Settings
          </span>
          <h1 className={styles.heading}>Profile &amp; Preferences</h1>
          <p className={styles.subheading}>
            Keep your display name and default shipping city up to date for cross-city gift exchanges.
          </p>
        </div>
        {city.trim() && (
          <Badge tone="sage">
            <MapPin size={12} aria-hidden="true" />
            {city.trim()}
          </Badge>
        )}
      </div>

      <Card className={styles.card}>
        <div className={styles.cardTop}>
          <span className={styles.iconCircle} aria-hidden="true">
            <User size={18} />
          </span>
          <div>
            <h2 className={styles.cardTitle}>Participant Identity</h2>
            <p className={styles.cardDesc}>
              Your Secret Santa sees this name and city once names are drawn.
            </p>
          </div>
        </div>

        <form onSubmit={handleSave} className={styles.form}>
          {error && <Alert tone="error">{error}</Alert>}
          {saved && <Alert tone="success">{saved}</Alert>}

          <Input id="prof-email" label="Email" type="email" disabled value={email} />
          <Input
            id="prof-name"
            label="Display Name *"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Input
            id="prof-city"
            label="Default City"
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="e.g. Pune"
          />

          <div className={styles.actions}>
            <Button type="submit" loading={saving}>
              Save Profile
            </Button>
          </div>
        </form>
      </Card>
    </motion.div>
  );
}
