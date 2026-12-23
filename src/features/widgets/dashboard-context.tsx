'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { FactoryInstance, Scene, WidgetInstance } from '@/domain/models'

type Dashboard = {
  playhead: number
  playing: boolean
  taskId: string | null
  seek: (seconds: number) => void
  setPlaying: (playing: boolean) => void
  selectTask: (id: string) => void
}
const DashboardContext = createContext<Dashboard | null>(null)
const STEP_MS = 250

export type WidgetProps = { widget: WidgetInstance; factory: FactoryInstance }

export const sceneAt = (scenes: Scene[], seconds: number): Scene | null =>
  scenes.find((s) => seconds >= s.startSec && seconds < s.endSec) ?? scenes.at(-1) ?? null

/** Selection shared by widgets on one dashboard. It is view state, so it never enters the store. */
export function DashboardProvider({
  durationSec,
  children,
}: {
  durationSec: number
  children: ReactNode
}) {
  const [playhead, setPlayhead] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [taskId, selectTask] = useState<string | null>(null)
  const finished = playhead >= durationSec
  const running = playing && !finished
  useEffect(() => {
    if (!running) return
    const timer = setInterval(
      () => setPlayhead((p) => Math.min(durationSec, p + STEP_MS / 1000)),
      STEP_MS,
    )
    return () => clearInterval(timer)
  }, [running, durationSec])
  const value: Dashboard = {
    playhead,
    playing: running,
    taskId,
    selectTask,
    seek: (seconds) => setPlayhead(Math.min(durationSec, Math.max(0, seconds))),
    setPlaying: (next) => {
      if (next && finished) setPlayhead(0)
      setPlaying(next)
    },
  }
  return <DashboardContext value={value}>{children}</DashboardContext>
}

export function useDashboard() {
  const value = useContext(DashboardContext)
  if (!value) throw new Error('Widgets need a DashboardProvider')
  return value
}
