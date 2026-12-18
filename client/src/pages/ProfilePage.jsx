import { useEffect, useState } from 'react';
import { api } from '../api/apiClient';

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
    return <div className="text-center py-12 text-stone-500">Loading profile...</div>;
  }

  return (
    <div className="max-w-lg mx-auto rounded-2xl border border-stone-200 bg-white p-6 shadow-sm space-y-5">
      <h1 className="text-2xl font-bold text-stone-900">My Profile</h1>
      {error && (
        <div role="alert" className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-800">
          {error}
        </div>
      )}
      {saved && (
        <div role="status" className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-sm text-emerald-800">
          {saved}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">Email</label>
          <input
            type="email"
            disabled
            value={email}
            className="w-full rounded-lg border border-stone-200 bg-stone-100 px-3 py-2 text-sm text-stone-600"
          />
        </div>

        <div>
          <label htmlFor="prof-name" className="block text-xs font-semibold text-stone-700 mb-1">
            Display Name *
          </label>
          <input
            id="prof-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="prof-city" className="block text-xs font-semibold text-stone-700 mb-1">
            Default City (for cross-city exchanges)
          </label>
          <input
            id="prof-city"
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="e.g. Pune"
            className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2 rounded-lg bg-red-700 text-white text-sm font-semibold hover:bg-red-800 disabled:opacity-50 cursor-pointer"
        >
          {saving ? 'Saving...' : 'Save Profile'}
        </button>
      </form>
    </div>
  );
}
