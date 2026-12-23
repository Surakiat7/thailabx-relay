'use client'

import Link from 'next/link'
import { useState } from 'react'
import { SelectField } from '@/components/shared/fields'
import { EmptyState, PageHeader, Panel } from '@/components/shared/page'
import { Button } from '@/components/ui/button'
import { routes } from '@/config/routes'
import { notificationTypes } from '@/domain/models'
import { useUrlParams } from '@/lib/use-url-params'
import { selectUnread } from '@/state/selectors'
import { useWorkspace } from '@/state/workspace-provider'
import { eventLabels } from './labels'
import { NotificationList } from './notification-list'

const PAGE = 10

export function NotificationsView() {
  const { state, run } = useWorkspace()
  const url = useUrlParams()
  const [limit, setLimit] = useState(PAGE)
  const [event, factory, show] = [url.get('event'), url.get('factory'), url.get('show')]
  const visible = state.notifications.filter(
    (n) =>
      (!event || n.type === event) &&
      (!factory || (n.factoryId ?? 'workspace') === factory) &&
      (show !== 'unread' || n.readAt === null),
  )
  return (
    <>
      <PageHeader
        title="Notifications"
        description="Kept in this session. No email is sent."
        actions={
          <>
            <Button
              variant="outline"
              disabled={selectUnread(state).length === 0}
              onClick={() => run({ type: 'notification.read', ids: 'all' })}
            >
              Mark all read
            </Button>
            <Button asChild variant="outline">
              <Link href={routes.notificationSettings}>Notification settings</Link>
            </Button>
          </>
        }
      />
      <div className="grid gap-3 cards:grid-cols-3">
        <SelectField label="Show" value={show} onChange={(e) => url.set({ show: e.target.value })}>
          <option value="">All</option>
          <option value="unread">Unread</option>
        </SelectField>
        <SelectField
          label="Event"
          value={event}
          onChange={(e) => url.set({ event: e.target.value })}
        >
          <option value="">All events</option>
          {notificationTypes.map((t) => (
            <option key={t} value={t}>
              {eventLabels[t]}
            </option>
          ))}
        </SelectField>
        <SelectField
          label="Factory"
          value={factory}
          onChange={(e) => url.set({ factory: e.target.value })}
        >
          <option value="">All factories</option>
          <option value="workspace">Workspace</option>
          {state.factories.map((f) => (
            <option key={f.id} value={f.id}>
              {f.title}
            </option>
          ))}
        </SelectField>
      </div>
      <Panel bodyClassName="p-0">
        {visible.length > 0 ? (
          <NotificationList notifications={visible.slice(0, limit)} />
        ) : (
          <EmptyState title="No notifications here" />
        )}
        {visible.length > limit && (
          <div className="border-t p-3 text-center">
            <Button variant="outline" onClick={() => setLimit((l) => l + PAGE)}>
              Show more
            </Button>
          </div>
        )}
      </Panel>
    </>
  )
}
