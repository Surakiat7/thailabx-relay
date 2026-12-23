import type { Metadata } from 'next'
import { FactoryFrame } from '@/features/factories/factory-frame'

export const metadata: Metadata = { title: 'Factory' }

export default async function FactoryLayout({
  params,
  children,
}: LayoutProps<'/factories/[factoryId]'>) {
  const { factoryId } = await params
  return <FactoryFrame factoryId={decodeURIComponent(factoryId)}>{children}</FactoryFrame>
}
