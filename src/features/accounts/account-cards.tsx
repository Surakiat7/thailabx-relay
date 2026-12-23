'use client'

import { ChevronsUpDownIcon, MoreHorizontalIcon } from 'lucide-react'
import { ProviderLogo } from '@/components/shared/provider-logo'
import { Button } from '@/components/ui/button'
import { providerName } from '@/config/providers'
import { usageLabel } from '@/lib/format'
import { selectProviderCards } from '@/state/selectors'
import { useWorkspace } from '@/state/workspace-provider'
import { UsageMeter } from './usage-meter'

export function AccountCards({ onPick }: { onPick: (providerId: string) => void }) {
  const { state } = useWorkspace()
  return (
    <ul
      aria-label="AI accounts"
      className="grid gap-3 min-[360px]:grid-cols-2 wide:grid-cols-4 wide:gap-4"
    >
      {selectProviderCards(state).map(({ providerId, active }) => {
        const name = providerName(providerId)
        return (
          <li
            key={providerId}
            className="min-w-0 rounded-panel border bg-card p-3 shadow-panel cards:p-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex min-w-0 items-center gap-2 font-semibold">
                <ProviderLogo providerId={providerId} />
                <span className="truncate">{name}</span>
              </h3>
              <Button
                variant="ghost"
                size="icon"
                className="-mr-1.5 size-8"
                aria-label={`${name} account options`}
                onClick={() => onPick(providerId)}
              >
                <MoreHorizontalIcon />
              </Button>
            </div>
            <button
              type="button"
              aria-label={`${name} account: ${active?.label ?? 'none'}. Change`}
              onClick={() => onPick(providerId)}
              className="mt-2 flex h-9 w-full items-center justify-between gap-2 rounded-md border px-2.5 hover:bg-muted"
            >
              <span className="truncate">{active?.label ?? 'Choose an account'}</span>
              <ChevronsUpDownIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
            </button>
            <div className="mt-4 mb-2 flex justify-between text-xs">
              <span className="text-muted-foreground">Usage</span>
              <span className="font-medium">{usageLabel(active?.usage ?? null)}</span>
            </div>
            <UsageMeter usage={active?.usage ?? null} providerId={providerId} label={name} />
          </li>
        )
      })}
    </ul>
  )
}
