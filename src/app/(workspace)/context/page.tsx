import type { Metadata } from 'next'
import { LibraryView } from '@/features/items/library-view'

export const metadata: Metadata = { title: 'Context' }

export default function Page() {
  return <LibraryView kind="context" />
}
