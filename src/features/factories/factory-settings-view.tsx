'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { SelectField, TextAreaField, TextField } from '@/components/shared/fields'
import { EmptyState, Panel } from '@/components/shared/page'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { routes } from '@/config/routes'
import { factoryIcons, factoryIconSchema, type FactoryInstance } from '@/domain/models'
import { findTool, hasGrant } from '@/domain/workflow'
import { stageWorker } from '@/features/workflows/stage-labels'
import { useCommand, useWorkspace } from '@/state/workspace-provider'
import { downloadFactory } from './export-factory'
import { factoryIconMap } from './factory-visuals'

function DetailsForm({ factory }: { factory: FactoryInstance }) {
  const command = useCommand()
  const { state } = useWorkspace()
  const [form, setForm] = useState({
    title: factory.title,
    description: factory.description,
    icon: factory.icon,
    accent: factory.accent,
    brief: factory.brief,
  })
  const update = (changes: Partial<typeof form>) => setForm((f) => ({ ...f, ...changes }))
  const source = state.outputs.find((o) => o.id === factory.briefSource?.outputId)
  const submit = (event: FormEvent) => {
    event.preventDefault()
    command({ type: 'factory.update', id: factory.id, details: form }, 'Factory saved')
  }
  return (
    <Panel title="Details">
      <form onSubmit={submit} className="grid gap-4">
        <TextField
          label="Name"
          value={form.title}
          required
          maxLength={60}
          onChange={(e) => update({ title: e.target.value })}
        />
        <TextField
          label="Description"
          value={form.description}
          maxLength={160}
          onChange={(e) => update({ description: e.target.value })}
        />
        <div className="grid grid-cols-2 gap-4">
          <SelectField
            label="Icon"
            value={form.icon}
            onChange={(e) => update({ icon: factoryIconSchema.parse(e.target.value) })}
          >
            {factoryIcons.map((icon) => (
              <option key={icon} value={icon}>
                {factoryIconMap[icon].label}
              </option>
            ))}
          </SelectField>
          <TextField
            label="Color"
            type="color"
            value={form.accent}
            onChange={(e) => update({ accent: e.target.value })}
          />
        </div>
        <TextAreaField
          label="Project brief"
          rows={5}
          value={form.brief}
          maxLength={20_000}
          onChange={(e) => update({ brief: e.target.value })}
        />
        {factory.briefSource && (
          <p data-testid="brief-source" className="text-muted-foreground">
            Brief received from{' '}
            {source ? (
              <Link
                href={routes.output(source.factoryId, source.id)}
                className="text-primary underline"
              >
                {factory.briefSource.label}
              </Link>
            ) : (
              factory.briefSource.label
            )}
          </p>
        )}
        <Button type="submit" className="justify-self-start">
          Save details
        </Button>
      </form>
    </Panel>
  )
}

function Bindings({ factory }: { factory: FactoryInstance }) {
  const { state } = useWorkspace()
  const command = useCommand()
  const stages = factory.workflow.stages.filter((s) => s.kind === 'model' || s.kind === 'mcp')
  return (
    <Panel
      title="Models and tools"
      action={
        <Link
          href={routes.factory(factory.id, 'workflow')}
          className="shrink-0 text-primary hover:underline"
        >
          Edit workflow
        </Link>
      }
    >
      {stages.length === 0 ? (
        <EmptyState title="No models or tools yet" />
      ) : (
        <ul className="divide-y">
          {stages.map((stage) => {
            const found = stage.kind === 'mcp' ? findTool(state.servers, stage.operation) : null
            return (
              <li
                key={stage.id}
                className="flex items-center justify-between gap-4 py-3 first:pt-0"
              >
                <div className="min-w-0">
                  <p className="font-medium wrap-anywhere">{stage.label}</p>
                  <p className="text-xs text-muted-foreground wrap-anywhere">
                    {found
                      ? `${found.server.name}: ${found.tool.name}. ${found.tool.effect}`
                      : stageWorker(stage, state.models)}
                  </p>
                </div>
                {found && (
                  <Switch
                    aria-label={`Allow ${stage.operation} for ${stage.label}`}
                    checked={hasGrant(state, factory.id, stage.id, stage.operation)}
                    onCheckedChange={(granted) =>
                      command(
                        {
                          type: 'grant.set',
                          factoryId: factory.id,
                          stageId: stage.id,
                          toolId: stage.operation,
                          granted,
                        },
                        granted ? 'Permission allowed' : 'Permission removed',
                      )
                    }
                  />
                )}
              </li>
            )
          })}
        </ul>
      )}
      <div className="mt-3 flex flex-wrap items-center gap-3 border-t pt-4">
        {factory.bindingsReviewed ? (
          <p className="text-success">Reviewed. This factory can run.</p>
        ) : (
          <>
            <p className="flex-1 text-muted-foreground">Check the list, then confirm it.</p>
            <Button
              onClick={() =>
                command({ type: 'factory.reviewBindings', id: factory.id }, 'Bindings reviewed')
              }
            >
              I reviewed these
            </Button>
          </>
        )}
      </div>
    </Panel>
  )
}

export function FactorySettingsView({ factory }: { factory: FactoryInstance }) {
  const command = useCommand()
  const router = useRouter()
  return (
    <div className="grid items-start gap-5 wide:grid-cols-2">
      <DetailsForm
        key={`${factory.id}-${factory.briefSource?.handoffId ?? ''}`}
        factory={factory}
      />
      <div className="grid min-w-0 gap-5">
        <Bindings factory={factory} />
        <Panel title="Manage">
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() => {
                const result = command(
                  { type: 'factory.duplicate', id: factory.id },
                  'Factory duplicated',
                )
                if (result.ok) router.push(routes.factory(result.value, 'settings'))
              }}
            >
              Duplicate
            </Button>
            <Button variant="outline" onClick={() => downloadFactory(factory)}>
              Export file
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                command(
                  { type: 'factory.archive', id: factory.id, archived: !factory.archived },
                  factory.archived ? 'Factory restored' : 'Factory archived',
                )
              }
            >
              {factory.archived ? 'Restore' : 'Archive'}
            </Button>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Copies and exported files include the layout and workflow. They leave out permissions,
            runs, outputs and notes.
          </p>
        </Panel>
      </div>
    </div>
  )
}
