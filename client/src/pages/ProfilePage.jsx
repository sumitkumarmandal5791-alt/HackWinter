import { useEffect, useState } from 'react';
import { api } from '../api/apiClient';
import { Alert, Button, Card, Input } from '../components/common';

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
    return <div style={{ padding: '2.5rem', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading profile...</div>;
  }

  return (
    <div style={{ maxWidth: '540px', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div>
        <h1 style={{ fontSize: '1.6rem', fontWeight: 700 }}>Profile</h1>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
          Keep your display name and default shipping city up to date.
        </p>
      </div>

      <Card>
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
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

          <div>
            <Button type="submit" loading={saving}>
              Save Profile
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
