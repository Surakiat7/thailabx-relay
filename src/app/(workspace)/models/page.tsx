import type { Metadata } from 'next'
import { ModelsView } from '@/features/model-catalog/models-view'

export const metadata: Metadata = { title: 'AI models' }

export default function Page() {
  return <ModelsView />
}
