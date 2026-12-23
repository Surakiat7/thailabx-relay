'use client'

import { PlusIcon } from 'lucide-react'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { EmptyState, PageHeader, Panel } from '@/components/shared/page'
import { ProviderLogo } from '@/components/shared/provider-logo'
import { Button } from '@/components/ui/button'
import { providerName } from '@/config/providers'
import { usageLabel } from '@/lib/format'
import { useUrlParams } from '@/lib/use-url-params'
import { isActiveProfile, selectProviderCards } from '@/state/selectors'
import { useCommand, useWorkspace } from '@/state/workspace-provider'
import { AccountPicker } from './account-picker'
import { UsageMeter } from './usage-meter'
import { useAccountDialogs } from './use-account-dialogs'

export function AccountsView() {
  const { state } = useWorkspace()
  const command = useCommand()
  const { add, edit, dialogs } = useAccountDialogs()
  const url = useUrlParams()
  const linked = state.profiles.find((p) => p.id === url.get('profile'))
  const groups = selectProviderCards(state)
  const closeLinked = () => url.set({ profile: null })
  return (
    <>
      <PageHeader
        title="Accounts"
        description="Labels for the accounts you use. Usage is what you enter, not a live reading."
        actions={
          <Button onClick={() => add()}>
            <PlusIcon /> Add account
          </Button>
        }
      />
      {groups.length === 0 && (
        <Panel>
          <EmptyState
            title="No accounts yet"
            action={<Button onClick={() => add()}>Add account</Button>}
          >
            Saved work is still in Artifacts.
          </EmptyState>
        </Panel>
      )}
      <div className="grid gap-5 wide:grid-cols-2">
        {groups.map(({ providerId, profiles }) => {
          const name = providerName(providerId)
          return (
            <Panel
              key={providerId}
              title={name}
              bodyClassName="p-0"
              action={
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => add(providerId)}
                  aria-label={`Add ${name} account`}
                >
                  <PlusIcon /> Add
                </Button>
              }
            >
              <ul className="divide-y">
                {profiles.map((profile) => {
                  const active = isActiveProfile(state, profile)
                  return (
                    <li key={profile.id} className="grid gap-3 px-5 py-4">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                        <ProviderLogo providerId={providerId} />
                        <span className="min-w-0 flex-1 basis-40 font-medium wrap-anywhere">
                          {profile.label}
                        </span>
                        {active ? (
                          <span className="rounded-full bg-accent px-2.5 py-0.5 text-xs font-medium text-accent-foreground">
                            Selected
                          </span>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            aria-label={`Select ${name} ${profile.label}`}
                            onClick={() => command({ type: 'profile.select', id: profile.id })}
                          >
                            Select
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`Edit ${name} ${profile.label}`}
                          onClick={() => edit(profile)}
                        >
                          Edit
                        </Button>
                        <ConfirmDialog
                          trigger={
                            <Button
                              variant="ghost"
                              size="sm"
                              aria-label={`Remove ${name} ${profile.label}`}
                            >
                              Remove
                            </Button>
                          }
                          title={`Remove ${name} · ${profile.label}?`}
                          description="Only the label is removed from Relay. Saved work keeps this account name as its source."
                          confirmLabel="Remove account"
                          onConfirm={() =>
                            command({ type: 'profile.remove', id: profile.id }, 'Account removed')
                          }
                        />
                      </div>
                      <div className="grid gap-1.5">
                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                          <span>Usage, entered by hand</span>
                          <span className="font-medium text-foreground">
                            {usageLabel(profile.usage)}
                          </span>
                        </div>
                        <UsageMeter
                          usage={profile.usage}
                          providerId={providerId}
                          label={`${name} ${profile.label}`}
                        />
                        <button
                          type="button"
                          className="justify-self-start text-xs text-primary hover:underline"
                          onClick={() =>
                            command(
                              { type: 'profile.newQuotaWindow', id: profile.id },
                              'New usage period started',
                            )
                          }
                        >
                          Start a new usage period
                        </button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </Panel>
          )
        })}
      </div>
      {dialogs}
      {linked && (
        <AccountPicker
          providerId={linked.providerId}
          onClose={closeLinked}
          onAdd={() => {
            closeLinked()
            add(linked.providerId)
          }}
        />
      )}
    </>
  )
}
