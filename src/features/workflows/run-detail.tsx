'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { Notice, Panel } from '@/components/shared/page'
import { StatusBadge } from '@/components/shared/status-badge'
import { Button } from '@/components/ui/button'
import { routes } from '@/config/routes'
import type { Approval, Run } from '@/domain/models'
import { isDone, isTerminal } from '@/domain/workflow-runner'
import { cn } from '@/lib/utils'
import { useCommand, useWorkspace } from '@/state/workspace-provider'
import { stageWorker } from './stage-labels'
import { WorkflowGraph } from './workflow-graph'

export function ApprovalCard({ approval }: { approval: Approval }) {
  const command = useCommand()
  const facts = [
    ['Action', approval.operation],
    ['For', approval.target],
    ['Based on', approval.inputSummary],
    ['What happens', approval.effect],
  ]
  return (
    <section
      aria-label="Approval"
      className="grid gap-3 rounded-lg border border-warning/40 bg-warning-soft p-4"
    >
      <h3 className="font-semibold">
        {approval.kind === 'tool' ? 'Allow this simulated action?' : 'Your review is needed'}
      </h3>
      <dl className="grid gap-x-4 gap-y-1.5 cards:grid-cols-[7rem_minmax(0,1fr)]">
        {facts.map(([term, detail]) => (
          <div key={term} className="contents">
            <dt className="text-muted-foreground">{term}</dt>
            <dd className="wrap-anywhere">{detail}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-wrap gap-2">
        <Button
          onClick={() =>
            command({ type: 'approval.decide', id: approval.id, decision: 'approved' }, 'Approved')
          }
        >
          {approval.kind === 'tool' ? 'Allow once' : 'Approve'}
        </Button>
        <Button
          variant="outline"
          onClick={() =>
            command(
              { type: 'approval.decide', id: approval.id, decision: 'rejected' },
              'Changes requested',
            )
          }
        >
          Request changes
        </Button>
      </div>
    </section>
  )
}

export function RunDetail({ run }: { run: Run }) {
  const { state } = useWorkspace()
  const command = useCommand()
  const [selected, setSelected] = useState<string | null>(null)
  const approval = state.approvals.find((a) => a.runId === run.id && a.state === 'pending')
  const failed = run.stages.find((s) => s.state === 'failed')
  const stage =
    run.stages.find((s) => s.stage.id === selected) ?? failed ?? run.stages.findLast(isDone)
  const paused = run.state === 'queued' || (run.state === 'running' && !run.autoplay)
  return (
    <Panel title={run.title} action={<StatusBadge status={run.state} />}>
      <div className="grid min-w-0 gap-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-auto text-muted-foreground">
            {run.stages.filter(isDone).length} of {run.stages.length} steps done · Attempt{' '}
            {run.attempt} · Workflow {run.workflowRevision}
          </span>
          {run.state === 'failed' && (
            <Button
              onClick={() => command({ type: 'run.retry', id: run.id }, 'Retrying affected steps')}
            >
              Retry
            </Button>
          )}
          {paused && (
            <Button onClick={() => command({ type: 'run.continue', id: run.id })}>Continue</Button>
          )}
          {run.outputId && (
            <Button asChild>
              <Link href={routes.output(run.factoryId, run.outputId)}>View output</Link>
            </Button>
          )}
          {run.traceId && (
            <Button asChild variant="outline">
              <Link href={routes.traces({ trace: run.traceId })}>View trace</Link>
            </Button>
          )}
          {!isTerminal(run.state) && (
            <ConfirmDialog
              trigger={<Button variant="ghost">Cancel run</Button>}
              title="Cancel this run?"
              description="Finished steps stay visible, but the run cannot continue."
              confirmLabel="Cancel run"
              onConfirm={() => command({ type: 'run.cancel', id: run.id }, 'Run cancelled')}
            />
          )}
        </div>
        {run.notice && <Notice tone="warning">{run.notice}</Notice>}
        {failed?.error && (
          <Notice tone="danger">
            <strong className="font-semibold">{failed.stage.label}:</strong> {failed.error}
          </Notice>
        )}
        {approval && <ApprovalCard key={approval.id} approval={approval} />}
        <WorkflowGraph
          stages={run.stages.map((s) => s.stage)}
          states={Object.fromEntries(run.stages.map((s) => [s.stage.id, s.state]))}
          selectedId={stage?.stage.id}
          onSelect={setSelected}
        />
        {stage && (
          <section aria-label="Step details" className="grid min-w-0 gap-2 rounded-lg border p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-semibold wrap-anywhere">{stage.stage.label}</h3>
              <StatusBadge status={stage.state} />
            </div>
            <p className="text-xs text-muted-foreground">
              {stage.modelName ?? stageWorker(stage.stage, state.models)}
              {stage.attempt > 0 && ` · Attempt ${stage.attempt}`}
              {stage.outputRevision > 0 && ` · Result ${stage.outputRevision}`}
            </p>
            <pre
              className={cn(
                'max-h-80 overflow-auto rounded-md bg-muted p-3 font-mono text-xs leading-relaxed whitespace-pre-wrap wrap-anywhere',
                stage.error && 'text-destructive',
              )}
              tabIndex={0}
              aria-label="Step result"
            >
              {stage.error ?? stage.output ?? 'No result yet.'}
            </pre>
          </section>
        )}
      </div>
    </Panel>
  )
}
