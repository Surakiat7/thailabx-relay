'use client'

import { useState } from 'react'
import { SelectField } from '@/components/shared/fields'
import { EmptyState, Notice, PageHeader, Panel } from '@/components/shared/page'
import { Button } from '@/components/ui/button'
import { DialogContent } from '@/components/shared/overlays'
import { Dialog, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { renderEmail, type EmailContent } from '@/domain/email-template'
import { notificationTypes, type NotificationType } from '@/domain/models'
import { effectiveSetting } from '@/domain/notification-policy'
import { bangkokTime } from '@/lib/format'
import { useWorkspace } from '@/state/workspace-provider'
import { EmailPreviewBody } from './email-preview'
import { eventLabels } from './labels'

const channels = [
  { id: 'inApp', label: 'In-app' },
  { id: 'email', label: 'Email preview' },
] as const
const reasonCodes: Record<NotificationType, string> = {
  'run.failed': 'tests-failed',
  'approval.requested': 'editorial-review',
  'usage.threshold': 'usage-80',
  'mcp.disconnected': 'offline-60s',
  'run.succeeded': 'output-saved',
}

export function NotificationSettingsView() {
  const { state, now, run, capabilities } = useWorkspace()
  const { preferences } = state
  const [scope, setScope] = useState('')
  const [sample, setSample] = useState<NotificationType>('run.failed')
  const [preview, setPreview] = useState<EmailContent | null>(null)
  const factory = state.factories.find((f) => f.id === scope)
  const events = notificationTypes.filter(
    (t) => !factory || (t !== 'usage.threshold' && t !== 'mcp.disconnected'),
  )
  const emailOff = capabilities.emailMode === 'off'
  return (
    <>
      <PageHeader
        title="Notification settings"
        description="Choose what reaches your inbox and what would be emailed later."
      />
      {capabilities.emailWarning && <Notice tone="warning">{capabilities.emailWarning}</Notice>}
      <Panel title="Channels">
        <div className="grid gap-4">
          {channels.map(({ id, label }) => (
            <div key={id} className="flex items-center justify-between gap-4">
              <div>
                <Label htmlFor={`channel-${id}`}>{label}</Label>
                <p className="mt-1 text-xs text-muted-foreground">
                  {id === 'inApp'
                    ? 'The bell and the Notifications page.'
                    : emailOff
                      ? 'Off in this configuration.'
                      : 'Builds a message you can read here. Nothing is sent.'}
                </p>
              </div>
              <Switch
                id={`channel-${id}`}
                checked={preferences.channels[id] && !(id === 'email' && emailOff)}
                disabled={id === 'email' && emailOff}
                onCheckedChange={(enabled) =>
                  run({ type: 'preferences.channel', channel: id, enabled })
                }
              />
            </div>
          ))}
          <p className="border-t pt-4 text-muted-foreground">
            Recipient: <span className="font-medium text-foreground">Workspace owner</span>. The
            address is set on the server later and cannot be changed here.
          </p>
        </div>
      </Panel>
      <Panel title="Events">
        <SelectField
          label="Settings for"
          className="max-w-xs"
          value={scope}
          onChange={(e) => setScope(e.target.value)}
        >
          <option value="">All factories (default)</option>
          {state.factories.map((f) => (
            <option key={f.id} value={f.id}>
              {f.title}
            </option>
          ))}
        </SelectField>
        <ul className="mt-4 divide-y border-t">
          {events.map((event) => (
            <li
              key={event}
              className="grid gap-3 py-4 wide:grid-cols-[minmax(0,1fr)_repeat(2,minmax(0,1.2fr))]"
            >
              <h3 className="font-medium">{eventLabels[event]}</h3>
              {channels.map(({ id, label }) => {
                const effective = effectiveSetting(preferences, id, event, factory?.id ?? null)
                const name = `${eventLabels[event]}: ${label}`
                const override = factory
                  ? preferences.factories[factory.id]?.[event]?.[id]
                  : undefined
                const muted = id === 'email' && emailOff
                return (
                  <div key={id} className="grid content-start gap-1.5">
                    {factory ? (
                      <SelectField
                        label={label}
                        aria-label={name}
                        value={override === undefined ? '' : String(override)}
                        onChange={(e) =>
                          run({
                            type: 'preferences.factory',
                            factoryId: factory.id,
                            event,
                            channel: id,
                            value: e.target.value === '' ? null : e.target.value === 'true',
                          })
                        }
                      >
                        <option value="">Use default</option>
                        <option value="true">On</option>
                        <option value="false">Off</option>
                      </SelectField>
                    ) : (
                      <div className="flex items-center gap-2.5">
                        <Switch
                          aria-label={name}
                          checked={preferences.events[event][id]}
                          onCheckedChange={(enabled) =>
                            run({ type: 'preferences.event', event, channel: id, enabled })
                          }
                        />
                        <span aria-hidden>{label}</span>
                      </div>
                    )}
                    <p className="text-xs text-muted-foreground">
                      {muted ? 'Muted: email is off in this configuration.' : effective.explanation}
                    </p>
                  </div>
                )
              })}
            </li>
          ))}
        </ul>
        {!factory && (
          <p className="text-xs text-muted-foreground">
            Account and server alerts apply to the whole workspace, so factories cannot override
            them.
          </p>
        )}
      </Panel>
      <Panel title="Preview email">
        <div className="flex flex-wrap items-end gap-3">
          <SelectField
            label="Sample event"
            className="min-w-56"
            value={sample}
            onChange={(e) =>
              setSample(notificationTypes.find((t) => t === e.target.value) ?? 'run.failed')
            }
          >
            {notificationTypes.map((t) => (
              <option key={t} value={t}>
                {eventLabels[t]}
              </option>
            ))}
          </SelectField>
          <Button
            variant="outline"
            disabled={emailOff}
            onClick={() =>
              setPreview(
                renderEmail({
                  type: sample,
                  scope: factory?.title ?? 'Coding Factory',
                  reasonCode: reasonCodes[sample],
                  at: now,
                }),
              )
            }
          >
            Preview email
          </Button>
        </div>
      </Panel>
      <Panel title="Simulated preview log" bodyClassName="p-0">
        {state.emailPreviews.length === 0 ? (
          <EmptyState title="No previews yet">
            Run a factory to create one. Opening the demo never does.
          </EmptyState>
        ) : (
          <ul aria-label="Email previews" className="divide-y">
            {state.emailPreviews.map((mail) => (
              <li
                key={mail.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3"
              >
                <span className="min-w-0">
                  <span className="block font-medium wrap-anywhere">{mail.subject}</span>
                  <span className="text-xs text-muted-foreground">
                    {bangkokTime(mail.createdAt)} · Preview only · No email sent
                  </span>
                </span>
                <Button variant="outline" size="sm" onClick={() => setPreview(mail)}>
                  Open preview
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      {preview && (
        <Dialog open onOpenChange={(open) => !open && setPreview(null)}>
          <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-xl">
            <DialogHeader>
              <DialogTitle>Email preview</DialogTitle>
              <DialogDescription>To: Workspace owner</DialogDescription>
            </DialogHeader>
            <EmailPreviewBody content={preview} />
          </DialogContent>
        </Dialog>
      )}
    </>
  )
}
