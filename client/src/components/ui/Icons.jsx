export function EnvelopeIcon({ size = 18, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <rect x="3" y="5" width="18" height="14" rx="1.5" />
      <path d="M3.5 6.5 12 13l8.5-6.5" />
    </svg>
  );
}

export function TagIcon({ size = 18, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M4 12.5V5.5A1.5 1.5 0 0 1 5.5 4h7l7.8 7.8a1.5 1.5 0 0 1 0 2.1l-6.4 6.4a1.5 1.5 0 0 1-2.1 0L4 12.5Z" />
      <circle cx="8.5" cy="8.5" r="1.25" />
    </svg>
  );
}

export function KeyIcon({ size = 18, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <circle cx="7.5" cy="12" r="4" />
      <path d="M11.5 12H21" />
      <path d="M17 12v3" />
      <path d="M20 12v2.5" />
    </svg>
  );
}

export function BellIcon({ size = 18, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M6 15.5c0-3.5 1.5-8 6-8s6 4.5 6 8l1.5 2.5H4.5L6 15.5Z" />
      <path d="M10 18a2 2 0 0 0 4 0" />
      <path d="M12 5v2.5" />
    </svg>
  );
}

export function CopyIcon({ size = 16, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <rect x="9" y="9" width="11" height="11" rx="1.5" />
      <path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" />
    </svg>
  );
}

export function PostmarkIcon({ size = 34, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
      className={className}
    >
      <circle cx="20" cy="20" r="16" strokeDasharray="3 2" />
      <circle cx="20" cy="20" r="11.5" />
      <path d="M11 20h18" />
      <path d="M14 15.5h12" />
      <path d="M14 24.5h12" />
    </svg>
  );
}

export function WaxSealIcon({ size = 48, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 56 56"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M28 4c3.5 0 6.2 2.4 9.2 1.6 3.1-.8 6 1.8 6.4 4.8.4 3.1 3.7 4.4 4.7 7.3 1.1 3-.7 6.3 1 9 1.6 2.7.5 6.4-1.8 8.3-2.3 1.9-2 5.4-4.7 7-2.6 1.6-6 .2-8.8 1.4-2.8 1.3-5.9.9-8.8-.2-2.9-1-6 .4-8.4-1.4-2.5-1.7-2.4-5.2-4.8-7.1-2.4-2-3.4-5.6-1.8-8.4 1.6-2.8-.2-6 1-9 1.1-2.9 4.4-4.2 4.8-7.2.4-3 3.3-5.5 6.4-4.7 3 .8 5.6-1.6 9.6-1.6Z"
        fill="currentColor"
      />
      <circle cx="28" cy="28" r="14" stroke="#F4EBDA" strokeWidth="1.4" opacity="0.85" />
      <path
        d="M28 19v18M21 24l14 8M35 24l-14 8"
        stroke="#F4EBDA"
        strokeWidth="1.4"
        strokeLinecap="round"
        opacity="0.85"
      />
    </svg>
  );
}
