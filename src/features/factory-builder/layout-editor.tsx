'use client'

import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CopyIcon,
  EyeIcon,
  EyeOffIcon,
  GripVerticalIcon,
  Redo2Icon,
  Trash2Icon,
  Undo2Icon,
} from 'lucide-react'
import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { EmptyState, Panel } from '@/components/shared/page'
import { Button } from '@/components/ui/button'
import { moveItem } from '@/domain/factory'
import {
  widgetKinds,
  type FactoryInstance,
  type WidgetInstance,
  type WidgetKind,
} from '@/domain/models'
import { cellClass, cellStyle, DashboardGrid, gridClass } from '@/features/widgets/dashboard-grid'
import { widgetRegistry, widgetTitle } from '@/features/widgets/registry'
import { cn } from '@/lib/utils'
import { useCommand } from '@/state/workspace-provider'
import { useHistory } from './use-history'
import { WidgetInspector } from './widget-inspector'

function freeId(kind: string, widgets: WidgetInstance[]) {
  const used = new Set(widgets.map((w) => w.id))
  for (let n = 2; ; n += 1) if (!used.has(`${kind}-${n}`)) return `${kind}-${n}`
}

export function LayoutEditor({
  factory,
  onClose,
}: {
  factory: FactoryInstance
  onClose: () => void
}) {
  const command = useCommand()
  const { value: widgets, set, undo, redo, canUndo, canRedo } = useHistory(factory.layout.widgets)
  const [selectedId, setSelectedId] = useState(widgets[0]?.id ?? null)
  const [preview, setPreview] = useState(false)
  const [dragging, setDragging] = useState<string | null>(null)
  const grid = useRef<HTMLDivElement>(null)
  const resize = useRef<{ x: number; span: number; started: boolean } | null>(null)
  const selected = widgets.find((w) => w.id === selectedId)

  const change = (id: string, changes: Partial<WidgetInstance>, merge = false) =>
    set(
      widgets.map((w) => (w.id === id ? { ...w, ...changes } : w)),
      merge,
    )
  const clampSpan = (widget: WidgetInstance, span: number) =>
    Math.min(12, Math.max(widgetRegistry[widget.kind].minSpan, span))
  const move = (id: string, to: number) =>
    set(
      moveItem(
        widgets,
        widgets.findIndex((w) => w.id === id),
        to,
      ),
    )
  const add = (kind: WidgetKind) => {
    const { defaultSpan, bindings } = widgetRegistry[kind]
    const widget: WidgetInstance = {
      id: freeId(kind, widgets),
      kind,
      title: '',
      desktopSpan: defaultSpan,
      tabletSpan: 6,
      height: 'standard',
      limit: 5,
      filter: 'all',
      view: 'detailed',
      binding: bindings[0] ?? 'factory',
      hidden: false,
    }
    set([...widgets, widget])
    setSelectedId(widget.id)
  }

  const onResizeMove = (event: PointerEvent, widget: WidgetInstance) => {
    if (!resize.current || !grid.current) return
    const span = clampSpan(
      widget,
      resize.current.span +
        Math.round((event.clientX - resize.current.x) / (grid.current.clientWidth / 12)),
    )
    if (span === widget.desktopSpan) return
    change(widget.id, { desktopSpan: span }, resize.current.started)
    resize.current.started = true
  }
  const onResizeKey = (event: KeyboardEvent, widget: WidgetInstance) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
    if (!step) return
    event.preventDefault()
    change(widget.id, { desktopSpan: clampSpan(widget, widget.desktopSpan + step) })
  }

  return (
    <section aria-label="Layout editor" className="grid min-w-0 gap-5">
      <div className="sticky top-[63px] z-[5] flex flex-wrap items-center gap-2 rounded-panel border bg-card p-3 shadow-panel">
        <h2 className="mr-auto px-2 font-semibold">Edit layout</h2>
        <Button variant="ghost" size="icon" aria-label="Undo" disabled={!canUndo} onClick={undo}>
          <Undo2Icon />
        </Button>
        <Button variant="ghost" size="icon" aria-label="Redo" disabled={!canRedo} onClick={redo}>
          <Redo2Icon />
        </Button>
        <Button
          variant="ghost"
          disabled={widgets === factory.layout.widgets}
          onClick={() => set(factory.layout.widgets)}
        >
          Reset
        </Button>
        <Button variant="outline" aria-pressed={preview} onClick={() => setPreview(!preview)}>
          {preview ? 'Back to editing' : 'Preview'}
        </Button>
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button
          onClick={() => {
            if (command({ type: 'layout.apply', id: factory.id, widgets }, 'Layout applied').ok)
              onClose()
          }}
        >
          Apply layout
        </Button>
      </div>
      {preview ? (
        <DashboardGrid factory={factory} widgets={widgets} />
      ) : (
        <div className="grid min-w-0 gap-5 wide:grid-cols-[minmax(0,1fr)_280px]">
          <div className="min-w-0">
            {widgets.length === 0 && (
              <Panel>
                <EmptyState title="No widgets">Add one from the library.</EmptyState>
              </Panel>
            )}
            <div ref={grid} className={gridClass}>
              {widgets.map((widget, index) => {
                const { icon: Icon, minSpan } = widgetRegistry[widget.kind]
                const title = widgetTitle(widget)
                return (
                  <div
                    key={widget.id}
                    data-editor-widget={widget.id}
                    style={cellStyle(widget)}
                    onDragOver={(e) => dragging && e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault()
                      if (dragging) move(dragging, index)
                      setDragging(null)
                    }}
                    className={cn(
                      cellClass,
                      'relative grid gap-3 rounded-panel border-2 border-dashed bg-card p-4',
                      selectedId === widget.id && 'border-solid border-primary',
                      (widget.hidden || dragging === widget.id) && 'opacity-55',
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        draggable
                        title="Drag to move"
                        onDragStart={(e) => {
                          e.dataTransfer.effectAllowed = 'move'
                          e.dataTransfer.setData('text/plain', widget.id)
                          setDragging(widget.id)
                        }}
                        onDragEnd={() => setDragging(null)}
                        className="cursor-grab"
                      >
                        <GripVerticalIcon aria-hidden className="size-4 text-muted-foreground" />
                      </span>
                      <button
                        type="button"
                        aria-pressed={selectedId === widget.id}
                        aria-label={`Select ${title}`}
                        onClick={() => setSelectedId(widget.id)}
                        className="flex min-w-0 flex-1 items-center gap-2 text-left font-medium"
                      >
                        <Icon aria-hidden className="size-4 shrink-0 text-primary" />
                        <span className="truncate">{title}</span>
                      </button>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {widget.desktopSpan}/12
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-0.5">
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Move ${title} earlier`}
                        disabled={index === 0}
                        onClick={() => move(widget.id, index - 1)}
                      >
                        <ArrowLeftIcon />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Move ${title} later`}
                        disabled={index === widgets.length - 1}
                        onClick={() => move(widget.id, index + 1)}
                      >
                        <ArrowRightIcon />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={widget.hidden ? `Show ${title}` : `Hide ${title}`}
                        onClick={() => change(widget.id, { hidden: !widget.hidden })}
                      >
                        {widget.hidden ? <EyeOffIcon /> : <EyeIcon />}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Duplicate ${title}`}
                        onClick={() =>
                          set(
                            widgets.toSpliced(index + 1, 0, {
                              ...widget,
                              id: freeId(widget.kind, widgets),
                            }),
                          )
                        }
                      >
                        <CopyIcon />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Remove ${title}`}
                        onClick={() => set(widgets.filter((w) => w.id !== widget.id))}
                      >
                        <Trash2Icon />
                      </Button>
                    </div>
                    <div
                      role="slider"
                      tabIndex={0}
                      aria-label={`${title} width`}
                      aria-valuemin={minSpan}
                      aria-valuemax={12}
                      aria-valuenow={widget.desktopSpan}
                      aria-valuetext={`${widget.desktopSpan} of 12 columns`}
                      onKeyDown={(e) => onResizeKey(e, widget)}
                      onPointerDown={(e) => {
                        e.currentTarget.setPointerCapture(e.pointerId)
                        resize.current = { x: e.clientX, span: widget.desktopSpan, started: false }
                      }}
                      onPointerMove={(e) => onResizeMove(e, widget)}
                      onPointerUp={() => {
                        resize.current = null
                      }}
                      onPointerCancel={() => {
                        resize.current = null
                      }}
                      className="absolute inset-y-4 -right-1 hidden w-2.5 cursor-ew-resize touch-none rounded-full bg-primary/40 hover:bg-primary wide:block"
                    />
                  </div>
                )
              })}
            </div>
          </div>
          <div className="grid min-w-0 content-start gap-5">
            {selected && (
              <WidgetInspector
                key={selected.id}
                widget={selected}
                onChange={(changes) => change(selected.id, changes)}
              />
            )}
            <Panel title="Add a widget" bodyClassName="max-h-96 overflow-y-auto p-2">
              <ul>
                {widgetKinds.map((kind) => {
                  const { icon: Icon, label } = widgetRegistry[kind]
                  return (
                    <li key={kind}>
                      <button
                        type="button"
                        aria-label={`Add ${label}`}
                        onClick={() => add(kind)}
                        className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left hover:bg-muted"
                      >
                        <Icon aria-hidden className="size-4 text-primary" />
                        {label}
                      </button>
                    </li>
                  )
                })}
              </ul>
            </Panel>
          </div>
        </div>
      )}
    </section>
  )
}
