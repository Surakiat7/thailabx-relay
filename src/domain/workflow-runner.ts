import { z } from 'zod'
import type { RunnerServices, StageRequest } from './adapters'
import { addItem } from './items'
import {
  nextId,
  type AgentRun,
  type Approval,
  type FactoryInstance,
  type Run,
  type RunScenario,
  type RunState,
  type StageRun,
  type TraceStatus,
  type UsageUnits,
  type WorkspaceState,
} from './models'
import { cancelApprovalPreviews, publishEvent, resolveNotifications } from './notification-policy'
import { fail, ok, type Result } from './result'
import { descendants, findTool, hasGrant, validateWorkflow } from './workflow'

const toolResultSchema = z.strictObject({
  summary: z.string().min(1).max(4000),
  body: z.string().max(20_000),
})

export const traceStatus: Record<RunState, TraceStatus> = {
  queued: 'waiting',
  running: 'running',
  'awaiting-approval': 'waiting',
  succeeded: 'completed',
  failed: 'failed',
  cancelled: 'cancelled',
}

export const isTerminal = (state: RunState) => state === 'succeeded' || state === 'cancelled'
export const isDone = (stage: StageRun) => stage.state === 'succeeded'

export function startRun(
  state: WorkspaceState,
  factoryId: string,
  scenario: RunScenario,
  at: number,
): Result<string> {
  const factory = state.factories.find((f) => f.id === factoryId)
  if (!factory || factory.archived) return fail('This factory is not available.')
  if (factory.workflowDraft) return fail('Save or discard the workflow draft first.')
  const blocking = validateWorkflow(state, factory, factory.workflow.stages).find(
    (issue) => issue.severity === 'error',
  )
  if (blocking) return fail(blocking.message)
  const active = state.runs.find(
    (r) => r.factoryId === factoryId && r.autoplay && r.state === 'running',
  )
  if (active) return ok(active.id)

  const runId = nextId(state, 'run')
  const title = factory.brief.trim().split('\n')[0]?.slice(0, 100) || factory.title
  state.runs.unshift({
    id: runId,
    factoryId,
    title,
    state: 'running',
    scenario,
    attempt: 1,
    workflowRevision: factory.workflow.revision,
    brief: factory.brief,
    stages: factory.workflow.stages.map((stage) => ({
      stage: structuredClone(stage),
      modelName: state.models.find((m) => m.id === stage.modelId)?.name ?? null,
      state: 'pending',
      attempt: 0,
      startedAt: null,
      endedAt: null,
      output: null,
      outputRevision: 0,
      error: null,
      spanId: null,
    })),
    autoplay: true,
    notice: null,
    startedAt: at,
    endedAt: null,
    traceId: null,
    outputId: null,
  })
  const run = state.runs[0]
  if (run) openTrace(state, run, factory)
  return ok(runId)
}

/** Seeded history has no trace until someone continues it. */
function openTrace(state: WorkspaceState, run: Run, factory: FactoryInstance): void {
  if (run.traceId) return
  const traceId = nextId(state, 'trace')
  run.traceId = traceId
  state.traces.unshift({
    id: traceId,
    task: run.title,
    agent: factory.title,
    status: traceStatus[run.state],
    startedAt: run.startedAt,
    endedAt: null,
    reportedTokens: null,
    factoryId: factory.id,
    runId: run.id,
    spans: [
      {
        id: nextId(state, 'span'),
        traceId,
        parentId: null,
        name: 'Factory run',
        startedAt: run.startedAt,
        endedAt: null,
        status: 'running',
        detail: `Workflow revision ${run.workflowRevision}, simulated.`,
        server: null,
        tool: null,
        usage: {},
      },
    ],
  })
}

/** Names the exact upstream results a decision applies to. */
export function inputRevision(run: Run, stageRun: StageRun): string {
  return stageRun.stage.inputs
    .map((i) => `${i.from}@${run.stages.find((s) => s.stage.id === i.from)?.outputRevision ?? 0}`)
    .sort()
    .join('|')
}

const traceOf = (state: WorkspaceState, run: Run): AgentRun | undefined =>
  state.traces.find((t) => t.id === run.traceId)

function openSpan(state: WorkspaceState, run: Run, stageRun: StageRun, at: number): void {
  const trace = traceOf(state, run)
  const root = trace?.spans[0]
  if (!trace || !root) return
  const tool =
    stageRun.stage.kind === 'mcp' ? findTool(state.servers, stageRun.stage.operation) : null
  const id = nextId(state, 'span')
  stageRun.spanId = id
  trace.spans.push({
    id,
    traceId: trace.id,
    parentId: root.id,
    name: stageRun.stage.label,
    startedAt: at,
    endedAt: null,
    status: 'running',
    detail: `Attempt ${stageRun.attempt}`,
    server: tool?.server.name ?? null,
    tool: tool?.tool.id ?? null,
    usage: {},
  })
}

function closeSpan(
  state: WorkspaceState,
  run: Run,
  stageRun: StageRun,
  status: TraceStatus,
  detail: string,
  at: number,
  usage: UsageUnits = {},
): void {
  const span = traceOf(state, run)?.spans.find((s) => s.id === stageRun.spanId)
  if (span && span.endedAt === null) Object.assign(span, { status, detail, endedAt: at, usage })
}

function failStage(
  state: WorkspaceState,
  run: Run,
  stageRun: StageRun,
  message: string,
  at: number,
): void {
  Object.assign(stageRun, { state: 'failed', endedAt: at, error: message })
  closeSpan(state, run, stageRun, 'failed', message, at)
}

function completeStage(
  state: WorkspaceState,
  run: Run,
  stageRun: StageRun,
  output: string,
  detail: string,
  at: number,
  usage?: UsageUnits,
): void {
  Object.assign(stageRun, { state: 'succeeded', endedAt: at, output, error: null })
  stageRun.outputRevision += 1
  closeSpan(state, run, stageRun, 'completed', detail, at, usage)
}

/** Grants are read again right before every simulated call, including after an approval. */
function toolProblem(
  state: WorkspaceState,
  run: Run,
  stageRun: StageRun,
): { code: string; message: string } | null {
  const { stage } = stageRun
  const found = findTool(state.servers, stage.operation)
  if (!found)
    return {
      code: 'permission-denied',
      message: 'This tool is not in the catalog. The call was not made.',
    }
  if (!hasGrant(state, run.factoryId, stage.id, stage.operation)) {
    return {
      code: 'permission-denied',
      message: `Permission denied: ${stage.operation} is not granted to this step. The call was not made.`,
    }
  }
  if (found.server.status !== 'connected') {
    return {
      code: 'server-offline',
      message: `${found.server.name} is ${found.server.status}. The call was not made.`,
    }
  }
  return null
}

function requestApproval(
  state: WorkspaceState,
  run: Run,
  stageRun: StageRun,
  factory: FactoryInstance,
  at: number,
): void {
  const { stage } = stageRun
  const upstream = stage.inputs.flatMap((i) => {
    const source = run.stages.find((s) => s.stage.id === i.from)
    return source ? [`${source.stage.label} (revision ${source.outputRevision})`] : []
  })
  const tool = stage.kind === 'mcp' ? findTool(state.servers, stage.operation)?.tool : undefined
  const approval: Approval = {
    id: nextId(state, 'approval'),
    runId: run.id,
    stageId: stage.id,
    factoryId: run.factoryId,
    kind: tool ? 'tool' : 'editorial',
    operation: stage.operation,
    target: run.title,
    inputSummary: upstream.join(', ') || 'Project brief',
    effect: tool?.effect ?? 'Lets the next steps of this demo run continue.',
    inputRevision: inputRevision(run, stageRun),
    state: 'pending',
    requestedAt: at,
    decidedAt: null,
  }
  state.approvals.unshift(approval)
  stageRun.state = 'awaiting-approval'
  publishEvent(
    state,
    {
      occurrenceKey: `approval:${approval.id}`,
      type: 'approval.requested',
      factoryId: factory.id,
      reasonCode: 'approval',
      reason: `“${stage.label}” is waiting for your review.`,
      target: { kind: 'approval', factoryId: factory.id, runId: run.id, approvalId: approval.id },
    },
    at,
  )
}

function beginStage(
  state: WorkspaceState,
  run: Run,
  stageRun: StageRun,
  factory: FactoryInstance,
  at: number,
): void {
  Object.assign(stageRun, { startedAt: at, endedAt: null, error: null })
  stageRun.attempt += 1
  openSpan(state, run, stageRun, at)
  if (stageRun.stage.kind === 'approval') return requestApproval(state, run, stageRun, factory, at)
  if (stageRun.stage.kind === 'mcp') {
    const problem = toolProblem(state, run, stageRun)
    if (problem) return failStage(state, run, stageRun, problem.message, at)
    if (findTool(state.servers, stageRun.stage.operation)?.tool.requiresReview) {
      return requestApproval(state, run, stageRun, factory, at)
    }
  }
  stageRun.state = 'running'
}

function finishStage(
  state: WorkspaceState,
  run: Run,
  stageRun: StageRun,
  factory: FactoryInstance,
  services: RunnerServices,
  at: number,
): void {
  const { stage } = stageRun
  const request: StageRequest = {
    stage,
    factory,
    brief: run.brief,
    attempt: stageRun.attempt,
    inputs: stage.inputs.flatMap((i) => {
      const source = run.stages.find((s) => s.stage.id === i.from)
      return source ? [{ label: source.stage.label, output: source.output ?? '' }] : []
    }),
  }
  switch (stage.kind) {
    case 'model': {
      const { output, usage } = services.models.run(request)
      return completeStage(
        state,
        run,
        stageRun,
        output,
        `${stageRun.modelName ?? 'Model'} returned a sample result.`,
        at,
        usage,
      )
    }
    case 'mcp': {
      const problem = toolProblem(state, run, stageRun)
      const found = findTool(state.servers, stage.operation)
      if (problem || !found) {
        return failStage(state, run, stageRun, problem?.message ?? 'Tool unavailable.', at)
      }
      const response = services.mcp.call(found.server, found.tool, {
        ...request,
        scenario: run.scenario,
      })
      if (!response.ok) return failStage(state, run, stageRun, response.message, at)
      const parsed = toolResultSchema.safeParse(response.result)
      if (!parsed.success) {
        return failStage(
          state,
          run,
          stageRun,
          `Malformed result from ${stage.operation}. Nothing was saved.`,
          at,
        )
      }
      return completeStage(
        state,
        run,
        stageRun,
        `${parsed.data.summary}\n\n${parsed.data.body}`.trim(),
        'The simulated tool call returned a valid result.',
        at,
      )
    }
    case 'manual':
      return completeStage(
        state,
        run,
        stageRun,
        'Manual step marked complete by the demo.',
        'Manual step, completed by the demo.',
        at,
      )
    case 'output':
      return completeStage(
        state,
        run,
        stageRun,
        'Saved as a local draft in Relay.',
        'Saved a local draft. Nothing was published.',
        at,
      )
    case 'approval':
      return
  }
}

/** Moves a run forward by one step. Safe to call repeatedly or after cancellation. */
export function advanceRun(
  state: WorkspaceState,
  runId: string,
  services: RunnerServices,
  at: number,
): void {
  const run = state.runs.find((r) => r.id === runId)
  const factory = state.factories.find((f) => f.id === run?.factoryId)
  if (!run || !factory || run.state !== 'running') return
  openTrace(state, run, factory)
  for (const stageRun of run.stages) {
    if (stageRun.state === 'running') finishStage(state, run, stageRun, factory, services, at)
  }
  if (!run.stages.some((s) => s.state === 'failed')) {
    const done = new Set(run.stages.filter(isDone).map((s) => s.stage.id))
    for (const stageRun of run.stages) {
      if (stageRun.state === 'pending' && stageRun.stage.inputs.every((i) => done.has(i.from))) {
        beginStage(state, run, stageRun, factory, at)
      }
    }
  }
  settle(state, run, factory, services, at)
}

function settle(
  state: WorkspaceState,
  run: Run,
  factory: FactoryInstance,
  services: RunnerServices,
  at: number,
): void {
  const has = (value: StageRun['state']) => run.stages.some((s) => s.state === value)
  if (has('running')) return syncTrace(state, run, 'running', at)
  const failed = run.stages.find((s) => s.state === 'failed')
  if (failed) {
    withdrawApprovals(state, run, (stageId) => stageId !== failed.stage.id, at)
    for (const s of run.stages) if (s.state === 'awaiting-approval') s.state = 'pending'
    syncTrace(state, run, 'failed', at)
    publishEvent(
      state,
      {
        occurrenceKey: `run-failed:${run.id}:${run.attempt}`,
        type: 'run.failed',
        factoryId: factory.id,
        reasonCode: reasonCode(failed),
        reason: `The run stopped at “${failed.stage.label}”.`,
        target: { kind: 'trace', traceId: run.traceId ?? '', spanId: failed.spanId },
      },
      at,
    )
    return
  }
  if (has('awaiting-approval')) return syncTrace(state, run, 'awaiting-approval', at)
  if (run.stages.every(isDone)) finishRun(state, run, factory, services, at)
}

function reasonCode(stageRun: StageRun): string {
  if (stageRun.stage.kind === 'approval') return 'changes-requested'
  const error = stageRun.error ?? ''
  if (error.startsWith('Permission denied')) return 'permission-denied'
  if (error.startsWith('Malformed')) return 'malformed-result'
  if (error.includes('The call was not made')) return 'server-offline'
  return 'tests-failed'
}

function finishRun(
  state: WorkspaceState,
  run: Run,
  factory: FactoryInstance,
  services: RunnerServices,
  at: number,
): void {
  syncTrace(state, run, 'succeeded', at)
  if (run.outputId) return
  const composed = services.composer.compose(run, factory)
  const outputId = nextId(state, 'output')
  const artifact = addItem(
    state,
    {
      kind: 'artifact',
      title: composed.title,
      content: { type: 'text', text: composed.body },
      origin: {
        providerId: 'relay',
        providerName: 'Relay',
        profileId: null,
        profileLabel: factory.title,
      },
      factoryId: factory.id,
      runId: run.id,
    },
    at,
  )
  state.outputs.unshift({
    ...composed,
    id: outputId,
    factoryId: factory.id,
    runId: run.id,
    revision: 1,
    artifactId: artifact.ok ? artifact.value : null,
    createdAt: at,
  })
  run.outputId = outputId
  publishEvent(
    state,
    {
      occurrenceKey: `run-succeeded:${run.id}`,
      type: 'run.succeeded',
      factoryId: factory.id,
      reasonCode: 'output-ready',
      reason: `“${composed.title}” is ready to review.`,
      target: { kind: 'output', factoryId: factory.id, outputId },
    },
    at,
  )
}

function syncTrace(state: WorkspaceState, run: Run, next: RunState, at: number): void {
  run.state = next
  const ended = next === 'succeeded' || next === 'failed' || next === 'cancelled'
  run.endedAt = ended ? at : null
  const trace = traceOf(state, run)
  if (!trace) return
  trace.status = traceStatus[next]
  trace.endedAt = run.endedAt
  const root = trace.spans[0]
  if (root) Object.assign(root, { status: trace.status, endedAt: run.endedAt })
}

function withdrawApprovals(
  state: WorkspaceState,
  run: Run,
  matches: (stageId: string) => boolean,
  at: number,
): void {
  const stale = state.approvals.filter(
    (a) =>
      a.runId === run.id && matches(a.stageId) && (a.state === 'pending' || a.state === 'approved'),
  )
  for (const approval of stale) {
    if (approval.state === 'pending') approval.decidedAt = at
    approval.state = 'stale'
  }
  const ids = stale.map((a) => a.id)
  cancelApprovalPreviews(state, ids)
  resolveNotifications(state, (t) => t.kind === 'approval' && ids.includes(t.approvalId), at)
}

export function decideApproval(
  state: WorkspaceState,
  approvalId: string,
  decision: 'approved' | 'rejected',
  at: number,
): Result<string> {
  const approval = state.approvals.find((a) => a.id === approvalId)
  const run = state.runs.find((r) => r.id === approval?.runId)
  const stageRun = run?.stages.find((s) => s.stage.id === approval?.stageId)
  if (!approval || !run || !stageRun) return fail('This approval is no longer available.')
  if (approval.state === 'stale' || approval.inputRevision !== inputRevision(run, stageRun)) {
    return fail('The work changed after this request. Review the new version instead.')
  }
  if (approval.state !== 'pending' || stageRun.state !== 'awaiting-approval') {
    return fail('This request already has a decision.')
  }
  approval.state = decision
  approval.decidedAt = at
  resolveNotifications(state, (t) => t.kind === 'approval' && t.approvalId === approvalId, at)
  if (decision === 'rejected') {
    failStage(state, run, stageRun, 'Changes requested in review.', at)
  } else if (stageRun.stage.kind === 'approval') {
    completeStage(
      state,
      run,
      stageRun,
      `Approved: ${approval.inputSummary}`,
      'Approved by a person.',
      at,
    )
  } else {
    stageRun.state = 'running'
  }
  run.autoplay = true
  syncTrace(state, run, 'running', at)
  return ok(run.id)
}

/** Clears chosen stages and everything after them while keeping other results. */
function resetStages(
  state: WorkspaceState,
  run: Run,
  roots: string[],
  next: 'pending' | 'stale',
  at: number,
): StageRun[] {
  const affected = descendants(
    run.stages.map((s) => s.stage),
    roots,
  )
  for (const id of roots) affected.add(id)
  const reset = run.stages.filter((s) => affected.has(s.stage.id) && s.state !== 'pending')
  for (const stageRun of reset) {
    closeSpan(state, run, stageRun, 'cancelled', 'Superseded by a newer revision.', at)
    Object.assign(stageRun, {
      state: next,
      output: null,
      error: null,
      startedAt: null,
      endedAt: null,
    })
  }
  withdrawApprovals(state, run, (stageId) => affected.has(stageId), at)
  return reset
}

/** Retries only what failed and what depends on it. */
export function retryRun(state: WorkspaceState, runId: string, at: number): Result<string> {
  const run = state.runs.find((r) => r.id === runId)
  if (!run) return fail('This run no longer exists.')
  if (run.state === 'running') return ok(runId)
  if (run.state !== 'failed') return fail('Only a failed run can be retried.')
  const failed = run.stages.filter((s) => s.state === 'failed')
  const roots = failed.flatMap((s) =>
    s.stage.kind === 'approval' ? s.stage.inputs.map((i) => i.from) : [s.stage.id],
  )
  resetStages(state, run, roots, 'pending', at)
  run.attempt += 1
  run.notice = null
  run.autoplay = true
  syncTrace(state, run, 'running', at)
  return ok(runId)
}

/** Continues seeded history or reruns the steps an edit made stale. */
export function continueRun(state: WorkspaceState, runId: string, at: number): Result<string> {
  const run = state.runs.find((r) => r.id === runId)
  if (!run) return fail('This run no longer exists.')
  if (run.state !== 'queued' && !(run.state === 'running' && !run.autoplay)) {
    return run.state === 'running' ? ok(runId) : fail('This run has nothing to continue.')
  }
  for (const s of run.stages) if (s.state === 'stale') s.state = 'pending'
  run.autoplay = true
  run.notice = null
  syncTrace(state, run, 'running', at)
  return ok(runId)
}

export function cancelRun(state: WorkspaceState, runId: string, at: number): Result<string> {
  const run = state.runs.find((r) => r.id === runId)
  if (!run) return fail('This run no longer exists.')
  if (isTerminal(run.state)) return ok(runId)
  for (const stageRun of run.stages) {
    if (stageRun.state === 'succeeded' || stageRun.state === 'failed') continue
    closeSpan(state, run, stageRun, 'cancelled', 'Cancelled by a person.', at)
    stageRun.state = 'cancelled'
  }
  withdrawApprovals(state, run, () => true, at)
  run.autoplay = false
  syncTrace(state, run, 'cancelled', at)
  return ok(runId)
}

/**
 * Marks work that used edited content as stale in the factory's latest open run.
 * Finished runs are history and stay exactly as they were.
 */
export function invalidateOperations(
  state: WorkspaceState,
  factoryId: string,
  operations: string[],
  reason: string,
  at: number,
): void {
  const run = state.runs.find((r) => r.factoryId === factoryId && !isTerminal(r.state))
  if (!run) return
  const roots = run.stages
    .filter((s) => operations.includes(s.stage.operation) && s.state !== 'pending')
    .map((s) => s.stage.id)
  if (roots.length === 0) return
  const reset = resetStages(state, run, roots, 'stale', at)
  if (reset.length === 0) return
  run.autoplay = false
  run.notice = `${reason} Rerun needed: ${reset.map((s) => s.stage.label).join(', ')}.`
  syncTrace(state, run, 'queued', at)
}
