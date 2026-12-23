import 'server-only'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import type { NextRequest, NextResponse } from 'next/server'
import { supabaseConfig } from '@/config/env'
import type { SupabaseConfig } from '@/config/env-schema'

/** The browser never talks to Supabase, so its session cookies can be hidden from scripts. */
export const cookieOptions = (config: SupabaseConfig) => ({
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: config.appOrigin.startsWith('https:'),
  path: '/',
})

/** For pages and route handlers. Null in demo mode. */
export async function createSupabase() {
  if (!supabaseConfig) return null
  const store = await cookies()
  return createServerClient(supabaseConfig.url, supabaseConfig.publishableKey, {
    cookieOptions: cookieOptions(supabaseConfig),
    cookies: {
      getAll: () => store.getAll(),
      setAll: (changes) => {
        try {
          for (const { name, value, options } of changes) store.set(name, value, options)
        } catch {
          // Pages cannot write cookies. `proxy.ts` already refreshed them.
        }
      },
    },
  })
}

/** For `proxy.ts`, which must write refreshed cookies to both the request and the response. */
export function createProxySupabase(
  config: SupabaseConfig,
  request: NextRequest,
  onCookies: () => NextResponse,
) {
  return createServerClient(config.url, config.publishableKey, {
    cookieOptions: cookieOptions(config),
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (changes, headers) => {
        for (const { name, value } of changes) request.cookies.set(name, value)
        const response = onCookies()
        for (const { name, value, options } of changes) response.cookies.set(name, value, options)
        for (const [name, value] of Object.entries(headers)) response.headers.set(name, value)
      },
    },
  })
}
