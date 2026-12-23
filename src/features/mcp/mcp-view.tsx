'use client'

import { SelectField } from '@/components/shared/fields'
import { EmptyState, Notice, PageHeader, Panel } from '@/components/shared/page'
import { StatusBadge } from '@/components/shared/status-badge'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { OUTAGE_NOTICE_MS } from '@/domain/catalog'
import type { McpServer } from '@/domain/models'
import { hasGrant } from '@/domain/workflow'
import { relativeTime } from '@/lib/format'
import { useUrlParams } from '@/lib/use-url-params'
import { cn } from '@/lib/utils'
import { useCommand, useWorkspace } from '@/state/workspace-provider'

const count = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

function ServerDetail({ server }: { server: McpServer }) {
  const { state, now, skipAhead, isDemo } = useWorkspace()
  const command = useCommand()
  const uses = state.factories
    .filter((f) => !f.archived)
    .flatMap((factory) =>
      factory.workflow.stages
        .filter((s) => s.kind === 'mcp' && server.tools.some((t) => t.id === s.operation))
        .map((stage) => ({ factory, stage })),
    )
  const catalogs = [
    ['resources', server.resources],
    ['prompts', server.prompts],
  ] as const
  return (
    <div className="grid min-w-0 gap-5">
      <Panel title={server.name} action={<StatusBadge status={server.status} />}>
        <div className="grid gap-4">
          <p className="text-muted-foreground">
            Simulated connection for {server.scope.charAt(0).toLowerCase() + server.scope.slice(1)}.
            Last checked{' '}
            {server.lastCheckedAt ? relativeTime(server.lastCheckedAt, now).toLowerCase() : 'never'}
            .
          </p>
          <div className="grid items-end gap-3 cards:grid-cols-3">
            <SelectField
              label="Simulated status"
              value={server.status}
              onChange={(e) =>
                command({
                  type: 'server.setStatus',
                  id: server.id,
                  status: e.target.value as McpServer['status'],
                })
              }
            >
              <option value="connected">Connected</option>
              <option value="offline">Offline</option>
              <option value="disabled">Disabled</option>
            </SelectField>
            <SelectField
              label="Simulated reply"
              value={server.simulation}
              onChange={(e) =>
                command({
                  type: 'server.setSimulation',
                  id: server.id,
                  simulation: e.target.value as McpServer['simulation'],
                })
              }
            >
              <option value="success">Works</option>
              <option value="malformed">Unreadable result</option>
            </SelectField>
            <Button
              variant="outline"
              disabled={server.status !== 'connected'}
              onClick={() =>
                command(
                  { type: 'server.test', id: server.id },
                  `${server.name} answered. This was a simulation.`,
                )
              }
            >
              Test demo connection
            </Button>
          </div>
          {server.offlineSince !== null && (
            <Notice tone="warning">
              {server.outageAnnounced
                ? 'This outage is in your notifications.'
                : 'You will be notified after 60 seconds offline.'}{' '}
              {isDemo && !server.outageAnnounced && (
                <button
                  type="button"
                  className="font-medium underline"
                  onClick={() => skipAhead(OUTAGE_NOTICE_MS)}
                >
                  Skip ahead 60 seconds
                </button>
              )}
            </Notice>
          )}
        </div>
      </Panel>
      <Panel>
        <Tabs defaultValue="tools">
          <TabsList>
            <TabsTrigger value="tools">Tools ({server.tools.length})</TabsTrigger>
            <TabsTrigger value="resources">Resources ({server.resources.length})</TabsTrigger>
            <TabsTrigger value="prompts">Prompts ({server.prompts.length})</TabsTrigger>
          </TabsList>
          <TabsContent value="tools">
            <ul className="divide-y">
              {server.tools.map((tool) => (
                <li key={tool.id} className="grid gap-1 py-3">
                  <p className="font-mono text-[13px] font-medium wrap-anywhere">{tool.id}</p>
                  <p>{tool.description}</p>
                  <p className="text-xs text-muted-foreground">
                    Reads {tool.accepts.join(', ')}. Returns {tool.produces}. {tool.effect}
                    {tool.requiresReview && ' Always asks for your approval.'}
                  </p>
                </li>
              ))}
            </ul>
          </TabsContent>
          {catalogs.map(([name, entries]) => (
            <TabsContent key={name} value={name}>
              {entries.length > 0 ? (
                <ul className="divide-y">
                  {entries.map((entry) => (
                    <li key={entry} className="py-3 font-mono text-[13px] wrap-anywhere">
                      {entry}
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState title={`No ${name}`} />
              )}
            </TabsContent>
          ))}
        </Tabs>
      </Panel>
      <Panel title="Permissions">
        {uses.length === 0 ? (
          <EmptyState title="No saved workflow uses this server" />
        ) : (
          <ul className="divide-y">
            {uses.map(({ factory, stage }) => (
              <li
                key={`${factory.id}-${stage.id}`}
                className="flex items-center justify-between gap-4 py-3 first:pt-0"
              >
                <div className="min-w-0">
                  <p className="font-medium wrap-anywhere">
                    {factory.title} · {stage.label}
                  </p>
                  <p className="font-mono text-xs text-muted-foreground wrap-anywhere">
                    {stage.operation}
                  </p>
                </div>
                <Switch
                  aria-label={`Allow ${stage.operation} for ${factory.title}, ${stage.label}`}
                  checked={hasGrant(state, factory.id, stage.id, stage.operation)}
                  onCheckedChange={(granted) =>
                    command(
                      {
                        type: 'grant.set',
                        factoryId: factory.id,
                        stageId: stage.id,
                        toolId: stage.operation,
                        granted,
                      },
                      granted ? 'Permission allowed' : 'Permission removed',
                    )
                  }
                />
              </li>
            ))}
          </ul>
        )}
        <p className="mt-2 text-xs text-muted-foreground">
          Each permission covers one step in one factory. Relay checks it again before every call.
        </p>
      </Panel>
    </div>
  )
}

export function McpView() {
  const { state } = useWorkspace()
  const url = useUrlParams()
  const id = url.get('server')
  const open = state.servers.find((s) => s.id === id) ?? state.servers[0]
  return (
    <>
      <PageHeader
        title="MCP servers"
        description="Model Context Protocol (MCP) lets a workflow use outside tools. These servers are simulated."
      />
      <div className="grid items-start gap-5 wide:grid-cols-[320px_minmax(0,1fr)]">
        <ul aria-label="Servers" className="grid gap-2.5 cards:grid-cols-2 wide:grid-cols-1">
          {state.servers.map((server) => (
            <li key={server.id}>
              <button
                type="button"
                aria-pressed={server.id === open?.id}
                onClick={() => url.set({ server: server.id })}
                className={cn(
                  'grid w-full gap-1.5 rounded-panel border bg-card p-4 text-left shadow-panel hover:border-primary',
                  server.id === open?.id && 'border-primary bg-accent',
                )}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="font-semibold">{server.name}</span>
                  <StatusBadge status={server.status} />
                </span>
                <span className="text-xs text-muted-foreground">
                  {server.scope} · {count(server.tools.length, 'tool')}
                </span>
              </button>
            </li>
          ))}
        </ul>
        {open && <ServerDetail key={open.id} server={open} />}
      </div>
    </>
  )
}
