'use client'

import { ArrowRightLeftIcon } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { CopyButton } from '@/components/shared/copy-button'
import { SearchField } from '@/components/shared/fields'
import { EmptyState, Notice, Panel } from '@/components/shared/page'
import { Button } from '@/components/ui/button'
import { routes } from '@/config/routes'
import type { FactoryInstance, Output } from '@/domain/models'
import { TransferDialog } from '@/features/handoff/transfer-dialog'
import { relativeTime } from '@/lib/format'
import { useUrlParams } from '@/lib/use-url-params'
import { useWorkspace } from '@/state/workspace-provider'

function OutputDetail({ output }: { output: Output }) {
  const { state } = useWorkspace()
  const [transferId, setTransferId] = useState<string | null>(null)
  const artifact = state.items.find((i) => i.id === output.artifactId)
  const trace = state.traces.find((t) => t.runId === output.runId)
  return (
    <Panel title={output.title}>
      <div className="grid min-w-0 gap-4">
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setTransferId(crypto.randomUUID())}>
            <ArrowRightLeftIcon /> Send to another factory
          </Button>
          <CopyButton text={output.body} />
          <Button asChild variant="outline">
            <Link href={routes.run(output.factoryId, output.runId)}>View run</Link>
          </Button>
          {trace && (
            <Button asChild variant="outline">
              <Link href={routes.traces({ trace: trace.id })}>View trace</Link>
            </Button>
          )}
          {artifact && (
            <Button asChild variant="outline">
              <Link href={routes.artifacts(artifact.id)}>Open artifact</Link>
            </Button>
          )}
        </div>
        <pre
          data-testid="output-body"
          tabIndex={0}
          aria-label="Output"
          className="max-h-[60svh] overflow-auto rounded-lg border bg-muted p-4 font-mono text-[13px] leading-relaxed whitespace-pre-wrap wrap-anywhere"
        >
          {output.body}
        </pre>
        <p className="text-xs text-muted-foreground">
          Local draft from a simulated run. Nothing was published.
        </p>
      </div>
      {transferId && (
        <TransferDialog
          key={transferId}
          output={output}
          submissionId={transferId}
          onClose={() => setTransferId(null)}
        />
      )}
    </Panel>
  )
}

export function OutputsView({ factory }: { factory: FactoryInstance }) {
  const { state, now } = useWorkspace()
  const url = useUrlParams()
  const id = url.get('output')
  const query = url.get('q')
  const outputs = state.outputs.filter((o) => o.factoryId === factory.id)
  const open = outputs.find((o) => o.id === id)
  const visible = outputs.filter((o) =>
    `${o.title}\n${o.body}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()),
  )
  return (
    <>
      {id && !open && <Notice tone="warning">That output is not in this demo session.</Notice>}
      {open && <OutputDetail key={open.id} output={open} />}
      {outputs.length > 0 && (
        <SearchField
          label="Search this factory’s outputs"
          className="max-w-md"
          value={query}
          onChange={(e) => url.set({ q: e.target.value })}
        />
      )}
      <Panel title="Outputs" bodyClassName="p-0">
        {visible.length === 0 ? (
          <EmptyState title={outputs.length > 0 ? 'No matches' : 'No outputs yet'}>
            {outputs.length > 0 ? undefined : 'Finish a demo run to save one.'}
          </EmptyState>
        ) : (
          <ul className="divide-y">
            {visible.map((output) => (
              <li key={output.id}>
                <Link
                  href={routes.output(factory.id, output.id)}
                  aria-current={output.id === id ? 'true' : undefined}
                  className="grid gap-1 px-5 py-3.5 hover:bg-muted aria-[current=true]:bg-accent"
                >
                  <span className="font-medium wrap-anywhere">{output.title}</span>
                  <span className="line-clamp-1 text-muted-foreground">{output.summary}</span>
                  <span className="text-xs text-muted-foreground">
                    {relativeTime(output.createdAt, now)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  )
}
