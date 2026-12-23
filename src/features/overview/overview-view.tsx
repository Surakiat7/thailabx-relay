'use client'

import { ArrowRightLeftIcon, PlusIcon } from 'lucide-react'
import Link from 'next/link'
import { EmptyState, PageHeader, Panel } from '@/components/shared/page'
import { Button } from '@/components/ui/button'
import { routes } from '@/config/routes'
import { originLabel } from '@/domain/handoff'
import { AccountCards } from '@/features/accounts/account-cards'
import { useAccountDialogs } from '@/features/accounts/use-account-dialogs'
import { useHandoff } from '@/features/handoff/handoff-provider'
import { ItemIcon } from '@/features/items/item-icon'
import { TraceTable } from '@/features/traces/trace-table'
import { relativeTime } from '@/lib/format'
import { selectItems, selectTraces } from '@/state/selectors'
import { useWorkspace } from '@/state/workspace-provider'
import { OrchestrationMap } from './orchestration-map'

const viewAll = (href: string, label: string) => (
  <Link href={href} aria-label={label} className="shrink-0 text-primary hover:underline">
    View all
  </Link>
)

export function OverviewView() {
  const { state, now } = useWorkspace()
  const { pick, add, dialogs } = useAccountDialogs()
  const openHandoff = useHandoff()
  return (
    <>
      <PageHeader
        title="Overview"
        description="Your AI accounts, artifacts, and agent activity in one place."
        actions={
          <>
            <Button variant="outline" onClick={() => openHandoff()}>
              <ArrowRightLeftIcon /> Handoff
            </Button>
            <Button onClick={() => add()}>
              <PlusIcon /> Add account
            </Button>
          </>
        }
      />
      <section className="grid gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">AI accounts</h2>
          <Link href={routes.accounts()} className="text-primary hover:underline">
            Manage accounts
          </Link>
        </div>
        {state.profiles.length > 0 ? (
          <AccountCards onPick={pick} />
        ) : (
          <Panel>
            <EmptyState
              title="No accounts yet"
              action={<Button onClick={() => add()}>Add your first account</Button>}
            >
              Add the AI accounts you use, so work can be labelled and handed over.
            </EmptyState>
          </Panel>
        )}
      </section>
      <div className="grid gap-5 wide:grid-cols-[1.88fr_1fr]">
        <Panel
          title="Agent orchestration"
          action={
            <Link href={routes.orchestrator} className="shrink-0 text-primary hover:underline">
              Open map
            </Link>
          }
          bodyClassName="p-0"
        >
          <OrchestrationMap />
        </Panel>
        <Panel
          title="Recent artifacts"
          action={viewAll(routes.artifacts(), 'View all artifacts')}
          bodyClassName="p-0"
        >
          {selectItems(state, 'artifact').length === 0 && (
            <EmptyState title="No artifacts yet">Saved work appears here.</EmptyState>
          )}
          <ul aria-label="Recent artifacts" className="divide-y">
            {selectItems(state, 'artifact')
              .slice(0, 5)
              .map((item) => (
                <li key={item.id}>
                  <Link
                    href={routes.artifacts(item.id)}
                    className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-5 py-3 hover:bg-muted"
                  >
                    <ItemIcon item={item} className="size-4.5 text-muted-foreground" />
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{item.title}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {originLabel(item.origin)}
                      </span>
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {relativeTime(item.updatedAt, now)}
                    </span>
                  </Link>
                </li>
              ))}
          </ul>
        </Panel>
      </div>
      <Panel
        title="Recent traces"
        action={viewAll(routes.traces(), 'View all traces')}
        bodyClassName="p-0"
      >
        {state.traces.length > 0 ? (
          <TraceTable traces={selectTraces(state).slice(0, 4)} />
        ) : (
          <EmptyState title="No traces yet">Run a factory to create one.</EmptyState>
        )}
      </Panel>
      {dialogs}
    </>
  )
}

export function OrchestratorView() {
  const { state } = useWorkspace()
  return (
    <>
      <PageHeader title="Orchestrator" description="Choose an agent to see its traces." />
      <Panel bodyClassName="p-0 overflow-hidden rounded-panel">
        <OrchestrationMap height="h-[min(60svh,560px)]" />
      </Panel>
      <Panel
        title="All agent runs"
        action={viewAll(routes.traces(), 'View all traces')}
        bodyClassName="p-0"
      >
        <TraceTable traces={selectTraces(state)} />
      </Panel>
    </>
  )
}
