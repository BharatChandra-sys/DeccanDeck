import { useSearchParams } from 'react-router';
import {
  Button,
  cardClass,
  EmptyState,
  ErrorMessage,
  Pagination,
  QueryState,
  Segments,
} from '../../components/ui.jsx';
import { useTitle } from '../../services/useTitle.js';
import { useMarkAsRead, useNotifications } from './myQueries.js';
import { NotificationItem } from './NotificationItem.jsx';

export function NotificationsPage() {
  useTitle('Notifications');
  const [params, setParams] = useSearchParams();
  const show = params.get('show') === 'unread' ? 'unread' : 'all';
  const page = Number(params.get('page')) || 1;
  const notifications = useNotifications(`unread=${show === 'unread'}&page=${page}`);
  const markAsRead = useMarkAsRead();

  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="text-page">Notifications</h1>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segments
          label="Show"
          options={{ all: 'All', unread: 'Unread' }}
          value={show}
          onChange={(next) => setParams(next === 'unread' ? { show: next } : {})}
        />
        <Button
          variant="secondary"
          disabled={markAsRead.isPending || !notifications.data?.unreadCount}
          onClick={() => markAsRead.mutate()}
        >
          Mark all as read
        </Button>
      </div>
      <ErrorMessage error={markAsRead.error} />
      <QueryState query={notifications}>
        {({ notifications: items, pagination }) => (
          <>
            {items.length === 0 ? (
              <EmptyState title={show === 'unread' ? 'You are up to date' : 'No notifications yet'}>
                <p>
                  You will hear about issues assigned to you, replies and status changes on issues
                  you are part of, and changes to your role in a project.
                </p>
              </EmptyState>
            ) : (
              <ul className={`${cardClass} divide-y divide-line overflow-hidden`}>
                {items.map((item) => (
                  <NotificationItem key={item.id} item={item} />
                ))}
              </ul>
            )}
            <Pagination
              pagination={pagination}
              onChange={(next) => setParams({ ...(show === 'unread' && { show }), page: next })}
            />
          </>
        )}
      </QueryState>
    </div>
  );
}
