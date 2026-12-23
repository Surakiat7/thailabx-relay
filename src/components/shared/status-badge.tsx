import type { ApprovalState, StatusValue } from './status'
import { cn } from '@/lib/utils'

const labels: Record<StatusValue | ApprovalState, [label: string, tone: string]> = {
  queued: ['Needs rerun', 'bg-warning-soft text-warning'],
  running: ['Running', 'bg-accent text-accent-foreground'],
  waiting: ['Waiting', 'bg-warning-soft text-warning'],
  'awaiting-approval': ['In review', 'bg-warning-soft text-warning'],
  succeeded: ['Completed', 'bg-success-soft text-success'],
  completed: ['Completed', 'bg-success-soft text-success'],
  failed: ['Failed', 'bg-danger-soft text-destructive'],
  cancelled: ['Cancelled', 'bg-secondary text-muted-foreground'],
  pending: ['Not started', 'bg-secondary text-muted-foreground'],
  stale: ['Needs rerun', 'bg-warning-soft text-warning'],
  connected: ['Connected', 'bg-success-soft text-success'],
  offline: ['Offline', 'bg-danger-soft text-destructive'],
  disabled: ['Disabled', 'bg-secondary text-muted-foreground'],
  approved: ['Approved', 'bg-success-soft text-success'],
  rejected: ['Changes requested', 'bg-danger-soft text-destructive'],
}

export function StatusBadge({
  status,
  className,
}: {
  status: StatusValue | ApprovalState
  className?: string
}) {
  const [label, tone] = labels[status]
  return (
    <span
      className={cn(
        'inline-flex h-6 items-center rounded-full px-2.5 text-xs font-medium whitespace-nowrap',
        tone,
        className,
      )}
    >
      {label}
    </span>
  )
}

export function DemoBadge({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex h-6 items-center rounded-full border border-primary/30 bg-accent px-2.5 text-xs font-medium whitespace-nowrap text-accent-foreground',
        className,
      )}
    >
      Demo
    </span>
  )
}
