'use client'

import { useRef, type ComponentProps } from 'react'
import { DialogContent as BaseDialogContent } from '@/components/ui/dialog'
import { SheetContent as BaseSheetContent } from '@/components/ui/sheet'

/** Radix only returns focus to its own trigger. Most dialogs here open from state, so remember the opener. */
function useReturnFocus() {
  const opener = useRef<Element | null>(null)
  return {
    onOpenAutoFocus: () => {
      opener.current = document.activeElement
    },
    onCloseAutoFocus: (event: Event) => {
      event.preventDefault()
      const known =
        opener.current instanceof HTMLElement &&
        opener.current !== document.body &&
        opener.current.isConnected
      const target = known ? opener.current : document.getElementById('main')
      if (target instanceof HTMLElement) target.focus({ preventScroll: true })
    },
  }
}

export function DialogContent(props: ComponentProps<typeof BaseDialogContent>) {
  return <BaseDialogContent {...useReturnFocus()} {...props} />
}

export function SheetContent(props: ComponentProps<typeof BaseSheetContent>) {
  return <BaseSheetContent {...useReturnFocus()} {...props} />
}
