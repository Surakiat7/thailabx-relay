import { findCapability, modelMismatch } from './capabilities'
import {
  portTypes,
  type FactoryInstance,
  type McpServer,
  type McpTool,
  type PortType,
  type Stage,
  type WorkspaceState,
} from './models'

export type WorkflowIssue = {
  code:
    | 'empty'
    | 'duplicate-id'
    | 'dangling'
    | 'cycle'
    | 'incompatible'
    | 'missing-input'
    | 'model-missing'
    | 'model-unavailable'
    | 'operation-unknown'
    | 'bindings-unreviewed'
    | 'grant-missing'
    | 'server-offline'
  severity: 'error' | 'warning'
  stageId: string | null
  message: string
}

export function findTool(
  servers: McpServer[],
  toolId: string,
): { server: McpServer; tool: McpTool } | null {
  for (const server of servers) {
    const tool = server.tools.find((t) => t.id === toolId)
    if (tool) return { server, tool }
  }
  return null
}

const anyPort: PortType[] = [...portTypes]

export function acceptedPorts(stage: Stage, servers: McpServer[]): PortType[] {
  switch (stage.kind) {
    case 'model':
      return findCapability(stage.operation)?.accepts ?? []
    case 'mcp':
      return findTool(servers, stage.operation)?.tool.accepts ?? []
    case 'approval':
    case 'manual':
    case 'output':
      return anyPort
  }
}

/** Approvals pass through whatever they reviewed. */
export function producedPorts(
  stage: Stage,
  stages: Stage[],
  servers: McpServer[],
  visiting: ReadonlySet<string> = new Set(),
): PortType[] {
  if (visiting.has(stage.id)) return []
  switch (stage.kind) {
    case 'model': {
      const capability = findCapability(stage.operation)
      return capability ? [capability.produces] : []
    }
    case 'mcp': {
      const found = findTool(servers, stage.operation)
      return found ? [found.tool.produces] : []
    }
    case 'output':
      return ['document']
    case 'manual':
      if (stage.operation === 'assemble-timeline') return ['timeline']
    // falls through: other manual work hands on what it received
    case 'approval': {
      const next = new Set(visiting).add(stage.id)
      const upstream = stage.inputs.flatMap((input) => {
        const from = stages.find((s) => s.id === input.from)
        return from ? producedPorts(from, stages, servers, next) : []
      })
      return [...new Set(upstream)]
    }
  }
}

/** The typed port that would carry data between two stages, or null when nothing fits. */
export function connectingPort(
  from: Stage,
  to: Stage,
  stages: Stage[],
  servers: McpServer[],
): PortType | null {
  const accepted = acceptedPorts(to, servers)
  return producedPorts(from, stages, servers).find((port) => accepted.includes(port)) ?? null
}

/** Kahn's algorithm. `remaining` holds every stage caught in or behind a cycle. */
export function topologicalOrder(stages: Stage[]): { order: string[]; remaining: string[] } {
  const ids = new Set(stages.map((s) => s.id))
  const done = new Set<string>()
  const order: string[] = []
  let progressed = true
  while (progressed) {
    progressed = false
    for (const stage of stages) {
      if (done.has(stage.id)) continue
      if (stage.inputs.every((i) => done.has(i.from) || !ids.has(i.from))) {
        done.add(stage.id)
        order.push(stage.id)
        progressed = true
      }
    }
  }
  return { order, remaining: stages.filter((s) => !done.has(s.id)).map((s) => s.id) }
}

export function descendants(stages: Stage[], roots: string[]): Set<string> {
  const found = new Set<string>()
  const queue = [...roots]
  for (let id = queue.shift(); id !== undefined; id = queue.shift()) {
    for (const stage of stages) {
      if (!found.has(stage.id) && stage.inputs.some((i) => i.from === id)) {
        found.add(stage.id)
        queue.push(stage.id)
      }
    }
  }
  return found
}

/** Longest path depth, used to lay independent stages out side by side. */
export function stageColumns(stages: Stage[]): Map<string, number> {
  const depth = new Map<string, number>()
  for (const id of topologicalOrder(stages).order) {
    const stage = stages.find((s) => s.id === id)
    const parents = stage?.inputs.map((i) => depth.get(i.from) ?? -1) ?? []
    depth.set(id, Math.max(-1, ...parents) + 1)
  }
  for (const stage of stages) if (!depth.has(stage.id)) depth.set(stage.id, 0)
  return depth
}

/** Structure only. Shared by the editor, imports and the pre-run check. */
export function validateStructure(stages: Stage[], servers: McpServer[]): WorkflowIssue[] {
  const issues: WorkflowIssue[] = []
  const add = (code: WorkflowIssue['code'], stageId: string | null, message: string) =>
    issues.push({ code, severity: 'error', stageId, message })
  const seen = new Set<string>()
  for (const stage of stages) {
    if (seen.has(stage.id)) add('duplicate-id', stage.id, `Two stages share the ID “${stage.id}”.`)
    seen.add(stage.id)
  }
  const cyclic = topologicalOrder(stages).remaining
  if (cyclic.length > 0) {
    const names = stages.filter((s) => cyclic.includes(s.id)).map((s) => s.label)
    add('cycle', cyclic[0] ?? null, `These stages wait for each other: ${names.join(', ')}.`)
  }
  for (const stage of stages) {
    if (stage.kind === 'model' && !findCapability(stage.operation)) {
      add('operation-unknown', stage.id, `“${stage.label}” uses an unknown capability.`)
    }
    if (stage.kind === 'mcp' && !findTool(servers, stage.operation)) {
      add(
        'operation-unknown',
        stage.id,
        `“${stage.label}” uses a tool that is not in the MCP catalog.`,
      )
    }
    for (const input of stage.inputs) {
      const from = stages.find((s) => s.id === input.from)
      if (!from) {
        add('dangling', stage.id, `“${stage.label}” depends on a stage that no longer exists.`)
        continue
      }
      if (cyclic.length > 0) continue
      const produced = producedPorts(from, stages, servers)
      if (!produced.includes(input.port) || !acceptedPorts(stage, servers).includes(input.port)) {
        add(
          'incompatible',
          stage.id,
          `“${from.label}” produces ${produced.join(' or ') || 'nothing'}, which “${stage.label}” cannot use.`,
        )
      }
    }
  }
  return issues
}

export function validateWorkflow(
  state: WorkspaceState,
  factory: FactoryInstance,
  stages: Stage[],
): WorkflowIssue[] {
  if (stages.length === 0) {
    return [
      {
        code: 'empty',
        severity: 'error',
        stageId: null,
        message: 'Add at least one stage before running.',
      },
    ]
  }
  const issues = validateStructure(stages, state.servers)
  const add = (
    code: WorkflowIssue['code'],
    severity: WorkflowIssue['severity'],
    stageId: string | null,
    message: string,
  ) => issues.push({ code, severity, stageId, message })
  for (const stage of stages) {
    if (stage.inputs.length === 0) {
      const accepted = acceptedPorts(stage, state.servers)
      if (!accepted.includes('text')) {
        add(
          'missing-input',
          'error',
          stage.id,
          `“${stage.label}” needs ${accepted.join(' or ')} from an earlier stage.`,
        )
      } else if (!factory.brief.trim()) {
        add(
          'missing-input',
          'error',
          stage.id,
          `“${stage.label}” needs a project brief. Add one in Settings.`,
        )
      }
      if (stage.kind === 'approval' || stage.kind === 'output') {
        add(
          'missing-input',
          'error',
          stage.id,
          `“${stage.label}” has nothing to work on. Connect an earlier stage.`,
        )
      }
    }
    if (stage.kind === 'model') {
      const model = state.models.find((m) => m.id === stage.modelId)
      if (!stage.modelId)
        add('model-missing', 'error', stage.id, `Choose a model for “${stage.label}”.`)
      else if (!model) {
        add(
          'model-missing',
          'error',
          stage.id,
          `The model for “${stage.label}” is unavailable here. Choose another one.`,
        )
      } else {
        const reasons = modelMismatch(
          model,
          stage.operation,
          stage.inputs.map((i) => i.port),
        )
        if (reasons.length > 0)
          add('model-unavailable', 'error', stage.id, `“${stage.label}”: ${reasons.join(' ')}`)
      }
    }
    if (stage.kind === 'mcp') {
      const found = findTool(state.servers, stage.operation)
      if (!found) continue
      if (!hasGrant(state, factory.id, stage.id, stage.operation)) {
        add(
          'grant-missing',
          'warning',
          stage.id,
          `“${stage.label}” has no permission for ${stage.operation}. The call will be denied.`,
        )
      }
      if (found.server.status !== 'connected') {
        add(
          'server-offline',
          'warning',
          stage.id,
          `${found.server.name} is ${found.server.status}. “${stage.label}” will fail.`,
        )
      }
    }
  }
  if (!factory.bindingsReviewed) {
    add(
      'bindings-unreviewed',
      'error',
      null,
      'Review the model and tool bindings in Settings before the first run.',
    )
  }
  return issues
}

export const hasGrant = (
  state: WorkspaceState,
  factoryId: string,
  stageId: string,
  toolId: string,
) =>
  state.grants.some(
    (g) => g.factoryId === factoryId && g.stageId === stageId && g.toolId === toolId,
  )

/** Re-reads port types after an edit. A connection that no longer fits keeps its old port, so validation can explain it. */
export function refreshPorts(stages: Stage[], servers: McpServer[]): Stage[] {
  return stages.map((stage) => ({
    ...stage,
    inputs: stage.inputs.map((input) => {
      const from = stages.find((s) => s.id === input.from)
      const port = from && connectingPort(from, stage, stages, servers)
      return port ? { ...input, port } : input
    }),
  }))
}
