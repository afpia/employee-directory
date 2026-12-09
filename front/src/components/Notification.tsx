import { useEffect } from 'react';
import { Icon } from './Icon';

interface NotificationProps {
  message: string;
  onDismiss: () => void;
}

export function Notification({ message, onDismiss }: NotificationProps) {
  useEffect(() => {
    const timeout = window.setTimeout(onDismiss, 6000);

    return () => window.clearTimeout(timeout);
  }, [message, onDismiss]);

  return (
    <div className="toast" role="status">
      <Icon name="check" />
      {message}

      <button className="icon-button" aria-label="Скрыть уведомление" onClick={onDismiss}>
        <Icon name="close" size={16} />
      </button>
    </div>
  );
}
