'use client'

import { BotIcon, MoreHorizontalIcon, PlusIcon, UserRoundIcon, UsersIcon } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { SearchField, SelectField } from '@/components/shared/fields'
import { EmptyState, PageHeader, Panel } from '@/components/shared/page'
import { Button } from '@/components/ui/button'
import { DialogContent } from '@/components/shared/overlays'
import { Dialog, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { capabilities, findCapability } from '@/domain/capabilities'
import type { ModelDefinition } from '@/domain/models'
import { AccountFormDialog } from '@/features/accounts/account-form-dialog'
import { cn } from '@/lib/utils'
import { useCommand, useWorkspace } from '@/state/workspace-provider'
import { ModelDialog } from './model-dialog'
import { RoleDialog } from './role-dialog'

const choices = [
  {
    id: 'account',
    icon: UserRoundIcon,
    title: 'Account profile',
    text: 'A label for a login, such as Claude Work. Use it as a handoff destination.',
  },
  {
    id: 'model',
    icon: BotIcon,
    title: 'Model',
    text: 'Something a workflow step can use, such as a language or speech model.',
  },
  {
    id: 'role',
    icon: UsersIcon,
    title: 'Agent role',
    text: 'A reusable job with instructions, such as Reviewer or Narrator.',
  },
] as const
type DialogState =
  | { type: 'choose' | 'account' | 'model' | 'role' }
  | { type: 'edit' | 'copy'; model: ModelDefinition }
  | null
const connections = { demo: 'Demo', manual: 'Manual', future: 'Future adapter' }
const capabilityLabel = (id: string) => findCapability(id)?.label ?? id

export function ModelsView() {
  const { state } = useWorkspace()
  const command = useCommand()
  const [dialog, setDialog] = useState<DialogState>(null)
  const [query, setQuery] = useState('')
  const [capability, setCapability] = useState('')
  const close = () => setDialog(null)
  const visible = state.models.filter(
    (m) =>
      `${m.name} ${m.provider} ${m.category}`
        .toLocaleLowerCase()
        .includes(query.trim().toLocaleLowerCase()) &&
      (!capability || m.capabilities.includes(capability)),
  )
  return (
    <>
      <PageHeader
        title="AI models"
        description="Models and roles your workflows can use. All sample models are simulated."
        actions={
          <Button onClick={() => setDialog({ type: 'choose' })}>
            <PlusIcon /> Add AI
          </Button>
        }
      />
      <div className="flex flex-wrap gap-3">
        <SearchField
          label="Search models"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <SelectField
          hideLabel
          label="Capability"
          className="w-full cards:w-56"
          value={capability}
          onChange={(e) => setCapability(e.target.value)}
        >
          <option value="">All capabilities</option>
          {capabilities.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </SelectField>
      </div>
      {visible.length === 0 ? (
        <Panel>
          <EmptyState title="No matching models" />
        </Panel>
      ) : (
        <ul aria-label="Models" className="grid gap-4 cards:grid-cols-2 wide:grid-cols-3">
          {visible.map((model) => {
            const usedBy = state.factories.filter((f) =>
              (f.workflowDraft ?? f.workflow.stages).some((s) => s.modelId === model.id),
            )
            return (
              <li
                key={model.id}
                data-model={model.id}
                className={cn(
                  'grid content-start gap-3 rounded-panel border bg-card p-5 shadow-panel',
                  !model.enabled && 'bg-muted',
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="text-base font-semibold wrap-anywhere">{model.name}</h2>
                    <p className="text-xs text-muted-foreground wrap-anywhere">
                      {model.provider} · {connections[model.connection]} ·{' '}
                      {model.hosting === 'local' ? 'Local' : 'Hosted'}
                    </p>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="-mt-1.5 -mr-2"
                        aria-label={`${model.name} options`}
                      >
                        <MoreHorizontalIcon />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onSelect={() => setDialog({ type: 'edit', model })}>
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => setDialog({ type: 'copy', model })}>
                        Duplicate
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        disabled={!model.enabled}
                        onSelect={() =>
                          toast.success(
                            `${model.name}: sample ${model.outputKinds.join(', ')} result returned. No model was called.`,
                          )
                        }
                      >
                        Test with sample
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onSelect={() =>
                          command(
                            { type: 'model.setEnabled', id: model.id, enabled: !model.enabled },
                            model.enabled ? `${model.name} disabled` : `${model.name} enabled`,
                          )
                        }
                      >
                        {model.enabled ? 'Disable' : 'Enable'}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                <p>{model.capabilities.map(capabilityLabel).join(', ')}</p>
                <p className="text-xs text-muted-foreground">
                  Reads {model.inputKinds.join(', ')}. Creates {model.outputKinds.join(', ')}.
                </p>
                <p className="text-xs text-muted-foreground">
                  {!model.enabled && (
                    <strong className="font-medium text-warning">Disabled. </strong>
                  )}
                  {usedBy.length > 0
                    ? `Used by ${usedBy.map((f) => f.title).join(', ')}`
                    : 'Not used by a factory'}
                </p>
              </li>
            )
          })}
        </ul>
      )}
      <Panel
        title="Agent roles"
        action={
          <Button variant="ghost" size="sm" onClick={() => setDialog({ type: 'role' })}>
            <PlusIcon /> Add role
          </Button>
        }
        bodyClassName="p-0"
      >
        <ul aria-label="Agent roles" className="divide-y">
          {state.roles.map((role) => (
            <li key={role.id} className="grid gap-1 px-5 py-3.5">
              <p className="font-medium">
                {role.name}{' '}
                <span className="font-normal text-muted-foreground">
                  · {capabilityLabel(role.capability)}
                </span>
              </p>
              <p className="text-muted-foreground wrap-anywhere">{role.instructions}</p>
            </li>
          ))}
        </ul>
      </Panel>
      {dialog?.type === 'choose' && (
        <Dialog open onOpenChange={(open) => !open && close()}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add AI</DialogTitle>
              <DialogDescription>What do you want to add?</DialogDescription>
            </DialogHeader>
            <ul className="grid gap-2.5">
              {choices.map((choice) => (
                <li key={choice.id}>
                  <button
                    type="button"
                    onClick={() => setDialog({ type: choice.id })}
                    className="flex w-full gap-3 rounded-lg border p-4 text-left hover:border-primary hover:bg-accent"
                  >
                    <choice.icon aria-hidden className="mt-0.5 size-5 shrink-0 text-primary" />
                    <span>
                      <span className="block font-medium">{choice.title}</span>
                      <span className="text-muted-foreground">{choice.text}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </DialogContent>
        </Dialog>
      )}
      {dialog?.type === 'account' && (
        <AccountFormDialog target={{ providerId: 'claude' }} onClose={close} />
      )}
      {dialog?.type === 'model' && <ModelDialog onClose={close} />}
      {(dialog?.type === 'edit' || dialog?.type === 'copy') && (
        <ModelDialog model={dialog.model} copy={dialog.type === 'copy'} onClose={close} />
      )}
      {dialog?.type === 'role' && <RoleDialog onClose={close} />}
    </>
  )
}
