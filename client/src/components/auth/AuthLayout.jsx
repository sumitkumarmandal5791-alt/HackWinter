import ChristmasTypewriter from './ChristmasTypewriter';
import VintageTelephone from './VintageTelephone';
import styles from './AuthLayout.module.css';

export default function AuthLayout({ children }) {
  return (
    <div className={styles.page}>
      <div className={styles.shell}>
        {/* Left 50%: Editorial Vintage Christmas Objects */}
        <section className={styles.visualHalf} aria-label="Festive vintage showcase">
          <div className={styles.upperObject}>
            <VintageTelephone />
          </div>
          <div className={styles.lowerObject}>
            <ChristmasTypewriter />
          </div>
        </section>

        {/* Compact mobile-only festive intro above card */}
        <div className={styles.mobileVisual}>
          <VintageTelephone compact />
        </div>

        {/* Right 50%: Warm Ivory Authentication Card */}
        <section className={styles.formHalf} aria-label="Account authentication">
          {children}
        </section>
      </div>
    </div>
  );
}
