import { NextResponse, type NextRequest } from 'next/server'
import { supabaseConfig } from '@/config/env'
import { routes } from '@/config/routes'
import { isSameOrigin } from '@/server/same-origin'
import { createSupabase } from '@/server/supabase'

export async function POST(request: NextRequest) {
  const supabase = await createSupabase()
  if (!supabase || !supabaseConfig) return new NextResponse(null, { status: 404 })
  if (!isSameOrigin(request, supabaseConfig.appOrigin)) {
    return new NextResponse(null, { status: 403 })
  }
  await supabase.auth.signOut({ scope: 'local' })
  return NextResponse.redirect(`${supabaseConfig.appOrigin}${routes.login}`, 303)
}
