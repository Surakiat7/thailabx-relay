import Image from 'next/image'
import { providers } from '@/config/providers'

export function ProviderLogo({ providerId, size = 20 }: { providerId: string; size?: number }) {
  const provider = providers.find((p) => p.id === providerId)
  if (provider?.logo)
    return <Image src={provider.logo} alt="" width={size} height={size} unoptimized />
  return (
    <span
      aria-hidden
      style={{ width: size + 6, height: size, background: provider?.color ?? '#5d677a' }}
      className="grid shrink-0 place-items-center rounded-[5px] text-[9px] leading-none font-bold text-white"
    >
      {provider?.initials ?? providerId.slice(0, 2).toUpperCase()}
    </span>
  )
}
