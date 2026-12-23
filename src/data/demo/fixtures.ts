import { z } from 'zod'
import mcpCatalog from '@examples/mcp-catalog.json'
import modelCatalog from '@examples/model-catalog.json'
import policy from '@examples/notification-policy.json'
import recentRuns from '@examples/recent-runs.json'
import { providerName } from '@/config/providers'
import { capabilities, kindsFor } from '@/domain/capabilities'
import {
  notificationTypes,
  type AccountProfile,
  type AgentRole,
  type AgentRun,
  type FactoryInstance,
  type McpServer,
  type McpTool,
  type ModelDefinition,
  type NotificationPreferences,
  type OriginSnapshot,
  type Output,
  type Run,
  type WorkspaceItem,
} from '@/domain/models'

const MINUTE = 60_000
export const WORKSPACE_ID = 'workspace-thailabx'

export const minutesBefore = (at: number, minutes: number) => at - minutes * MINUTE

/* ---------- Accounts ---------- */

export const seedProfiles = (at: number): AccountProfile[] =>
  (
    [
      ['claude-personal', 'claude', 'Personal', 82],
      ['claude-work', 'claude', 'Work', 18],
      ['chatgpt-work', 'chatgpt', 'Work', 46],
      ['chatgpt-personal', 'chatgpt', 'Personal', 9],
      ['gemini-personal', 'gemini', 'Personal', 63],
      ['perplexity-research', 'perplexity', 'Research', 28],
    ] as const
  ).map(([id, providerId, label, usage]) => ({
    id,
    workspaceId: WORKSPACE_ID,
    providerId,
    label,
    usage,
    quotaWindow: 1,
    announcedThreshold: usage >= 80 ? 80 : 0,
    updatedAt: minutesBefore(at, 5),
  }))

export const seedActive: Record<string, string> = {
  claude: 'claude-personal',
  chatgpt: 'chatgpt-work',
  gemini: 'gemini-personal',
  perplexity: 'perplexity-research',
}

const origin = (providerId: string, profileId: string, profileLabel: string): OriginSnapshot => ({
  providerId,
  providerName: providerName(providerId),
  profileId,
  profileLabel,
})
const claudePersonal = origin('claude', 'claude-personal', 'Personal')
const chatgptWork = origin('chatgpt', 'chatgpt-work', 'Work')
const geminiPersonal = origin('gemini', 'gemini-personal', 'Personal')

/* ---------- Artifacts, context and wiki ---------- */

const dashboardLayout = `import type { ReactNode } from 'react'

export function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto max-w-7xl p-6">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">{children}</div>
    </main>
  )
}
`
const apiSpec = `# List workspace artifacts

GET /workspaces/{workspaceId}/artifacts?cursor={cursor}&limit=20

Response
- items: id, title, kind, origin and updatedAt
- nextCursor: text, or null on the last page

Rules
- limit accepts 1 to 50
- results are newest first, then ordered by id
`
const authFlow = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 80">
  <text x="10" y="45">1. Sign in</text>
  <text x="130" y="45">2. Confirm</text>
  <text x="250" y="45">3. Workspace</text>
</svg>
`
const analytics = `def average_known_usage(values):
    known = [value for value in values if value is not None]
    if not known:
        return None
    return sum(known) / len(known)
`
const agentConfig = `{
  "name": "Advisor",
  "access": "read-only",
  "sources": ["context", "wiki"]
}
`
const decisions = `# Relay design decisions

- Switching a profile changes where new work goes. It never moves saved work.
- Each artifact keeps the account name it was created with.
- A handoff includes only what was selected and reviewed.

See [[Session isolation]] for the reasoning.
`
const isolation = `# Session isolation

Every provider account keeps its own session. Relay stores a label and a target, not a login.

Before moving work, follow the [[Handoff checklist]].
`
const checklist = `# Handoff checklist

1. Open the latest saved copy.
2. Include only the notes the next person needs.
3. Write one clear next step.
4. Read the preview before confirming.

Background: [[Session isolation.md]]
`

type SeedItem = Pick<WorkspaceItem, 'id' | 'kind' | 'title' | 'origin'> & {
  text: string
  minutes: number
  aliases?: string[]
}
const items: SeedItem[] = [
  {
    id: 'artifact-dashboard-layout',
    kind: 'artifact',
    title: 'Dashboard layout.tsx',
    origin: claudePersonal,
    text: dashboardLayout,
    minutes: 2,
  },
  {
    id: 'artifact-api-spec',
    kind: 'artifact',
    title: 'API design spec.md',
    origin: chatgptWork,
    text: apiSpec,
    minutes: 15,
  },
  {
    id: 'artifact-auth-flow',
    kind: 'artifact',
    title: 'Auth flow.svg',
    origin: geminiPersonal,
    text: authFlow,
    minutes: 32,
  },
  {
    id: 'artifact-usage-analytics',
    kind: 'artifact',
    title: 'Usage analytics.py',
    origin: claudePersonal,
    text: analytics,
    minutes: 60,
  },
  {
    id: 'artifact-agent-config',
    kind: 'artifact',
    title: 'Agent config.json',
    origin: chatgptWork,
    text: agentConfig,
    minutes: 120,
  },
  {
    id: 'context-design-decisions',
    kind: 'context',
    title: 'Relay design decisions',
    origin: claudePersonal,
    text: decisions,
    minutes: 180,
  },
  {
    id: 'wiki-session-isolation',
    kind: 'wiki',
    title: 'Session isolation',
    origin: claudePersonal,
    text: isolation,
    minutes: 240,
    aliases: ['Profile boundary'],
  },
  {
    id: 'wiki-handoff-checklist',
    kind: 'wiki',
    title: 'Handoff checklist',
    origin: claudePersonal,
    text: checklist,
    minutes: 300,
    aliases: ['Checklist'],
  },
]

export const seedItems = (at: number): WorkspaceItem[] =>
  items.map(({ text, minutes, aliases, ...item }) => ({
    ...item,
    workspaceId: WORKSPACE_ID,
    content: { type: 'text', text },
    aliases: aliases ?? [],
    version: 1,
    createdAt: minutesBefore(at, minutes),
    updatedAt: minutesBefore(at, minutes),
    factoryId: item.kind === 'artifact' ? 'coding' : null,
    runId: null,
    handoffId: null,
  }))

/* ---------- Models, roles and MCP servers ---------- */

const modelSchema = z.object({
  id: z.string(),
  name: z.string(),
  provider: z.string(),
  capabilities: z.array(z.enum(capabilities.map((c) => c.id))).min(1),
  category: z.string(),
  enabled: z.boolean(),
})

export const seedModels = (): ModelDefinition[] =>
  z
    .array(modelSchema)
    .parse(modelCatalog.models)
    .map((model) => {
      const kinds = kindsFor(model.capabilities)
      return {
        ...model,
        referenceId: `demo/${model.id}`,
        inputKinds: kinds.inputs,
        outputKinds: kinds.outputs,
        connection: 'demo',
        hosting: 'hosted',
        builtIn: true,
      }
    })

export const seedRoles = (): AgentRole[] => [
  {
    id: 'role-planner',
    name: 'Planner',
    capability: 'text.generate',
    instructions: 'Break the brief into small, checkable steps.',
    allowedTools: ['Repository.read_issue'],
    outputContract: 'A short numbered plan',
  },
  {
    id: 'role-reviewer',
    name: 'Reviewer',
    capability: 'code.review',
    instructions: 'Look for mistakes and unclear names.',
    allowedTools: ['Repository.check_patch'],
    outputContract: 'Comments with a clear verdict',
  },
  {
    id: 'role-scriptwriter',
    name: 'Scriptwriter',
    capability: 'text.generate',
    instructions: 'Write a hook and one line per scene.',
    allowedTools: [],
    outputContract: 'One hook and three lines',
  },
  {
    id: 'role-art-director',
    name: 'Art Director',
    capability: 'image.generate',
    instructions: 'Plan one clear vertical image per scene.',
    allowedTools: ['Design.read_palette', 'Media library.list_assets'],
    outputContract: 'One still per scene',
  },
  {
    id: 'role-narrator',
    name: 'Narrator',
    capability: 'speech.synthesize',
    instructions: 'Read warmly at an even pace.',
    allowedTools: [],
    outputContract: 'One narration track',
  },
]

const toolDetails: Record<
  string,
  Pick<McpTool, 'description' | 'accepts' | 'produces' | 'effect'>
> = {
  'Repository.read_issue': {
    description: 'Reads one sample issue.',
    accepts: ['text'],
    produces: 'text',
    effect: 'Reads only.',
  },
  'Repository.check_patch': {
    description: 'Runs four simulated checks on a patch.',
    accepts: ['code'],
    produces: 'review',
    effect: 'Reads only.',
  },
  'Design.read_component': {
    description: 'Reads a sample component specification.',
    accepts: ['text'],
    produces: 'text',
    effect: 'Reads only.',
  },
  'Design.read_palette': {
    description: 'Reads a sample brand palette.',
    accepts: ['text'],
    produces: 'text',
    effect: 'Reads only.',
  },
  'Media library.list_assets': {
    description: 'Lists approved sample images.',
    accepts: ['text'],
    produces: 'image',
    effect: 'Reads only.',
  },
  'Media library.read_scene': {
    description: 'Reads one sample storyboard scene.',
    accepts: ['text'],
    produces: 'image',
    effect: 'Reads only.',
  },
  'Publishing.create_draft': {
    description: 'Prepares a publishing draft for review.',
    accepts: ['timeline', 'video', 'text', 'document'],
    produces: 'document',
    effect: 'Saves a simulated draft inside Relay. Nothing is uploaded or published.',
  },
  'Knowledge.read_note': {
    description: 'Reads one explicitly shared wiki page.',
    accepts: ['text'],
    produces: 'text',
    effect: 'Reads only.',
  },
  'Knowledge.list_sources': {
    description: 'Lists fictional source records.',
    accepts: ['text'],
    produces: 'sources',
    effect: 'Reads only.',
  },
}

const scopes: Record<string, string> = {
  repository: 'Coding',
  design: 'Granted per factory',
  'media-library': 'Video',
  publishing: 'Video, always reviewed',
  knowledge: 'Any factory, item by item',
}

const serverSchema = z.object({
  id: z.string(),
  name: z.string(),
  transport: z.literal('mock'),
  tools: z.array(z.object({ id: z.string(), requiresReview: z.boolean() })),
  resources: z.array(z.string()),
  prompts: z.array(z.string()),
})

export const seedServers = (at: number): McpServer[] =>
  z
    .array(serverSchema)
    .parse(mcpCatalog.servers)
    .map((server) => ({
      ...server,
      scope: scopes[server.id] ?? 'Granted per factory',
      status: 'connected',
      simulation: 'success',
      lastCheckedAt: minutesBefore(at, 10),
      offlineSince: null,
      outageAnnounced: false,
      tools: server.tools.map((tool) => {
        const details = toolDetails[tool.id]
        if (!details) throw new Error(`Tool ${tool.id} has no description`)
        return {
          ...tool,
          ...details,
          name: (tool.id.split('.')[1] ?? tool.id).replaceAll('_', ' '),
        }
      }),
    }))

/* ---------- Runs and traces ---------- */

const runSchema = z.object({
  id: z.string(),
  factoryId: z.string(),
  title: z.string(),
  state: z.enum(['running', 'awaiting-approval', 'succeeded']),
  completedStages: z.number().int(),
  minutesAgo: z.number(),
})

export function seedRuns(
  factories: FactoryInstance[],
  at: number,
): { runs: Run[]; outputs: Output[] } {
  const outputs: Output[] = []
  const runs = z
    .array(runSchema)
    .parse(recentRuns.runs)
    .map((seed): Run => {
      const factory = factories.find((f) => f.id === seed.factoryId)
      if (!factory) throw new Error(`Run ${seed.id} has no factory`)
      const startedAt = minutesBefore(at, seed.minutesAgo)
      const finished = seed.state === 'succeeded'
      if (finished) {
        outputs.push({
          id: `output-${seed.id}`,
          factoryId: factory.id,
          runId: seed.id,
          title: seed.title,
          summary: `Sample summary of “${seed.title}”.`,
          body: `# ${seed.title}\n\nEarlier sample output from ${factory.title}.\n`,
          revision: 1,
          artifactId: null,
          createdAt: startedAt + MINUTE,
        })
      }
      return {
        id: seed.id,
        factoryId: factory.id,
        title: seed.title,
        state: seed.state,
        scenario: 'success',
        attempt: 1,
        workflowRevision: 1,
        brief: factory.brief,
        stages: factory.workflow.stages.map((stage, index) => {
          const done = index < seed.completedStages
          return {
            stage: structuredClone(stage),
            modelName: seedModels().find((m) => m.id === stage.modelId)?.name ?? null,
            state: done
              ? 'succeeded'
              : index === seed.completedStages && seed.state === 'awaiting-approval'
                ? 'awaiting-approval'
                : 'pending',
            attempt: done ? 1 : 0,
            startedAt: done ? startedAt + index * 5000 : null,
            endedAt: done ? startedAt + (index + 1) * 5000 : null,
            output: done ? 'Completed in the sample history.' : null,
            outputRevision: done ? 1 : 0,
            error: null,
            spanId: null,
          }
        }),
        autoplay: false,
        notice: null,
        startedAt,
        endedAt: finished ? startedAt + factory.workflow.stages.length * 5000 : null,
        traceId: null,
        outputId: finished ? `output-${seed.id}` : null,
      }
    })
  return { runs, outputs }
}

type SeedSpan = [name: string, from: number, to: number | null, detail: string, tokens?: number]
function trace(
  at: number,
  base: Pick<AgentRun, 'id' | 'task' | 'agent' | 'status' | 'reportedTokens'>,
  minutes: number,
  seconds: number | null,
  spans: SeedSpan[],
): AgentRun {
  const startedAt = minutesBefore(at, minutes)
  const time = (s: number | null) => (s === null ? null : startedAt + s * 1000)
  const endedAt = time(seconds)
  const root = `${base.id}-root`
  const lastFailed = base.status === 'failed' ? spans.length - 1 : -1
  return {
    ...base,
    startedAt,
    endedAt,
    factoryId: 'coding',
    runId: null,
    spans: [
      {
        id: root,
        traceId: base.id,
        parentId: null,
        name: base.task,
        startedAt,
        endedAt,
        status: base.status,
        detail: 'Whole task',
        server: null,
        tool: null,
        usage: {},
      },
      ...spans.map(([name, from, to, detail, tokens], index) => ({
        id: `${base.id}-span-${index + 1}`,
        traceId: base.id,
        parentId: root,
        name,
        startedAt: startedAt + from * 1000,
        endedAt: time(to),
        status:
          index === lastFailed
            ? ('failed' as const)
            : to === null
              ? ('running' as const)
              : ('completed' as const),
        detail,
        server: null,
        tool: null,
        usage: tokens === undefined ? {} : { tokens },
      })),
    ],
  }
}

export const seedTraces = (at: number): AgentRun[] => [
  trace(
    at,
    {
      id: 'trace-auth',
      task: 'Refactor authentication flow',
      agent: 'Claude Code',
      status: 'running',
      reportedTokens: 4280,
    },
    3,
    null,
    [
      ['Read the current flow', 0, 34, 'Read 4 sample files.', 1180],
      ['Plan the change', 34, 61, 'Listed 3 steps.', 900],
      ['Edit the callback', 61, null, 'Working on the sample callback.', 2200],
    ],
  ),
  trace(
    at,
    {
      id: 'trace-api',
      task: 'Review API endpoints',
      agent: 'Codex',
      status: 'completed',
      reportedTokens: 3150,
    },
    18,
    96,
    [
      ['Read the contract', 0, 22, 'Read the sample contract.', 850],
      ['Check pagination', 22, 80, 'Cursor rules are consistent.', 1300],
      ['Check error responses', 22, 96, 'Ran beside the pagination check.', 1000],
    ],
  ),
  trace(
    at,
    {
      id: 'trace-knowledge',
      task: 'Update project knowledge',
      agent: 'Gemini CLI',
      status: 'completed',
      reportedTokens: 1940,
    },
    64,
    48,
    [
      ['Collect notes', 0, 20, 'Collected 2 sample notes.', 940],
      ['Update the wiki page', 20, 48, 'Saved the sample page.', 1000],
    ],
  ),
  trace(
    at,
    {
      id: 'trace-tests',
      task: 'Analyze test failures',
      agent: 'Claude Code',
      status: 'failed',
      reportedTokens: 2610,
    },
    180,
    72,
    [
      ['Collect test output', 0, 18, 'Found 1 failing sample test.', 760],
      [
        'Load authentication fixture',
        18,
        72,
        'Authentication fixture error: the sample session “expired-user” has no refresh time, so the test cannot start.',
        1850,
      ],
    ],
  ),
]

/* ---------- Notification defaults ---------- */

const policySchema = z.object({
  mode: z.literal('preview'),
  timezone: z.literal('Asia/Bangkok'),
  events: z
    .array(z.object({ type: z.enum(notificationTypes), email: z.boolean() }))
    .length(notificationTypes.length),
})

export function seedPreferences(): NotificationPreferences {
  const { events } = policySchema.parse(policy)
  const email = (type: string) => events.find((e) => e.type === type)?.email ?? false
  return {
    channels: { inApp: true, email: true },
    events: {
      'run.failed': { inApp: true, email: email('run.failed') },
      'approval.requested': { inApp: true, email: email('approval.requested') },
      'usage.threshold': { inApp: true, email: email('usage.threshold') },
      'mcp.disconnected': { inApp: true, email: email('mcp.disconnected') },
      'run.succeeded': { inApp: true, email: email('run.succeeded') },
    },
    factories: {},
  }
}
