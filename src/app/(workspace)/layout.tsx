import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'
import { WorkspaceShell } from '@/components/layout/workspace-shell'
import { EmptyState } from '@/components/shared/page'
import { Button } from '@/components/ui/button'
import { routes } from '@/config/routes'
import { getWorkspaceSession } from '@/server/workspace-session'

export default async function WorkspaceLayout({ children }: { children: ReactNode }) {
  const { status } = await getWorkspaceSession()
  if (status === 'signed-out' || status === 'not-allowed') redirect(routes.login)
  if (status === 'unavailable') {
    return (
      <main className="grid min-h-svh place-content-center">
        <h1 className="sr-only">Workspace unavailable</h1>
        <EmptyState
          title="Your workspace could not be opened"
          action={
            <Button asChild>
              {/* A full page load is what retries the connection. */}
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
              <a href="/">Try again</a>
            </Button>
          }
        >
          The database did not answer. Your saved work has not been changed.
        </EmptyState>
      </main>
    )
  }
  return <WorkspaceShell>{children}</WorkspaceShell>
}
