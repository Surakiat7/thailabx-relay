'use client'

import { useState, type FormEvent } from 'react'
import { CheckField, SelectField, TextAreaField, TextField } from '@/components/shared/fields'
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
import { capabilities } from '@/domain/capabilities'
import { useWorkspace } from '@/state/workspace-provider'

export function RoleDialog({ onClose }: { onClose: () => void }) {
  const { state, run } = useWorkspace()
  const [form, setForm] = useState({
    name: '',
    capability: 'text.generate',
    instructions: '',
    allowedTools: [] as string[],
    outputContract: '',
  })
  const [error, setError] = useState('')
  const update = (changes: Partial<typeof form>) => setForm((f) => ({ ...f, ...changes }))
  const submit = (event: FormEvent) => {
    event.preventDefault()
    const result = run({ type: 'role.add', input: form })
    if (result.ok) onClose()
    else setError(result.error)
  }
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92svh] overflow-y-auto">
        <form onSubmit={submit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>Add agent role</DialogTitle>
            <DialogDescription>
              A reusable job. Each factory chooses its own model for it.
            </DialogDescription>
          </DialogHeader>
          <TextField
            label="Name"
            placeholder="Editor"
            value={form.name}
            required
            maxLength={60}
            onChange={(e) => update({ name: e.target.value })}
          />
          <SelectField
            label="Task"
            value={form.capability}
            onChange={(e) => update({ capability: e.target.value })}
          >
            {capabilities.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </SelectField>
          <TextAreaField
            label="Instructions"
            value={form.instructions}
            rows={3}
            maxLength={2000}
            onChange={(e) => update({ instructions: e.target.value })}
          />
          <TextField
            label="Expected result"
            value={form.outputContract}
            maxLength={200}
            onChange={(e) => update({ outputContract: e.target.value })}
          />
          <fieldset>
            <legend className="font-medium">Tools it may ask for</legend>
            <p className="text-xs text-muted-foreground">
              This does not give permission. You allow tools in each factory.
            </p>
            <div className="max-h-40 overflow-y-auto">
              {state.servers
                .flatMap((s) => s.tools)
                .map((t) => (
                  <CheckField
                    key={t.id}
                    label={t.id}
                    checked={form.allowedTools.includes(t.id)}
                    onChange={(on) =>
                      update({
                        allowedTools: on
                          ? [...form.allowedTools, t.id]
                          : form.allowedTools.filter((x) => x !== t.id),
                      })
                    }
                  />
                ))}
            </div>
          </fieldset>
          {error && <Notice tone="danger">{error}</Notice>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">Add role</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
