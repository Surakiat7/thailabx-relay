import Image from 'next/image'
import { cn } from '@/lib/utils'

/** The supplied mark, served untouched. The wordmark stays live text. */
export function RelayLogo({ size = 33, alone = false }: { size?: number; alone?: boolean }) {
  return (
    <Image
      src="/relay.svg"
      alt={alone ? 'Relay' : ''}
      width={size}
      height={size}
      unoptimized
      priority
    />
  )
}

export function RelayWordmark({ className }: { className?: string }) {
  return (
    <span className={cn('flex items-center gap-2.5 text-2xl font-bold tracking-tight', className)}>
      <RelayLogo />
      Relay
    </span>
  )
}
