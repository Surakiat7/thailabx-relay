import { useId, type ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string
  description?: string
  actions?: ReactNode
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-[29px] leading-tight font-semibold tracking-tight wrap-anywhere">
          {title}
        </h1>
        {description && <p className="mt-1.5 text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

export function Panel({
  title,
  action,
  children,
  className,
  bodyClassName,
}: {
  title?: string
  action?: ReactNode
  children: ReactNode
  className?: string
  bodyClassName?: string
}) {
  const headingId = useId()
  return (
    <section
      aria-labelledby={title ? headingId : undefined}
      className={cn('flex min-w-0 flex-col rounded-panel border bg-card shadow-panel', className)}
    >
      {title && (
        <div className="flex min-h-13 items-center justify-between gap-3 border-b px-5 py-2.5">
          <h2 id={headingId} className="min-w-0 text-base font-semibold wrap-anywhere">
            {title}
          </h2>
          {action}
        </div>
      )}
      <div className={cn('min-w-0 flex-1 p-5', bodyClassName)}>{children}</div>
    </section>
  )
}

export function EmptyState({
  title,
  children,
  action,
}: {
  title: string
  children?: ReactNode
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
      <p className="font-medium">{title}</p>
      {children && <p className="max-w-sm text-muted-foreground">{children}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}

export function Notice({
  tone = 'info',
  children,
  className,
}: {
  tone?: 'info' | 'warning' | 'danger' | 'success'
  children: ReactNode
  className?: string
}) {
  const tones = {
    info: 'bg-accent text-accent-foreground',
    warning: 'bg-warning-soft text-warning',
    danger: 'bg-danger-soft text-destructive',
    success: 'bg-success-soft text-success',
  }
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={cn('rounded-lg px-3.5 py-2.5 wrap-anywhere', tones[tone], className)}
    >
      {children}
    </div>
  )
}
