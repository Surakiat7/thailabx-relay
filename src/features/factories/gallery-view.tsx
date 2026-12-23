'use client'

import { LayoutGridIcon, ListIcon, MoreHorizontalIcon, PlusIcon } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { EmptyState, PageHeader, Panel } from '@/components/shared/page'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { routes } from '@/config/routes'
import { distinctModels } from '@/domain/factory'
import type { FactoryInstance } from '@/domain/models'
import { RunTable } from '@/features/workflows/run-table'
import { cn } from '@/lib/utils'
import { selectFactories, selectRuns } from '@/state/selectors'
import { useCommand, useWorkspace } from '@/state/workspace-provider'
import { downloadFactory } from './export-factory'
import { FactoryCover, FactoryMark } from './factory-visuals'
import { ImportFactoryButton } from './import-factory-button'

const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

function FactoryCard({ factory, list }: { factory: FactoryInstance; list: boolean }) {
  const { state } = useWorkspace()
  const command = useCommand()
  const { stages } = factory.workflow
  const tools = new Set(state.grants.filter((g) => g.factoryId === factory.id).map((g) => g.toolId))
    .size
  return (
    <li
      data-factory={factory.id}
      className={cn(
        'relative overflow-hidden rounded-panel border bg-card shadow-panel hover:border-primary/50',
        list && 'flex items-center',
      )}
    >
      {list ? (
        <FactoryMark factory={factory} className="ml-5" />
      ) : (
        <FactoryCover factory={factory} />
      )}
      <div className={cn('min-w-0 flex-1 p-5', list && 'py-4')}>
        <h3 className="pr-9 text-base font-semibold wrap-anywhere">
          <Link
            href={routes.factory(factory.id)}
            className="after:absolute after:inset-0 after:rounded-panel focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-ring"
          >
            {factory.title}
          </Link>
        </h3>
        <p className="mt-1 text-muted-foreground">{factory.description || 'No description'}</p>
        <p className={cn('text-xs text-muted-foreground', list ? 'mt-1' : 'mt-4')}>
          {count(stages.length, 'stage')} · {count(distinctModels(stages), 'model')} ·{' '}
          {count(tools, 'tool')}
        </p>
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label={`${factory.title} menu`}
            className={cn('absolute right-3 z-[1]', list ? 'top-1/2 -translate-y-1/2' : 'bottom-3')}
          >
            <MoreHorizontalIcon />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem asChild>
            <Link href={routes.factory(factory.id, 'settings')}>Rename or edit</Link>
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() =>
              command({ type: 'factory.duplicate', id: factory.id }, 'Factory duplicated')
            }
          >
            Duplicate
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => downloadFactory(factory)}>Export</DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() =>
              command(
                { type: 'factory.archive', id: factory.id, archived: !factory.archived },
                factory.archived ? 'Factory restored' : 'Factory archived',
              )
            }
          >
            {factory.archived ? 'Restore' : 'Archive'}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  )
}

export function GalleryView() {
  const { state } = useWorkspace()
  const [archived, setArchived] = useState(false)
  const [list, setList] = useState(false)
  const shown = selectFactories(state, archived)
  const filter = (value: boolean, label: string) => (
    <Button
      variant={archived === value ? 'secondary' : 'ghost'}
      aria-pressed={archived === value}
      onClick={() => setArchived(value)}
    >
      {label} ({selectFactories(state, value).length})
    </Button>
  )
  return (
    <>
      <PageHeader
        title="Factory Studio"
        description="Build and manage your AI workflows in one place."
        actions={
          <>
            <ImportFactoryButton />
            <Button asChild>
              <Link href={routes.newFactory}>
                <PlusIcon /> Create factory
              </Link>
            </Button>
          </>
        }
      />
      <section aria-label="Factories" className="grid gap-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex gap-1">
            {filter(false, 'My factories')}
            {filter(true, 'Archived')}
          </div>
          <div className="flex rounded-lg border bg-card">
            <Button
              variant={list ? 'ghost' : 'secondary'}
              size="icon"
              aria-label="Grid view"
              aria-pressed={!list}
              onClick={() => setList(false)}
            >
              <LayoutGridIcon />
            </Button>
            <Button
              variant={list ? 'secondary' : 'ghost'}
              size="icon"
              aria-label="List view"
              aria-pressed={list}
              onClick={() => setList(true)}
            >
              <ListIcon />
            </Button>
          </div>
        </div>
        {shown.length === 0 ? (
          <Panel>
            <EmptyState title={archived ? 'Nothing archived' : 'No active factories'} />
          </Panel>
        ) : (
          <ul className={cn('grid gap-5', !list && 'cards:grid-cols-2 wide:grid-cols-3')}>
            {shown.map((f) => (
              <FactoryCard key={f.id} factory={f} list={list} />
            ))}
          </ul>
        )}
      </section>
      <Panel title="Recent runs" bodyClassName="p-0">
        <RunTable showFactory runs={selectRuns(state).slice(0, 6)} />
      </Panel>
    </>
  )
}
