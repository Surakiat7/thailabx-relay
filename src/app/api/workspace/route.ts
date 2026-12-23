import { NextResponse, type NextRequest } from 'next/server'
import { supabaseConfig } from '@/config/env'
import { workspaceSaveSchema } from '@/domain/workspace-document'
import { isSameOrigin } from '@/server/same-origin'
import { createSupabase } from '@/server/supabase'

const MAX_BYTES = 4_000_000
const reply = (status: number, body: object = {}) =>
  NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } })

/** Stores one save. The database decides who may write and whether the revision is current. */
export async function PUT(request: NextRequest) {
  const supabase = await createSupabase()
  if (!supabase || !supabaseConfig) return reply(404)
  if (!isSameOrigin(request, supabaseConfig.appOrigin)) return reply(403)

  const text = await request.text()
  if (text.length > MAX_BYTES) return reply(413)
  let json: unknown
  try {
    json = JSON.parse(text)
  } catch {
    return reply(400)
  }
  const parsed = workspaceSaveSchema.safeParse(json)
  if (!parsed.success) return reply(400)

  const { data: session } = await supabase.auth.getClaims()
  if (!session) return reply(401)

  const save = parsed.data
  const { data, error } = await supabase.rpc('save_workspace', {
    p_revision: save.revision,
    p_save_id: save.saveId,
    p_details: save.details,
    p_upserts: save.upserts,
    p_removes: save.removes,
  })
  if (error) {
    if (error.code === 'PT409') return reply(409)
    if (error.code === 'PT403') return reply(403)
    console.error('Workspace could not be saved', error.code)
    return reply(502)
  }
  return reply(200, { revision: Number(data) })
}
