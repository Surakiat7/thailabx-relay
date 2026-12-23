import { z } from 'zod'
import type { WorkspaceState } from './models'

/** Lists stored one row per record. Everything else travels in `details`. */
export const collections = [
  'profiles',
  'items',
  'handoffs',
  'models',
  'roles',
  'servers',
  'grants',
  'factories',
  'runs',
  'approvals',
  'outputs',
  'traces',
  'notifications',
  'emailPreviews',
] as const
export type Collection = (typeof collections)[number]
type Row = { id: string }

const collection = z.enum(collections)
const record = z.looseObject({ id: z.string().min(1).max(200) })
const detailsSchema = z.object({
  state: z.looseObject({
    workspace: z.looseObject({
      id: z.string(),
      name: z.string(),
      activeProfileByProvider: z.record(z.string(), z.string()),
    }),
    seededAt: z.number(),
    sequence: z.number().int(),
    preferences: z.looseObject({}),
  }),
  order: z.partialRecord(collection, z.array(z.string())),
})

export const savedWorkspaceSchema = z.object({
  revision: z.number().int().positive(),
  details: detailsSchema,
  records: z.array(z.object({ collection, data: record })),
})
export type SavedWorkspace = z.infer<typeof savedWorkspaceSchema>

export const workspaceSaveSchema = z.strictObject({
  revision: z.number().int().nonnegative(),
  saveId: z.uuid(),
  details: detailsSchema,
  upserts: z.array(z.strictObject({ collection, data: record })),
  removes: z.array(z.strictObject({ collection, id: z.string().min(1).max(200) })),
})
export type WorkspaceSave = z.infer<typeof workspaceSaveSchema>
export type WorkspaceChanges = Omit<WorkspaceSave, 'revision' | 'saveId'>

const rows = (state: WorkspaceState | null, name: Collection): Row[] => state?.[name] ?? []

/** Finds what a save must write. `before` is what the server already holds. */
export function diffWorkspace(
  before: WorkspaceState | null,
  after: WorkspaceState,
): WorkspaceChanges {
  const upserts: WorkspaceChanges['upserts'] = []
  const removes: WorkspaceChanges['removes'] = []
  const order: WorkspaceChanges['details']['order'] = {}
  for (const name of collections) {
    const known = new Map(rows(before, name).map((row) => [row.id, JSON.stringify(row)]))
    const next = rows(after, name)
    order[name] = next.map((row) => row.id)
    for (const row of next) {
      if (known.get(row.id) !== JSON.stringify(row)) {
        upserts.push({ collection: name, data: { ...row } })
      }
      known.delete(row.id)
    }
    for (const id of known.keys()) removes.push({ collection: name, id })
  }
  const { workspace, seededAt, sequence, preferences } = after
  return {
    details: { state: { workspace, seededAt, sequence, preferences }, order },
    upserts,
    removes,
  }
}

export function restoreWorkspace(
  saved: SavedWorkspace,
  emailMode: WorkspaceState['emailMode'],
): WorkspaceState {
  const lists = Object.fromEntries(
    collections.map((name) => {
      const found = new Map(
        saved.records.filter((r) => r.collection === name).map((r) => [r.data.id, r.data]),
      )
      const position = new Map((saved.details.order[name] ?? []).map((id, index) => [id, index]))
      const place = (row: Row) => position.get(row.id) ?? Number.MAX_SAFE_INTEGER
      return [name, [...found.values()].sort((a, b) => place(a) - place(b))]
    }),
  )
  // Only this app writes these rows, through commands that already checked them.
  return { ...saved.details.state, ...lists, emailMode } as unknown as WorkspaceState
}
