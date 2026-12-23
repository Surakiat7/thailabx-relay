'use client'

import { CheckIcon } from 'lucide-react'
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
import { providerName } from '@/config/providers'
import { HIGH_USAGE } from '@/domain/advisor'
import { useHandoff } from '@/features/handoff/handoff-provider'
import { usageLabel } from '@/lib/format'
import { cn } from '@/lib/utils'
import { isActiveProfile } from '@/state/selectors'
import { useCommand, useWorkspace } from '@/state/workspace-provider'
import { UsageMeter } from './usage-meter'

export function AccountPicker({
  providerId,
  onClose,
  onAdd,
}: {
  providerId: string
  onClose: () => void
  onAdd: () => void
}) {
  const { state } = useWorkspace()
  const command = useCommand()
  const openHandoff = useHandoff()
  const name = providerName(providerId)
  const profiles = state.profiles.filter((p) => p.providerId === providerId)
  const active = profiles.find((p) => isActiveProfile(state, p))
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Choose {name} account</DialogTitle>
          <DialogDescription>
            This changes where new work goes in Relay. Saved work stays where it is.
          </DialogDescription>
        </DialogHeader>
        <ul className="grid gap-2">
          {profiles.map((profile) => {
            const selected = profile.id === active?.id
            return (
              <li key={profile.id}>
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    if (
                      command(
                        { type: 'profile.select', id: profile.id },
                        `${name} · ${profile.label} selected`,
                      ).ok
                    )
                      onClose()
                  }}
                  className={cn(
                    'grid w-full gap-2 rounded-lg border p-3 text-left hover:bg-muted',
                    selected && 'border-primary bg-accent',
                  )}
                >
                  <span className="flex items-center justify-between gap-3">
                    <span className="min-w-0 font-medium wrap-anywhere">{profile.label}</span>
                    <span className="flex items-center gap-2">
                      {usageLabel(profile.usage)}
                      {selected && (
                        <CheckIcon aria-label="Selected" className="size-4 text-primary" />
                      )}
                    </span>
                  </span>
                  <UsageMeter usage={profile.usage} providerId={providerId} label={profile.label} />
                </button>
              </li>
            )
          })}
        </ul>
        {active?.usage != null && active.usage >= HIGH_USAGE && (
          <Notice tone="warning">
            {active.label} is at {active.usage}%. You can continue the work in another account.
          </Notice>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onAdd}>
            Add account
          </Button>
          <Button
            onClick={() => {
              onClose()
              openHandoff({ profileId: active?.id })
            }}
          >
            Prepare handoff
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
