'use client'

import { StatusBadge } from '@/components/shared/status-badge'
import type { AgentRun } from '@/domain/models'
import { elapsedMs, orderSpans, spanDuration } from '@/domain/traces'
import { describeUnits, duration } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useWorkspace } from '@/state/workspace-provider'

/** Bars share one time axis, so parallel steps visibly overlap. */
export function TraceTimeline({ trace, highlight }: { trace: AgentRun; highlight?: string }) {
  const { now } = useWorkspace()
  const total = Math.max(1, elapsedMs(trace, now))
  return (
    <ol className="grid gap-2">
      {orderSpans(trace.spans).map(({ span, depth }) => {
        const failed = span.status === 'failed'
        const left = Math.min(98, ((span.startedAt - trace.startedAt) / total) * 100)
        const width = Math.min(100 - left, Math.max(2, (spanDuration(span, now) / total) * 100))
        const parent = trace.spans.find((s) => s.id === span.parentId)
        return (
          <li
            key={span.id}
            aria-current={span.id === highlight ? 'step' : undefined}
            style={{ marginLeft: depth * 14 }}
            className={cn(
              'grid min-w-0 gap-2 rounded-lg border p-3',
              failed && depth > 0 && 'border-destructive/40 bg-danger-soft',
              span.id === highlight && 'ring-2 ring-primary',
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="min-w-0 font-medium wrap-anywhere">{span.name}</span>
              <span className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="tabular-nums">{duration(spanDuration(span, now))}</span>
                <StatusBadge status={span.status} />
              </span>
            </div>
            <div aria-hidden className="h-1.5 rounded-full bg-secondary">
              <div
                className={cn('h-full rounded-full', failed ? 'bg-destructive' : 'bg-primary')}
                style={{ marginLeft: `${left}%`, width: `${width}%` }}
              />
            </div>
            <p
              className={cn('wrap-anywhere', failed ? 'text-destructive' : 'text-muted-foreground')}
            >
              {span.detail}
            </p>
            <p className="text-xs text-muted-foreground">
              {parent ? `Part of “${parent.name}”` : 'Top level'}
              {span.server && ` · ${span.server} · ${span.tool}`}
              {Object.keys(span.usage).length > 0 && ` · ${describeUnits(span.usage)}`}
            </p>
          </li>
        )
      })}
    </ol>
  )
}
