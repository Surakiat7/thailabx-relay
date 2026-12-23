'use client'

import { EmptyState, Panel } from '@/components/shared/page'
import { Button } from '@/components/ui/button'

export default function WorkspaceError({ reset }: { reset: () => void }) {
  return (
    <Panel>
      <EmptyState
        title="This page could not be shown"
        action={<Button onClick={reset}>Try again</Button>}
      >
        Your work is still open in this tab.
      </EmptyState>
    </Panel>
  )
}
