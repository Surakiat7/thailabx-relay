import type { Metadata } from 'next'
import { GalleryView } from '@/features/factories/gallery-view'

export const metadata: Metadata = { title: 'Factory Studio' }

export default function Page() {
  return <GalleryView />
}
