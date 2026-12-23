'use client'

import Link from 'next/link'
import { EmptyState, PageHeader, Panel } from '@/components/shared/page'
import { Button } from '@/components/ui/button'
import { routes } from '@/config/routes'
import type { Recommendation } from '@/domain/advisor'
import type { WorkspaceState } from '@/domain/models'
import { failedSpan } from '@/domain/traces'
import { selectRecommendations } from '@/state/selectors'
import { useWorkspace } from '@/state/workspace-provider'

function hrefFor(item: Recommendation, state: WorkspaceState) {
  if (item.rule === 'high-usage') return routes.accounts(item.entityId)
  if (item.rule === 'link-only') return routes.artifacts(item.entityId)
  const trace = state.traces.find((t) => t.id === item.entityId)
  return routes.traces({ trace: item.entityId, span: trace ? failedSpan(trace)?.id : null })
}

export function AdvisorView() {
  const { state } = useWorkspace()
  const items = selectRecommendations(state)
  return (
    <>
      <PageHeader
        title="Advisor"
        description="Issues found in this workspace by simple local rules."
      />
      {items.length === 0 ? (
        <Panel>
          <EmptyState title="Nothing needs attention">
            Suggestions return when usage is high, work is link only, or a run fails.
          </EmptyState>
        </Panel>
      ) : (
        <ul aria-label="Suggestions" className="grid gap-4">
          {items.map((item) => (
            <li
              key={item.key}
              className="flex flex-wrap items-center justify-between gap-4 rounded-panel border bg-card p-5 shadow-panel"
            >
              <div className="min-w-0 flex-1 basis-64">
                <h2 className="text-base font-semibold wrap-anywhere">{item.title}</h2>
                <p className="mt-1 text-muted-foreground">{item.why}</p>
              </div>
              <Button asChild variant="outline">
                <Link href={hrefFor(item, state)}>{item.action}</Link>
              </Button>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
