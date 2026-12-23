'use client'

import { SelectField, TextField } from '@/components/shared/fields'
import { Panel } from '@/components/shared/page'
import { Button } from '@/components/ui/button'
import type { WidgetInstance } from '@/domain/models'
import { widgetRegistry } from '@/features/widgets/registry'

const presets = [
  { label: 'Small', span: 4 },
  { label: 'Half', span: 6 },
  { label: 'Wide', span: 8 },
  { label: 'Full', span: 12 },
]

export function WidgetInspector({
  widget,
  onChange,
}: {
  widget: WidgetInstance
  onChange: (changes: Partial<WidgetInstance>) => void
}) {
  const definition = widgetRegistry[widget.kind]
  const spans = Array.from({ length: 13 - definition.minSpan }, (_, i) => i + definition.minSpan)
  return (
    <Panel title="Widget settings">
      <div className="grid gap-4">
        <TextField
          label="Title"
          placeholder={definition.label}
          value={widget.title}
          maxLength={60}
          onChange={(e) => onChange({ title: e.target.value })}
        />
        <SelectField
          label="Desktop width"
          value={widget.desktopSpan}
          onChange={(e) => onChange({ desktopSpan: Number(e.target.value) })}
        >
          {spans.map((n) => (
            <option key={n} value={n}>
              {n} of 12 columns
            </option>
          ))}
        </SelectField>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Width presets">
          {presets
            .filter((p) => p.span >= definition.minSpan)
            .map((p) => (
              <Button
                key={p.label}
                size="sm"
                variant={widget.desktopSpan === p.span ? 'secondary' : 'outline'}
                onClick={() => onChange({ desktopSpan: p.span })}
              >
                {p.label}
              </Button>
            ))}
        </div>
        <SelectField
          label="Tablet width"
          value={widget.tabletSpan}
          onChange={(e) => onChange({ tabletSpan: Number(e.target.value) })}
        >
          {[2, 3, 4, 6].map((n) => (
            <option key={n} value={n}>
              {n} of 6 columns
            </option>
          ))}
        </SelectField>
        <SelectField
          label="Height"
          value={widget.height}
          onChange={(e) => onChange({ height: e.target.value as WidgetInstance['height'] })}
        >
          <option value="compact">Compact</option>
          <option value="standard">Standard</option>
          <option value="tall">Tall</option>
        </SelectField>
        {definition.options.includes('view') && (
          <SelectField
            label="Detail"
            value={widget.view}
            onChange={(e) => onChange({ view: e.target.value as WidgetInstance['view'] })}
          >
            <option value="detailed">Detailed</option>
            <option value="summary">Summary</option>
          </SelectField>
        )}
        {definition.options.includes('limit') && (
          <TextField
            label="Most rows"
            type="number"
            min={1}
            max={20}
            value={widget.limit}
            onChange={(e) =>
              onChange({
                limit: Math.min(20, Math.max(1, Math.round(Number(e.target.value)) || 1)),
              })
            }
          />
        )}
        {definition.options.includes('filter') && (
          <SelectField
            label="Show"
            value={widget.filter}
            onChange={(e) => onChange({ filter: e.target.value as WidgetInstance['filter'] })}
          >
            <option value="all">All</option>
            <option value="active">Unfinished</option>
            <option value="done">Finished</option>
          </SelectField>
        )}
        {definition.bindings.length > 1 && (
          <SelectField
            label="Data from"
            value={widget.binding}
            onChange={(e) => onChange({ binding: e.target.value as WidgetInstance['binding'] })}
          >
            <option value="factory">This factory</option>
            <option value="workspace">Whole workspace</option>
          </SelectField>
        )}
      </div>
    </Panel>
  )
}
