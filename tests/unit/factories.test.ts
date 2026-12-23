import { describe, expect, it } from 'vitest'
import { demoRepository } from '@/data/demo/demo-repository'
import { modelMismatch } from '@/domain/capabilities'
import { exportFactory, moveItem, packRows } from '@/domain/factory'
import { composeHandoff, snapshotOutput } from '@/domain/handoff'
import type { Stage } from '@/domain/models'
import { connectingPort, topologicalOrder, validateWorkflow } from '@/domain/workflow'
import { createHarness, type Harness } from './harness'

const factoryOf = (h: Harness, id: string) =>
  h.state.factories.find((f) => f.id === id) ?? expect.fail(id)
const stageOf = (h: Harness, runId: string, id: string) =>
  h.find(runId).stages.find((s) => s.stage.id === id) ?? expect.fail(id)
const start = (
  h: Harness,
  factoryId: string,
  scenario: 'success' | 'failing-tests' = 'success',
) => {
  const id = h.run({ type: 'run.start', factoryId, scenario })
  h.settle(id)
  return id
}
const approve = (h: Harness, runId: string) => {
  h.run({ type: 'approval.decide', id: h.pending(runId).id, decision: 'approved' })
  h.settle(runId)
}

describe('seeded factories', () => {
  it('normalizes every blueprint into a runnable typed workflow', () => {
    const h = createHarness()
    for (const [id, count] of [
      ['coding', 7],
      ['video', 8],
      ['research', 5],
    ] as const) {
      const factory = factoryOf(h, id)
      expect(factory.workflow.stages).toHaveLength(count)
      expect(validateWorkflow(h.state, factory, factory.workflow.stages)).toEqual([])
      expect(
        packRows(factory.layout.widgets).every(
          (row) => row.reduce((n, w) => n + w.desktopSpan, 0) === 12,
        ),
      ).toBe(true)
    }
    expect(h.state.grants.map((g) => g.toolId).sort()).toEqual([
      'Knowledge.list_sources',
      'Publishing.create_draft',
      'Repository.check_patch',
      'Repository.read_issue',
    ])
  })
})

describe('coding runs', () => {
  it('fails, retries only affected steps and finishes exactly once', () => {
    const h = createHarness()
    const id = start(h, 'coding', 'failing-tests')
    expect(h.find(id).state).toBe('failed')
    expect(stageOf(h, id, 'patch').outputRevision).toBe(1)
    expect(stageOf(h, id, 'tests').error).toContain('1 of 4 checks failed')
    h.run({ type: 'run.retry', id })
    h.run({ type: 'run.retry', id })
    h.settle(id)
    expect(h.find(id)).toMatchObject({ state: 'awaiting-approval', attempt: 2 })
    expect(stageOf(h, id, 'patch')).toMatchObject({ attempt: 1, outputRevision: 1 })
    expect(stageOf(h, id, 'review').attempt).toBe(1)
    const approval = h.pending(id).id
    approve(h, id)
    expect(h.attempt({ type: 'approval.decide', id: approval, decision: 'approved' }).ok).toBe(
      false,
    )
    h.wait(5000)
    h.run({ type: 'clock.tick' })
    expect(h.find(id).state).toBe('succeeded')
    expect(h.state.outputs.filter((o) => o.runId === id)).toHaveLength(1)
    expect(h.state.items.filter((i) => i.runId === id)).toHaveLength(1)
    expect(h.state.traces.filter((t) => t.runId === id)).toHaveLength(1)
  })

  it('stops cleanly when cancelled', () => {
    const h = createHarness()
    const id = h.run({ type: 'run.start', factoryId: 'coding', scenario: 'success' })
    h.run({ type: 'clock.tick' })
    h.run({ type: 'run.cancel', id })
    const cancelled = structuredClone(h.find(id))
    h.wait(5000)
    h.run({ type: 'clock.tick' })
    expect(h.find(id)).toEqual(cancelled)
  })

  it('transfers only the approved summary and keeps the snapshot', () => {
    const h = createHarness()
    const id = start(h, 'coding')
    approve(h, id)
    const output = h.state.outputs.find((o) => o.runId === id) ?? expect.fail('no output')
    const reviewedText = composeHandoff({
      goal: '',
      from: 'Coding Factory',
      to: 'Video Content Factory',
      sources: [snapshotOutput(output, 'Coding Factory', 'summary')],
    })
    h.run({
      type: 'handoff.transfer',
      request: {
        submissionId: 't1',
        outputId: output.id,
        parts: ['summary'],
        destinationFactoryId: 'video',
        destinationProfileId: null,
        destinationProfile: null,
        goal: '',
        reviewedText,
      },
    })
    const video = factoryOf(h, 'video')
    expect(video.brief).toBe(output.summary)
    expect(video.brief).not.toContain('session.redirected')
    expect(video.briefSource?.outputId).toBe(output.id)
    expect(h.state.outputs.find((o) => o.id === output.id)).toEqual(output)
    expect(h.state.grants.filter((g) => g.factoryId === 'video')).toHaveLength(1)
  })
})

describe('video runs', () => {
  it('makes approvals stale after edits and reruns one scene alone', () => {
    const h = createHarness()
    const id = start(h, 'video')
    expect(h.pending(id).operation).toBe('review-script')
    approve(h, id)
    const final = h.pending(id)
    expect(final.operation).toBe('review-video')
    h.run({ type: 'content.caption', id: 'video', sceneId: 'scene-3', caption: 'ใหม่' })
    expect(h.find(id)).toMatchObject({ state: 'queued' })
    expect(h.find(id).notice).toContain('Final review')
    expect(h.attempt({ type: 'approval.decide', id: final.id, decision: 'approved' }).ok).toBe(
      false,
    )
    h.run({ type: 'run.continue', id })
    h.settle(id)
    const clips = stageOf(h, id, 'clips').outputRevision
    h.run({ type: 'content.rerunScene', id: 'video', sceneId: 'scene-2' })
    expect(factoryOf(h, 'video').content.scenes.map((s) => s.clipRevision)).toEqual([1, 2, 1])
    expect(stageOf(h, id, 'clips').outputRevision).toBe(clips)
    h.run({ type: 'run.continue', id })
    h.settle(id)
    approve(h, id)
    expect(h.pending(id)).toMatchObject({ kind: 'tool', operation: 'Publishing.create_draft' })
    approve(h, id)
    expect(h.find(id).state).toBe('succeeded')
    expect(h.state.outputs[0]?.body).toContain('ใหม่')
  })

  it('invalidates scene work when an approved script changes', () => {
    const h = createHarness()
    const id = start(h, 'video')
    approve(h, id)
    h.run({ type: 'content.script', id: 'video', script: 'Another script' })
    const stale = h
      .find(id)
      .stages.filter((s) => s.state === 'stale')
      .map((s) => s.stage.id)
    expect(stale).toEqual([
      'approve-script',
      'storyboard',
      'voice',
      'clips',
      'assemble',
      'approve-video',
    ])
  })

  it('continues the seeded review and still produces one trace', () => {
    const h = createHarness()
    approve(h, 'run-2')
    approve(h, 'run-2')
    expect(h.find('run-2').state).toBe('succeeded')
    expect(h.state.traces.filter((t) => t.runId === 'run-2')).toHaveLength(1)
  })
})

describe('MCP permissions', () => {
  it('denies an ungranted tool without calling it', () => {
    const h = createHarness()
    h.run({
      type: 'grant.set',
      factoryId: 'coding',
      stageId: 'issue',
      toolId: 'Repository.read_issue',
      granted: false,
    })
    const id = start(h, 'coding')
    expect(stageOf(h, id, 'issue')).toMatchObject({ state: 'failed', output: null })
    const span = h.state.traces.find((t) => t.runId === id)?.spans.at(-1)
    expect(span).toMatchObject({
      server: 'Repository',
      tool: 'Repository.read_issue',
      status: 'failed',
    })
    expect(span?.detail).toContain('Permission denied')
    expect(JSON.stringify(h.state.traces.find((t) => t.runId === id)?.spans)).not.toContain(
      'duplicate sign-in',
    )
  })

  it('checks a grant again after approval', () => {
    const h = createHarness()
    const id = start(h, 'video')
    approve(h, id)
    approve(h, id)
    h.run({
      type: 'grant.set',
      factoryId: 'video',
      stageId: 'draft',
      toolId: 'Publishing.create_draft',
      granted: false,
    })
    approve(h, id)
    expect(h.find(id).state).toBe('failed')
    expect(stageOf(h, id, 'draft').error).toContain('Permission denied')
  })

  it('reports offline servers and malformed results', () => {
    const h = createHarness()
    h.run({ type: 'server.setStatus', id: 'repository', status: 'offline' })
    expect(stageOf(h, start(h, 'coding'), 'issue').error).toContain('offline')
    h.run({ type: 'server.setStatus', id: 'repository', status: 'connected' })
    h.run({ type: 'server.setSimulation', id: 'repository', simulation: 'malformed' })
    expect(stageOf(h, start(h, 'coding'), 'issue').error).toContain('Malformed')
  })
})

describe('models', () => {
  it('fits a custom speech model to narration but not to clips', () => {
    const h = createHarness()
    const id = h.run({
      type: 'model.add',
      input: {
        name: 'Siam Voice',
        provider: 'Custom Lab',
        referenceId: '',
        category: 'Voice',
        capabilities: ['speech.synthesize'],
        inputKinds: ['text'],
        outputKinds: ['audio'],
        connection: 'manual',
        hosting: 'local',
      },
    })
    const model = h.state.models.find((m) => m.id === id) ?? expect.fail('model')
    expect(modelMismatch(model, 'speech.synthesize', ['text'])).toEqual([])
    expect(modelMismatch(model, 'video.generate').join(' ')).toContain('cannot produce video')
    const video = factoryOf(h, 'video')
    h.run({
      type: 'workflow.draft',
      id: 'video',
      stages: video.workflow.stages.map((s) => (s.id === 'voice' ? { ...s, modelId: id } : s)),
    })
    h.run({ type: 'model.setEnabled', id, enabled: false })
    const draft = factoryOf(h, 'video')
    const issues = validateWorkflow(h.state, draft, draft.workflowDraft ?? [])
    expect(issues).toMatchObject([{ code: 'model-unavailable', stageId: 'voice' }])
  })
})

describe('building factories', () => {
  const stage = (
    id: string,
    kind: Stage['kind'],
    operation: string,
    from: string[],
    modelId: string | null = null,
  ): Stage => ({
    id,
    label: id,
    kind,
    operation,
    inputs: from.map((f) => ({ from: f, port: 'text' })),
    modelId,
    roleId: null,
    instructions: '',
  })

  it('builds, runs, copies and round-trips a new kind of factory', () => {
    const h = createHarness()
    const blank =
      demoRepository.listTemplates().find((t) => t.templateId === 'blank') ?? expect.fail('blank')
    const id = h.run({ type: 'factory.create', template: blank, title: 'Market Research Lab' })
    expect(h.attempt({ type: 'run.start', factoryId: id, scenario: 'success' }).ok).toBe(false)
    const stages = [
      stage('question', 'model', 'research.collect', [], 'perplexity'),
      stage('summary', 'model', 'text.generate', ['question'], 'claude'),
      stage('check', 'approval', 'review', ['summary']),
      stage('report', 'output', 'report-draft', ['check']),
    ]
    for (const s of stages) {
      s.inputs = s.inputs.map(({ from }) => {
        const source = stages.find((x) => x.id === from) ?? expect.fail(from)
        return {
          from,
          port: connectingPort(source, s, stages, h.state.servers) ?? expect.fail('port'),
        }
      })
    }
    h.run({ type: 'workflow.draft', id, stages })
    h.run({ type: 'workflow.save', id })
    const details = {
      title: 'Market Research Lab',
      description: '',
      icon: 'search' as const,
      accent: '#059787',
    }
    h.run({ type: 'factory.update', id, details: { ...details, brief: 'Who buys iced tea?' } })
    h.run({ type: 'content.addSource', id, title: 'Invented survey', summary: '' })
    h.run({ type: 'factory.reviewBindings', id })
    const run = start(h, id)
    approve(h, run)
    expect(h.find(run).state).toBe('succeeded')

    const copy = h.run({ type: 'factory.duplicate', id: 'coding' })
    expect(factoryOf(h, copy)).toMatchObject({ bindingsReviewed: false, brief: '' })
    expect(factoryOf(h, copy).workflow.stages).toEqual(factoryOf(h, 'coding').workflow.stages)
    expect(h.state.grants.some((g) => g.factoryId === copy)).toBe(false)
    expect(h.state.runs.some((r) => r.factoryId === copy)).toBe(false)

    const file = exportFactory(factoryOf(h, id))
    expect(JSON.stringify(file)).not.toContain('iced tea')
    expect(Object.keys(file).sort()).toEqual([
      'accent',
      'description',
      'icon',
      'schema',
      'stages',
      'title',
      'version',
      'widgets',
    ])
    const imported = h.run({ type: 'factory.import', text: JSON.stringify(file) })
    expect(imported).not.toBe(id)
    expect(exportFactory(factoryOf(h, imported))).toEqual(file)
  })

  it('rejects bad files without changing anything', () => {
    const h = createHarness()
    const before = h.state
    const file = exportFactory(factoryOf(h, 'research'))
    const [first, ...rest] = file.stages
    if (!first) return expect.fail('stage')
    const bad = [
      '{',
      JSON.stringify({ ...file, version: 2 }),
      JSON.stringify({ ...file, grants: [] }),
      JSON.stringify({ ...file, widgets: [{ ...file.widgets[0], kind: 'iframe' }] }),
      JSON.stringify({ ...file, widgets: [file.widgets[0], file.widgets[0]] }),
      JSON.stringify({
        ...file,
        stages: [{ ...first, inputs: [{ from: 'report', port: 'document' }] }, ...rest],
      }),
      JSON.stringify({ ...file, stages: rest }),
      ' '.repeat(200_001),
    ]
    for (const text of bad)
      expect(h.attempt({ type: 'factory.import', text }).ok, text.slice(0, 80)).toBe(false)
    expect(h.state).toBe(before)
  })

  it('keeps layout and workflow independent', () => {
    const h = createHarness()
    const before = h.state
    const widgets = moveItem(factoryOf(h, 'coding').layout.widgets, 0, 1).map((w, i) =>
      i === 0 ? { ...w, desktopSpan: 6 } : w,
    )
    h.run({ type: 'layout.apply', id: 'coding', widgets })
    expect(factoryOf(h, 'coding').layout.widgets.map((w) => w.id)).toEqual([
      'code-changes',
      'task-queue',
      'test-results',
      'workflow',
    ])
    expect(factoryOf(h, 'coding').workflow).toEqual(before.factories[0]?.workflow)
    expect(factoryOf(h, 'video')).toEqual(before.factories[1])
    const first = widgets[0] ?? expect.fail('widget')
    expect(
      h.attempt({ type: 'layout.apply', id: 'coding', widgets: [{ ...first, desktopSpan: 13 }] })
        .ok,
    ).toBe(false)
  })

  it('finds every stage caught in a cycle', () => {
    const loop = [
      stage('a', 'manual', 'x', ['b']),
      stage('b', 'manual', 'x', ['a']),
      stage('c', 'manual', 'x', []),
    ]
    expect(topologicalOrder(loop)).toEqual({ order: ['c'], remaining: ['a', 'b'] })
  })
})
