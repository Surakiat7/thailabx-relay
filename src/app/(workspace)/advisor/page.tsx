import type { Metadata } from 'next'
import { AdvisorView } from '@/features/advisor/advisor-view'

export const metadata: Metadata = { title: 'Advisor' }

export default function Page() {
  return <AdvisorView />
}
