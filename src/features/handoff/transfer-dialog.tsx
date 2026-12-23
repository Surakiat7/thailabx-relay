'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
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
import { composeHandoff, originLabel, snapshotOutput } from '@/domain/handoff'
import type { Output } from '@/domain/models'
import { selectFactories } from '@/state/selectors'
import { useCommand, useWorkspace } from '@/state/workspace-provider'

/** Only the summary is chosen at first. Patches and full drafts need a deliberate tick. */
export function TransferDialog({
  output,
  submissionId,
  onClose,
}: {
  output: Output
  submissionId: string
  onClose: () => void
}) {
  const { state } = useWorkspace()
  const command = useCommand()
  const router = useRouter()
  const from = state.factories.find((f) => f.id === output.factoryId)
  const destinations = selectFactories(state).filter((f) => f.id !== output.factoryId)
  const [destinationId, setDestinationId] = useState(
    destinations.find((f) => f.id === 'video')?.id ?? destinations[0]?.id ?? '',
  )
  const [profileId, setProfileId] = useState('')
  const [summary, setSummary] = useState(true)
  const [body, setBody] = useState(false)
  const [goal, setGoal] = useState('')
  const to = destinations.find((f) => f.id === destinationId)
  const parts = [...(summary ? (['summary'] as const) : []), ...(body ? (['body'] as const) : [])]
  const reviewedText = composeHandoff({
    goal,
    from: from?.title ?? '',
    to: to?.title ?? 'Choose a factory',
    sources: parts.map((part) => snapshotOutput(output, from?.title ?? '', part)),
  })
  const profile = state.profiles.find((p) => p.id === profileId)

  const submit = () => {
    if (!to) return
    const result = command(
      {
        type: 'handoff.transfer',
        request: {
          submissionId,
          outputId: output.id,
          parts,
          destinationFactoryId: to.id,
          destinationProfileId: profile?.id ?? null,
          destinationProfile: profile
            ? originFromProfile(profile, providerName(profile.providerId))
            : null,
          goal,
          reviewedText,
        },
      },
      `Brief updated in ${to.title}`,
    )
    if (!result.ok) return
    onClose()
    router.push(routes.factory(to.id, 'settings'))
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Send to another factory</DialogTitle>
          <DialogDescription>
            The chosen parts become the other factory’s brief. Tool permissions are never sent.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            label="Destination factory"
            value={destinationId}
            onChange={(e) => setDestinationId(e.target.value)}
          >
            {destinations.length === 0 && <option value="">No other factory</option>}
            {destinations.map((f) => (
              <option key={f.id} value={f.id}>
                {f.title}
              </option>
            ))}
          </SelectField>
          <SelectField
            label="Account (optional)"
            value={profileId}
            onChange={(e) => setProfileId(e.target.value)}
          >
            <option value="">None</option>
            {state.profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {originLabel(originFromProfile(p, providerName(p.providerId)))}
              </option>
            ))}
          </SelectField>
        </div>
        <fieldset>
          <legend className="font-medium">Include</legend>
          <CheckField label="Approved summary" checked={summary} onChange={setSummary} />
          <CheckField
            label="Full output"
            description="May contain a patch, sources or captions."
            checked={body}
            onChange={setBody}
          />
        </fieldset>
        <TextAreaField
          label="Next step (optional)"
          rows={2}
          maxLength={2000}
          value={goal}
          onChange={(e) => setGoal(e.target.value)}
        />
        {to?.brief && (
          <Notice tone="warning">
            <strong className="font-semibold">
              This replaces the current brief in {to.title}:
            </strong>{' '}
            <span className="line-clamp-3">{to.brief}</span>
          </Notice>
        )}
        <div className="grid min-w-0 gap-1.5">
          <h3 className="font-medium">Preview</h3>
          <pre
            data-testid="transfer-preview"
            tabIndex={0}
            aria-label="Transfer preview"
            className="max-h-56 overflow-auto rounded-lg border bg-muted p-3 font-mono text-xs whitespace-pre-wrap wrap-anywhere"
          >
            {reviewedText}
          </pre>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={!to || parts.length === 0} onClick={submit}>
            Replace brief
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
