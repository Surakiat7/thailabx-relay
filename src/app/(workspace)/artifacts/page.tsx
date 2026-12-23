import type { Metadata } from 'next'
import { LibraryView } from '@/features/items/library-view'

export const metadata: Metadata = { title: 'Artifacts' }

export default function Page() {
  return <LibraryView kind="artifact" />
}
