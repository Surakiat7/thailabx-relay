'use client'

import { MenuIcon, SearchIcon } from 'lucide-react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useState, type ReactNode } from 'react'
import { DemoBadge } from '@/components/shared/status-badge'
import { Button } from '@/components/ui/button'
import { SheetContent } from '@/components/shared/overlays'
import { Sheet, SheetDescription, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { routeFromHash, routes } from '@/config/routes'
import { HandoffProvider } from '@/features/handoff/handoff-provider'
import { NotificationBell } from '@/features/notifications/notification-bell'
import { GlobalSearch } from '@/features/search/global-search'
import { cn } from '@/lib/utils'
import { useWorkspace } from '@/state/workspace-provider'
import { SidebarContent } from './sidebar'

const names: Record<string, string> = {
  overview: 'Overview',
  factories: 'Factory Studio',
  models: 'AI models',
  mcp: 'MCP servers',
  accounts: 'Accounts',
  artifacts: 'Artifacts',
  context: 'Context',
  wiki: 'LLM Wiki',
  orchestrator: 'Orchestrator',
  traces: 'Agent traces',
  advisor: 'Advisor',
  notifications: 'Notifications',
  settings: 'Settings',
  help: 'Help & guides',
  new: 'Create factory',
  workflow: 'Workflow',
  outputs: 'Outputs',
  runs: 'Runs',
}

function Breadcrumbs() {
  const { state } = useWorkspace()
  const parts = usePathname().split('/').filter(Boolean)
  const crumbs = parts.map((part, index) => ({
    href: `/${parts.slice(0, index + 1).join('/')}`,
    label:
      state.factories.find((f) => f.id === decodeURIComponent(part))?.title ??
      names[part] ??
      'Not found',
  }))
  if (crumbs.length === 0) crumbs.push({ href: routes.home, label: 'Factory Studio' })
  return (
    <nav aria-label="Breadcrumb" className="hidden min-w-0 flex-1 shell:block">
      <ol className="flex min-w-0 items-center gap-2 text-muted-foreground">
        <li>{state.workspace.name}</li>
        {crumbs.map((crumb, index) => (
          <li key={crumb.href} className="flex min-w-0 items-center gap-2">
            <span aria-hidden>/</span>
            {index === crumbs.length - 1 ? (
              <span aria-current="page" className="truncate font-medium text-foreground">
                {crumb.label}
              </span>
            ) : (
              <Link href={crumb.href} className="truncate hover:text-foreground">
                {crumb.label}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}

/** Translates the private preview's fragment links on load, Back and Forward. */
function useHashRoutes() {
  const router = useRouter()
  useEffect(() => {
    const translate = () => {
      const target = routeFromHash(window.location.hash)
      if (target) router.replace(target)
    }
    translate()
    window.addEventListener('hashchange', translate)
    return () => window.removeEventListener('hashchange', translate)
  }, [router])
}

export function WorkspaceShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const [searching, setSearching] = useState(false)
  useHashRoutes()
  return (
    <HandoffProvider>
      <a
        href="#main"
        className="sr-only z-50 rounded-md bg-primary px-3 py-2 text-white focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-20 hidden border-r shell:block',
          collapsed ? 'w-17' : 'w-56',
        )}
      >
        <SidebarContent collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
      </aside>
      <div className={cn('min-w-0', collapsed ? 'shell:pl-17' : 'shell:pl-56')}>
        <header className="sticky top-0 z-10 flex h-[63px] items-center gap-2 border-b bg-background px-4 shell:px-8.5">
          <Sheet open={drawer} onOpenChange={setDrawer}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="shell:hidden"
                aria-label="Open navigation"
              >
                <MenuIcon />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-64 gap-0 p-0">
              <SheetTitle className="sr-only">Navigation</SheetTitle>
              <SheetDescription className="sr-only">Pages in this workspace</SheetDescription>
              <SidebarContent onNavigate={() => setDrawer(false)} />
            </SheetContent>
          </Sheet>
          <Breadcrumbs />
          <div className="ml-auto flex items-center gap-2">
            <Button
              variant="outline"
              onClick={() => setSearching(true)}
              className="text-muted-foreground max-cards:size-9 max-cards:p-0"
              aria-label="Search the workspace"
            >
              <SearchIcon />
              <span className="max-cards:hidden">Search</span>
              <kbd className="rounded border bg-muted px-1.5 font-sans text-xs max-cards:hidden">
                Ctrl K
              </kbd>
            </Button>
            <DemoBadge />
            <NotificationBell />
          </div>
        </header>
        <main
          id="main"
          tabIndex={-1}
          className="mx-auto grid max-w-[1600px] grid-cols-[minmax(0,1fr)] gap-6 px-4 py-6 outline-none shell:px-8.5"
        >
          {children}
        </main>
      </div>
      <GlobalSearch open={searching} onOpenChange={setSearching} />
    </HandoffProvider>
  )
}
