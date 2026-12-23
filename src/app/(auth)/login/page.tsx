import type { Metadata } from 'next'
import Link from 'next/link'
import { RelayWordmark } from '@/components/brand/relay-logo'
import { Notice } from '@/components/shared/page'
import { Button } from '@/components/ui/button'
import { routes } from '@/config/routes'

export const metadata: Metadata = { title: 'Sign-in preview' }

export default function LoginPage() {
  return (
    <main className="grid min-h-svh place-content-center px-4">
      <div className="grid w-full max-w-sm gap-5 rounded-panel border bg-card p-7 shadow-panel">
        <RelayWordmark />
        <div>
          <h1 className="text-xl font-semibold">Sign-in preview</h1>
          <p className="mt-1 text-muted-foreground">This is how signing in could look later.</p>
        </div>
        <Notice>Simulation only. Google is not contacted and nothing is collected.</Notice>
        <Button asChild>
          <Link href={routes.overview}>Continue with Google (simulated)</Link>
        </Button>
        <Button asChild variant="ghost">
          <Link href={routes.settings}>Back to Settings</Link>
        </Button>
      </div>
    </main>
  )
}
