import type { WorkspaceState } from '@/domain/models'
import { diffWorkspace, type WorkspaceSave } from '@/domain/workspace-document'

export type SyncStatus = 'saved' | 'saving' | 'offline' | 'conflict' | 'signed-out'
export type SendResult =
  | { kind: 'saved'; revision: number }
  | { kind: 'conflict' }
  | { kind: 'signed-out' }
  | { kind: 'failed' }
export type Send = (save: WorkspaceSave, leaving: boolean) => Promise<SendResult>

const QUIET_MS = 600
const RETRY_MS = 5000

/** Saves store changes in order, one request at a time. */
export class WorkspaceSync {
  private status: SyncStatus = 'saved'
  private timer: ReturnType<typeof setTimeout> | null = null
  private sending = false
  /** Kept after a lost answer, so a retry repeats exactly the same save. */
  private pending: { save: WorkspaceSave; state: WorkspaceState } | null = null
  private readonly listeners = new Set<() => void>()

  constructor(
    private readonly read: () => WorkspaceState,
    private base: WorkspaceState | null,
    private revision: number,
    private readonly send: Send,
  ) {}

  getStatus = () => this.status

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  private get stopped() {
    return this.status === 'conflict' || this.status === 'signed-out'
  }

  get dirty() {
    return this.pending !== null || this.read() !== this.base
  }

  private set(status: SyncStatus) {
    if (status === this.status) return
    this.status = status
    for (const listener of this.listeners) listener()
  }

  /** Called on every store change. A running factory changes often, so the first timer wins. */
  notice = () => {
    if (this.stopped || !this.dirty) return
    if (this.status === 'saved') this.set('saving')
    this.schedule(QUIET_MS)
  }

  private schedule(ms: number) {
    if (this.sending) return
    this.timer ??= setTimeout(() => void this.flush(), ms)
  }

  flush = async (leaving = false): Promise<void> => {
    if (this.timer) clearTimeout(this.timer)
    this.timer = null
    if (this.sending || this.stopped || !this.dirty) return
    const state = this.read()
    this.pending ??= {
      state,
      save: {
        ...diffWorkspace(this.base, state),
        revision: this.revision,
        saveId: crypto.randomUUID(),
      },
    }
    const { save, state: sent } = this.pending
    this.sending = true
    const result = await this.send(save, leaving).catch((): SendResult => ({ kind: 'failed' }))
    this.sending = false
    if (result.kind === 'failed') {
      this.set('offline')
      this.schedule(RETRY_MS)
      return
    }
    if (result.kind !== 'saved') {
      this.set(result.kind)
      return
    }
    this.base = sent
    this.revision = result.revision
    this.pending = null
    if (this.dirty) {
      this.set('saving')
      this.schedule(QUIET_MS)
    } else this.set('saved')
  }

  stop = () => {
    if (this.timer) clearTimeout(this.timer)
    this.timer = null
  }
}
