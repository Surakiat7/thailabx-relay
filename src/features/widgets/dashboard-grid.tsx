'use client'

import type { CSSProperties } from 'react'
import { EmptyState, Panel } from '@/components/shared/page'
import type { FactoryInstance, WidgetInstance } from '@/domain/models'
import { cn } from '@/lib/utils'
import { widgetRegistry, widgetTitle } from './registry'

export const gridClass = 'grid grid-cols-1 gap-5 cards:grid-cols-6 wide:grid-cols-12'
export const cellClass = 'min-w-0 cards:col-(--tablet) wide:col-(--desktop)'
export const cellStyle = (widget: WidgetInstance) =>
  ({
    '--tablet': `span ${widget.tabletSpan} / span ${widget.tabletSpan}`,
    '--desktop': `span ${widget.desktopSpan} / span ${widget.desktopSpan}`,
  }) as CSSProperties

const heights = { compact: 'max-h-72 overflow-y-auto', standard: '', tall: 'min-h-130' }

export function DashboardGrid({
  factory,
  widgets,
}: {
  factory: FactoryInstance
  widgets: WidgetInstance[]
}) {
  const visible = widgets.filter((w) => !w.hidden)
  if (visible.length === 0)
    return (
      <Panel>
        <EmptyState title="This dashboard is empty">Choose Edit layout to add widgets.</EmptyState>
      </Panel>
    )
  return (
    <div className={gridClass} data-testid="dashboard-grid">
      {visible.map((widget) => {
        const { Renderer } = widgetRegistry[widget.kind]
        return (
          <div
            key={widget.id}
            data-widget={widget.kind}
            className={cn(cellClass, 'flex *:flex-1')}
            style={cellStyle(widget)}
          >
            <Panel title={widgetTitle(widget)} bodyClassName={heights[widget.height]}>
              <Renderer widget={widget} factory={factory} />
            </Panel>
          </div>
        )
      })}
    </div>
  )
}
