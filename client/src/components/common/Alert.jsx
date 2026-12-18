import { AlertCircle, CheckCircle2, Info, AlertTriangle } from 'lucide-react';
import styles from './Alert.module.css';

const ICONS = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  error: AlertCircle,
};

export default function Alert({ children, tone = 'info', className = '' }) {
  const Icon = ICONS[tone] || Info;
  const role = tone === 'error' || tone === 'warning' ? 'alert' : 'status';

  return (
    <div role={role} className={`${styles.alert} ${styles[tone] || styles.info} ${className}`}>
      <Icon size={18} className={styles.icon} aria-hidden="true" />
      <div className={styles.content}>{children}</div>
    </div>
  );
}
