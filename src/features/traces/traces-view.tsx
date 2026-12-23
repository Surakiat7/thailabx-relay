'use client'

import Link from 'next/link'
import { SearchField, SelectField } from '@/components/shared/fields'
import { EmptyState, Notice, PageHeader, Panel } from '@/components/shared/page'
import { StatusBadge } from '@/components/shared/status-badge'
import { Button } from '@/components/ui/button'
import { SheetContent } from '@/components/shared/overlays'
import { Sheet, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { routes } from '@/config/routes'
import { elapsedMs, failedSpan, leafUsage, traceTokens } from '@/domain/traces'
import { bangkokTime, describeUnits, duration } from '@/lib/format'
import { useUrlParams } from '@/lib/use-url-params'
import { selectTraces } from '@/state/selectors'
import { useWorkspace } from '@/state/workspace-provider'
import { TraceTable } from './trace-table'
import { TraceTimeline } from './trace-timeline'

const statuses = {
  running: 'Running',
  waiting: 'Waiting',
  completed: 'Completed',
  failed: 'Failed',
  cancelled: 'Cancelled',
}

export function TracesView() {
  const { state, now } = useWorkspace()
  const url = useUrlParams()
  const traces = selectTraces(state)
  const [query, agent, status, openId] = ['q', 'agent', 'status', 'trace'].map(url.get) as [
    string,
    string,
    string,
    string,
  ]
  const agents = [...new Set(traces.map((t) => t.agent))].sort()
  const visible = traces.filter(
    (t) =>
      t.task.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()) &&
      (!agent || t.agent === agent) &&
      (!status || t.status === status),
  )
  const open = traces.find((t) => t.id === openId)
  const failure = open ? failedSpan(open) : null
  const run = state.runs.find((r) => r.id === open?.runId)
  const tokens = open ? traceTokens(open) : null
  const { tokens: _counted, ...otherUnits } = leafUsage(open?.spans ?? [])
  const keepFilters = (id: string) => {
    const params = new URLSearchParams({ q: query, agent, status, trace: id })
    for (const [key, value] of [...params]) if (!value) params.delete(key)
    return `/traces?${params}`
  }
  return (
    <>
      <PageHeader
        title="Agent traces"
        description="What each agent did, step by step. All entries are samples."
      />
      {openId && !open && <Notice tone="warning">That trace is not in this demo session.</Notice>}
      <div className="flex flex-wrap gap-3">
        <SearchField
          label="Search tasks"
          value={query}
          onChange={(e) => url.set({ q: e.target.value })}
        />
        <SelectField
          hideLabel
          label="Agent"
          className="flex-1 cards:max-w-48"
          value={agent}
          onChange={(e) => url.set({ agent: e.target.value })}
        >
          <option value="">All agents</option>
          {agents.map((a) => (
            <option key={a}>{a}</option>
          ))}
        </SelectField>
        <SelectField
          hideLabel
          label="Status"
          className="flex-1 cards:max-w-48"
          value={status}
          onChange={(e) => url.set({ status: e.target.value })}
        >
          <option value="">All statuses</option>
          {Object.entries(statuses).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </SelectField>
        {(query || agent || status) && (
          <Button variant="ghost" onClick={() => url.set({ q: null, agent: null, status: null })}>
            Clear filters
          </Button>
        )}
      </div>
      <Panel bodyClassName="p-0">
        {visible.length > 0 ? (
          <TraceTable traces={visible} hrefFor={(t) => keepFilters(t.id)} />
        ) : (
          <EmptyState title="No matching traces" />
        )}
      </Panel>
      {open && (
        <Sheet open onOpenChange={(isOpen) => !isOpen && url.set({ trace: null, span: null })}>
          <SheetContent className="w-full gap-0 overflow-y-auto sm:max-w-xl">
            <SheetHeader className="pr-12">
              <SheetTitle className="text-lg wrap-anywhere">{open.task}</SheetTitle>
              <SheetDescription>
                {open.agent} · Started {bangkokTime(open.startedAt)}
              </SheetDescription>
            </SheetHeader>
            <div className="grid min-w-0 gap-4 px-4 pb-6">
              <dl className="grid grid-cols-3 gap-3 rounded-lg bg-muted p-3">
                <div>
                  <dt className="text-xs text-muted-foreground">Status</dt>
                  <dd className="mt-1">
                    <StatusBadge status={open.status} />
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Duration</dt>
                  <dd className="mt-1 font-medium">{duration(elapsedMs(open, now))}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Tokens</dt>
                  <dd className="mt-1 font-medium">
                    {tokens?.toLocaleString('en-US') ?? 'Not reported'}
                  </dd>
                </div>
              </dl>
              {Object.keys(otherUnits).length > 0 && (
                <p className="text-xs text-muted-foreground">
                  Also used {describeUnits(otherUnits)}. Cost is unavailable in the demo.
                </p>
              )}
              {failure && (
                <Notice tone="danger">
                  <strong className="font-semibold">Stopped at “{failure.name}”.</strong>{' '}
                  {failure.detail}
                </Notice>
              )}
              {run && (
                <Button asChild variant="outline">
                  <Link href={routes.run(run.factoryId, run.id)}>Open the factory run</Link>
                </Button>
              )}
              <TraceTimeline trace={open} highlight={url.get('span') || undefined} />
            </div>
          </SheetContent>
        </Sheet>
      )}
    </>
  )
}
