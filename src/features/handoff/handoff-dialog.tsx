'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'
import { CopyButton } from '@/components/shared/copy-button'
import { CheckField, SelectField, TextAreaField } from '@/components/shared/fields'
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
import { routes } from '@/config/routes'
import { originFromProfile } from '@/domain/accounts'
import { composeHandoff, defaultDestination, originLabel, snapshotItem } from '@/domain/handoff'
import type { AccountProfile, ItemKind } from '@/domain/models'
import { usageLabel } from '@/lib/format'
import { selectItems } from '@/state/selectors'
import { useWorkspace } from '@/state/workspace-provider'
import type { HandoffStart } from './handoff-provider'

const groups: { kind: ItemKind; label: string }[] = [
  { kind: 'artifact', label: 'Artifacts' },
  { kind: 'context', label: 'Context' },
  { kind: 'wiki', label: 'Wiki pages' },
]
const snapshot = (profile: AccountProfile) =>
  originFromProfile(profile, providerName(profile.providerId))

export function HandoffDialog({
  start,
  submissionId,
  onClose,
}: {
  start: HandoffStart
  submissionId: string
  onClose: () => void
}) {
  const { state, run } = useWorkspace()
  const router = useRouter()
  const [origin, setOrigin] = useState(() => {
    const item = state.items.find((i) => i.id === start.itemId)
    if (item) return item.origin
    const profile =
      state.profiles.find((p) => p.id === start.profileId) ??
      state.profiles.find((p) =>
        Object.values(state.workspace.activeProfileByProvider).includes(p.id),
      )
    return profile ? snapshot(profile) : null
  })
  const [destinationId, setDestinationId] = useState(
    () => defaultDestination(state, origin)?.id ?? '',
  )
  // Remembers which version was on screen when each source was chosen.
  const [reviewed, setReviewed] = useState<Record<string, number>>(() => {
    const item = state.items.find((i) => i.id === start.itemId)
    return item ? { [item.id]: item.version } : {}
  })
  const [goal, setGoal] = useState('')
  const [error, setError] = useState('')

  const destination = state.profiles.find(
    (p) => p.id === destinationId && p.id !== origin?.profileId,
  )
  const chosen = groups
    .flatMap((g) => selectItems(state, g.kind))
    .filter((i) => reviewed[i.id] !== undefined)
  const changed = chosen.some((i) => i.version !== reviewed[i.id])
  const from = origin ? originLabel(origin) : 'Relay'
  const target = destination ? snapshot(destination) : null
  const preview = composeHandoff({
    goal,
    from,
    to: target ? originLabel(target) : 'Choose an account',
    sources: chosen.map(snapshotItem),
  })
  const ready = target !== null && !changed && (goal.trim() !== '' || chosen.length > 0)
  const sourceUsage = state.profiles.find((p) => p.id === origin?.profileId)?.usage ?? null

  const submit = () => {
    if (!target) return
    const result = run({
      type: 'handoff.create',
      request: {
        submissionId,
        goal,
        from,
        destination: target,
        itemIds: chosen.map((i) => i.id),
        reviewedText: preview,
      },
    })
    if (!result.ok) return setError(result.error)
    toast.success(`${originLabel(target)} selected. Handoff saved in Context.`)
    onClose()
    router.push(routes.context(result.value))
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Handoff</DialogTitle>
          <DialogDescription>
            Choose what the next account needs. Nothing is sent to a provider.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            label="From"
            value={origin?.profileId ?? ''}
            hint={`Usage: ${usageLabel(sourceUsage)}`}
            onChange={(e) => {
              const profile = state.profiles.find((p) => p.id === e.target.value)
              if (!profile) return
              const next = snapshot(profile)
              setOrigin(next)
              if (destinationId === profile.id)
                setDestinationId(defaultDestination(state, next)?.id ?? '')
            }}
          >
            {origin && !state.profiles.some((p) => p.id === origin.profileId) && (
              <option value={origin.profileId ?? ''}>{originLabel(origin)} (removed)</option>
            )}
            {!origin && <option value="">No account</option>}
            {state.profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {originLabel(snapshot(p))}
              </option>
            ))}
          </SelectField>
          <SelectField
            label="To"
            value={destination?.id ?? ''}
            hint={
              destination
                ? `Usage: ${usageLabel(destination.usage)}`
                : 'Choose a different account.'
            }
            onChange={(e) => setDestinationId(e.target.value)}
          >
            <option value="">Choose an account</option>
            {state.profiles
              .filter((p) => p.id !== origin?.profileId)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {originLabel(snapshot(p))}
                </option>
              ))}
          </SelectField>
        </div>
        <TextAreaField
          label="Next step"
          placeholder="What should happen next?"
          rows={2}
          maxLength={4000}
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
        />
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="grid max-h-72 content-start gap-3 overflow-y-auto rounded-lg border p-3">
            {groups.map(({ kind, label }) => (
              <fieldset key={kind} className="min-w-0">
                <legend className="text-xs font-medium text-muted-foreground">{label}</legend>
                {selectItems(state, kind).map((item) => (
                  <CheckField
                    key={item.id}
                    label={item.title}
                    description={
                      item.content.type === 'link'
                        ? `${originLabel(item.origin)} · Link only`
                        : originLabel(item.origin)
                    }
                    checked={reviewed[item.id] !== undefined}
                    onChange={(on) =>
                      setReviewed((current) => {
                        const { [item.id]: _removed, ...rest } = current
                        return on ? { ...rest, [item.id]: item.version } : rest
                      })
                    }
                  />
                ))}
              </fieldset>
            ))}
          </div>
          <div className="grid min-w-0 content-start gap-1.5">
            <div className="flex justify-between text-xs">
              <h3 className="font-medium">Preview</h3>
              <span className="text-muted-foreground">
                {preview.length.toLocaleString('en-US')} characters
              </span>
            </div>
            <pre
              data-testid="handoff-preview"
              tabIndex={0}
              aria-label="Handoff preview"
              className="max-h-65 overflow-auto rounded-lg border bg-muted p-3 font-mono text-xs whitespace-pre-wrap wrap-anywhere"
            >
              {preview}
            </pre>
          </div>
        </div>
        {chosen.some((i) => i.content.type === 'link') && (
          <Notice tone="warning">
            A link-only source is included. The next account may not be able to open it.
          </Notice>
        )}
        {changed && (
          <Notice tone="warning">
            A source changed. Read the preview again.{' '}
            <button
              type="button"
              className="font-medium underline"
              onClick={() => setReviewed(Object.fromEntries(chosen.map((i) => [i.id, i.version])))}
            >
              I reviewed the update
            </button>
          </Notice>
        )}
        {error && <Notice tone="danger">{error}</Notice>}
        <DialogFooter className="flex-wrap">
          <CopyButton text={preview} />
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={!ready} onClick={submit}>
            Simulate handoff
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
