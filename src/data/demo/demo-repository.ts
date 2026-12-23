import type { FactoryTemplate } from '@/domain/factory'
import type { Approval, FactoryInstance, WorkspaceState } from '@/domain/models'
import type { FactoryRepository, WorkspaceRepository } from '@/domain/workspace-repository'
import { inputRevision } from '@/domain/workflow-runner'
import {
  minutesBefore,
  seedActive,
  seedItems,
  seedModels,
  seedPreferences,
  seedProfiles,
  seedRoles,
  seedRuns,
  seedServers,
  seedTraces,
  WORKSPACE_ID,
} from './fixtures'
import { buildTemplates } from './templates'

const templates: FactoryTemplate[] = buildTemplates(seedServers(0))

export const demoRepository: WorkspaceRepository & FactoryRepository = {
  listTemplates: () => structuredClone(templates),

  loadWorkspace({ at, emailMode }): WorkspaceState {
    const factories = templates
      .filter((t) => t.templateId !== 'blank')
      .map((t): FactoryInstance => ({
        ...structuredClone(t),
        id: t.templateId,
        archived: false,
        bindingsReviewed: true,
        briefSource: null,
        workflowDraft: null,
        createdAt: minutesBefore(at, 1440),
      }))
    const { runs, outputs } = seedRuns(factories, at)
    const approvals = runs.flatMap((run): Approval[] => {
      const waiting = run.stages.find((s) => s.state === 'awaiting-approval')
      if (!waiting) return []
      return [
        {
          id: `approval-${run.id}`,
          runId: run.id,
          stageId: waiting.stage.id,
          factoryId: run.factoryId,
          kind: 'editorial',
          operation: waiting.stage.operation,
          target: run.title,
          inputSummary: 'Edit timeline (revision 1)',
          effect: 'Lets the next steps of this demo run continue.',
          inputRevision: inputRevision(run, waiting),
          state: 'pending',
          requestedAt: run.startedAt + 30_000,
          decidedAt: null,
        },
      ]
    })
    return {
      workspace: {
        id: WORKSPACE_ID,
        name: 'thailabx',
        demo: true,
        activeProfileByProvider: { ...seedActive },
      },
      seededAt: at,
      sequence: 0,
      emailMode,
      profiles: seedProfiles(at),
      items: seedItems(at),
      handoffs: [],
      models: seedModels(),
      roles: seedRoles(),
      servers: seedServers(at),
      // Trusted initial permissions: only tools these three workflows name.
      grants: factories.flatMap((f) =>
        f.workflow.stages
          .filter((s) => s.kind === 'mcp')
          .map((s) => ({
            id: `grant-${f.id}-${s.id}`,
            factoryId: f.id,
            stageId: s.id,
            toolId: s.operation,
            grantedAt: f.createdAt,
          })),
      ),
      factories,
      runs,
      approvals,
      outputs,
      traces: seedTraces(at),
      // Written directly rather than published, so opening the demo never queues email.
      notifications: [
        {
          id: 'notice-usage',
          occurrenceKey: 'usage:claude-personal:1:80',
          type: 'usage.threshold',
          factoryId: null,
          reasonCode: 'usage-80',
          reason: 'Claude · Personal reached 82% of its entered usage.',
          target: { kind: 'account', profileId: 'claude-personal' },
          createdAt: minutesBefore(at, 5),
          readAt: null,
          resolvedAt: null,
        },
        {
          id: 'notice-tests',
          occurrenceKey: 'run-failed:trace-tests:1',
          type: 'run.failed',
          factoryId: 'coding',
          reasonCode: 'tests-failed',
          reason: '“Analyze test failures” stopped at “Load authentication fixture”.',
          target: { kind: 'trace', traceId: 'trace-tests', spanId: 'trace-tests-span-2' },
          createdAt: minutesBefore(at, 178),
          readAt: null,
          resolvedAt: null,
        },
      ],
      emailPreviews: [],
      preferences: seedPreferences(),
    }
  },
}
