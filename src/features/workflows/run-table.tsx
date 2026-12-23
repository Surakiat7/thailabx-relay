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
import type { Run } from '@/domain/models'
import { isDone } from '@/domain/workflow-runner'
import { relativeTime } from '@/lib/format'
import { useWorkspace } from '@/state/workspace-provider'

export function RunTable({ runs, showFactory }: { runs: Run[]; showFactory?: boolean }) {
  const { state, now } = useWorkspace()
  return (
    <Table className="min-w-150">
      <TableHeader>
        <TableRow>
          {['Run', ...(showFactory ? ['Factory'] : []), 'Steps', 'Status', 'Started'].map(
            (label) => (
              <TableHead key={label} className="px-5">
                {label}
              </TableHead>
            ),
          )}
        </TableRow>
      </TableHeader>
      <TableBody>
        {runs.map((run) => (
          <TableRow key={run.id}>
            <TableCell className="min-w-52 px-5 whitespace-normal">
              <Link
                href={routes.run(run.factoryId, run.id)}
                className="font-medium wrap-anywhere hover:text-primary hover:underline"
              >
                {run.title}
              </Link>
            </TableCell>
            {showFactory && (
              <TableCell className="px-5">
                {state.factories.find((f) => f.id === run.factoryId)?.title}
              </TableCell>
            )}
            <TableCell className="px-5 tabular-nums">
              {run.stages.filter(isDone).length}/{run.stages.length}
            </TableCell>
            <TableCell className="px-5">
              <StatusBadge status={run.state} />
            </TableCell>
            <TableCell className="px-5 text-muted-foreground">
              {relativeTime(run.startedAt, now)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
