'use client'

import { ArrowLeftIcon, ChevronDownIcon, LayoutGridIcon, PlayIcon } from 'lucide-react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import type { ReactNode } from 'react'
import { SelectField } from '@/components/shared/fields'
import { EmptyState, Notice, Panel } from '@/components/shared/page'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { factoryTabs, routes } from '@/config/routes'
import type { FactoryInstance } from '@/domain/models'
import { useRunDemo } from '@/features/workflows/use-run-demo'
import { cn } from '@/lib/utils'
import { selectFactories } from '@/state/selectors'
import { useCommand, useWorkspace } from '@/state/workspace-provider'
import { FactoryMark } from './factory-visuals'

const tabLabels = {
  dashboard: 'Dashboard',
  workflow: 'Workflow',
  outputs: 'Outputs',
  runs: 'Runs',
  settings: 'Settings',
}

/** Resolves the ID on the client, so factories made in this session need no rebuild. */
export function useFactory(factoryId: string) {
  return useWorkspace().state.factories.find((f) => f.id === factoryId)
}

export function FactoryFrame({ factoryId, children }: { factoryId: string; children: ReactNode }) {
  const factory = useFactory(factoryId)
  const { isDemo } = useWorkspace()
  if (!factory) {
    return (
      <Panel>
        <h1 className="sr-only">Factory not found</h1>
        <EmptyState
          title="Factory not found"
          action={
            <Button asChild>
              <Link href={routes.factories}>Open the gallery</Link>
            </Button>
          }
        >
          {isDemo
            ? 'Refreshing the page starts a new demo and removes factories you made.'
            : 'It may have been removed, or the address is old.'}
        </EmptyState>
      </Panel>
    )
  }
  return <Frame factory={factory}>{children}</Frame>
}

function Frame({ factory, children }: { factory: FactoryInstance; children: ReactNode }) {
  const { state } = useWorkspace()
  const command = useCommand()
  const pathname = usePathname()
  const router = useRouter()
  const run = useRunDemo(factory.id)
  const testable = factory.workflow.stages.some((s) => s.operation === 'Repository.check_patch')
  return (
    <>
      <div className="grid gap-4">
        <Link
          href={routes.factories}
          className="flex items-center gap-1.5 justify-self-start text-muted-foreground hover:text-foreground"
        >
          <ArrowLeftIcon aria-hidden className="size-4" /> All factories
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <FactoryMark factory={factory} />
          <h1 className="min-w-0 text-2xl font-semibold tracking-tight wrap-anywhere">
            {factory.title}
          </h1>
          <SelectField
            hideLabel
            label="Switch factory"
            className="w-56"
            value={factory.id}
            onChange={(e) =>
              router.push(
                e.target.value === 'all'
                  ? routes.factories
                  : e.target.value === 'new'
                    ? routes.newFactory
                    : routes.factory(e.target.value),
              )
            }
          >
            {factory.archived && <option value={factory.id}>{factory.title} (archived)</option>}
            {selectFactories(state).map((f) => (
              <option key={f.id} value={f.id}>
                {f.title}
              </option>
            ))}
            <option value="all">All factories</option>
            <option value="new">Create factory…</option>
          </SelectField>
          <div className="flex gap-2 cards:ml-auto">
            <Button asChild variant="outline">
              <Link href={`${routes.factory(factory.id)}?edit=layout`}>
                <LayoutGridIcon /> Edit layout
              </Link>
            </Button>
            <div className="flex">
              <Button
                disabled={factory.archived}
                onClick={() => run()}
                className={testable ? 'rounded-r-none' : undefined}
              >
                <PlayIcon /> Run demo
              </Button>
              {testable && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      disabled={factory.archived}
                      className="rounded-l-none border-l border-white/30 px-2"
                      aria-label="More run options"
                    >
                      <ChevronDownIcon />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onSelect={() => run()}>
                      Run with passing tests
                    </DropdownMenuItem>
                    <DropdownMenuItem onSelect={() => run('failing-tests')}>
                      Run with a failing test
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
          </div>
        </div>
        <nav
          aria-label="Factory"
          className="-mx-4 overflow-x-auto border-b px-4 shell:mx-0 shell:px-0"
        >
          <ul className="flex gap-1">
            {factoryTabs.map((tab) => {
              const href = routes.factory(factory.id, tab)
              const current = decodeURI(pathname) === decodeURI(href)
              return (
                <li key={tab}>
                  <Link
                    href={href}
                    aria-current={current ? 'page' : undefined}
                    className={cn(
                      'block border-b-2 border-transparent px-3 py-2.5 max-cards:px-2 text-muted-foreground hover:text-foreground',
                      current && 'border-primary font-medium text-foreground',
                    )}
                  >
                    {tabLabels[tab]}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>
      </div>
      {factory.archived && (
        <Notice tone="warning">
          This factory is archived.{' '}
          <button
            type="button"
            className="font-medium underline"
            onClick={() =>
              command(
                { type: 'factory.archive', id: factory.id, archived: false },
                'Factory restored',
              )
            }
          >
            Restore it
          </button>{' '}
          to run it.
        </Notice>
      )}
      {!factory.bindingsReviewed && factory.workflow.stages.length > 0 && (
        <Notice tone="warning">
          Check the models and tools before the first run.{' '}
          <Link href={routes.factory(factory.id, 'settings')} className="font-medium underline">
            Review bindings
          </Link>
        </Notice>
      )}
      {children}
    </>
  )
}
