'use client'

import { useState, type FormEvent } from 'react'
import { SelectField, TextAreaField, TextField } from '@/components/shared/fields'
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
import { originFromProfile } from '@/domain/accounts'
import { originLabel } from '@/domain/handoff'
import type { ItemContent, ItemKind, WorkspaceItem } from '@/domain/models'
import { isActiveProfile } from '@/state/selectors'
import { useWorkspace } from '@/state/workspace-provider'
import { libraries } from './library-config'

export function ItemEditorDialog({
  kind,
  item,
  onClose,
}: {
  kind: ItemKind
  item?: WorkspaceItem
  onClose: (savedId?: string) => void
}) {
  const { state, run, isDemo } = useWorkspace()
  const { noun } = libraries[kind]
  const [title, setTitle] = useState(item?.title ?? '')
  const [type, setType] = useState<ItemContent['type']>(item?.content.type ?? 'text')
  const [text, setText] = useState(item?.content.type === 'text' ? item.content.text : '')
  const [link, setLink] = useState(item?.content.type === 'link' ? item.content.url : '')
  const [aliases, setAliases] = useState(item?.aliases.join(', ') ?? '')
  const [profileId, setProfileId] = useState(
    () => state.profiles.find((p) => isActiveProfile(state, p))?.id ?? '',
  )
  const [error, setError] = useState('')

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const profile = state.profiles.find((p) => p.id === profileId)
    const input = {
      title,
      content: type === 'text' ? { type, text } : { type, url: link },
      aliases: aliases
        .split(',')
        .map((a) => a.trim())
        .filter(Boolean),
    }
    const origin = profile
      ? originFromProfile(profile, providerName(profile.providerId))
      : { providerId: 'relay', providerName: 'Relay', profileId: null, profileLabel: '' }
    const result = run(
      item
        ? { type: 'item.update', id: item.id, ...input }
        : { type: 'item.add', items: [{ kind, origin, ...input }] },
    )
    if (result.ok) onClose(result.value)
    else setError(result.error)
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-2xl">
        <form onSubmit={submit} className="grid min-w-0 gap-4">
          <DialogHeader>
            <DialogTitle>{item ? `Edit ${noun}` : `New ${noun}`}</DialogTitle>
            <DialogDescription>
              {isDemo ? 'Kept in this browser tab until you refresh.' : 'Saved to your workspace.'}
            </DialogDescription>
          </DialogHeader>
          <TextField
            label="Title"
            value={title}
            required
            maxLength={200}
            onChange={(e) => setTitle(e.target.value)}
          />
          {!item && state.profiles.length > 0 && (
            <SelectField
              label="Source account"
              value={profileId}
              onChange={(e) => setProfileId(e.target.value)}
            >
              {state.profiles.map((p) => (
                <option key={p.id} value={p.id}>
                  {originLabel(originFromProfile(p, providerName(p.providerId)))}
                </option>
              ))}
            </SelectField>
          )}
          {kind === 'artifact' && (
            <SelectField
              label="Save as"
              value={type}
              onChange={(e) => setType(e.target.value === 'link' ? 'link' : 'text')}
            >
              <option value="text">Text or code</option>
              <option value="link">Link only</option>
            </SelectField>
          )}
          {type === 'text' ? (
            <TextAreaField
              label="Content"
              mono
              rows={12}
              className="[&_textarea]:max-h-[45svh]"
              value={text}
              hint={kind === 'wiki' ? 'Link to a page with [[Page name]].' : undefined}
              onChange={(e) => setText(e.target.value)}
            />
          ) : (
            <TextField
              label="Address"
              type="text"
              inputMode="url"
              placeholder="https://"
              value={link}
              hint="Relay saves the address, not the content. It never opens the link."
              onChange={(e) => setLink(e.target.value)}
            />
          )}
          {kind === 'wiki' && (
            <TextField
              label="Other names"
              value={aliases}
              hint="Separate names with commas."
              onChange={(e) => setAliases(e.target.value)}
            />
          )}
          {error && <Notice tone="danger">{error}</Notice>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onClose()}>
              Cancel
            </Button>
            <Button type="submit">Save</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
