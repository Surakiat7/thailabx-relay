'use client'

import Link from 'next/link'
import type { RelayNotification } from '@/domain/models'
import { bangkokTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useWorkspace } from '@/state/workspace-provider'
import { eventActions, eventLabels, targetHref } from './labels'

export function NotificationList({
  notifications,
  onOpen,
}: {
  notifications: RelayNotification[]
  onOpen?: () => void
}) {
  const { state, run } = useWorkspace()
  return (
    <ul className="divide-y">
      {notifications.map((notice) => {
        const factory = state.factories.find((f) => f.id === notice.factoryId)
        const href = targetHref(notice.target, state)
        const unread = notice.readAt === null
        const read = () => run({ type: 'notification.read', ids: [notice.id] })
        return (
          <li
            key={notice.id}
            data-unread={unread}
            className={cn('relative grid gap-1 px-5 py-3.5', unread && 'bg-accent/50')}
          >
            <p className="flex items-center gap-2 font-medium">
              {unread && (
                <span className="size-2 rounded-full bg-primary">
                  <span className="sr-only">Unread</span>
                </span>
              )}
              {eventLabels[notice.type]}
              {notice.resolvedAt !== null && (
                <span className="text-xs font-normal text-success">Resolved</span>
              )}
            </p>
            <p className="wrap-anywhere">{notice.reason}</p>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>
                {factory?.title ?? 'Workspace'} · {bangkokTime(notice.createdAt)}
              </span>
              {href ? (
                <Link
                  href={href}
                  onClick={() => {
                    read()
                    onOpen?.()
                  }}
                  className="font-medium text-primary hover:underline"
                >
                  {eventActions[notice.type]}
                </Link>
              ) : (
                <span className="flex gap-2">
                  No longer available
                  {unread && (
                    <button
                      type="button"
                      className="font-medium text-primary hover:underline"
                      onClick={read}
                    >
                      Mark read
                    </button>
                  )}
                </span>
              )}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
