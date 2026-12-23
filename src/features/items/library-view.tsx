'use client'

import { PlusIcon } from 'lucide-react'
import { useState } from 'react'
import { SearchField, SelectField } from '@/components/shared/fields'
import { EmptyState, Notice, PageHeader, Panel } from '@/components/shared/page'
import { ProviderLogo } from '@/components/shared/provider-logo'
import { Button } from '@/components/ui/button'
import { originLabel } from '@/domain/handoff'
import type { ItemKind, WorkspaceItem } from '@/domain/models'
import { relativeTime } from '@/lib/format'
import { useUrlParams } from '@/lib/use-url-params'
import { selectItems } from '@/state/selectors'
import { useWorkspace } from '@/state/workspace-provider'
import { ImportFilesButton } from './import-files-button'
import { ItemEditorDialog } from './item-editor-dialog'
import { ItemIcon } from './item-icon'
import { ItemSheet } from './item-sheet'
import { libraries } from './library-config'

const statusOf = (item: WorkspaceItem) => {
  if (item.content.type === 'link') return 'Link only'
  return item.handoffId ? 'Saved handoff' : 'Saved copy'
}

export function LibraryView({ kind }: { kind: ItemKind }) {
  const { state, now } = useWorkspace()
  const url = useUrlParams()
  const [creating, setCreating] = useState(false)
  const config = libraries[kind]
  const items = selectItems(state, kind)
  const query = url.get('q')
  const source = url.get('source')
  const sources = [...new Map(items.map((i) => [originLabel(i.origin), i.origin])).keys()].sort()
  const needle = query.trim().toLocaleLowerCase()
  const visible = items.filter((item) => {
    const body = item.content.type === 'text' ? item.content.text : item.content.url
    const haystack = [item.title, body, originLabel(item.origin), ...item.aliases]
      .join('\n')
      .toLocaleLowerCase()
    return haystack.includes(needle) && (!source || originLabel(item.origin) === source)
  })
  const openId = url.get(config.param)
  const open = items.find((i) => i.id === openId)
  return (
    <>
      <PageHeader
        title={config.title}
        description={config.description}
        actions={
          <>
            {kind === 'artifact' && <ImportFilesButton />}
            <Button onClick={() => setCreating(true)}>
              <PlusIcon /> New {config.noun}
            </Button>
          </>
        }
      />
      {openId && !open && (
        <Notice tone="warning">That {config.noun} was not found. It may have been deleted.</Notice>
      )}
      <div className="flex flex-wrap gap-3">
        <SearchField
          label={`Search ${config.title.replace('LLM ', '').toLowerCase()} in all factories`}
          value={query}
          onChange={(e) => url.set({ q: e.target.value })}
        />
        <SelectField
          hideLabel
          label="Source account"
          className="w-full cards:w-52"
          value={source}
          onChange={(e) => url.set({ source: e.target.value })}
        >
          <option value="">All sources</option>
          {sources.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </SelectField>
      </div>
      <Panel bodyClassName="p-0">
        {visible.length === 0 ? (
          items.length === 0 ? (
            <EmptyState
              title={`No ${config.noun}s yet`}
              action={<Button onClick={() => setCreating(true)}>New {config.noun}</Button>}
            />
          ) : (
            <EmptyState
              title="No matches"
              action={
                <Button variant="outline" onClick={() => url.set({ q: null, source: null })}>
                  Clear filters
                </Button>
              }
            />
          )
        ) : (
          <ul aria-label={config.title} className="divide-y">
            {visible.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => url.set({ [config.param]: item.id })}
                  className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-1 px-5 py-3.5 text-left hover:bg-muted"
                >
                  <ItemIcon item={item} className="size-5 text-muted-foreground" />
                  <span className="min-w-0">
                    <span className="line-clamp-2 font-medium wrap-anywhere">{item.title}</span>
                    <span className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                      <ProviderLogo providerId={item.origin.providerId} size={13} />
                      {originLabel(item.origin)}
                    </span>
                  </span>
                  <span className="text-right text-xs text-muted-foreground">
                    <span
                      className={
                        item.content.type === 'link' ? 'block font-medium text-warning' : 'block'
                      }
                    >
                      {statusOf(item)}
                    </span>
                    {relativeTime(item.updatedAt, now)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      {open && (
        <ItemSheet key={open.id} item={open} onClose={() => url.set({ [config.param]: null })} />
      )}
      {creating && (
        <ItemEditorDialog
          kind={kind}
          onClose={(id) => {
            setCreating(false)
            if (id) url.set({ [config.param]: id })
          }}
        />
      )}
    </>
  )
}
