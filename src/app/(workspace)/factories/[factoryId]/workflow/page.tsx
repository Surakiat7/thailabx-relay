import { FactoryTab } from '@/features/factories/factory-tab'

export default async function Page({ params }: PageProps<'/factories/[factoryId]/workflow'>) {
  const { factoryId } = await params
  return <FactoryTab factoryId={decodeURIComponent(factoryId)} tab="workflow" />
}
