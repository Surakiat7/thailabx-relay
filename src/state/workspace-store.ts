import { demoRepository } from '@/data/demo/demo-repository'
import { demoServices } from '@/data/demo/demo-services'
import type { WorkspaceState } from '@/domain/models'
import type { Result } from '@/domain/result'
import { applyCommand, needsTick, type WorkspaceCommand } from './workspace-reducer'

/** Used for server markup, then replaced by the real time once after hydration. */
export const PRERENDER_TIME = Date.UTC(2026, 0, 15, 3, 0, 0)

export type StoreSnapshot = { state: WorkspaceState; now: number }

/** One in-memory store per page load. Refreshing the page starts a new demo. */
export class WorkspaceStore {
  private snapshot: StoreSnapshot
  private clock: () => number = () => PRERENDER_TIME
  private skipped = 0
  private started = false
  private readonly listeners = new Set<() => void>()

  constructor(private readonly emailMode: 'preview' | 'off') {
    this.snapshot = this.seed(PRERENDER_TIME)
  }

  private seed(at: number): StoreSnapshot {
    return { state: demoRepository.loadWorkspace({ at, emailMode: this.emailMode }), now: at }
  }

  private publish(snapshot: StoreSnapshot) {
    this.snapshot = snapshot
    for (const listener of this.listeners) listener()
  }

  private time = () => this.clock() + this.skipped

  getSnapshot = () => this.snapshot

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  start = (clock: () => number) => {
    if (this.started) return
    this.started = true
    this.clock = clock
    this.publish(this.seed(this.time()))
  }

  run = (command: WorkspaceCommand): Result<string> => {
    const now = this.time()
    const { state, result } = applyCommand(this.snapshot.state, command, now, demoServices)
    if (result.ok) this.publish({ state, now })
    return result
  }

  tick = () => {
    if (needsTick(this.snapshot.state, this.time())) this.run({ type: 'clock.tick' })
  }

  /** Refreshes relative times without touching data. */
  refreshTime = () => this.publish({ ...this.snapshot, now: this.time() })

  /** Lets a person see 60-second rules without waiting. */
  skipAhead = (ms: number) => {
    this.skipped += ms
    this.run({ type: 'clock.tick' })
  }

  reset = () => this.publish(this.seed(this.time()))
}
