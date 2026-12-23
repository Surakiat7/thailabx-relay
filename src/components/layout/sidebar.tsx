'use client'

import {
  CheckIcon,
  ChevronsUpDownIcon,
  CircleHelpIcon,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
  SettingsIcon,
} from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { RelayLogo, RelayWordmark } from '@/components/brand/relay-logo'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { routes } from '@/config/routes'
import { cn } from '@/lib/utils'
import { selectRecommendations } from '@/state/selectors'
import { useWorkspace } from '@/state/workspace-provider'
import { isCurrent, navigation, type NavItem } from './navigation'

type Props = { collapsed?: boolean; onToggle?: () => void; onNavigate?: () => void }

export function SidebarContent({ collapsed = false, onToggle, onNavigate }: Props) {
  const { state, account } = useWorkspace()
  const person = account?.name ?? 'JJ'
  const pathname = usePathname()
  const suggestions = selectRecommendations(state).length

  const link = (item: NavItem) => {
    const current = isCurrent(item.href, pathname)
    const count = item.href === routes.advisor ? suggestions : 0
    return (
      <li key={item.label}>
        <Link
          href={item.href}
          onClick={onNavigate}
          aria-current={current ? 'page' : undefined}
          title={collapsed ? item.label : undefined}
          className={cn(
            'flex h-9 items-center gap-2.5 rounded-md px-2.5 text-sidebar-foreground hover:bg-muted',
            current &&
              'bg-sidebar-accent font-medium text-sidebar-accent-foreground hover:bg-sidebar-accent',
            collapsed && 'justify-center px-0',
          )}
        >
          <item.icon aria-hidden className="size-4.5 shrink-0" />
          <span className={collapsed ? 'sr-only' : 'flex-1'}>{item.label}</span>
          {count > 0 && !collapsed && (
            <span className="rounded-full bg-warning-soft px-1.5 text-xs font-medium text-warning">
              {count}
              <span className="sr-only"> suggestions</span>
            </span>
          )}
        </Link>
      </li>
    )
  }

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto bg-sidebar p-3">
      <div
        className={cn('flex h-10 items-center justify-between px-1', collapsed && 'justify-center')}
      >
        <Link
          href={routes.home}
          onClick={onNavigate}
          aria-label="Relay home"
          className="rounded-lg"
        >
          {collapsed ? <RelayLogo /> : <RelayWordmark />}
        </Link>
      </div>

      <Popover>
        <PopoverTrigger asChild>
          <button
            type="button"
            aria-label="Workspace: thailabx, Personal"
            className={cn(
              'flex items-center gap-2.5 rounded-lg border p-2 text-left hover:bg-muted',
              collapsed && 'justify-center',
            )}
          >
            <span
              aria-hidden
              className="grid size-7 shrink-0 place-items-center rounded-md bg-foreground text-xs font-semibold text-white"
            >
              t
            </span>
            {!collapsed && (
              <>
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block font-medium">{state.workspace.name}</span>
                  <span className="block text-xs text-muted-foreground">Personal</span>
                </span>
                <ChevronsUpDownIcon aria-hidden className="size-4 text-muted-foreground" />
              </>
            )}
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-60 p-3">
          <p className="flex items-center justify-between font-medium">
            {state.workspace.name} <CheckIcon aria-hidden className="size-4 text-primary" />
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            You have one workspace. It holds all of your factories.
          </p>
        </PopoverContent>
      </Popover>

      <nav aria-label="Main" className="grid gap-4">
        {navigation.map((group) => (
          <div key={group.label}>
            <h2
              className={cn(
                'mb-1 px-2.5 text-xs font-medium text-muted-foreground',
                collapsed && 'sr-only',
              )}
            >
              {group.label}
            </h2>
            <ul className="grid gap-0.5">{group.items.map(link)}</ul>
          </div>
        ))}
      </nav>

      <div className="mt-auto grid gap-2 border-t pt-3">
        <nav aria-label="Support">
          <ul className="grid gap-0.5">
            {link({ label: 'Help & guides', href: routes.help, icon: CircleHelpIcon })}
            {link({ label: 'Settings', href: routes.settings, icon: SettingsIcon })}
          </ul>
        </nav>
        <div
          className={cn(
            'flex items-center gap-2.5 px-1.5 py-1',
            collapsed && 'justify-center px-0',
          )}
        >
          <span
            aria-hidden
            className="grid size-8 shrink-0 place-items-center rounded-full bg-accent text-xs font-semibold text-accent-foreground"
          >
            {account ? person.slice(0, 1).toUpperCase() : person}
          </span>
          {!collapsed && (
            <span className="min-w-0 leading-tight">
              <span className="block truncate font-medium">{person}</span>
              <span className="block truncate text-xs text-muted-foreground">
                {account?.email ?? 'Demo mode'}
              </span>
            </span>
          )}
        </div>
        {onToggle && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onToggle}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={collapsed ? '' : 'justify-start'}
          >
            {collapsed ? <PanelLeftOpenIcon /> : <PanelLeftCloseIcon />}
            {!collapsed && 'Collapse'}
          </Button>
        )}
      </div>
    </div>
  )
}
