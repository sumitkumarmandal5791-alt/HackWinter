import styles from './Avatar.module.css';

const TONES = ['forest', 'gold', 'red', 'neutral'];

function getInitials(name) {
  if (!name || typeof name !== 'string') return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function pickTone(name = '') {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return TONES[hash % TONES.length];
}

export default function Avatar({ name, size = 'md', tone }) {
  const resolvedTone = tone || pickTone(name);
  return (
    <span
      aria-hidden="true"
      className={`${styles.avatar} ${styles[size] || styles.md} ${styles[resolvedTone]}`}
    >
      {getInitials(name)}
    </span>
  );
}
