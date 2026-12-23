import { expect } from 'vitest'
import { demoRepository } from '@/data/demo/demo-repository'
import { demoServices } from '@/data/demo/demo-services'
import type { WorkspaceState } from '@/domain/models'
import { applyCommand, type WorkspaceCommand } from '@/state/workspace-reducer'

export const START = Date.UTC(2026, 0, 15, 3, 0, 0)

/** A store without React, driven by a fake clock. */
export function createHarness(emailMode: 'preview' | 'off' = 'preview') {
  let state: WorkspaceState = demoRepository.loadWorkspace({ at: START, emailMode })
  let now = START
  const attempt = (command: WorkspaceCommand) => {
    const outcome = applyCommand(state, command, now, demoServices)
    state = outcome.state
    return outcome.result
  }
  const run = (command: WorkspaceCommand): string => {
    const result = attempt(command)
    if (!result.ok) expect.fail(`${command.type}: ${result.error}`)
    return result.value
  }
  return {
    get state() {
      return state
    },
    get now() {
      return now
    },
    attempt,
    run,
    wait: (ms: number) => {
      now += ms
    },
    /** Ticks until the newest matching run needs a person or ends. */
    settle: (runId: string) => {
      for (let i = 0; i < 40; i += 1) {
        const current = state.runs.find((r) => r.id === runId)
        if (current?.state !== 'running') return
        now += 1000
        run({ type: 'clock.tick' })
      }
      expect.fail('The run did not settle')
    },
    find: (runId: string) => {
      const found = state.runs.find((r) => r.id === runId)
      if (!found) return expect.fail(`Run ${runId} is missing`)
      return found
    },
    pending: (runId: string) => {
      const found = state.approvals.find((a) => a.runId === runId && a.state === 'pending')
      if (!found) return expect.fail('No pending approval')
      return found
    },
  }
}
export type Harness = ReturnType<typeof createHarness>
