'use client'

import { BellIcon } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { EmptyState } from '@/components/shared/page'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { routes } from '@/config/routes'
import { selectUnread } from '@/state/selectors'
import { useWorkspace } from '@/state/workspace-provider'
import { NotificationList } from './notification-list'

export function NotificationBell() {
  const { state, run } = useWorkspace()
  const [open, setOpen] = useState(false)
  const [filter, setFilter] = useState('all')
  const unread = selectUnread(state)
  const shown = (filter === 'unread' ? unread : state.notifications).slice(0, 5)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          aria-label={`Notifications, ${unread.length} unread`}
        >
          <BellIcon />
          {unread.length > 0 && (
            <span
              aria-hidden
              className="absolute -top-0.5 -right-0.5 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-destructive px-1 text-[11px] font-semibold text-white"
            >
              {unread.length}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        aria-label="Notifications"
        className="w-[min(400px,calc(100vw-24px))] p-0"
      >
        <div className="flex items-center justify-between border-b px-5 py-3">
          <h2 className="font-semibold">Notifications</h2>
          <Button
            variant="ghost"
            size="sm"
            disabled={unread.length === 0}
            onClick={() => run({ type: 'notification.read', ids: 'all' })}
          >
            Mark all read
          </Button>
        </div>
        <Tabs value={filter} onValueChange={setFilter} className="px-5 pt-3">
          <TabsList aria-label="Show">
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="unread">Unread ({unread.length})</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="max-h-[55svh] overflow-y-auto">
          {shown.length > 0 ? (
            <NotificationList notifications={shown} onOpen={() => setOpen(false)} />
          ) : (
            <EmptyState title="You are all caught up" />
          )}
        </div>
        <div className="border-t p-2">
          <Button asChild variant="ghost" className="w-full">
            <Link href={routes.notifications} onClick={() => setOpen(false)}>
              View all
            </Link>
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
