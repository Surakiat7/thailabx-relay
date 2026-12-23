'use client'

import Link from 'next/link'
import { StatusBadge } from '@/components/shared/status-badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { routes } from '@/config/routes'
import type { AgentRun } from '@/domain/models'
import { elapsedMs, traceTokens } from '@/domain/traces'
import { duration, relativeTime } from '@/lib/format'
import { useWorkspace } from '@/state/workspace-provider'

export function TraceTable({
  traces,
  hrefFor,
}: {
  traces: AgentRun[]
  hrefFor?: (trace: AgentRun) => string
}) {
  const { state, now } = useWorkspace()
  return (
    <Table className="min-w-190">
      <TableHeader>
        <TableRow>
          {['Task', 'Agent', 'Status', 'Duration', 'Tokens', 'Started'].map((label) => (
            <TableHead key={label} className="px-5 first:w-2/5">
              {label}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {traces.map((trace) => {
          const factory = trace.runId ? state.factories.find((f) => f.id === trace.factoryId) : null
          return (
            <TableRow key={trace.id}>
              <TableCell className="min-w-52 px-5 whitespace-normal">
                <Link
                  href={hrefFor?.(trace) ?? routes.traces({ trace: trace.id })}
                  className="font-medium wrap-anywhere hover:text-primary hover:underline"
                >
                  {trace.task}
                </Link>
                {factory && (
                  <span className="block text-xs text-muted-foreground">{factory.title}</span>
                )}
              </TableCell>
              <TableCell className="px-5">{trace.agent}</TableCell>
              <TableCell className="px-5">
                <StatusBadge status={trace.status} />
              </TableCell>
              <TableCell className="px-5 tabular-nums">{duration(elapsedMs(trace, now))}</TableCell>
              <TableCell className="px-5 tabular-nums">
                {traceTokens(trace)?.toLocaleString('en-US') ?? 'Not reported'}
              </TableCell>
              <TableCell className="px-5 text-muted-foreground">
                {relativeTime(trace.startedAt, now)}
              </TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}
