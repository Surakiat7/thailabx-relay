'use client'

import { EmptyState, Notice, Panel } from '@/components/shared/page'
import type { FactoryInstance } from '@/domain/models'
import { useUrlParams } from '@/lib/use-url-params'
import { selectRuns } from '@/state/selectors'
import { useWorkspace } from '@/state/workspace-provider'
import { RunDetail } from './run-detail'
import { RunTable } from './run-table'

export function RunsView({ factory }: { factory: FactoryInstance }) {
  const { state } = useWorkspace()
  const id = useUrlParams().get('run')
  const runs = selectRuns(state, factory.id)
  const open = runs.find((r) => r.id === id)
  return (
    <>
      {id && !open && <Notice tone="warning">That run is not in this demo session.</Notice>}
      {open && <RunDetail key={open.id} run={open} />}
      <Panel title="Runs" bodyClassName="p-0">
        {runs.length > 0 ? (
          <RunTable runs={runs} />
        ) : (
          <EmptyState title="No runs yet">Choose Run demo to start one.</EmptyState>
        )}
      </Panel>
    </>
  )
}
