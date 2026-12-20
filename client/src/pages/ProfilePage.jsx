import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowLeft, Gift, MapPin, ShieldCheck, Sparkles } from 'lucide-react';
import { api } from '../api/apiClient';
import { pageVariants } from '../animations/motion/variants';
import { Alert, Badge } from '../components/common';
import ornamentArt from '../assets/illustrations/profile-ornament.webp';
import styles from './ProfilePage.module.css';

export default function ProfilePage() {
  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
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
        setAddress(res.user?.address || '');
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
        ...(address.trim() ? { address: address.trim() } : {}),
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
      <div className={styles.layout}>
        <section className={styles.leftColumn} aria-label="User profile settings">
          <div className={styles.profileCard}>
            <div className={styles.topRow}>
              <Link to="/dashboard" className={styles.backLink}>
                <ArrowLeft size={14} aria-hidden="true" />
                Back to Dashboard
              </Link>
              <span className={styles.sealChip}>
                <Gift size={13} aria-hidden="true" />
                Account Settings
              </span>
            </div>

            <div className={styles.cardHeader}>
              <div className={styles.titleRow}>
                <h1 className={styles.title}>Profile &amp; Preferences</h1>
                {city.trim() && (
                  <Badge tone="sage" className={styles.cityBadge}>
                    <MapPin size={12} aria-hidden="true" />
                    {city.trim()}
                  </Badge>
                )}
              </div>
              <p className={styles.subtitle}>
                Keep your display name and default shipping city up to date for cross-city gift exchanges.
              </p>
            </div>

            <form onSubmit={handleSave} className={styles.form}>
              {error && <Alert tone="error">{error}</Alert>}
              {saved && <Alert tone="success">{saved}</Alert>}

              <div className={styles.fieldGroup}>
                <label htmlFor="prof-email" className={styles.fieldLabel}>
                  Email
                </label>
                <input
                  id="prof-email"
                  type="email"
                  disabled
                  value={email}
                  className={`${styles.textInput} ${styles.disabledInput}`}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label htmlFor="prof-name" className={styles.fieldLabel}>
                  Display Name *
                </label>
                <input
                  id="prof-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your display name"
                  className={styles.textInput}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label htmlFor="prof-city" className={styles.fieldLabel}>
                  Default City
                </label>
                <input
                  id="prof-city"
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Pune"
                  className={styles.textInput}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label htmlFor="prof-address" className={styles.fieldLabel}>
                  Default Shipping Address
                </label>
                <textarea
                  id="prof-address"
                  rows={2}
                  maxLength={240}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House/Flat No., Street, Landmark, PIN Code (only visible to your Secret Santa)"
                  className={`${styles.textInput} ${styles.textareaInput}`}
                />
              </div>

              <button type="submit" disabled={saving} className={styles.primaryBtn}>
                {saving ? 'Saving Profile…' : 'Save Profile'}
              </button>
            </form>

            <div className={styles.footerNote}>
              <ShieldCheck size={14} aria-hidden="true" />
              <span>Your Secret Santa sees this name and city once names are drawn.</span>
            </div>
          </div>
        </section>

        <aside className={styles.rightColumn} aria-label="Seasonal greeting artwork">
          <div className={styles.artworkOuterFrame}>
            <span className={styles.cornerTopLeft} aria-hidden="true" />
            <span className={styles.cornerTopRight} aria-hidden="true" />
            <span className={styles.cornerBottomLeft} aria-hidden="true" />
            <span className={styles.cornerBottomRight} aria-hidden="true" />

            <div className={styles.artworkInnerMat}>
              <img
                src={ornamentArt}
                alt="Merry Christmas & Happy New Year ornament silhouette illustration"
                className={styles.artworkImage}
              />
              <div className={styles.artworkCaption}>
                <Sparkles size={13} aria-hidden="true" />
                <span>Secret Santa, Sorted · Season 2027</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </motion.div>
  );
}
