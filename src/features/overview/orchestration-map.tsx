'use client'

import {
  BookOpenIcon,
  LayersIcon,
  LightbulbIcon,
  Maximize2Icon,
  MinusIcon,
  PlusIcon,
  ScanIcon,
  TerminalIcon,
  type LucideIcon,
} from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { DemoBadge } from '@/components/shared/status-badge'
import { Button } from '@/components/ui/button'
import { DialogContent } from '@/components/shared/overlays'
import { Dialog, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { routes } from '@/config/routes'
import { cn } from '@/lib/utils'
import { useWorkspace } from '@/state/workspace-provider'

type MapNode = { label: string; href: string; x: number; y: number; icon: LucideIcon }
const center = { x: 50, y: 50 }
const nodes: MapNode[] = [
  {
    label: 'Claude Code',
    href: routes.traces({ agent: 'Claude Code' }),
    x: 16,
    y: 18,
    icon: TerminalIcon,
  },
  { label: 'Codex', href: routes.traces({ agent: 'Codex' }), x: 16, y: 50, icon: TerminalIcon },
  {
    label: 'Gemini CLI',
    href: routes.traces({ agent: 'Gemini CLI' }),
    x: 16,
    y: 82,
    icon: TerminalIcon,
  },
  { label: 'LLM Wiki', href: routes.wiki(), x: 84, y: 32, icon: BookOpenIcon },
  { label: 'Advisor', href: routes.advisor, x: 84, y: 68, icon: LightbulbIcon },
]
const MIN = 0.7
const MAX = 1.6

function MapCanvas({ height, onExpand }: { height: string; onExpand?: () => void }) {
  const { state } = useWorkspace()
  const [zoom, setZoom] = useState(1)
  const running = new Set(state.traces.filter((t) => t.status === 'running').map((t) => t.agent))
  const step = (by: number) =>
    setZoom((z) => Math.min(MAX, Math.max(MIN, Math.round((z + by) * 10) / 10)))
  return (
    <div className={cn('relative overflow-hidden', height)}>
      <div className="absolute inset-0 bg-[radial-gradient(#dbe1ec_1px,transparent_1px)] bg-size-[15px_15px]" />
      <div
        className="absolute inset-0 transition-transform"
        style={{ transform: `scale(${zoom})` }}
      >
        <svg
          aria-hidden
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 size-full"
        >
          {nodes.map((node) => {
            const middle = (node.x + center.x) / 2
            return (
              <path
                key={node.label}
                d={`M${node.x} ${node.y} C${middle} ${node.y} ${middle} ${center.y} ${center.x} ${center.y}`}
                fill="none"
                stroke="#7e9bfa"
                strokeWidth={1.5}
                vectorEffect="non-scaling-stroke"
                strokeDasharray={running.has(node.label) ? '5 3' : undefined}
                className={running.has(node.label) ? 'animate-dash' : undefined}
              />
            )
          })}
        </svg>
        {nodes.map((node) => (
          <Link
            key={node.label}
            href={node.href}
            style={{ left: `${node.x}%`, top: `${node.y}%` }}
            className="absolute flex w-24 -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 rounded-lg border bg-card p-2 text-center text-xs font-medium shadow-panel hover:border-primary cards:w-36 cards:flex-row cards:gap-2 cards:p-3 cards:text-left cards:text-sm"
          >
            <node.icon aria-hidden className="size-4 shrink-0 text-primary" />
            <span>
              {node.label}
              {running.has(node.label) && (
                <span className="block text-[11px] font-normal text-success">Running (sample)</span>
              )}
            </span>
            <span
              aria-hidden
              className={cn(
                'absolute top-1/2 size-2 -translate-y-1/2 rounded-full border-2 border-[#7e9bfa] bg-white',
                node.x < 50 ? '-right-1' : '-left-1',
              )}
            />
          </Link>
        ))}
        <Link
          href={routes.orchestrator}
          style={{ left: '50%', top: '50%' }}
          className="absolute grid -translate-x-1/2 -translate-y-1/2 justify-items-center gap-1.5 rounded-xl"
        >
          <span className="grid size-14 place-items-center rounded-xl bg-primary text-white shadow-lg shadow-primary/25">
            <LayersIcon aria-hidden className="size-6" />
          </span>
          <span className="rounded bg-card px-1 text-xs font-medium">Orchestrator</span>
        </Link>
      </div>
      <div className="absolute right-3 bottom-3 flex rounded-lg border bg-card">
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Zoom out"
          disabled={zoom <= MIN}
          onClick={() => step(-0.1)}
        >
          <MinusIcon />
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Zoom in"
          disabled={zoom >= MAX}
          onClick={() => step(0.1)}
        >
          <PlusIcon />
        </Button>
        <Button variant="ghost" size="icon-sm" aria-label="Fit map" onClick={() => setZoom(1)}>
          <ScanIcon />
        </Button>
        {onExpand && (
          <Button variant="ghost" size="icon-sm" aria-label="Expand map" onClick={onExpand}>
            <Maximize2Icon />
          </Button>
        )}
      </div>
      <DemoBadge className="absolute top-3 right-3" />
    </div>
  )
}

export function OrchestrationMap({ height = 'h-80' }: { height?: string }) {
  const [expanded, setExpanded] = useState(false)
  return (
    <>
      <MapCanvas height={height} onExpand={() => setExpanded(true)} />
      <Dialog open={expanded} onOpenChange={setExpanded}>
        <DialogContent className="sm:max-w-[min(1200px,94vw)]">
          <DialogTitle>Orchestration map</DialogTitle>
          <DialogDescription>Sample agents and the tools they share.</DialogDescription>
          <MapCanvas height="h-[70svh] rounded-lg border" />
        </DialogContent>
      </Dialog>
    </>
  )
}
