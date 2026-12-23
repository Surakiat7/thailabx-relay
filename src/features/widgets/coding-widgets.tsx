'use client'

import { CheckIcon, CircleDashedIcon, GitBranchIcon, XIcon } from 'lucide-react'
import Link from 'next/link'
import { EmptyState } from '@/components/shared/page'
import { routes } from '@/config/routes'
import type { CodingTask } from '@/domain/models'
import { cn } from '@/lib/utils'
import { selectRuns } from '@/state/selectors'
import { useWorkspace } from '@/state/workspace-provider'
import { useDashboard, type WidgetProps } from './dashboard-context'

const taskStates: Record<CodingTask['state'], string> = {
  active: 'In progress',
  queued: 'Queued',
  done: 'Done',
}

export function TaskQueueWidget({ widget, factory }: WidgetProps) {
  const { taskId, selectTask } = useDashboard()
  const all = factory.content.tasks
  const tasks = all
    .filter((t) => widget.filter === 'all' || (widget.filter === 'done') === (t.state === 'done'))
    .slice(0, widget.limit)
  if (tasks.length === 0) return <EmptyState title="No tasks" />
  const selected = taskId ?? all[0]?.id
  return (
    <ul className="grid gap-2">
      {tasks.map((task) => (
        <li key={task.id}>
          <button
            type="button"
            aria-pressed={selected === task.id}
            onClick={() => selectTask(task.id)}
            className={cn(
              'w-full rounded-lg border p-3 text-left hover:bg-muted',
              selected === task.id && 'border-primary bg-accent',
            )}
          >
            <span className="block font-medium wrap-anywhere">{task.title}</span>
            {widget.view === 'detailed' && (
              <span className="mt-1 block text-xs text-muted-foreground">
                {task.issue} · {taskStates[task.state]}
              </span>
            )}
          </button>
        </li>
      ))}
    </ul>
  )
}

const markers = { add: '+', remove: '-', context: ' ' }
const lineLabels = { add: 'Added: ', remove: 'Removed: ', context: '' }

export function CodeChangesWidget({ widget, factory }: WidgetProps) {
  const { taskId } = useDashboard()
  const task = factory.content.tasks.find((t) => t.id === taskId) ?? factory.content.tasks[0]
  if (!task) return <EmptyState title="No code changes" />
  const count = (type: 'add' | 'remove') => task.diff.filter((l) => l.type === type).length
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span data-testid="diff-file" className="font-mono font-medium wrap-anywhere">
          {task.file}
        </span>
        <span className="flex items-center gap-1.5 text-muted-foreground">
          <GitBranchIcon aria-hidden className="size-3.5" />
          {task.branch}
        </span>
        <span>
          <span className="text-success">+{count('add')}</span>{' '}
          <span className="text-destructive">−{count('remove')}</span>
        </span>
      </div>
      {widget.view === 'detailed' && (
        <div
          tabIndex={0}
          role="group"
          aria-label={`Changes in ${task.file}`}
          className="overflow-x-auto rounded-lg bg-[#151b28] py-3 font-mono text-[13px] leading-6 text-[#d7deea]"
        >
          <div className="w-max min-w-full">
            {task.diff.map((line, index) => (
              <div
                key={index}
                className={cn(
                  'px-4 whitespace-pre',
                  line.type === 'add' && 'bg-[#123b33] text-[#a5f0d0]',
                  line.type === 'remove' && 'bg-[#45232c] text-[#ffc4cb]',
                )}
              >
                <span className="sr-only">{lineLabels[line.type]}</span>
                <span aria-hidden className="mr-3 inline-block w-3 select-none">
                  {markers[line.type]}
                </span>
                {line.text}
              </div>
            ))}
          </div>
        </div>
      )}
      <p className="text-xs text-muted-foreground">Sample patch. No repository is connected.</p>
    </div>
  )
}

const checks = [
  'signs in once',
  'redirects once after sign-in',
  'keeps the return address',
  'signs out cleanly',
]

export function TestResultsWidget({ widget, factory }: WidgetProps) {
  const { state } = useWorkspace()
  const run = selectRuns(state, factory.id).find((r) =>
    r.stages.some((s) => s.stage.operation === 'Repository.check_patch'),
  )
  const stage = run?.stages.find((s) => s.stage.operation === 'Repository.check_patch')
  if (!run || !stage)
    return <EmptyState title="No test results">Run a workflow with a test step.</EmptyState>
  const complete = stage.state === 'succeeded' || stage.error?.includes('checks failed')
  const failedCount = complete && stage.state === 'failed' ? 1 : 0
  return (
    <div className="grid gap-3">
      <p className="font-medium">
        {complete
          ? `${checks.length - failedCount} of ${checks.length} simulated checks passed`
          : 'Checks have not run'}
      </p>
      {widget.view === 'detailed' && (
        <ul className="grid gap-2">
          {checks.slice(0, widget.limit).map((check, index) => {
            const failed = failedCount === 1 && index === 1
            const Icon = !complete ? CircleDashedIcon : failed ? XIcon : CheckIcon
            return (
              <li key={check} className="flex items-center gap-2 font-mono text-xs">
                <Icon
                  aria-hidden
                  className={cn(
                    'size-4 shrink-0',
                    !complete
                      ? 'text-muted-foreground'
                      : failed
                        ? 'text-destructive'
                        : 'text-success',
                  )}
                />
                <span className="sr-only">
                  {!complete ? 'Not run' : failed ? 'Failed' : 'Passed'}:{' '}
                </span>
                {check}
              </li>
            )
          })}
        </ul>
      )}
      <Link href={routes.run(factory.id, run.id)} className="text-primary hover:underline">
        Open “{run.title}”
      </Link>
    </div>
  )
}
