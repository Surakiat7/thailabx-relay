'use client'

import {
  BotIcon,
  CheckIcon,
  CircleAlertIcon,
  FileOutputIcon,
  HandIcon,
  PlugIcon,
  type LucideIcon,
} from 'lucide-react'
import type { Stage, StageKind, StageRunState } from '@/domain/models'
import { stageColumns } from '@/domain/workflow'
import { cn } from '@/lib/utils'
import { useWorkspace } from '@/state/workspace-provider'
import { stageWorker } from './stage-labels'

const icons: Record<StageKind, LucideIcon> = {
  model: BotIcon,
  mcp: PlugIcon,
  approval: CheckIcon,
  manual: HandIcon,
  output: FileOutputIcon,
}
const stateLabels: Partial<Record<StageRunState, string>> = {
  running: 'Running',
  'awaiting-approval': 'In review',
  succeeded: 'Done',
  failed: 'Failed',
  stale: 'Needs rerun',
  cancelled: 'Cancelled',
}
const NODE = { width: 156, height: 64 }
const GAP = { x: 40, y: 18 }

type Props = {
  stages: Stage[]
  states?: Record<string, StageRunState>
  selectedId?: string | null
  problemIds?: Set<string>
  onSelect?: (id: string) => void
}

export function WorkflowGraph({ stages, states = {}, selectedId, problemIds, onSelect }: Props) {
  const { state } = useWorkspace()
  const columns = stageColumns(stages)
  const rows = new Map<number, number>()
  const placed = new Map(
    stages.map((stage) => {
      const column = columns.get(stage.id) ?? 0
      const row = rows.get(column) ?? 0
      rows.set(column, row + 1)
      return [stage.id, { x: column * (NODE.width + GAP.x), y: row * (NODE.height + GAP.y) }]
    }),
  )
  const width = Math.max(...[...placed.values()].map((p) => p.x), 0) + NODE.width
  const height = Math.max(...[...placed.values()].map((p) => p.y), 0) + NODE.height
  const ordered = [...stages].sort((a, b) => (columns.get(a.id) ?? 0) - (columns.get(b.id) ?? 0))
  return (
    <div
      className="overflow-x-auto p-1 pb-3"
      tabIndex={0}
      role="group"
      aria-label="Workflow diagram"
    >
      <div className="relative" style={{ width, height }}>
        <svg aria-hidden width={width} height={height} className="absolute inset-0">
          {stages.flatMap((stage) =>
            stage.inputs.map((input) => {
              const from = placed.get(input.from)
              const to = placed.get(stage.id)
              if (!from || !to) return null
              const [x1, y1, x2, y2] = [
                from.x + NODE.width,
                from.y + NODE.height / 2,
                to.x,
                to.y + NODE.height / 2,
              ]
              const live = states[stage.id] === 'running'
              return (
                <path
                  key={`${input.from}-${stage.id}`}
                  d={`M${x1} ${y1} C${x1 + 20} ${y1} ${x2 - 20} ${y2} ${x2} ${y2}`}
                  fill="none"
                  stroke="#7e9bfa"
                  strokeWidth={1.5}
                  strokeDasharray={live ? '5 3' : undefined}
                  className={live ? 'animate-dash' : undefined}
                />
              )
            }),
          )}
        </svg>
        <ol>
          {ordered.map((stage) => {
            const Icon = icons[stage.kind]
            const position = placed.get(stage.id)
            const runState = states[stage.id]
            const problem = problemIds?.has(stage.id)
            const content = (
              <>
                {problem ? (
                  <CircleAlertIcon aria-hidden className="size-4 shrink-0 text-destructive" />
                ) : (
                  <Icon aria-hidden className="size-4 shrink-0 text-primary" />
                )}
                <span className="min-w-0 flex-1 text-left">
                  <span className="line-clamp-1 font-medium">{stage.label}</span>
                  <span
                    className={cn(
                      'line-clamp-1 text-xs text-muted-foreground',
                      runState === 'failed' && 'text-destructive',
                      runState === 'succeeded' && 'text-success',
                    )}
                  >
                    {(runState && stateLabels[runState]) ?? stageWorker(stage, state.models)}
                  </span>
                </span>
                {problem && <span className="sr-only">Has a problem</span>}
              </>
            )
            const className = cn(
              'absolute flex items-center gap-2 rounded-lg border bg-card px-2.5 shadow-panel',
              problem && 'border-destructive/60',
              runState === 'awaiting-approval' && 'border-warning/60 bg-warning-soft',
              selectedId === stage.id && 'border-primary ring-2 ring-primary/30',
            )
            const style = { left: position?.x, top: position?.y, ...NODE }
            return (
              <li key={stage.id}>
                {onSelect ? (
                  <button
                    type="button"
                    aria-pressed={selectedId === stage.id}
                    title={stage.label}
                    onClick={() => onSelect(stage.id)}
                    className={cn(className, 'hover:border-primary')}
                    style={style}
                  >
                    {content}
                  </button>
                ) : (
                  <div title={stage.label} className={className} style={style}>
                    {content}
                  </div>
                )}
              </li>
            )
          })}
        </ol>
      </div>
    </div>
  )
}
