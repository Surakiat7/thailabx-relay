import type { Metadata } from 'next'
import { OrchestratorView } from '@/features/overview/overview-view'

export const metadata: Metadata = { title: 'Orchestrator' }

export default function Page() {
  return <OrchestratorView />
}
