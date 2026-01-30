import React, { useEffect, useState } from 'react';
import { Notification, type NotificationProps } from './Notification';
import styles from './NotificationCenter.module.scss';

export interface NotificationCenterProps {
  notifications: Omit<NotificationProps, 'onDismiss'>[];
  className?: string;
  itemClassName?: string;
  dismissible?: boolean;
}

const NotificationCenter: React.FC<NotificationCenterProps> = ({
  notifications,
  className = '',
  itemClassName = '',
  dismissible = true,
}) => {
  const [visibleNotifications, setVisibleNotifications] = useState(notifications);

  useEffect(() => {
    setVisibleNotifications(notifications);
  }, [notifications]);

  const handleDismiss = (idToRemove: string) => {
    setVisibleNotifications((prev) => prev.filter((n) => n.id !== idToRemove));
  };

  return (
    <div className={`${styles.center} ${className}`}>
      {visibleNotifications.map((notif) => (
        <Notification
          key={notif.id}
          {...notif}
          onDismiss={dismissible ? () => handleDismiss(notif.id!) : undefined}
          className={`${styles.fadeIn} ${itemClassName}`}
        />
      ))}
    </div>
  );
};

export default NotificationCenter;
