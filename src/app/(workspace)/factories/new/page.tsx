import type { Metadata } from 'next'
import { CreateFactoryView } from '@/features/factories/create-factory-view'

export const metadata: Metadata = { title: 'Create factory' }

export default function Page() {
  return <CreateFactoryView />
}
