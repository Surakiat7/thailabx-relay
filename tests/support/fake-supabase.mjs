import { createServer } from 'node:http'
import { createDatabase, OWNER, STRANGER } from './database.mjs'

/** Answers the few Supabase calls the app makes, with the real SQL behind them. Test use only. */
const port = Number(process.env.FAKE_SUPABASE_PORT ?? 54329)
const people = { owner: OWNER, stranger: STRANGER }
const { load, save } = await createDatabase()
let failing = false

const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url')
const userJson = (user) => ({
  id: user.id,
  aud: 'authenticated',
  role: 'authenticated',
  email: user.email,
  app_metadata: {},
  user_metadata: { full_name: 'Test Person' },
  created_at: '2026-01-01T00:00:00Z',
})
const session = (user) => {
  const exp = Math.floor(Date.now() / 1000) + 3600
  const claims = { sub: user.id, exp, role: 'authenticated', aud: 'authenticated' }
  return {
    access_token: `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode(claims)}.dGVzdA`,
    token_type: 'bearer',
    expires_in: 3600,
    expires_at: exp,
    refresh_token: 'refresh',
    user: userJson(user),
  }
}
const personFrom = (request) => {
  try {
    const token = (request.headers.authorization ?? '').split('.')[1] ?? ''
    const { sub } = JSON.parse(Buffer.from(token, 'base64url').toString())
    return Object.values(people).find((p) => p.id === sub) ?? null
  } catch {
    return null
  }
}

createServer(async (request, response) => {
  const url = new URL(request.url ?? '/', `http://localhost:${port}`)
  let body = ''
  for await (const chunk of request) body += chunk
  const json = (status, value) => {
    response.writeHead(status, { 'Content-Type': 'application/json' })
    response.end(value === undefined ? '' : JSON.stringify(value))
  }
  const user = personFrom(request)
  switch (url.pathname) {
    case '/health':
      return json(200, {})
    case '/fail':
      failing = url.searchParams.get('on') === '1'
      return json(200, {})
    case '/auth/v1/authorize': {
      const back = url.searchParams.get('redirect_to')
      response.writeHead(200, { 'Content-Type': 'text/html' })
      return response.end(
        Object.keys(people)
          .map((name) => `<a href="${back}?code=${name}">${name}</a>`)
          .join(' '),
      )
    }
    case '/auth/v1/token': {
      const person = people[JSON.parse(body).auth_code]
      return person ? json(200, session(person)) : json(400, { error_code: 'bad_code' })
    }
    case '/auth/v1/user':
      return user ? json(200, userJson(user)) : json(401, { msg: 'invalid token' })
    case '/auth/v1/logout':
      return json(204)
    case '/rest/v1/rpc/load_workspace':
      if (failing) return json(503, { message: 'unavailable' })
      return json(200, await load(user))
    case '/rest/v1/rpc/save_workspace': {
      if (failing) return json(503, { message: 'unavailable' })
      const p = JSON.parse(body)
      try {
        const revision = await save(user, {
          revision: p.p_revision,
          saveId: p.p_save_id,
          details: p.p_details,
          upserts: p.p_upserts,
          removes: p.p_removes,
        })
        return json(200, revision)
      } catch (error) {
        const status = Number(/^PT(\d+)$/.exec(error.code)?.[1] ?? 400)
        return json(status, { code: error.code, message: error.message })
      }
    }
    default:
      return json(404, { message: `Not faked: ${url.pathname}` })
  }
}).listen(port, () => console.log(`Fake Supabase on ${port}`))
