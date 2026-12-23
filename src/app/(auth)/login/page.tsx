import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import type { ReactNode } from 'react'
import { RelayWordmark } from '@/components/brand/relay-logo'
import { Notice } from '@/components/shared/page'
import { Button } from '@/components/ui/button'
import { capabilities } from '@/config/env'
import { routes } from '@/config/routes'
import { getWorkspaceSession } from '@/server/workspace-session'

export const metadata: Metadata = { title: 'Sign in' }

function Card({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <main className="grid min-h-svh place-content-center px-4">
      <div className="grid w-full max-w-sm gap-5 rounded-panel border bg-card p-7 shadow-panel">
        <RelayWordmark />
        <div>
          <h1 className="text-xl font-semibold">{title}</h1>
          <p className="mt-1 text-muted-foreground">{text}</p>
        </div>
        {children}
      </div>
    </main>
  )
}

function DemoLogin() {
  return (
    <Card title="Sign-in preview" text="This is how signing in could look later.">
      <Notice>Simulation only. Google is not contacted and nothing is collected.</Notice>
      <Button asChild>
        <Link href={routes.overview}>Continue with Google (simulated)</Link>
      </Button>
      <Button asChild variant="ghost">
        <Link href={routes.settings}>Back to Settings</Link>
      </Button>
    </Card>
  )
}

type Search = Promise<Record<string, string | string[] | undefined>>

async function GoogleLogin({ search }: { search: Search }) {
  const session = await getWorkspaceSession()
  if (session.status === 'ready') redirect(routes.home)
  if (session.status === 'not-allowed') {
    return (
      <Card title="No access" text={`${session.account.email} cannot open this workspace.`}>
        <form action="/auth/signout" method="post">
          <Button type="submit" className="w-full">
            Use another account
          </Button>
        </form>
      </Card>
    )
  }
  const failed = 'error' in (await search)
  return (
    <Card title="Sign in to Relay" text="Your workspace is private to your account.">
      {failed && <Notice tone="warning">Sign-in did not finish. Please try again.</Notice>}
      {session.status === 'unavailable' && (
        <Notice tone="warning">The sign-in service is not answering. Try again shortly.</Notice>
      )}
      <Button asChild>
        {/* A plain link, because this leaves the app and must not be prefetched. */}
        <a href="/auth/login">Continue with Google</a>
      </Button>
    </Card>
  )
}

export default function LoginPage({ searchParams }: { searchParams: Search }) {
  return capabilities.mode === 'demo' ? <DemoLogin /> : <GoogleLogin search={searchParams} />
}
