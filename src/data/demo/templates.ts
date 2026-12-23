import { z } from 'zod'
import blank from '@examples/factories/blank.json'
import coding from '@examples/factories/coding.json'
import research from '@examples/factories/research.json'
import video from '@examples/factories/video.json'
import { emptyContent, type FactoryTemplate } from '@/domain/factory'
import type {
  CodingTask,
  FactoryContent,
  FactoryIcon,
  McpServer,
  Stage,
  WidgetInstance,
  WidgetKind,
} from '@/domain/models'
import { widgetKinds } from '@/domain/models'
import { connectingPort } from '@/domain/workflow'

const blueprintSchema = z.object({
  blueprintVersion: z.literal(1),
  id: z.string(),
  title: z.string(),
  accent: z.string(),
  mode: z.literal('demo'),
  brief: z.string(),
  coverBand: z.number().nullable(),
  widgets: z.array(
    z.object({ id: z.string(), kind: z.enum(widgetKinds), desktopSpan: z.number().int() }),
  ),
  stages: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      kind: z.enum(['model', 'mcp', 'approval', 'manual', 'output']),
      operation: z.string(),
      dependsOn: z.array(z.string()),
      modelId: z.string().optional(),
    }),
  ),
  sampleTasks: z.array(z.string()).default([]),
  durationSec: z.number().default(0),
  scenes: z
    .array(
      z.object({
        id: z.string(),
        title: z.string(),
        caption: z.string(),
        startSec: z.number(),
        endSec: z.number(),
        spriteColumn: z.number(),
      }),
    )
    .default([]),
  sources: z
    .array(z.object({ id: z.string(), title: z.string(), fictional: z.literal(true) }))
    .default([]),
})
type Blueprint = z.infer<typeof blueprintSchema>

const tasks: Omit<CodingTask, 'title'>[] = [
  {
    id: 'task-redirect',
    issue: 'Sample issue 128',
    branch: 'fix/duplicate-redirect',
    file: 'src/auth/callback.ts',
    state: 'active',
    diff: [
      { type: 'context', text: 'export function finishSignIn(session: Session) {' },
      { type: 'remove', text: "  router.replace('/workspace')" },
      { type: 'remove', text: "  return redirect('/workspace')" },
      { type: 'add', text: '  if (session.redirected) return' },
      { type: 'add', text: '  session.redirected = true' },
      { type: 'add', text: "  return redirect('/workspace')" },
      { type: 'context', text: '}' },
    ],
  },
  {
    id: 'task-permissions',
    issue: 'Sample issue 131',
    branch: 'review/workspace-permissions',
    file: 'src/workspace/permissions.ts',
    state: 'queued',
    diff: [
      { type: 'context', text: 'export const canEdit = (member: Member) =>' },
      { type: 'remove', text: "  member.role !== 'viewer'" },
      { type: 'add', text: "  member.role === 'owner' || member.role === 'editor'" },
    ],
  },
  {
    id: 'task-labels',
    issue: 'Sample issue 134',
    branch: 'chore/account-labels',
    file: 'src/accounts/label.tsx',
    state: 'queued',
    diff: [
      { type: 'context', text: 'export function AccountLabel({ profile }: Props) {' },
      { type: 'remove', text: '  return <span>{profile.id}</span>' },
      { type: 'add', text: '  return <span title={profile.label}>{profile.label}</span>' },
      { type: 'context', text: '}' },
    ],
  },
]

const sourceSummaries: Record<string, string> = {
  'src-1': 'Invented survey notes about how people reach a shopping street.',
  'src-2': 'Invented counts of walking and cycling trips before and after a lane opened.',
  'src-3': 'Invented comments from shop owners about visits and deliveries.',
}

const extras: Record<
  string,
  { icon: FactoryIcon; description: string; content?: Partial<FactoryContent> }
> = {
  coding: {
    icon: 'code',
    description: 'Plan, patch, test and review a change.',
    content: { notes: 'Keep the fix small. Do not change the sign-in provider.' },
  },
  video: {
    icon: 'film',
    description: 'Turn a topic into a vertical short.',
    content: {
      hooks: [
        'ถ้ากรุงเทพฯ ไม่มีรถยนต์สักวัน จะเกิดอะไรขึ้น?',
        'หนึ่งวันที่ถนนกรุงเทพฯ เป็นของคนเดิน',
        'ลองปิดเสียงแตร แล้วฟังเสียงเมือง',
      ],
      script:
        'ถ้ากรุงเทพฯ ไม่มีรถยนต์สักวัน จะเกิดอะไรขึ้น?\nลองนึกภาพถนนที่เต็มไปด้วยคนเดินและจักรยาน\nถ้าเลือกได้ คุณอยากให้ถนนเส้นไหนเป็นทางเดินก่อน?',
      thumbnailSceneId: 'scene-1',
      checklist: [
        { id: 'check-captions', label: 'Captions match the script', done: true },
        { id: 'check-length', label: 'Runs for 20 seconds', done: true },
        { id: 'check-thumbnail', label: 'Thumbnail chosen', done: false },
      ],
    },
  },
  research: {
    icon: 'search',
    description: 'Gather sources and write a reviewed report.',
    content: { notes: 'Compare visits before and after. Mark every source as fictional.' },
  },
  blank: { icon: 'layers', description: 'Start with a brief and notes.' },
}

export const defaultWidget = (
  id: string,
  kind: WidgetKind,
  desktopSpan: number,
): WidgetInstance => ({
  id,
  kind,
  title: '',
  desktopSpan,
  tabletSpan: 6,
  height: 'standard',
  limit: 5,
  filter: 'all',
  view: 'detailed',
  binding: 'factory',
  hidden: false,
})

const roleByStage: Record<string, string> = {
  plan: 'role-planner',
  review: 'role-reviewer',
  script: 'role-scriptwriter',
  storyboard: 'role-art-director',
  voice: 'role-narrator',
}

/** Turns loose `dependsOn` lists into typed connections, or refuses the blueprint. */
function normalizeStages(blueprint: Blueprint, servers: McpServer[]): Stage[] {
  const stages: Stage[] = blueprint.stages.map((s) => ({
    id: s.id,
    label: s.label,
    kind: s.kind,
    operation: s.operation,
    inputs: s.dependsOn.map((from) => ({ from, port: 'text' })),
    modelId: s.modelId ?? null,
    roleId: s.kind === 'model' ? (roleByStage[s.id] ?? null) : null,
    instructions: '',
  }))
  for (const stage of stages) {
    stage.inputs = stage.inputs.map(({ from }) => {
      const source = stages.find((s) => s.id === from)
      const port = source && connectingPort(source, stage, stages, servers)
      if (!port) throw new Error(`Blueprint ${blueprint.id}: ${from} cannot connect to ${stage.id}`)
      return { from, port }
    })
  }
  return stages
}

function toTemplate(raw: unknown, servers: McpServer[]): FactoryTemplate {
  const blueprint = blueprintSchema.parse(raw)
  const extra = extras[blueprint.id]
  const taskTitles = blueprint.sampleTasks
  return {
    templateId: blueprint.id,
    title: blueprint.title,
    description: extra?.description ?? '',
    icon: extra?.icon ?? 'layers',
    accent: blueprint.accent,
    coverBand: blueprint.coverBand,
    brief: blueprint.brief,
    layout: {
      revision: 1,
      widgets: blueprint.widgets.map((w) => defaultWidget(w.id, w.kind, w.desktopSpan)),
    },
    workflow: { revision: 1, stages: normalizeStages(blueprint, servers) },
    content: {
      ...emptyContent(),
      ...extra?.content,
      tasks: tasks.flatMap((task, i) => {
        const title = taskTitles[i]
        return title ? [{ ...task, title }] : []
      }),
      scenes: blueprint.scenes.map((s) => ({ ...s, clipRevision: 1 })),
      durationSec: blueprint.durationSec,
      sources: blueprint.sources.map((s) => ({ ...s, summary: sourceSummaries[s.id] ?? '' })),
    },
  }
}

export const buildTemplates = (servers: McpServer[]): FactoryTemplate[] =>
  [coding, video, research, blank].map((raw) => toTemplate(raw, servers))
