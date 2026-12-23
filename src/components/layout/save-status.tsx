'use client'

import { DemoBadge } from '@/components/shared/status-badge'
import { Button } from '@/components/ui/button'
import { useSaveStatus } from '@/state/workspace-provider'

/** Tells people whether their work is stored, and offers the one action that helps. */
export function SaveStatus() {
  const save = useSaveStatus()
  if (!save) return <DemoBadge />
  if (save.status === 'saved' || save.status === 'saving') {
    return (
      <span role="status" className="text-xs whitespace-nowrap text-muted-foreground">
        {save.status === 'saved' ? 'Saved' : 'Saving…'}
      </span>
    )
  }
  const problem = {
    offline: { text: 'Not saved', action: 'Try again', run: save.retry },
    conflict: {
      text: 'Changed in another tab',
      action: 'Load latest',
      run: () => window.location.reload(),
    },
    'signed-out': {
      text: 'Signed out',
      action: 'Sign in',
      run: () => window.location.reload(),
    },
  }[save.status]
  return (
    <div role="alert" className="flex items-center gap-2 text-xs font-medium text-warning">
      <span className="whitespace-nowrap">{problem.text}</span>
      <Button size="sm" variant="outline" onClick={problem.run}>
        {problem.action}
      </Button>
    </div>
  )
}
