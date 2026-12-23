'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'

/** Keeps filters and the open record in the address so links and Back work. */
export function useUrlParams() {
  const params = useSearchParams()
  const pathname = usePathname()
  const router = useRouter()
  const set = (changes: Record<string, string | null>) => {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    const text = next.toString()
    router.replace(text ? `${pathname}?${text}` : pathname, { scroll: false })
  }
  return { get: (key: string) => params.get(key) ?? '', set }
}
