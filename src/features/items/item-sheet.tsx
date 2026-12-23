'use client'

import { ArrowRightLeftIcon, PencilIcon, Trash2Icon } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { CopyButton } from '@/components/shared/copy-button'
import { Notice } from '@/components/shared/page'
import { Button } from '@/components/ui/button'
import { SheetContent } from '@/components/shared/overlays'
import { Sheet, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { routes } from '@/config/routes'
import { originLabel } from '@/domain/handoff'
import type { WorkspaceItem } from '@/domain/models'
import { backlinks } from '@/domain/wiki'
import { useHandoff } from '@/features/handoff/handoff-provider'
import { bangkokTime } from '@/lib/format'
import { useCommand, useWorkspace } from '@/state/workspace-provider'
import { ItemEditorDialog } from './item-editor-dialog'
import { libraries } from './library-config'
import { LinkedText } from './linked-text'

export function ItemSheet({ item, onClose }: { item: WorkspaceItem; onClose: () => void }) {
  const { state } = useWorkspace()
  const command = useCommand()
  const openHandoff = useHandoff()
  const [editing, setEditing] = useState(false)
  const { noun } = libraries[item.kind]
  const text = item.content.type === 'text' ? item.content.text : item.content.url
  const handoff = state.handoffs.find((h) => h.id === item.handoffId)
  const factory = state.factories.find((f) => f.id === item.factoryId)
  const linkedFrom = item.kind === 'wiki' ? backlinks(state.items, item.id) : []
  return (
    <>
      <Sheet open onOpenChange={(open) => !open && onClose()}>
        <SheetContent className="w-full gap-0 overflow-y-auto sm:max-w-xl">
          <SheetHeader className="pr-12">
            <SheetTitle className="text-lg wrap-anywhere">{item.title}</SheetTitle>
            <SheetDescription>
              {originLabel(item.origin)} · Version {item.version} · {bangkokTime(item.updatedAt)}
            </SheetDescription>
          </SheetHeader>
          <div className="grid min-w-0 gap-4 px-4 pb-6">
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => openHandoff({ itemId: item.id })}>
                <ArrowRightLeftIcon /> Handoff
              </Button>
              <CopyButton text={text} />
              <Button variant="outline" onClick={() => setEditing(true)}>
                <PencilIcon /> Edit
              </Button>
              <ConfirmDialog
                trigger={
                  <Button variant="ghost">
                    <Trash2Icon /> Delete
                  </Button>
                }
                title={`Delete “${item.title}”?`}
                description="Copies already included in a handoff stay in that handoff."
                confirmLabel={`Delete ${noun}`}
                onConfirm={() => {
                  if (command({ type: 'item.remove', id: item.id }, 'Deleted').ok) onClose()
                }}
              />
            </div>
            {item.content.type === 'link' && (
              <Notice tone="warning">Link only. Relay has no copy of the content.</Notice>
            )}
            {factory && (
              <p className="text-muted-foreground">
                From{' '}
                <Link href={routes.factory(factory.id)} className="text-primary underline">
                  {factory.title}
                </Link>
              </p>
            )}
            <pre
              data-testid="item-body"
              tabIndex={0}
              aria-label="Content"
              className="max-h-[55svh] overflow-auto rounded-lg border bg-muted p-4 font-mono text-[13px] leading-relaxed whitespace-pre-wrap wrap-anywhere"
            >
              {item.kind === 'artifact' ? text : <LinkedText text={text} />}
            </pre>
            {item.kind === 'wiki' && (
              <section className="grid gap-2">
                <h3 className="font-semibold">Linked from</h3>
                {linkedFrom.length === 0 && (
                  <p className="text-muted-foreground">No other page links here yet.</p>
                )}
                <ul className="grid gap-1">
                  {linkedFrom.map((source) => (
                    <li key={source.id}>
                      <Link
                        className="text-primary hover:underline"
                        href={libraries[source.kind].href(source.id)}
                      >
                        {source.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {handoff && (
              <details className="rounded-lg border p-3">
                <summary className="font-medium">Original handoff record</summary>
                <p className="mt-2 text-xs text-muted-foreground">
                  {handoff.sources.length} source{handoff.sources.length === 1 ? '' : 's'} ·{' '}
                  {bangkokTime(handoff.createdAt)}. Editing this note does not change the record.
                </p>
                <pre
                  data-testid="handoff-record"
                  className="mt-2 max-h-64 overflow-auto font-mono text-xs whitespace-pre-wrap wrap-anywhere"
                >
                  {handoff.reviewedText}
                </pre>
              </details>
            )}
          </div>
        </SheetContent>
      </Sheet>
      {editing && (
        <ItemEditorDialog kind={item.kind} item={item} onClose={() => setEditing(false)} />
      )}
    </>
  )
}
