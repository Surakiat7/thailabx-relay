'use client'

import Link from 'next/link'
import { TextAreaField } from '@/components/shared/fields'
import { EmptyState } from '@/components/shared/page'
import { StatusBadge } from '@/components/shared/status-badge'
import { routes } from '@/config/routes'
import { providerName } from '@/config/providers'
import type { UsageUnits } from '@/domain/models'
import { leafUsage } from '@/domain/traces'
import { isTerminal } from '@/domain/workflow-runner'
import { UsageMeter } from '@/features/accounts/usage-meter'
import { stageWorker } from '@/features/workflows/stage-labels'
import { WorkflowGraph } from '@/features/workflows/workflow-graph'
import { describeUnits, relativeTime, usageLabel } from '@/lib/format'
import { isActiveProfile, selectRuns } from '@/state/selectors'
import { useCommand, useWorkspace } from '@/state/workspace-provider'
import type { WidgetProps } from './dashboard-context'

const rowClass = 'flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5'
const scopeOf = ({ widget, factory }: WidgetProps) =>
  widget.binding === 'workspace' ? undefined : factory.id

export function ProjectBriefWidget({ factory }: WidgetProps) {
  const { briefSource } = factory
  return (
    <div className="grid gap-3">
      <p
        data-testid="project-brief"
        className="text-base leading-relaxed whitespace-pre-wrap wrap-anywhere"
      >
        {factory.brief || <span className="text-muted-foreground">No brief yet.</span>}
      </p>
      <p className="flex flex-wrap gap-x-4 gap-y-1">
        <Link
          href={routes.factory(factory.id, 'settings')}
          className="text-primary hover:underline"
        >
          Edit brief
        </Link>
        {briefSource && <BriefSource {...briefSource} />}
      </p>
    </div>
  )
}

function BriefSource({
  handoffId,
  label,
  outputId,
}: {
  handoffId: string
  label: string
  outputId: string | null
}) {
  const { state } = useWorkspace()
  const output = state.outputs.find((o) => o.id === outputId)
  const handoff = state.handoffs.find((h) => h.id === handoffId)
  if (output)
    return (
      <Link
        href={routes.output(output.factoryId, output.id)}
        className="text-primary hover:underline"
      >
        Source: {label}
      </Link>
    )
  if (handoff)
    return (
      <Link href={routes.context(handoff.contextItemId)} className="text-primary hover:underline">
        Source: {label}
      </Link>
    )
  return <span className="text-muted-foreground">Source: {label}</span>
}

export function NotesWidget({ widget, factory }: WidgetProps) {
  const command = useCommand()
  return (
    <TextAreaField
      hideLabel
      label="Notes"
      rows={widget.height === 'tall' ? 14 : widget.height === 'compact' ? 4 : 8}
      placeholder="Write notes for this factory"
      value={factory.content.notes}
      maxLength={20_000}
      onChange={(e) => command({ type: 'content.notes', id: factory.id, notes: e.target.value })}
    />
  )
}

export function WorkflowWidget({ factory }: WidgetProps) {
  const { state } = useWorkspace()
  const { stages } = factory.workflow
  if (stages.length === 0)
    return (
      <EmptyState
        title="No stages yet"
        action={
          <Link
            href={routes.factory(factory.id, 'workflow')}
            className="text-primary hover:underline"
          >
            Edit workflow
          </Link>
        }
      />
    )
  const latest = selectRuns(state, factory.id)[0]
  const current = latest?.workflowRevision === factory.workflow.revision ? latest : undefined
  return (
    <div className="grid gap-3">
      <WorkflowGraph
        stages={stages}
        states={Object.fromEntries(current?.stages.map((s) => [s.stage.id, s.state]) ?? [])}
      />
      <p className="flex flex-wrap gap-x-4">
        {current && (
          <Link href={routes.run(factory.id, current.id)} className="text-primary hover:underline">
            Latest run: {current.title}
          </Link>
        )}
        <Link
          href={routes.factory(factory.id, 'workflow')}
          className="text-primary hover:underline"
        >
          Edit workflow
        </Link>
      </p>
    </div>
  )
}

export function RunTimelineWidget(props: WidgetProps) {
  const { state, now } = useWorkspace()
  const { filter, limit } = props.widget
  const runs = selectRuns(state, scopeOf(props))
    .filter((r) => filter === 'all' || (filter === 'done') === isTerminal(r.state))
    .slice(0, limit)
  if (runs.length === 0) return <EmptyState title="No runs" />
  return (
    <ul className="grid gap-2">
      {runs.map((run) => (
        <li key={run.id} className={rowClass}>
          <span className="min-w-0">
            <Link
              href={routes.run(run.factoryId, run.id)}
              className="font-medium wrap-anywhere hover:text-primary hover:underline"
            >
              {run.title}
            </Link>
            <span className="block text-xs text-muted-foreground">
              {relativeTime(run.startedAt, now)}
            </span>
          </span>
          <StatusBadge status={run.state} />
        </li>
      ))}
    </ul>
  )
}

export function OutputGalleryWidget(props: WidgetProps) {
  const { state } = useWorkspace()
  const scope = scopeOf(props)
  const outputs = state.outputs
    .filter((o) => !scope || o.factoryId === scope)
    .slice(0, props.widget.limit)
  if (outputs.length === 0) return <EmptyState title="No outputs yet" />
  return (
    <ul className="grid gap-2">
      {outputs.map((output) => (
        <li key={output.id} className="rounded-lg border p-3">
          <Link
            href={routes.output(output.factoryId, output.id)}
            className="font-medium wrap-anywhere hover:text-primary hover:underline"
          >
            {output.title}
          </Link>
          {props.widget.view === 'detailed' && (
            <p className="mt-1 line-clamp-2 text-muted-foreground">{output.summary}</p>
          )}
        </li>
      ))}
    </ul>
  )
}

export function ApprovalQueueWidget(props: WidgetProps) {
  const { state } = useWorkspace()
  const scope = scopeOf(props)
  const approvals = state.approvals
    .filter((a) => a.state === 'pending' && (!scope || a.factoryId === scope))
    .slice(0, props.widget.limit)
  if (approvals.length === 0) return <EmptyState title="Nothing to review" />
  return (
    <ul className="grid gap-2">
      {approvals.map((approval) => (
        <li key={approval.id} className={rowClass}>
          <span className="min-w-0 wrap-anywhere">{approval.target}</span>
          <Link
            href={routes.run(approval.factoryId, approval.runId)}
            className="shrink-0 text-primary hover:underline"
          >
            Review
          </Link>
        </li>
      ))}
    </ul>
  )
}

export function AccountUsageWidget({ widget }: WidgetProps) {
  const { state } = useWorkspace()
  const profiles = state.profiles.filter((p) => isActiveProfile(state, p)).slice(0, widget.limit)
  if (profiles.length === 0) return <EmptyState title="No accounts" />
  return (
    <ul className="grid gap-3">
      {profiles.map((p) => {
        const name = `${providerName(p.providerId)} · ${p.label}`
        return (
          <li key={p.id} className="grid gap-1.5">
            <span className="flex justify-between">
              <span>{name}</span>
              <span>{usageLabel(p.usage)}</span>
            </span>
            <UsageMeter usage={p.usage} providerId={p.providerId} label={name} />
          </li>
        )
      })}
    </ul>
  )
}

export function ErrorListWidget(props: WidgetProps) {
  const { state } = useWorkspace()
  const scope = scopeOf(props)
  const failures = state.traces
    .filter((t) => t.status === 'failed' && (!scope || t.factoryId === scope))
    .slice(0, props.widget.limit)
  if (failures.length === 0) return <EmptyState title="No errors" />
  return (
    <ul className="grid gap-2">
      {failures.map((t) => (
        <li key={t.id} className={rowClass}>
          <Link
            href={routes.traces({ trace: t.id })}
            className="min-w-0 wrap-anywhere hover:text-primary hover:underline"
          >
            {t.task}
          </Link>
          <StatusBadge status="failed" />
        </li>
      ))}
    </ul>
  )
}

export function TokenUsageWidget(props: WidgetProps) {
  const { state } = useWorkspace()
  const scope = scopeOf(props)
  const usage = leafUsage(
    state.traces.filter((t) => !scope || t.factoryId === scope).flatMap((t) => t.spans),
  )
  const units: [keyof UsageUnits, string][] = [
    ['tokens', 'Text tokens'],
    ['images', 'Images'],
    ['audioSeconds', 'Audio'],
    ['videoSeconds', 'Video'],
  ]
  return (
    <dl className="grid gap-2">
      {units.map(([unit, label]) => (
        <div key={unit} className="flex justify-between border-b pb-2">
          <dt className="text-muted-foreground">{label}</dt>
          <dd>{describeUnits({ [unit]: usage[unit] })}</dd>
        </div>
      ))}
      <div className="flex justify-between">
        <dt className="text-muted-foreground">Cost</dt>
        <dd>Unavailable in the demo</dd>
      </div>
    </dl>
  )
}

export function ModelAssignmentWidget({ widget, factory }: WidgetProps) {
  const { state } = useWorkspace()
  const stages = factory.workflow.stages.filter((s) => s.kind === 'model').slice(0, widget.limit)
  if (stages.length === 0) return <EmptyState title="No AI steps" />
  return (
    <dl className="grid gap-2">
      {stages.map((s) => (
        <div key={s.id} className={rowClass}>
          <dt className="min-w-0 wrap-anywhere">{s.label}</dt>
          <dd className="font-medium">{stageWorker(s, state.models)}</dd>
        </div>
      ))}
    </dl>
  )
}
