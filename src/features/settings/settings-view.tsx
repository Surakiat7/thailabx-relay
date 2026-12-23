'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/shared/confirm-dialog'
import { PageHeader, Panel } from '@/components/shared/page'
import { Button } from '@/components/ui/button'
import { routes } from '@/config/routes'
import { useWorkspace } from '@/state/workspace-provider'

export function SettingsView() {
  const { reset, account } = useWorkspace()
  const router = useRouter()
  const notifications = [
    {
      title: 'Notifications',
      text: 'Choose events and preview emails.',
      action: (
        <Button asChild variant="outline">
          <Link href={routes.notificationSettings}>Notification settings</Link>
        </Button>
      ),
    },
  ]
  const demo = [
    {
      title: 'Google sign-in preview',
      text: 'A simulation. It does not contact Google.',
      action: (
        <Button asChild variant="outline">
          <Link href={routes.login}>Open preview</Link>
        </Button>
      ),
    },
    {
      title: 'Reset demo',
      text: 'Go back to the original sample data. Refreshing the page does the same.',
      action: (
        <ConfirmDialog
          trigger={<Button variant="outline">Reset demo</Button>}
          title="Reset the demo?"
          description="Everything you added or changed in this tab will be lost."
          confirmLabel="Reset demo"
          onConfirm={() => {
            reset()
            toast.success('Demo reset')
            router.push(routes.home)
          }}
        />
      ),
    },
  ]
  const rows = account
    ? [
        ...notifications,
        {
          title: 'Account',
          text: `Signed in as ${account.email}.`,
          action: (
            <form action="/auth/signout" method="post">
              <Button type="submit" variant="outline">
                Sign out
              </Button>
            </form>
          ),
        },
      ]
    : [...notifications, ...demo]
  return (
    <>
      <PageHeader title="Settings" />
      <Panel bodyClassName="p-0">
        <ul className="divide-y">
          {rows.map((row) => (
            <li key={row.title} className="flex flex-wrap items-center justify-between gap-4 p-5">
              <div>
                <h2 className="font-semibold">{row.title}</h2>
                <p className="mt-1 text-muted-foreground">{row.text}</p>
              </div>
              {row.action}
            </li>
          ))}
        </ul>
      </Panel>
    </>
  )
}
