import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { demoServices } from '@/data/demo/demo-services'
import { createStarterWorkspace } from '@/data/starter-workspace'
import type { WorkspaceState } from '@/domain/models'
import {
  diffWorkspace,
  restoreWorkspace,
  savedWorkspaceSchema,
  type WorkspaceSave,
} from '@/domain/workspace-document'
import { applyCommand, type WorkspaceCommand } from '@/state/workspace-reducer'
import { WorkspaceSync, type SendResult } from '@/state/workspace-sync'
import { createDatabase, FRIEND, OWNER, STRANGER } from '../support/database.mjs'
import { createHarness, START } from './harness'

const apply = (state: WorkspaceState, command: WorkspaceCommand) => {
  const outcome = applyCommand(state, command, START, demoServices)
  if (!outcome.result.ok) expect.fail(outcome.result.error)
  return outcome.state
}
const addAccount = (state: WorkspaceState, label: string) =>
  apply(state, { type: 'profile.add', providerId: 'claude', label, usage: null })
const toSave = (
  before: WorkspaceState | null,
  after: WorkspaceState,
  revision: number,
): WorkspaceSave => ({ ...diffWorkspace(before, after), revision, saveId: crypto.randomUUID() })

describe('starter workspace', () => {
  it('has the built-in factories and no invented accounts or activity', () => {
    const state = createStarterWorkspace(START, 'preview')
    expect(state.factories.map((f) => f.id)).toEqual(['coding', 'video', 'research'])
    for (const list of ['profiles', 'items', 'runs', 'traces', 'notifications'] as const) {
      expect(state[list]).toEqual([])
    }
    expect(addAccount(state, 'Work').workspace.activeProfileByProvider['claude']).toBeDefined()
  })
})

describe('changes to save', () => {
  it('contains only the records a command touched', () => {
    const { state } = createHarness()
    const renamed = apply(state, {
      type: 'profile.edit',
      id: 'claude-work',
      label: 'Office',
      usage: 18,
    })
    const changes = diffWorkspace(state, renamed)
    expect(changes.upserts.map((u) => u.data.id)).toEqual(['claude-work'])
    expect(changes.removes).toEqual([])
    const removed = apply(renamed, { type: 'profile.remove', id: 'claude-work' })
    expect(diffWorkspace(renamed, removed).removes).toEqual([
      { collection: 'profiles', id: 'claude-work' },
    ])
  })
})

describe('database', () => {
  let database: Awaited<ReturnType<typeof createDatabase>>
  let first: WorkspaceState
  beforeAll(async () => {
    database = await createDatabase()
    first = addAccount(createStarterWorkspace(START, 'preview'), 'Work')
    expect(await database.save(OWNER, toSave(null, first, 0))).toBe(1)
  }, 30_000)

  it('gives back exactly what was saved, in the same order', async () => {
    const { state } = createHarness()
    expect(await database.save(FRIEND, toSave(null, state, 0))).toBe(1)
    const saved = savedWorkspaceSchema.parse((await database.load(FRIEND)).workspace)
    expect(restoreWorkspace(saved, 'preview')).toEqual(state)
  })

  it('keeps two members apart, whatever they ask for', async () => {
    const [mine] = await database.as(OWNER, 'select id from public.workspaces')
    const seen = await database.as(FRIEND, 'select owner_id from public.workspaces')
    expect(seen.every((row) => row['owner_id'] === FRIEND.id)).toBe(true)
    const records = 'select 1 from public.workspace_records where workspace_id = $1'
    expect(await database.as(FRIEND, records, [mine?.['id']])).toEqual([])
    await expect(
      database.as(
        FRIEND,
        `insert into public.workspace_records values ($1, 'items', 'x', '{"id":"x"}')`,
        [mine?.['id']],
      ),
    ).rejects.toThrow(/row-level security/)
    await expect(
      database.as(FRIEND, 'update public.workspaces set owner_id = $1', [OWNER.id]),
    ).rejects.toThrow()
  })

  it('refuses people who are not members, and visitors', async () => {
    expect(await database.load(STRANGER)).toEqual({ member: false, workspace: null })
    await expect(database.save(STRANGER, toSave(null, first, 0))).rejects.toThrow(/not a member/)
    await expect(database.load(null)).rejects.toThrow(/permission denied/)
    await expect(database.as(null, 'select 1 from public.workspaces')).rejects.toThrow(/permission/)
    await expect(database.as(OWNER, 'select email from private.allowed_members')).rejects.toThrow(
      /permission denied/,
    )
  })

  it('needs a confirmed address', async () => {
    await database.db.query('update auth.users set email_confirmed_at = null where id = $1', [
      OWNER.id,
    ])
    expect((await database.load(OWNER)).member).toBe(false)
    await database.db.query('update auth.users set email_confirmed_at = now()')
  })

  it('refuses a stale save, accepts a repeated one, and changes nothing on refusal', async () => {
    const second = addAccount(first, 'Second')
    const save = toSave(first, second, 1)
    expect(await database.save(OWNER, save)).toBe(2)
    expect(await database.save(OWNER, save)).toBe(2)
    const stale = toSave(first, addAccount(first, 'Stale'), 1)
    await expect(database.save(OWNER, stale)).rejects.toMatchObject({ code: 'PT409' })
    const saved = savedWorkspaceSchema.parse((await database.load(OWNER)).workspace)
    expect(restoreWorkspace(saved, 'preview').profiles.map((p) => p.label)).toEqual([
      'Work',
      'Second',
    ])
  })
})

describe('sync', () => {
  afterEach(() => vi.useRealTimers())

  function setup(answers: SendResult[]) {
    vi.useFakeTimers()
    let state = createStarterWorkspace(START, 'preview')
    const sent: WorkspaceSave[] = []
    const sync = new WorkspaceSync(
      () => state,
      state,
      4,
      async (save) => {
        sent.push(save)
        return answers.shift() ?? { kind: 'saved', revision: save.revision + 1 }
      },
    )
    const edit = (label: string) => {
      state = addAccount(state, label)
      sync.notice()
    }
    return { sync, sent, edit }
  }

  it('groups quick edits, then continues from the new revision', async () => {
    const { sync, sent, edit } = setup([])
    sync.notice()
    edit('A')
    edit('B')
    expect(sync.getStatus()).toBe('saving')
    await vi.advanceTimersByTimeAsync(1000)
    expect(sent).toHaveLength(1)
    expect(sync.getStatus()).toBe('saved')
    edit('C')
    await vi.advanceTimersByTimeAsync(1000)
    expect(sent.map((s) => s.revision)).toEqual([4, 5])
    expect(sent[1]?.upserts).toHaveLength(1)
  })

  it('repeats the same save after a lost answer, then sends newer edits', async () => {
    const { sync, sent, edit } = setup([{ kind: 'failed' }])
    edit('A')
    await vi.advanceTimersByTimeAsync(1000)
    expect(sync.getStatus()).toBe('offline')
    edit('B')
    await vi.advanceTimersByTimeAsync(10_000)
    expect(sent[1]?.saveId).toBe(sent[0]?.saveId)
    expect(sent[2]?.revision).toBe(5)
    expect(sync.getStatus()).toBe('saved')
    expect(sync.dirty).toBe(false)
  })

  it('stops after a conflict instead of overwriting', async () => {
    const { sync, sent, edit } = setup([{ kind: 'conflict' }])
    edit('A')
    await vi.advanceTimersByTimeAsync(1000)
    edit('B')
    await vi.advanceTimersByTimeAsync(20_000)
    expect(sent).toHaveLength(1)
    expect(sync.getStatus()).toBe('conflict')
    expect(sync.dirty).toBe(true)
  })
})
