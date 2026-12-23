import { describe, expect, it } from 'vitest'
import { providerName } from '@/config/providers'
import { parseEnv } from '@/config/env-schema'
import { routeFromHash } from '@/config/routes'
import { recommend } from '@/domain/advisor'
import { renderEmail } from '@/domain/email-template'
import { effectiveSetting } from '@/domain/notification-policy'
import type { NotificationType } from '@/domain/models'
import { createHarness, START, type Harness } from './harness'

const ofType = (h: Harness, type: NotificationType) =>
  h.state.notifications.filter((n) => n.type === type)
const mails = (h: Harness, type: NotificationType) =>
  h.state.emailPreviews.filter((p) => p.type === type)
const usage = (h: Harness, value: number | null, id = 'gemini-personal') =>
  h.run({ type: 'profile.edit', id, label: 'Personal', usage: value })

describe('inbox', () => {
  it('starts with two unread entries, no email, and keeps Advisor separate from read state', () => {
    const h = createHarness()
    expect(h.state.notifications.filter((n) => n.readAt === null)).toHaveLength(2)
    expect(h.state.emailPreviews).toEqual([])
    h.run({ type: 'notification.read', ids: 'all' })
    expect(recommend(h.state, providerName)).toHaveLength(2)
    h.run({ type: 'profile.select', id: 'claude-work' })
    expect(recommend(h.state, providerName)).toHaveLength(1)
    expect(h.state.notifications).toHaveLength(2)
    expect(ofType(h, 'usage.threshold')[0]?.resolvedAt).toBe(START)
    h.run({ type: 'profile.select', id: 'claude-personal' })
    expect(ofType(h, 'usage.threshold')).toHaveLength(1)
    expect(h.state.emailPreviews).toEqual([])
  })

  it('records one entry and one preview per failed attempt', () => {
    const h = createHarness()
    const id = h.run({ type: 'run.start', factoryId: 'coding', scenario: 'failing-tests' })
    h.settle(id)
    for (let i = 0; i < 3; i += 1) h.run({ type: 'clock.tick' })
    const [notice] = ofType(h, 'run.failed')
    expect(ofType(h, 'run.failed')).toHaveLength(2)
    expect(mails(h, 'run.failed')).toHaveLength(1)
    expect(notice?.target).toMatchObject({ kind: 'trace', traceId: h.find(id).traceId })
    h.run({ type: 'run.retry', id })
    expect(ofType(h, 'run.failed')[0]?.resolvedAt).not.toBeNull()
  })

  it('withdraws reminders for approvals that went stale', () => {
    const h = createHarness()
    const id = h.run({ type: 'run.start', factoryId: 'video', scenario: 'success' })
    h.settle(id)
    expect(mails(h, 'approval.requested')).toHaveLength(1)
    h.run({ type: 'run.cancel', id })
    expect(mails(h, 'approval.requested')).toHaveLength(0)
    expect(ofType(h, 'approval.requested')[0]?.resolvedAt).not.toBeNull()
  })
})

describe('usage thresholds', () => {
  it('announces each level once and re-arms after a reset', () => {
    const h = createHarness()
    const count = () => ofType(h, 'usage.threshold').length - 1
    usage(h, null)
    usage(h, 79)
    expect(count()).toBe(0)
    usage(h, 80)
    expect(count()).toBe(1)
    usage(h, 81)
    usage(h, 79)
    usage(h, 81)
    expect(count()).toBe(1)
    usage(h, 100)
    expect(count()).toBe(2)
    usage(h, 5)
    usage(h, 85)
    expect(count()).toBe(3)
    h.run({ type: 'profile.newQuotaWindow', id: 'gemini-personal' })
    usage(h, 100)
    expect(count()).toBe(4)
    expect(ofType(h, 'usage.threshold')[0]?.reasonCode).toBe('usage-100')
  })
})

describe('server outages', () => {
  const set = (h: Harness, status: 'connected' | 'offline' | 'disabled') =>
    h.run({ type: 'server.setStatus', id: 'design', status })

  it('waits for 60 continuous seconds and re-arms on recovery', () => {
    const h = createHarness()
    set(h, 'offline')
    h.wait(59_000)
    h.run({ type: 'clock.tick' })
    set(h, 'connected')
    h.wait(60_000)
    h.run({ type: 'clock.tick' })
    expect(ofType(h, 'mcp.disconnected')).toHaveLength(0)
    for (const expected of [1, 2]) {
      set(h, 'offline')
      h.wait(60_000)
      h.run({ type: 'clock.tick' })
      h.run({ type: 'clock.tick' })
      expect(ofType(h, 'mcp.disconnected')).toHaveLength(expected)
      set(h, 'connected')
    }
    expect(ofType(h, 'mcp.disconnected').every((n) => n.resolvedAt !== null)).toBe(true)
  })

  it('ignores a server someone disabled', () => {
    const h = createHarness()
    set(h, 'disabled')
    set(h, 'offline')
    h.wait(120_000)
    h.run({ type: 'clock.tick' })
    expect(ofType(h, 'mcp.disconnected')).toHaveLength(0)
  })
})

describe('preferences and templates', () => {
  it('uses the nearest override unless the channel is off', () => {
    const h = createHarness()
    h.run({
      type: 'preferences.factory',
      factoryId: 'coding',
      event: 'run.failed',
      channel: 'email',
      value: false,
    })
    h.run({
      type: 'preferences.factory',
      factoryId: 'video',
      event: 'run.succeeded',
      channel: 'email',
      value: true,
    })
    const enabled = (type: NotificationType, factoryId: string | null) =>
      effectiveSetting(h.state.preferences, 'email', type, factoryId).enabled
    expect(enabled('run.failed', 'coding')).toBe(false)
    expect(enabled('run.failed', 'video')).toBe(true)
    expect(enabled('run.succeeded', 'video')).toBe(true)
    expect(enabled('run.succeeded', 'coding')).toBe(false)
    const id = h.run({ type: 'run.start', factoryId: 'coding', scenario: 'failing-tests' })
    h.settle(id)
    expect(ofType(h, 'run.failed')).toHaveLength(2)
    expect(h.state.emailPreviews).toEqual([])
    h.run({ type: 'preferences.channel', channel: 'email', enabled: false })
    expect(enabled('run.succeeded', 'video')).toBe(false)
  })

  it('queues nothing when email mode is off', () => {
    const h = createHarness('off')
    h.settle(h.run({ type: 'run.start', factoryId: 'coding', scenario: 'failing-tests' }))
    expect(ofType(h, 'run.failed')).toHaveLength(2)
    expect(h.state.emailPreviews).toEqual([])
  })

  it('escapes scope names and ignores unknown reason text', () => {
    const mail = renderEmail({
      type: 'run.failed',
      scope: '<script>alert(1)</script>\r\nBcc: x',
      reasonCode: 'secret-stack-trace',
      at: START,
    })
    expect(mail.subject).toBe('[Relay] <script>alert(1)</script> Bcc: x · Run failed')
    expect(mail.html).not.toContain('<script')
    expect(mail.html + mail.text).not.toContain('secret-stack-trace')
    expect(mail.html).not.toMatch(/<img|http/)
    expect(mail.text).toContain('10:00 (Bangkok)')
  })
})

describe('configuration', () => {
  it('defaults to a preview demo and exposes nothing else', () => {
    expect(parseEnv({})).toEqual({
      capabilities: { mode: 'demo', emailMode: 'preview', emailWarning: null },
      supabase: null,
    })
    const { capabilities: parsed } = parseEnv({
      EMAIL_MODE: 'resend',
      RESEND_API_KEY: 'dummy-secret',
      NOTIFICATION_TO: 'dummy@example.test',
    })
    expect(parsed.emailMode).toBe('off')
    expect(parsed.emailWarning).toContain('EMAIL_MODE=resend')
    expect(JSON.stringify(parsed)).not.toMatch(/dummy/)
  })
  it('opens Supabase only with a complete, safe configuration', () => {
    const complete = {
      NEXT_PUBLIC_RELAY_MODE: 'supabase',
      APP_ORIGIN: 'https://relay.example.test',
      NEXT_PUBLIC_SUPABASE_URL: 'https://project.example.test',
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_test',
    }
    expect(parseEnv(complete).supabase?.appOrigin).toBe('https://relay.example.test')
    expect(JSON.stringify(parseEnv(complete).capabilities)).not.toContain('sb_publishable')
    expect(() => parseEnv({ NEXT_PUBLIC_RELAY_MODE: 'live' })).toThrow(/demo or supabase/)
    for (const [name, value] of [
      ['APP_ORIGIN', ''],
      ['APP_ORIGIN', 'http://relay.example.test'],
      ['NEXT_PUBLIC_SUPABASE_URL', 'https://project.example.test/rest'],
      ['NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'sb_secret_test'],
    ] as const) {
      expect(() => parseEnv({ ...complete, [name]: value })).toThrow(name)
    }
  })
  it('maps only known preview fragments', () => {
    expect(routeFromHash('#factory/video/Workflow')).toBe('/factories/video/workflow')
    expect(routeFromHash('#factories')).toBe('/factories')
    for (const bad of [
      '#factory/other',
      '#//evil.test',
      '#constructor',
      '',
      '#factory/video/../x',
    ]) {
      expect(routeFromHash(bad), bad).toBeNull()
    }
  })
})
