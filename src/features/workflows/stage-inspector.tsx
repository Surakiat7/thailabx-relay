'use client'

import { CheckField, SelectField, TextAreaField, TextField } from '@/components/shared/fields'
import { Panel } from '@/components/shared/page'
import { capabilities, modelMismatch } from '@/domain/capabilities'
import type { Stage, StageKind } from '@/domain/models'
import { stageKinds } from '@/domain/models'
import {
  acceptedPorts,
  connectingPort,
  descendants,
  findTool,
  producedPorts,
} from '@/domain/workflow'
import { useWorkspace } from '@/state/workspace-provider'
import { stageKindLabels } from './stage-labels'

export const defaultOperation: Record<StageKind, string> = {
  model: 'text.generate',
  mcp: 'Knowledge.list_sources',
  approval: 'review',
  manual: 'manual-task',
  output: 'report-draft',
}
const fixedOperations: Partial<Record<StageKind, [string, string][]>> = {
  manual: [
    ['manual-task', 'Pass work along'],
    ['assemble-timeline', 'Assemble a timeline'],
  ],
  output: [
    ['report-draft', 'Report draft'],
    ['pull-request-draft', 'Pull request draft'],
  ],
}

export function StageInspector({
  stage,
  stages,
  onChange,
}: {
  stage: Stage
  stages: Stage[]
  onChange: (changes: Partial<Stage>) => void
}) {
  const { state } = useWorkspace()
  const later = descendants(stages, [stage.id])
  const tool = findTool(state.servers, stage.operation)
  const incoming = stage.inputs.map((i) => i.port)
  const models = state.models.map((model) => ({
    model,
    reasons: modelMismatch(model, stage.operation, incoming),
  }))
  const rejected = models.filter((m) => m.reasons.length > 0)
  const current = models.find((m) => m.model.id === stage.modelId)
  return (
    <Panel title="Stage settings">
      <div className="grid gap-4">
        <TextField
          label="Name"
          value={stage.label}
          maxLength={60}
          onChange={(e) => onChange({ label: e.target.value })}
        />
        <SelectField
          label="Type"
          value={stage.kind}
          onChange={(e) => {
            const kind = stageKinds.find((k) => k === e.target.value) ?? 'manual'
            onChange({ kind, operation: defaultOperation[kind], modelId: null, roleId: null })
          }}
        >
          {stageKinds.map((kind) => (
            <option key={kind} value={kind}>
              {stageKindLabels[kind]}
            </option>
          ))}
        </SelectField>
        {stage.kind === 'model' && (
          <>
            <SelectField
              label="Task"
              value={stage.operation}
              onChange={(e) => onChange({ operation: e.target.value, roleId: null })}
            >
              {capabilities.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </SelectField>
            <SelectField
              label="Model"
              value={stage.modelId ?? ''}
              aria-invalid={!current || current.reasons.length > 0}
              onChange={(e) => onChange({ modelId: e.target.value || null })}
            >
              <option value="">Choose a model</option>
              {stage.modelId && !current && (
                <option value={stage.modelId}>Unavailable model</option>
              )}
              {models.map(({ model, reasons }) => (
                <option key={model.id} value={model.id} disabled={reasons.length > 0}>
                  {model.name}
                  {reasons.length > 0 ? ' (does not fit)' : ''}
                </option>
              ))}
            </SelectField>
            {rejected.length > 0 && (
              <details>
                <summary className="text-xs text-primary">Why some models do not fit</summary>
                <ul className="mt-2 grid max-h-48 gap-1.5 overflow-y-auto text-xs text-muted-foreground">
                  {rejected.map(({ model, reasons }) => (
                    <li key={model.id}>{reasons.join(' ')}</li>
                  ))}
                </ul>
              </details>
            )}
            <SelectField
              label="Agent role (optional)"
              value={stage.roleId ?? ''}
              onChange={(e) => {
                const role = state.roles.find((r) => r.id === e.target.value)
                onChange({
                  roleId: role?.id ?? null,
                  ...(role && !stage.instructions ? { instructions: role.instructions } : {}),
                })
              }}
            >
              <option value="">None</option>
              {state.roles
                .filter((r) => r.capability === stage.operation)
                .map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
            </SelectField>
          </>
        )}
        {stage.kind === 'mcp' && (
          <SelectField
            label="Tool"
            value={stage.operation}
            hint={
              tool
                ? `${tool.tool.effect} Allow it in Settings after saving.`
                : 'This tool is not in the catalog.'
            }
            onChange={(e) => onChange({ operation: e.target.value })}
          >
            {!tool && <option value={stage.operation}>{stage.operation} (unavailable)</option>}
            {state.servers.map((server) => (
              <optgroup key={server.id} label={server.name}>
                {server.tools.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </SelectField>
        )}
        {fixedOperations[stage.kind] && (
          <SelectField
            label="Task"
            value={stage.operation}
            onChange={(e) => onChange({ operation: e.target.value })}
          >
            {fixedOperations[stage.kind]?.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </SelectField>
        )}
        <TextAreaField
          label="Instructions"
          rows={3}
          maxLength={2000}
          value={stage.instructions}
          onChange={(e) => onChange({ instructions: e.target.value })}
        />
        <fieldset>
          <legend className="font-medium">Runs after</legend>
          <p className="text-xs text-muted-foreground">
            Leave empty to start from the project brief.
          </p>
          {stages
            .filter((s) => s.id !== stage.id)
            .map((source) => {
              const connected = stage.inputs.find((i) => i.from === source.id)
              const port = connectingPort(source, stage, stages, state.servers)
              const loops = later.has(source.id)
              const produces =
                producedPorts(source, stages, state.servers).join(' or ') || 'nothing yet'
              const note = loops
                ? 'This would create a loop.'
                : port
                  ? `Passes ${port}`
                  : `Gives ${produces}, but this stage needs ${acceptedPorts(stage, state.servers).join(' or ')}.`
              return (
                <CheckField
                  key={source.id}
                  label={source.label}
                  description={note}
                  checked={connected !== undefined}
                  disabled={!connected && (loops || !port)}
                  onChange={(on) =>
                    onChange({
                      inputs:
                        on && port
                          ? [...stage.inputs, { from: source.id, port }]
                          : stage.inputs.filter((i) => i.from !== source.id),
                    })
                  }
                />
              )
            })}
        </fieldset>
      </div>
    </Panel>
  )
}
