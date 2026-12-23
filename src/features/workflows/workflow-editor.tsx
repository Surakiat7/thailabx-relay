'use client'

import { ArrowLeftIcon, ArrowRightIcon, CopyIcon, PlusIcon, Trash2Icon } from 'lucide-react'
import { useState } from 'react'
import { EmptyState, Notice, Panel } from '@/components/shared/page'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { moveItem } from '@/domain/factory'
import { stageKinds, type FactoryInstance, type Stage, type StageKind } from '@/domain/models'
import { refreshPorts, validateWorkflow } from '@/domain/workflow'
import { cn } from '@/lib/utils'
import { useCommand, useWorkspace } from '@/state/workspace-provider'
import { defaultOperation, StageInspector } from './stage-inspector'
import { stageKindLabels } from './stage-labels'
import { useRunDemo } from './use-run-demo'
import { WorkflowGraph } from './workflow-graph'

function freeId(stages: Stage[]) {
  for (let n = 1; ; n += 1) if (!stages.some((s) => s.id === `stage-${n}`)) return `stage-${n}`
}

export function WorkflowEditor({ factory }: { factory: FactoryInstance }) {
  const { state } = useWorkspace()
  const command = useCommand()
  const runDemo = useRunDemo(factory.id)
  const stages = factory.workflowDraft ?? factory.workflow.stages
  const [selectedId, setSelectedId] = useState(stages[0]?.id ?? null)
  const [checked, setChecked] = useState(false)
  const index = stages.findIndex((s) => s.id === selectedId)
  const selected = stages[index]
  const issues = validateWorkflow(state, factory, stages)
  const dirty = factory.workflowDraft !== null

  const save = (next: Stage[]) =>
    command({ type: 'workflow.draft', id: factory.id, stages: refreshPorts(next, state.servers) })
  const add = (kind: StageKind) => {
    const id = freeId(stages)
    save([
      ...stages,
      {
        id,
        label: `New ${stageKindLabels[kind].toLowerCase()}`,
        kind,
        operation: defaultOperation[kind],
        inputs: [],
        modelId: null,
        roleId: null,
        instructions: '',
      },
    ])
    setSelectedId(id)
  }
  const duplicate = (stage: Stage) => {
    const id = freeId(stages)
    save(
      stages.toSpliced(index + 1, 0, { ...stage, id, label: `${stage.label.slice(0, 55)} copy` }),
    )
    setSelectedId(id)
  }
  const remove = (stage: Stage) => {
    save(
      stages
        .filter((s) => s.id !== stage.id)
        .map((s) => ({ ...s, inputs: s.inputs.filter((i) => i.from !== stage.id) })),
    )
    setSelectedId(stages.find((s) => s.id !== stage.id)?.id ?? null)
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline">
              <PlusIcon /> Add stage
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            {stageKinds.map((kind) => (
              <DropdownMenuItem key={kind} onSelect={() => add(kind)}>
                {stageKindLabels[kind]}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <span role="status" className="mr-auto text-xs text-muted-foreground">
          {dirty
            ? 'Unsaved draft, kept until you refresh'
            : `Saved version ${factory.workflow.revision}`}
        </span>
        <Button
          variant="ghost"
          disabled={!dirty}
          onClick={() => {
            command({ type: 'workflow.draft', id: factory.id, stages: null }, 'Draft discarded')
            setSelectedId(factory.workflow.stages[0]?.id ?? null)
          }}
        >
          Reset draft
        </Button>
        <Button variant="outline" onClick={() => setChecked(true)}>
          Validate
        </Button>
        <Button
          disabled={!dirty}
          onClick={() => command({ type: 'workflow.save', id: factory.id }, 'Workflow saved')}
        >
          Save draft
        </Button>
        <Button
          variant="outline"
          disabled={dirty || factory.archived}
          title={dirty ? 'Save the draft first' : undefined}
          onClick={() => runDemo()}
        >
          Run this workflow
        </Button>
      </div>
      {(checked || issues.some((i) => i.code === 'model-unavailable')) && (
        <Notice
          tone={
            issues.some((i) => i.severity === 'error')
              ? 'danger'
              : issues.length > 0
                ? 'warning'
                : 'success'
          }
        >
          {issues.length === 0 ? (
            'Ready to run. No problems found.'
          ) : (
            <ul aria-label="Workflow problems" className="grid gap-1">
              {issues.map((issue, i) => (
                <li key={i}>
                  {issue.stageId ? (
                    <button
                      type="button"
                      className="text-left underline"
                      onClick={() => setSelectedId(issue.stageId)}
                    >
                      {issue.message}
                    </button>
                  ) : (
                    issue.message
                  )}
                </li>
              ))}
            </ul>
          )}
        </Notice>
      )}
      <div className="grid min-w-0 items-start gap-5 wide:grid-cols-[minmax(0,1fr)_330px]">
        <div className="grid min-w-0 gap-5">
          <Panel title="Workflow">
            {stages.length === 0 ? (
              <EmptyState title="No stages yet">Add a stage to begin.</EmptyState>
            ) : (
              <WorkflowGraph
                stages={stages}
                selectedId={selectedId}
                onSelect={setSelectedId}
                problemIds={
                  new Set(
                    issues.flatMap((i) => (i.stageId && i.severity === 'error' ? [i.stageId] : [])),
                  )
                }
              />
            )}
          </Panel>
          {stages.length > 0 && (
            <Panel title="Stage list" bodyClassName="p-0">
              <ol className="divide-y">
                {stages.map((stage) => (
                  <li key={stage.id}>
                    <button
                      type="button"
                      aria-pressed={stage.id === selectedId}
                      onClick={() => setSelectedId(stage.id)}
                      className={cn(
                        'grid w-full gap-0.5 px-5 py-3 text-left hover:bg-muted',
                        stage.id === selectedId && 'bg-accent',
                      )}
                    >
                      <span className="font-medium wrap-anywhere">{stage.label}</span>
                      <span className="text-xs text-muted-foreground">
                        {stageKindLabels[stage.kind]} ·{' '}
                        {stage.inputs.length > 0
                          ? `after ${stage.inputs.map((i) => `${stages.find((s) => s.id === i.from)?.label ?? i.from} (${i.port})`).join(', ')}`
                          : 'starts from the brief'}
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
            </Panel>
          )}
        </div>
        {selected && (
          <div className="grid min-w-0 gap-3">
            <div className="flex gap-1">
              <Button
                variant="outline"
                size="icon"
                aria-label="Move stage earlier in the list"
                disabled={index === 0}
                onClick={() => save(moveItem(stages, index, index - 1))}
              >
                <ArrowLeftIcon />
              </Button>
              <Button
                variant="outline"
                size="icon"
                aria-label="Move stage later in the list"
                disabled={index === stages.length - 1}
                onClick={() => save(moveItem(stages, index, index + 1))}
              >
                <ArrowRightIcon />
              </Button>
              <Button
                variant="outline"
                size="icon"
                aria-label="Duplicate stage"
                onClick={() => duplicate(selected)}
              >
                <CopyIcon />
              </Button>
              <Button
                variant="outline"
                size="icon"
                aria-label="Remove stage"
                onClick={() => remove(selected)}
              >
                <Trash2Icon />
              </Button>
            </div>
            <StageInspector
              key={selected.id}
              stage={selected}
              stages={stages}
              onChange={(changes) =>
                save(stages.map((s) => (s.id === selected.id ? { ...s, ...changes } : s)))
              }
            />
          </div>
        )}
      </div>
    </>
  )
}
