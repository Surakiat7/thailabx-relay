import { readdir, readFile } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'

export const OWNER = { id: '11111111-1111-4111-8111-111111111111', email: 'owner@example.test' }
export const FRIEND = { id: '22222222-2222-4222-8222-222222222222', email: 'friend@example.test' }
export const STRANGER = {
  id: '33333333-3333-4333-8333-333333333333',
  email: 'stranger@example.test',
}

/** Real Postgres in this process, with the real migrations and the parts of Supabase they need. */
export async function createDatabase() {
  const db = new PGlite()
  await db.exec(`
    create role anon nologin;
    create role authenticated nologin;
    create schema auth;
    create table auth.users (id uuid primary key, email text, email_confirmed_at timestamptz);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated;
    grant execute on function auth.uid() to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant execute on functions to anon, authenticated;
  `)
  const folder = new URL('../../supabase/migrations/', import.meta.url)
  for (const file of (await readdir(folder)).sort()) {
    await db.exec(await readFile(new URL(file, folder), 'utf8'))
  }
  for (const user of [OWNER, FRIEND, STRANGER]) {
    await db.query('insert into auth.users values ($1, $2, now())', [user.id, user.email])
  }
  await db.query('insert into private.allowed_members values ($1), ($2)', [
    OWNER.email,
    FRIEND.email,
  ])

  /** Runs one query the way Supabase does for a signed-in person, or for nobody. */
  const as = (user, sql, params = []) =>
    db.transaction(async (tx) => {
      await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [user?.id ?? ''])
      await tx.exec(`set local role ${user ? 'authenticated' : 'anon'}`)
      return (await tx.query(sql, params)).rows
    })

  const load = async (user) => (await as(user, 'select public.load_workspace() as v'))[0].v
  const save = async (user, s) =>
    Number(
      (
        await as(user, 'select public.save_workspace($1, $2, $3::jsonb, $4::jsonb, $5::jsonb) v', [
          s.revision,
          s.saveId,
          JSON.stringify(s.details),
          JSON.stringify(s.upserts),
          JSON.stringify(s.removes),
        ])
      )[0].v,
    )
  return { db, as, load, save }
}
