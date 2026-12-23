import { z } from 'zod'

/* ---------- Accounts and workspace items ---------- */

export type AccountProfile = {
  id: string
  workspaceId: string
  providerId: string
  label: string
  /** Entered by hand. `null` means unknown and is never treated as zero. */
  usage: number | null
  quotaWindow: number
  /** Highest usage threshold already announced in this quota window. */
  announcedThreshold: 0 | 80 | 100
  updatedAt: number
}

/** Copied when a record is created so later account edits cannot rewrite authorship. */
export type OriginSnapshot = {
  providerId: string
  providerName: string
  profileId: string | null
  profileLabel: string
}

export type ItemKind = 'artifact' | 'context' | 'wiki'
export type ItemContent = { type: 'text'; text: string } | { type: 'link'; url: string }

export type WorkspaceItem = {
  id: string
  workspaceId: string
  kind: ItemKind
  title: string
  content: ItemContent
  origin: OriginSnapshot
  aliases: string[]
  version: number
  createdAt: number
  updatedAt: number
  factoryId: string | null
  runId: string | null
  handoffId: string | null
}

export type SourceSnapshot = {
  itemId: string
  kind: ItemKind | 'output'
  title: string
  version: number
  origin: OriginSnapshot
  content: ItemContent
}

export type Handoff = {
  id: string
  submissionId: string
  goal: string
  destinationProfile: OriginSnapshot | null
  destinationFactory: { id: string; title: string } | null
  sources: SourceSnapshot[]
  reviewedText: string
  createdAt: number
  contextItemId: string
}

/* ---------- Capability catalog ---------- */

export const portTypes = [
  'text',
  'code',
  'review',
  'sources',
  'research',
  'image',
  'audio',
  'video',
  'timeline',
  'document',
] as const
export type PortType = (typeof portTypes)[number]

export type CapabilityDefinition = {
  id: string
  label: string
  accepts: PortType[]
  produces: PortType
}

export type ModelDefinition = {
  id: string
  name: string
  provider: string
  referenceId: string
  category: string
  capabilities: string[]
  inputKinds: PortType[]
  outputKinds: PortType[]
  connection: 'demo' | 'manual' | 'future'
  hosting: 'hosted' | 'local'
  enabled: boolean
  builtIn: boolean
}

export type AgentRole = {
  id: string
  name: string
  capability: string
  instructions: string
  allowedTools: string[]
  outputContract: string
}

/* ---------- MCP ---------- */

export type McpTool = {
  id: string
  name: string
  description: string
  requiresReview: boolean
  accepts: PortType[]
  produces: PortType
  effect: string
}

export type McpSimulation = 'success' | 'malformed'
export type McpServer = {
  id: string
  name: string
  transport: 'mock'
  scope: string
  status: 'connected' | 'offline' | 'disabled'
  simulation: McpSimulation
  lastCheckedAt: number | null
  /** Start of the current outage. Only set after a connected state. */
  offlineSince: number | null
  outageAnnounced: boolean
  tools: McpTool[]
  resources: string[]
  prompts: string[]
}

export type ToolGrant = {
  id: string
  factoryId: string
  stageId: string
  toolId: string
  grantedAt: number
}

/* ---------- Factories ---------- */

export const widgetKinds = [
  'task-queue',
  'code-changes',
  'test-results',
  'workflow',
  'storyboard',
  'video-preview',
  'timeline',
  'voice-track',
  'captions',
  'script',
  'thumbnails',
  'release-checklist',
  'project-brief',
  'sources',
  'notes',
  'run-timeline',
  'output-gallery',
  'approval-queue',
  'account-usage',
  'error-list',
  'token-usage',
  'model-assignment',
] as const
export type WidgetKind = (typeof widgetKinds)[number]

const stableId = z.string().regex(/^[a-z0-9][a-z0-9-]{0,63}$/, 'Invalid ID')

export const widgetSchema = z.strictObject({
  id: stableId,
  kind: z.enum(widgetKinds),
  title: z.string().trim().max(60),
  desktopSpan: z.number().int().min(3).max(12),
  tabletSpan: z.number().int().min(2).max(6),
  height: z.enum(['compact', 'standard', 'tall']),
  limit: z.number().int().min(1).max(20),
  filter: z.enum(['all', 'active', 'done']),
  view: z.enum(['detailed', 'summary']),
  binding: z.enum(['factory', 'workspace']),
  hidden: z.boolean(),
})
export type WidgetInstance = z.infer<typeof widgetSchema>

export const stageKinds = ['model', 'mcp', 'approval', 'manual', 'output'] as const
export const stageSchema = z.strictObject({
  id: stableId,
  label: z.string().trim().min(1).max(60),
  kind: z.enum(stageKinds),
  operation: z.string().trim().min(1).max(80),
  inputs: z.array(z.strictObject({ from: stableId, port: z.enum(portTypes) })).max(12),
  modelId: z.string().max(80).nullable(),
  roleId: z.string().max(80).nullable(),
  instructions: z.string().max(2000),
})
export type Stage = z.infer<typeof stageSchema>
export type StageKind = Stage['kind']

export const factoryIcons = ['code', 'film', 'search', 'layers', 'sparkles', 'book'] as const
export const factoryIconSchema = z.enum(factoryIcons)
export type FactoryIcon = (typeof factoryIcons)[number]
export const accentSchema = z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Use a six-digit hex colour')

export type DiffLine = { type: 'add' | 'remove' | 'context'; text: string }
export type CodingTask = {
  id: string
  title: string
  issue: string
  branch: string
  file: string
  state: 'active' | 'queued' | 'done'
  diff: DiffLine[]
}
export type Scene = {
  id: string
  title: string
  caption: string
  startSec: number
  endSec: number
  spriteColumn: number
  clipRevision: number
}
export type SourceRecord = {
  id: string
  title: string
  summary: string
  fictional: true
}

export type FactoryContent = {
  tasks: CodingTask[]
  scenes: Scene[]
  durationSec: number
  hooks: string[]
  script: string
  scriptRevision: number
  thumbnailSceneId: string | null
  checklist: { id: string; label: string; done: boolean }[]
  sources: SourceRecord[]
  notes: string
}

export type FactoryInstance = {
  id: string
  templateId: string
  title: string
  description: string
  icon: FactoryIcon
  accent: string
  coverBand: number | null
  brief: string
  briefSource: { handoffId: string; label: string; outputId: string | null } | null
  archived: boolean
  /** New, copied and imported factories need an explicit look at bindings before running. */
  bindingsReviewed: boolean
  layout: { revision: number; widgets: WidgetInstance[] }
  workflow: { revision: number; stages: Stage[] }
  workflowDraft: Stage[] | null
  content: FactoryContent
  createdAt: number
}

/* ---------- Runs, traces and outputs ---------- */

export type RunState =
  'queued' | 'running' | 'awaiting-approval' | 'succeeded' | 'failed' | 'cancelled'
export type RunScenario = 'success' | 'failing-tests'

export type StageRunState =
  'pending' | 'running' | 'awaiting-approval' | 'succeeded' | 'failed' | 'stale' | 'cancelled'

export type UsageUnits = {
  tokens?: number
  images?: number
  audioSeconds?: number
  videoSeconds?: number
}

export type StageRun = {
  stage: Stage
  modelName: string | null
  state: StageRunState
  attempt: number
  startedAt: number | null
  endedAt: number | null
  output: string | null
  outputRevision: number
  error: string | null
  spanId: string | null
}

export type Run = {
  id: string
  factoryId: string
  title: string
  state: RunState
  scenario: RunScenario
  attempt: number
  workflowRevision: number
  brief: string
  stages: StageRun[]
  /** Seeded history stays still until someone continues it. */
  autoplay: boolean
  notice: string | null
  startedAt: number
  endedAt: number | null
  traceId: string | null
  outputId: string | null
}

export type Approval = {
  id: string
  runId: string
  stageId: string
  factoryId: string
  kind: 'editorial' | 'tool'
  operation: string
  target: string
  inputSummary: string
  effect: string
  /** Fingerprint of the exact upstream results being approved. */
  inputRevision: string
  state: 'pending' | 'approved' | 'rejected' | 'stale'
  requestedAt: number
  decidedAt: number | null
}

export type Output = {
  id: string
  factoryId: string
  runId: string
  title: string
  summary: string
  body: string
  revision: number
  artifactId: string | null
  createdAt: number
}

export type TraceStatus = 'running' | 'waiting' | 'completed' | 'failed' | 'cancelled'
export type Span = {
  id: string
  traceId: string
  parentId: string | null
  name: string
  startedAt: number
  endedAt: number | null
  status: TraceStatus
  detail: string
  server: string | null
  tool: string | null
  usage: UsageUnits
}
export type AgentRun = {
  id: string
  task: string
  agent: string
  status: TraceStatus
  startedAt: number
  endedAt: number | null
  /** Reported by the sample. When absent the total comes from leaf spans. */
  reportedTokens: number | null
  factoryId: string
  runId: string | null
  spans: Span[]
}

/* ---------- Notifications ---------- */

export const notificationTypes = [
  'run.failed',
  'approval.requested',
  'usage.threshold',
  'mcp.disconnected',
  'run.succeeded',
] as const
export type NotificationType = (typeof notificationTypes)[number]

export type NotificationTarget =
  | { kind: 'trace'; traceId: string; spanId: string | null }
  | { kind: 'approval'; factoryId: string; runId: string; approvalId: string }
  | { kind: 'account'; profileId: string }
  | { kind: 'server'; serverId: string }
  | { kind: 'output'; factoryId: string; outputId: string }

export type RelayNotification = {
  id: string
  /** Stable per real-world occurrence. Two events with one key are the same event. */
  occurrenceKey: string
  type: NotificationType
  factoryId: string | null
  reasonCode: string
  reason: string
  target: NotificationTarget
  createdAt: number
  readAt: number | null
  resolvedAt: number | null
}

export type EmailPreview = {
  id: string
  occurrenceKey: string
  type: NotificationType
  factoryId: string | null
  subject: string
  text: string
  html: string
  createdAt: number
}

export type EventPreference = { inApp?: boolean; email?: boolean }
export type NotificationPreferences = {
  channels: { inApp: boolean; email: boolean }
  events: Record<NotificationType, { inApp: boolean; email: boolean }>
  factories: Record<string, Partial<Record<NotificationType, EventPreference>>>
}

/* ---------- Workspace ---------- */

export type Workspace = {
  id: string
  name: string
  demo: boolean
  activeProfileByProvider: Record<string, string>
}

export type WorkspaceState = {
  workspace: Workspace
  seededAt: number
  sequence: number
  emailMode: 'preview' | 'off'
  profiles: AccountProfile[]
  items: WorkspaceItem[]
  handoffs: Handoff[]
  models: ModelDefinition[]
  roles: AgentRole[]
  servers: McpServer[]
  grants: ToolGrant[]
  factories: FactoryInstance[]
  runs: Run[]
  approvals: Approval[]
  outputs: Output[]
  traces: AgentRun[]
  notifications: RelayNotification[]
  emailPreviews: EmailPreview[]
  preferences: NotificationPreferences
}

/** Deterministic IDs keep the store reproducible under tests and strict mode. */
export function nextId(state: WorkspaceState, prefix: string): string {
  state.sequence += 1
  return `${prefix}-n${state.sequence}`
}
