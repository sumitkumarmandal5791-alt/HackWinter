import { useEffect, useMemo, useState } from 'react';
import styles from './Snowfall.module.css';

function buildFlakes(count) {
  return Array.from({ length: count }, (_, i) => {
    const seed = (i * 9301 + 49297) % 233280;
    const rand = seed / 233280;
    const size = 2 + Math.round((i % 4) * 0.9);
    const left = ((i * 37 + Math.round(rand * 19)) % 98) + 1;
    const duration = 9 + (i % 7) * 2.1;
    const delay = -((i * 1.37) % duration);
    const drift = ((i % 2 === 0 ? 1 : -1) * (12 + (i % 5) * 6)) + 'px';
    const opacity = 0.35 + ((i % 5) * 0.11);
    return { id: i, size, left, duration, delay, drift, opacity };
  });
}

/**
 * Lightweight CSS-animated snowfall.
 * Limits particle count, reduces density on mobile, pauses when tab is hidden,
 * and disables automatically under prefers-reduced-motion.
 */
export default function Snowfall({ desktopCount = 28, mobileCount = 14 }) {
  const [isMobile, setIsMobile] = useState(
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [paused, setPaused] = useState(
    typeof document !== 'undefined' ? document.hidden : false
  );

  useEffect(() => {
    function handleResize() {
      setIsMobile(window.innerWidth < 768);
    }
    function handleVisibility() {
      setPaused(document.hidden);
    }

    window.addEventListener('resize', handleResize);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  const flakes = useMemo(
    () => buildFlakes(isMobile ? mobileCount : desktopCount),
    [isMobile, mobileCount, desktopCount]
  );

  return (
    <div
      aria-hidden="true"
      className={`${styles.layer} ${paused ? styles.paused : ''}`}
    >
      {flakes.map((f) => (
        <span
          key={f.id}
          className={styles.flake}
          style={{
            left: `${f.left}%`,
            width: `${f.size}px`,
            height: `${f.size}px`,
            opacity: f.opacity,
            animationDuration: `${f.duration}s`,
            animationDelay: `${f.delay}s`,
            '--snow-drift': f.drift,
          }}
        />
      ))}
    </div>
  );
}
