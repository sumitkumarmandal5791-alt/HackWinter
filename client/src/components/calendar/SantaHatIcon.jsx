export default function SantaHatIcon({ className = '', size = 16 }) {
  const height = Math.round((size * 13) / 16);
  return (
    <svg
      width={size}
      height={height}
      viewBox="0 0 24 20"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {/* Red cap */}
      <path
        d="M4 14C4.8 7.5 9.2 3.2 14.4 3.4C17.4 3.5 19.6 5.2 20.6 8.2L17.8 9.2C17.2 7.8 16 7.1 14.6 7.2C12.8 7.3 11.4 9.5 11.2 14H4Z"
        fill="#B7192D"
      />
      {/* Pom-pom */}
      <circle cx="20.4" cy="9.4" r="2.3" fill="#FFF9F2" stroke="#D4CFC9" strokeWidth="0.9" />
      {/* Fluffy cuff */}
      <rect
        x="2.2"
        y="13.2"
        width="13.6"
        height="4.2"
        rx="2.1"
        fill="#FFF9F2"
        stroke="#D4CFC9"
        strokeWidth="0.9"
      />
    </svg>
  );
}
