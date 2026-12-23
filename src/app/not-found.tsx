import Link from 'next/link'
import { RelayWordmark } from '@/components/brand/relay-logo'
import { EmptyState } from '@/components/shared/page'
import { Button } from '@/components/ui/button'
import { routes } from '@/config/routes'

export default function NotFound() {
  return (
    <main className="grid min-h-svh place-content-center justify-items-center">
      <RelayWordmark />
      <h1 className="sr-only">Page not found</h1>
      <EmptyState
        title="Page not found"
        action={
          <Button asChild>
            <Link href={routes.home}>Open Factory Studio</Link>
          </Button>
        }
      >
        The address may be old, or the record was removed.
      </EmptyState>
    </main>
  )
}
