import type { Metadata } from 'next'
import { TracesView } from '@/features/traces/traces-view'

export const metadata: Metadata = { title: 'Agent traces' }

export default function Page() {
  return <TracesView />
}
