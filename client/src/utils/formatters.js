export function formatCurrency(amount, currency = 'INR') {
  if (amount === undefined || amount === null) return '';
  return `${currency} ${amount}`;
}

export function formatShortDate(iso) {
  if (!iso) return null;
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return null;
  return new Date(ts).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(iso) {
  if (!iso) return null;
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return null;
  return new Date(ts).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function statusBadgeTone(status) {
  if (status === 'OPEN') return 'gold';
  if (status === 'DRAWN') return 'forest';
  if (status === 'COMPLETED') return 'neutral';
  return 'neutral';
}

export function formatCountdownLabel(iso, prefix = 'In') {
  if (!iso) return null;
  const target = Date.parse(iso);
  if (Number.isNaN(target)) return null;
  const diffMs = target - Date.now();
  const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  if (days < 0) return 'Past due';
  if (days === 0) return 'Today';
  if (days === 1) return `${prefix} 1 day`;
  return `${prefix} ${days} days`;
}
