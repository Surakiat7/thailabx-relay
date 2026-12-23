'use client'

import { useState, type FormEvent } from 'react'
import { SelectField, TextField } from '@/components/shared/fields'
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
import { providers } from '@/config/providers'
import { parseUsage } from '@/domain/accounts'
import type { AccountProfile } from '@/domain/models'
import { useWorkspace } from '@/state/workspace-provider'

export type AccountFormTarget = { profile: AccountProfile } | { providerId: string }

/** Mount only while open, so every opening starts from fresh values. */
export function AccountFormDialog({
  target,
  onClose,
}: {
  target: AccountFormTarget
  onClose: () => void
}) {
  const { run } = useWorkspace()
  const profile = 'profile' in target ? target.profile : null
  const [providerId, setProviderId] = useState(
    'profile' in target ? target.profile.providerId : target.providerId,
  )
  const [label, setLabel] = useState(profile?.label ?? '')
  const [usage, setUsage] = useState(profile?.usage?.toString() ?? '')
  const [error, setError] = useState('')

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const parsed = parseUsage(usage)
    if (!parsed.ok) return setError(parsed.error)
    const values = { label, usage: parsed.value }
    const result = run(
      profile
        ? { type: 'profile.edit', id: profile.id, ...values }
        : { type: 'profile.add', providerId, ...values },
    )
    if (result.ok) onClose()
    else setError(result.error)
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <form onSubmit={submit} className="grid gap-4">
          <DialogHeader>
            <DialogTitle>{profile ? 'Edit account' : 'Add account'}</DialogTitle>
            <DialogDescription>
              A label for an account you already use. Relay does not sign in or ask for a password.
            </DialogDescription>
          </DialogHeader>
          <SelectField
            label="Provider"
            value={providerId}
            disabled={profile !== null}
            onChange={(e) => setProviderId(e.target.value)}
          >
            {providers.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </SelectField>
          <TextField
            label="Account name"
            placeholder="Work"
            value={label}
            required
            maxLength={40}
            onChange={(e) => setLabel(e.target.value)}
          />
          <TextField
            label="Usage %"
            inputMode="numeric"
            placeholder="Unknown"
            value={usage}
            hint="Enter 0 to 100, or leave blank if you do not know. Relay does not measure usage."
            onChange={(e) => setUsage(e.target.value)}
          />
          {error && <Notice tone="danger">{error}</Notice>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit">{profile ? 'Save changes' : 'Add account'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
