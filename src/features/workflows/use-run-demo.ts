'use client'

import { useRouter } from 'next/navigation'
import { routes } from '@/config/routes'
import type { RunScenario } from '@/domain/models'
import { useCommand } from '@/state/workspace-provider'

export function useRunDemo(factoryId: string) {
  const command = useCommand()
  const router = useRouter()
  return (scenario: RunScenario = 'success') => {
    const result = command({ type: 'run.start', factoryId, scenario }, 'Demo run started')
    if (result.ok) router.push(routes.run(factoryId, result.value))
  }
}
