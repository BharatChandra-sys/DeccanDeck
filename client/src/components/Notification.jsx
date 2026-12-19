import { useSyncExternalStore } from 'react';
import { getNotification, subscribe } from '../services/notifications.js';
import { Icon } from './Icon.jsx';

export function Notification() {
  const notification = useSyncExternalStore(subscribe, getNotification);
  return (
    <div
      role="status"
      aria-label="Notification"
      className="pointer-events-none fixed inset-x-5 bottom-6 z-10 flex justify-center"
    >
      {notification && (
        <p className="flex items-center gap-2.5 rounded-md bg-ink px-4 py-3 text-small font-medium text-canvas shadow-lg">
          <Icon name="check" className="size-4" />
          {notification.message}
        </p>
      )}
    </div>
  );
}
