import type { UsageUnits } from '@/domain/models'

export function relativeTime(at: number, now: number): string {
  const seconds = Math.max(0, Math.round((now - at) / 1000))
  if (seconds < 45) return 'Just now'
  const minutes = Math.round(seconds / 60)
  if (minutes < 60) return `${Math.max(1, minutes)} minute${minutes > 1 ? 's' : ''} ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `${hours} hour${hours > 1 ? 's' : ''} ago`
  const days = Math.round(hours / 24)
  return `${days} day${days > 1 ? 's' : ''} ago`
}

const bangkok = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Bangkok',
})
export const bangkokTime = (at: number) => `${bangkok.format(at)} Bangkok`

export function duration(ms: number): string {
  const seconds = Math.round(ms / 1000)
  if (seconds < 1) return 'Under 1s'
  if (seconds < 60) return `${seconds}s`
  const minutes = Math.floor(seconds / 60)
  return minutes < 60
    ? `${minutes}m ${seconds % 60}s`
    : `${Math.floor(minutes / 60)}h ${minutes % 60}m`
}

export const usageLabel = (usage: number | null) => (usage === null ? 'Unknown' : `${usage}%`)

const plural = (n: number, word: string) =>
  `${n.toLocaleString('en-US')} ${word}${n === 1 ? '' : 's'}`

/** Different units stay separate because they cannot be added together. */
export function describeUnits(usage: UsageUnits): string {
  const parts = [
    usage.tokens === undefined ? null : plural(usage.tokens, 'token'),
    usage.images === undefined ? null : plural(usage.images, 'image'),
    usage.audioSeconds === undefined ? null : `${usage.audioSeconds}s audio`,
    usage.videoSeconds === undefined ? null : `${usage.videoSeconds}s video`,
  ].filter((p) => p !== null)
  return parts.join(' · ') || 'Not reported'
}
