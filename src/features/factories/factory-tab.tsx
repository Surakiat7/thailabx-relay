'use client'

import type { FactoryTab as Tab } from '@/config/routes'
import { WorkflowEditor } from '@/features/workflows/workflow-editor'
import { RunsView } from '@/features/workflows/runs-view'
import { DashboardView } from './dashboard-view'
import { useFactory } from './factory-frame'
import { FactorySettingsView } from './factory-settings-view'
import { OutputsView } from './outputs-view'

const views = {
  dashboard: DashboardView,
  workflow: WorkflowEditor,
  outputs: OutputsView,
  runs: RunsView,
  settings: FactorySettingsView,
}

export function FactoryTab({ factoryId, tab }: { factoryId: string; tab: Tab }) {
  const factory = useFactory(factoryId)
  const View = views[tab]
  return factory ? <View key={factory.id} factory={factory} /> : null
}
