import { findCapability } from './capabilities'
import { publishEvent, resolveNotifications } from './notification-policy'
import { fail, ok, type Result } from './result'
import { nextId, type AgentRole, type ModelDefinition, type WorkspaceState } from './models'

export type ModelInput = Omit<ModelDefinition, 'id' | 'enabled' | 'builtIn'>

function checkModel(
  state: WorkspaceState,
  input: ModelInput,
  ignoreId?: string,
): Result<ModelInput> {
  const name = input.name.trim()
  const provider = input.provider.trim()
  if (!name || name.length > 60) return fail('Enter a model name of 1 to 60 characters.')
  if (!provider || provider.length > 60) return fail('Enter a provider.')
  if (input.capabilities.length === 0) return fail('Choose at least one capability.')
  if (input.capabilities.some((c) => !findCapability(c)))
    return fail('Choose a capability from the catalog.')
  if (input.inputKinds.length === 0 || input.outputKinds.length === 0) {
    return fail('Choose at least one input and one output type.')
  }
  const duplicate = state.models.some(
    (m) =>
      m.id !== ignoreId &&
      m.name.toLowerCase() === name.toLowerCase() &&
      m.provider.toLowerCase() === provider.toLowerCase(),
  )
  if (duplicate) return fail(`${provider} already has a model named “${name}”.`)
  return ok({ ...input, name, provider, referenceId: input.referenceId.trim().slice(0, 120) })
}

export function addModel(state: WorkspaceState, input: ModelInput): Result<string> {
  const checked = checkModel(state, input)
  if (!checked.ok) return checked
  const id = nextId(state, 'model')
  state.models.push({ ...checked.value, id, enabled: true, builtIn: false })
  return ok(id)
}

export function updateModel(state: WorkspaceState, id: string, input: ModelInput): Result<string> {
  const model = state.models.find((m) => m.id === id)
  if (!model) return fail('This model no longer exists.')
  const checked = checkModel(state, input, id)
  if (!checked.ok) return checked
  Object.assign(model, checked.value)
  return ok(id)
}

export function addRole(state: WorkspaceState, input: Omit<AgentRole, 'id'>): Result<string> {
  const name = input.name.trim()
  if (!name || name.length > 60) return fail('Enter a role name of 1 to 60 characters.')
  if (!findCapability(input.capability)) return fail('Choose a capability.')
  if (state.roles.some((r) => r.name.toLowerCase() === name.toLowerCase()))
    return fail(`“${name}” already exists.`)
  const id = nextId(state, 'role')
  state.roles.push({ ...input, name, id })
  return ok(id)
}

/* ---------- MCP servers ---------- */

export const OUTAGE_NOTICE_MS = 60_000

export function setServerStatus(
  state: WorkspaceState,
  id: string,
  status: 'connected' | 'offline' | 'disabled',
  at: number,
): Result<string> {
  const server = state.servers.find((s) => s.id === id)
  if (!server) return fail('This server no longer exists.')
  announceOutages(state, at)
  if (status === 'offline' && server.status === 'connected') {
    server.offlineSince = at
    server.outageAnnounced = false
  }
  if (status !== 'offline') {
    server.offlineSince = null
    server.outageAnnounced = false
    resolveNotifications(state, (t) => t.kind === 'server' && t.serverId === id, at)
  }
  server.status = status
  return ok(id)
}

const outageDue = (state: WorkspaceState, now: number) =>
  state.servers.filter(
    (s) =>
      s.offlineSince !== null && !s.outageAnnounced && now - s.offlineSince >= OUTAGE_NOTICE_MS,
  )

export const hasDueOutage = (state: WorkspaceState, now: number) => outageDue(state, now).length > 0

export function announceOutages(state: WorkspaceState, now: number): void {
  for (const server of outageDue(state, now)) {
    server.outageAnnounced = true
    publishEvent(
      state,
      {
        occurrenceKey: `mcp:${server.id}:${server.offlineSince}`,
        type: 'mcp.disconnected',
        factoryId: null,
        reasonCode: 'offline-60s',
        reason: `${server.name} has been offline for 60 seconds.`,
        target: { kind: 'server', serverId: server.id },
      },
      now,
    )
  }
}
