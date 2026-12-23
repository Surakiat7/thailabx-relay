import { providers } from '@/config/providers'
import { usageLabel } from '@/lib/format'

export function UsageMeter({
  usage,
  providerId,
  label,
}: {
  usage: number | null
  providerId: string
  label: string
}) {
  const color = providers.find((p) => p.id === providerId)?.color ?? '#5d677a'
  if (usage === null) {
    return (
      <div
        role="img"
        aria-label={`${label} usage unknown`}
        className="h-1.5 rounded-full border border-dashed border-input"
      />
    )
  }
  return (
    <div
      role="meter"
      aria-label={`${label} usage`}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={usage}
      aria-valuetext={usageLabel(usage)}
      className="h-1.5 overflow-hidden rounded-full bg-secondary"
    >
      <div
        className="h-full rounded-full transition-[width]"
        style={{ width: `${usage}%`, background: color }}
      />
    </div>
  )
}
