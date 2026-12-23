'use client'

import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { DialogContent } from '@/components/shared/overlays'
import { Dialog, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { providerName } from '@/config/providers'
import { routes } from '@/config/routes'
import { originLabel } from '@/domain/handoff'
import { libraries } from '@/features/items/library-config'
import { selectFactories, selectItems, selectTraces } from '@/state/selectors'
import { useWorkspace } from '@/state/workspace-provider'

type Entry = { id: string; title: string; detail: string; href: string }

export function GlobalSearch({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { state } = useWorkspace()
  const router = useRouter()
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        onOpenChange(!open)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onOpenChange])

  const groups: { label: string; entries: Entry[] }[] = [
    {
      label: 'Accounts',
      entries: state.profiles.map((p) => ({
        id: p.id,
        title: `${providerName(p.providerId)} · ${p.label}`,
        detail: 'Account',
        href: routes.accounts(p.id),
      })),
    },
    ...(['artifact', 'context', 'wiki'] as const).map((kind) => ({
      label: libraries[kind].title,
      entries: selectItems(state, kind).map((i) => ({
        id: i.id,
        title: i.title,
        detail: [originLabel(i.origin), ...i.aliases].join(' · '),
        href: libraries[kind].href(i.id),
      })),
    })),
    {
      label: 'Traces',
      entries: selectTraces(state).map((t) => ({
        id: t.id,
        title: t.task,
        detail: t.agent,
        href: routes.traces({ trace: t.id }),
      })),
    },
    {
      label: 'Factories',
      entries: selectFactories(state).map((f) => ({
        id: f.id,
        title: f.title,
        detail: f.description,
        href: routes.factory(f.id),
      })),
    },
  ]
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-24 translate-y-0 overflow-hidden p-0" showCloseButton={false}>
        <DialogTitle className="sr-only">Search all of Relay</DialogTitle>
        <DialogDescription className="sr-only">
          Accounts, artifacts, context, wiki, traces and factories
        </DialogDescription>
        <Command>
          <CommandInput placeholder="Search all factories and the workspace" />
          <CommandList>
            <CommandEmpty>No results</CommandEmpty>
            {groups
              .filter((g) => g.entries.length > 0)
              .map((group) => (
                <CommandGroup key={group.label} heading={group.label}>
                  {group.entries.map((entry) => (
                    <CommandItem
                      key={entry.id}
                      value={entry.id}
                      keywords={[entry.title, entry.detail]}
                      onSelect={() => {
                        onOpenChange(false)
                        router.push(entry.href)
                      }}
                    >
                      <span className="min-w-0 flex-1 truncate">{entry.title}</span>
                      <span className="max-w-40 truncate text-xs text-muted-foreground">
                        {entry.detail}
                      </span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              ))}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  )
}
