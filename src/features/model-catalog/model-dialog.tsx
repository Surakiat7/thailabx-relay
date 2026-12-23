'use client'

import { useState, type FormEvent } from 'react'
import { CheckField, SelectField, TextField } from '@/components/shared/fields'
import { Notice } from '@/components/shared/page'
import { Button } from '@/components/ui/button'
import { DialogContent } from '@/components/shared/overlays'
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { capabilities, kindsFor } from '@/domain/capabilities'
import type { ModelInput } from '@/domain/catalog'
import { portTypes, type ModelDefinition, type PortType } from '@/domain/models'
import { useWorkspace } from '@/state/workspace-provider'

const emptyModel: ModelInput = {
  name: '',
  provider: '',
  referenceId: '',
  category: 'Custom',
  capabilities: [],
  inputKinds: [],
  outputKinds: [],
  connection: 'manual',
  hosting: 'hosted',
}
const toggle = <T,>(list: T[], value: T, on: boolean) =>
  on ? [...list, value] : list.filter((v) => v !== value)

export function ModelDialog({
  model,
  copy,
  onClose,
}: {
  model?: ModelDefinition
  copy?: boolean
  onClose: () => void
}) {
  const { run } = useWorkspace()
  const [form, setForm] = useState<ModelInput>(() => {
    if (!model) return emptyModel
    const { id: _id, enabled: _enabled, builtIn: _builtIn, ...input } = model
    return copy ? { ...input, name: `${input.name} copy`, connection: 'manual' } : input
  })
  const [error, setError] = useState('')
  const update = (changes: Partial<ModelInput>) => setForm((f) => ({ ...f, ...changes }))
  const submit = (event: FormEvent) => {
    event.preventDefault()
    const result = run(
      model && !copy
        ? { type: 'model.update', id: model.id, input: form }
        : { type: 'model.add', input: form },
    )
    if (result.ok) onClose()
    else setError(result.error)
  }
  const kinds = (label: string, key: 'inputKinds' | 'outputKinds') => (
    <fieldset className="min-w-0">
      <legend className="font-medium">{label}</legend>
      {portTypes.map((port: PortType) => (
        <CheckField
          key={port}
          label={port}
          checked={form[key].includes(port)}
          onChange={(on) => update({ [key]: toggle(form[key], port, on) })}
        />
      ))}
    </fieldset>
  )
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-xl">
        <form onSubmit={submit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>{model && !copy ? 'Edit model' : 'Add model'}</DialogTitle>
            <DialogDescription>
              Describe what the model can do. Relay does not ask for a key or connect to it.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Name"
              value={form.name}
              required
              maxLength={60}
              onChange={(e) => update({ name: e.target.value })}
            />
            <TextField
              label="Provider"
              value={form.provider}
              required
              maxLength={60}
              onChange={(e) => update({ provider: e.target.value })}
            />
            <TextField
              label="Category"
              value={form.category}
              maxLength={40}
              onChange={(e) => update({ category: e.target.value })}
            />
            <TextField
              label="Reference ID (optional)"
              value={form.referenceId}
              maxLength={100}
              onChange={(e) => update({ referenceId: e.target.value })}
            />
            <SelectField
              label="Connection"
              value={form.connection}
              onChange={(e) => update({ connection: e.target.value as ModelInput['connection'] })}
            >
              <option value="demo">Demo</option>
              <option value="manual">Manual</option>
              <option value="future">Future adapter</option>
            </SelectField>
            <SelectField
              label="Runs"
              value={form.hosting}
              onChange={(e) => update({ hosting: e.target.value as ModelInput['hosting'] })}
            >
              <option value="hosted">Hosted</option>
              <option value="local">On this computer</option>
            </SelectField>
          </div>
          <fieldset>
            <legend className="font-medium">Capabilities</legend>
            <div className="grid sm:grid-cols-2">
              {capabilities.map((c) => (
                <CheckField
                  key={c.id}
                  label={c.label}
                  checked={form.capabilities.includes(c.id)}
                  onChange={(on) => {
                    const next = toggle(form.capabilities, c.id, on)
                    const implied = kindsFor(next)
                    update({
                      capabilities: next,
                      inputKinds: implied.inputs,
                      outputKinds: implied.outputs,
                    })
                  }}
                />
              ))}
            </div>
          </fieldset>
          <details>
            <summary className="text-primary">Input and output types</summary>
            <div className="mt-3 grid grid-cols-2 gap-4">
              {kinds('Reads', 'inputKinds')}
              {kinds('Creates', 'outputKinds')}
            </div>
          </details>
          {error && <Notice tone="danger">{error}</Notice>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">Save model</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
