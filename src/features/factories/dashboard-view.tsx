'use client'

import type { FactoryInstance } from '@/domain/models'
import { LayoutEditor } from '@/features/factory-builder/layout-editor'
import { DashboardProvider } from '@/features/widgets/dashboard-context'
import { DashboardGrid } from '@/features/widgets/dashboard-grid'
import { useUrlParams } from '@/lib/use-url-params'

export function DashboardView({ factory }: { factory: FactoryInstance }) {
  const url = useUrlParams()
  return (
    <DashboardProvider key={factory.id} durationSec={factory.content.durationSec}>
      {url.get('edit') === 'layout' ? (
        <LayoutEditor factory={factory} onClose={() => url.set({ edit: null })} />
      ) : (
        <DashboardGrid factory={factory} widgets={factory.layout.widgets} />
      )}
    </DashboardProvider>
  )
}
