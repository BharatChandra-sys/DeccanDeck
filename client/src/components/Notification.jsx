import { useSyncExternalStore } from 'react';
import { getNotification, subscribe } from '../services/notifications.js';

export function Notification() {
  const notification = useSyncExternalStore(subscribe, getNotification);
  return (
    <div
      role="status"
      aria-label="Notification"
      className="pointer-events-none fixed inset-x-5 bottom-6 z-10 flex justify-center"
    >
      {notification && (
        <p className="rounded-md bg-ink px-4 py-3 text-sm font-medium text-canvas shadow-lg">
          {notification.message}
        </p>
      )}
    </div>
  );
}
