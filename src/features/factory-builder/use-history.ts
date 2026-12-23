'use client'

import { useState } from 'react'

type History<T> = { past: T[]; present: T; future: T[] }
const LIMIT = 50

export function useHistory<T>(initial: T) {
  const [history, setHistory] = useState<History<T>>({ past: [], present: initial, future: [] })
  return {
    value: history.present,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    /** `merge` updates the latest step in place, so one drag is one undo. */
    set: (next: T, merge = false) =>
      setHistory((h) =>
        Object.is(next, h.present)
          ? h
          : {
              past: merge ? h.past : [...h.past, h.present].slice(-LIMIT),
              present: next,
              future: [],
            },
      ),
    undo: () =>
      setHistory((h) => {
        const previous = h.past.at(-1)
        return previous === undefined
          ? h
          : { past: h.past.slice(0, -1), present: previous, future: [h.present, ...h.future] }
      }),
    redo: () =>
      setHistory((h) => {
        const [next, ...future] = h.future
        return next === undefined ? h : { past: [...h.past, h.present], present: next, future }
      }),
  }
}
