'use client'

import { UploadIcon } from 'lucide-react'
import { useRef } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { providerName } from '@/config/providers'
import { originFromProfile } from '@/domain/accounts'
import { checkImportBatch } from '@/domain/items'
import { isActiveProfile } from '@/state/selectors'
import { useCommand, useWorkspace } from '@/state/workspace-provider'

/** Sizes and types are checked before any file is opened. One bad file stops the whole batch. */
export function ImportFilesButton() {
  const { state } = useWorkspace()
  const command = useCommand()
  const input = useRef<HTMLInputElement>(null)
  const importFiles = async (files: File[]) => {
    const checked = checkImportBatch(files)
    if (!checked.ok) return toast.error(checked.error)
    const profile = state.profiles.find((p) => isActiveProfile(state, p))
    const origin = profile
      ? originFromProfile(profile, providerName(profile.providerId))
      : { providerId: 'relay', providerName: 'Relay', profileId: null, profileLabel: '' }
    try {
      const items = await Promise.all(
        files.map(async (file) => ({
          kind: 'artifact' as const,
          title: file.name,
          origin,
          content: {
            type: 'text' as const,
            text: new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer()),
          },
        })),
      )
      command(
        { type: 'item.add', items },
        `${items.length} file${items.length === 1 ? '' : 's'} added`,
      )
    } catch {
      toast.error('A file is not readable text. Nothing was added.')
    }
  }
  return (
    <>
      <input
        ref={input}
        type="file"
        multiple
        hidden
        aria-label="Files to import"
        onChange={(e) => {
          const files = [...(e.target.files ?? [])]
          e.target.value = ''
          if (files.length > 0) void importFiles(files)
        }}
      />
      <Button variant="outline" onClick={() => input.current?.click()}>
        <UploadIcon /> Import files
      </Button>
    </>
  )
}
