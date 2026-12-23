import { z } from 'zod'
import { fail, ok, type Result } from './result'
import {
  accentSchema,
  factoryIconSchema,
  nextId,
  stageSchema,
  widgetSchema,
  type FactoryContent,
  type FactoryIcon,
  type FactoryInstance,
  type Stage,
  type WidgetInstance,
  type WorkspaceState,
} from './models'
import { validateStructure } from './workflow'

export type FactoryTemplate = Omit<
  FactoryInstance,
  'id' | 'archived' | 'bindingsReviewed' | 'createdAt' | 'briefSource' | 'workflowDraft'
>

export const MAX_FACTORY_FILE_BYTES = 200_000

export const emptyContent = (): FactoryContent => ({
  tasks: [],
  scenes: [],
  durationSec: 0,
  hooks: [],
  script: '',
  scriptRevision: 1,
  thumbnailSceneId: null,
  checklist: [],
  sources: [],
  notes: '',
})

function insertFactory(
  state: WorkspaceState,
  definition: FactoryTemplate,
  title: string,
  at: number,
): Result<string> {
  const clean = title.trim()
  if (!clean) return fail('Enter a factory name.')
  if (clean.length > 60) return fail('Use a name of 60 characters or fewer.')
  const id = nextId(state, 'factory')
  state.factories.push({
    ...structuredClone(definition),
    id,
    title: clean,
    archived: false,
    bindingsReviewed: false,
    briefSource: null,
    workflowDraft: null,
    createdAt: at,
  })
  return ok(id)
}

export const createFactory = insertFactory

/** Copies definitions only. Grants, runs, outputs and content stay with the original. */
export function duplicateFactory(state: WorkspaceState, id: string, at: number): Result<string> {
  const source = state.factories.find((f) => f.id === id)
  if (!source) return fail('This factory no longer exists.')
  return insertFactory(
    state,
    {
      templateId: source.templateId,
      title: source.title,
      description: source.description,
      icon: source.icon,
      accent: source.accent,
      coverBand: source.coverBand,
      brief: '',
      layout: { revision: 1, widgets: source.layout.widgets },
      workflow: { revision: 1, stages: source.workflow.stages },
      content: emptyContent(),
    },
    `${source.title.slice(0, 55)} copy`,
    at,
  )
}

export type FactoryDetails = {
  title: string
  description: string
  icon: FactoryIcon
  accent: string
  brief: string
}

export function updateFactory(
  state: WorkspaceState,
  id: string,
  details: FactoryDetails,
): Result<string> {
  const factory = state.factories.find((f) => f.id === id)
  if (!factory) return fail('This factory no longer exists.')
  const title = details.title.trim()
  if (!title || title.length > 60) return fail('Enter a name of 1 to 60 characters.')
  if (!accentSchema.safeParse(details.accent).success) return fail('Use a six-digit hex colour.')
  if (details.brief.length > 20_000) return fail('This brief is too long for the demo.')
  if (details.brief !== factory.brief) factory.briefSource = null
  Object.assign(factory, {
    ...details,
    title,
    description: details.description.trim().slice(0, 160),
  })
  return ok(id)
}

/* ---------- Layout ---------- */

export function checkLayout(widgets: WidgetInstance[]): Result<WidgetInstance[]> {
  const parsed = z.array(widgetSchema).max(40).safeParse(widgets)
  if (!parsed.success) return fail('A widget has an invalid size or setting.')
  if (new Set(widgets.map((w) => w.id)).size !== widgets.length) {
    return fail('Two widgets share the same ID.')
  }
  return ok(parsed.data)
}

/** Order plus spans describe the grid, so widgets can wrap but never collide. */
export function packRows(widgets: WidgetInstance[]): WidgetInstance[][] {
  const rows: WidgetInstance[][] = []
  let used = 12
  for (const widget of widgets.filter((w) => !w.hidden)) {
    if (used + widget.desktopSpan > 12) {
      rows.push([])
      used = 0
    }
    rows.at(-1)?.push(widget)
    used += widget.desktopSpan
  }
  return rows
}

export function moveItem<T>(items: T[], from: number, to: number): T[] {
  if (from < 0 || from >= items.length || to < 0 || to >= items.length || from === to) return items
  const next = [...items]
  next.splice(to, 0, ...next.splice(from, 1))
  return next
}

export function applyLayout(
  state: WorkspaceState,
  id: string,
  widgets: WidgetInstance[],
): Result<string> {
  const factory = state.factories.find((f) => f.id === id)
  if (!factory) return fail('This factory no longer exists.')
  const checked = checkLayout(widgets)
  if (!checked.ok) return checked
  factory.layout = { revision: factory.layout.revision + 1, widgets: checked.value }
  return ok(id)
}

/* ---------- Workflow draft ---------- */

export function saveWorkflow(state: WorkspaceState, id: string): Result<string> {
  const factory = state.factories.find((f) => f.id === id)
  if (!factory) return fail('This factory no longer exists.')
  if (!factory.workflowDraft) return ok(id)
  const previous = factory.workflow.stages
  const bindingsChanged = factory.workflowDraft.some((stage) => {
    const before = previous.find((s) => s.id === stage.id)
    return before?.operation !== stage.operation || before.modelId !== stage.modelId
  })
  factory.workflow = { revision: factory.workflow.revision + 1, stages: factory.workflowDraft }
  factory.workflowDraft = null
  if (bindingsChanged) factory.bindingsReviewed = false
  const live = new Map(factory.workflow.stages.map((s) => [s.id, s.operation]))
  state.grants = state.grants.filter((g) => g.factoryId !== id || live.get(g.stageId) === g.toolId)
  return ok(id)
}

/* ---------- Shareable files ---------- */

const factoryFileSchema = z.strictObject({
  schema: z.literal('relay.factory'),
  version: z.literal(1),
  title: z.string().trim().min(1).max(60),
  description: z.string().max(160),
  icon: factoryIconSchema,
  accent: accentSchema,
  widgets: z.array(widgetSchema).max(40),
  stages: z.array(stageSchema).max(60),
})
export type FactoryFile = z.infer<typeof factoryFileSchema>

/** Lists allowed fields one by one. New private fields stay out unless added here. */
export function exportFactory(factory: FactoryInstance): FactoryFile {
  return {
    schema: 'relay.factory',
    version: 1,
    title: factory.title,
    description: factory.description,
    icon: factory.icon,
    accent: factory.accent,
    widgets: factory.layout.widgets,
    stages: factory.workflow.stages,
  }
}

export function parseFactoryFile(state: WorkspaceState, text: string): Result<FactoryFile> {
  if (new TextEncoder().encode(text).length > MAX_FACTORY_FILE_BYTES) {
    return fail('Factory files must be 200 KB or smaller.')
  }
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    return fail('This file is not valid JSON.')
  }
  const version = z.object({ version: z.unknown() }).safeParse(json)
  if (version.success && version.data.version !== 1) {
    return fail('This factory file version is not supported. Relay reads version 1.')
  }
  const parsed = factoryFileSchema.safeParse(json)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    return fail(`This file does not match the factory format (${issue?.path.join('.') || 'root'}).`)
  }
  const layout = checkLayout(parsed.data.widgets)
  if (!layout.ok) return layout
  const problem = validateStructure(parsed.data.stages, state.servers)[0]
  if (problem) return fail(problem.message)
  return ok(parsed.data)
}

/** Validates everything first, so a rejected file changes nothing. */
export function importFactory(state: WorkspaceState, text: string, at: number): Result<string> {
  const file = parseFactoryFile(state, text)
  if (!file.ok) return file
  const { title, description, icon, accent, widgets, stages } = file.value
  return insertFactory(
    state,
    {
      templateId: 'imported',
      title,
      description,
      icon,
      accent,
      coverBand: null,
      brief: '',
      layout: { revision: 1, widgets },
      workflow: { revision: 1, stages },
      content: emptyContent(),
    },
    title,
    at,
  )
}

export const distinctModels = (stages: Stage[]) =>
  new Set(stages.flatMap((s) => (s.modelId ? [s.modelId] : []))).size
