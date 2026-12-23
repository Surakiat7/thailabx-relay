import { providerName } from '@/config/providers'
import * as accounts from '@/domain/accounts'
import type { RunnerServices } from '@/domain/adapters'
import { recommend } from '@/domain/advisor'
import * as catalog from '@/domain/catalog'
import * as factory from '@/domain/factory'
import {
  createHandoff,
  transferOutput,
  type HandoffRequest,
  type TransferRequest,
} from '@/domain/handoff'
import { addItem, updateItem, type NewItem } from '@/domain/items'
import {
  nextId,
  type AgentRole,
  type EventPreference,
  type ItemContent,
  type McpServer,
  type NotificationType,
  type RunScenario,
  type Stage,
  type WidgetInstance,
  type WorkspaceState,
} from '@/domain/models'
import { resolveNotifications, setUsage, startQuotaWindow } from '@/domain/notification-policy'
import { fail, ok, type Result } from '@/domain/result'
import { findTool } from '@/domain/workflow'
import * as runner from '@/domain/workflow-runner'

export type WorkspaceCommand =
  | { type: 'profile.add'; providerId: string; label: string; usage: number | null }
  | { type: 'profile.edit'; id: string; label: string; usage: number | null }
  | { type: 'profile.select'; id: string }
  | { type: 'profile.remove'; id: string }
  | { type: 'profile.newQuotaWindow'; id: string }
  | { type: 'item.add'; items: NewItem[] }
  | { type: 'item.update'; id: string; title: string; content: ItemContent; aliases?: string[] }
  | { type: 'item.remove'; id: string }
  | { type: 'handoff.create'; request: HandoffRequest }
  | { type: 'handoff.transfer'; request: TransferRequest }
  | { type: 'model.add'; input: catalog.ModelInput }
  | { type: 'model.update'; id: string; input: catalog.ModelInput }
  | { type: 'model.setEnabled'; id: string; enabled: boolean }
  | { type: 'role.add'; input: Omit<AgentRole, 'id'> }
  | { type: 'server.setStatus'; id: string; status: McpServer['status'] }
  | { type: 'server.setSimulation'; id: string; simulation: McpServer['simulation'] }
  | { type: 'server.test'; id: string }
  | { type: 'grant.set'; factoryId: string; stageId: string; toolId: string; granted: boolean }
  | { type: 'factory.create'; template: factory.FactoryTemplate; title: string }
  | { type: 'factory.duplicate'; id: string }
  | { type: 'factory.import'; text: string }
  | { type: 'factory.update'; id: string; details: factory.FactoryDetails }
  | { type: 'factory.archive'; id: string; archived: boolean }
  | { type: 'factory.reviewBindings'; id: string }
  | { type: 'layout.apply'; id: string; widgets: WidgetInstance[] }
  | { type: 'workflow.draft'; id: string; stages: Stage[] | null }
  | { type: 'workflow.save'; id: string }
  | { type: 'content.notes'; id: string; notes: string }
  | { type: 'content.script'; id: string; script: string }
  | { type: 'content.caption'; id: string; sceneId: string; caption: string }
  | { type: 'content.rerunScene'; id: string; sceneId: string }
  | { type: 'content.thumbnail'; id: string; sceneId: string }
  | { type: 'content.checklist'; id: string; entryId: string; done: boolean }
  | { type: 'content.addSource'; id: string; title: string; summary: string }
  | { type: 'run.start'; factoryId: string; scenario: RunScenario }
  | { type: 'run.retry'; id: string }
  | { type: 'run.continue'; id: string }
  | { type: 'run.cancel'; id: string }
  | { type: 'approval.decide'; id: string; decision: 'approved' | 'rejected' }
  | { type: 'notification.read'; ids: string[] | 'all' }
  | { type: 'preferences.channel'; channel: 'inApp' | 'email'; enabled: boolean }
  | {
      type: 'preferences.event'
      event: NotificationType
      channel: 'inApp' | 'email'
      enabled: boolean
    }
  | {
      type: 'preferences.factory'
      factoryId: string
      event: NotificationType
      channel: keyof EventPreference
      value: boolean | null
    }
  | { type: 'clock.tick' }

export type CommandOutcome = { state: WorkspaceState; result: Result<string> }

/**
 * The only way workspace state changes. Work happens on a private copy, so a
 * rejected command returns the original object and leaves nothing half-applied.
 */
export function applyCommand(
  current: WorkspaceState,
  command: WorkspaceCommand,
  at: number,
  services: RunnerServices,
): CommandOutcome {
  const state = structuredClone(current)
  const issuesBefore = recommend(state, providerName).map((r) => r.key)
  const result = execute(state, command, at, services)
  if (!result.ok) return { state: current, result }
  const issuesAfter = new Set(recommend(state, providerName).map((r) => r.key))
  const cleared = new Set(issuesBefore.filter((key) => !issuesAfter.has(key)))
  if (cleared.size > 0) {
    resolveNotifications(
      state,
      (target) =>
        (target.kind === 'account' && cleared.has(`high-usage:${target.profileId}`)) ||
        (target.kind === 'trace' && cleared.has(`failed-trace:${target.traceId}`)),
      at,
    )
  }
  return { state, result }
}

const missing = fail('This record no longer exists.')

function execute(
  state: WorkspaceState,
  command: WorkspaceCommand,
  at: number,
  services: RunnerServices,
): Result<string> {
  const findFactory = (id: string) => state.factories.find((f) => f.id === id)
  switch (command.type) {
    case 'profile.add': {
      const added = accounts.addProfile(state, command, at)
      if (added.ok)
        setUsage(state, added.value, command.usage, at, providerName(command.providerId))
      return added
    }
    case 'profile.edit': {
      const renamed = accounts.renameProfile(state, command.id, command.label, at)
      const profile = state.profiles.find((p) => p.id === command.id)
      if (renamed.ok && profile)
        setUsage(state, profile.id, command.usage, at, providerName(profile.providerId))
      return renamed
    }
    case 'profile.select':
      return accounts.selectProfile(state, command.id)
    case 'profile.remove': {
      const removed = accounts.removeProfile(state, command.id)
      if (removed.ok) {
        resolveNotifications(state, (t) => t.kind === 'account' && t.profileId === command.id, at)
      }
      return removed
    }
    case 'profile.newQuotaWindow': {
      const profile = state.profiles.find((p) => p.id === command.id)
      if (!profile) return missing
      startQuotaWindow(state, command.id, at)
      setUsage(state, command.id, 0, at, providerName(profile.providerId))
      return ok(command.id)
    }
    case 'item.add': {
      let last: Result<string> = fail('Nothing to save.')
      for (const input of command.items) {
        last = addItem(state, input, at)
        if (!last.ok) return last
      }
      return last
    }
    case 'item.update':
      return updateItem(state, command.id, command, at)
    case 'item.remove':
      if (!state.items.some((i) => i.id === command.id)) return missing
      state.items = state.items.filter((i) => i.id !== command.id)
      return ok(command.id)
    case 'handoff.create':
      return createHandoff(state, command.request, at)
    case 'handoff.transfer':
      return transferOutput(state, command.request, at)
    case 'model.add':
      return catalog.addModel(state, command.input)
    case 'model.update':
      return catalog.updateModel(state, command.id, command.input)
    case 'model.setEnabled': {
      const model = state.models.find((m) => m.id === command.id)
      if (!model) return missing
      model.enabled = command.enabled
      return ok(model.id)
    }
    case 'role.add':
      return catalog.addRole(state, command.input)
    case 'server.setStatus':
      return catalog.setServerStatus(state, command.id, command.status, at)
    case 'server.setSimulation':
    case 'server.test': {
      const server = state.servers.find((s) => s.id === command.id)
      if (!server) return missing
      if (command.type === 'server.setSimulation') server.simulation = command.simulation
      else server.lastCheckedAt = at
      return ok(server.id)
    }
    case 'grant.set': {
      const { factoryId, stageId, toolId } = command
      const stage = findFactory(factoryId)?.workflow.stages.find((s) => s.id === stageId)
      if (stage?.operation !== toolId || !findTool(state.servers, toolId)) {
        return fail('A permission can only cover a tool this step uses.')
      }
      state.grants = state.grants.filter((g) => g.factoryId !== factoryId || g.stageId !== stageId)
      if (command.granted) {
        state.grants.push({ id: nextId(state, 'grant'), factoryId, stageId, toolId, grantedAt: at })
      }
      return ok(stageId)
    }
    case 'factory.create':
      return factory.createFactory(state, command.template, command.title, at)
    case 'factory.duplicate':
      return factory.duplicateFactory(state, command.id, at)
    case 'factory.import':
      return factory.importFactory(state, command.text, at)
    case 'factory.update':
      return factory.updateFactory(state, command.id, command.details)
    case 'factory.archive': {
      const target = findFactory(command.id)
      if (!target) return missing
      target.archived = command.archived
      if (command.archived) {
        for (const run of state.runs) {
          if (run.factoryId === target.id && run.autoplay) runner.cancelRun(state, run.id, at)
        }
      }
      return ok(target.id)
    }
    case 'factory.reviewBindings': {
      const target = findFactory(command.id)
      if (!target) return missing
      target.bindingsReviewed = true
      return ok(target.id)
    }
    case 'layout.apply':
      return factory.applyLayout(state, command.id, command.widgets)
    case 'workflow.draft': {
      const target = findFactory(command.id)
      if (!target) return missing
      target.workflowDraft = command.stages
      return ok(target.id)
    }
    case 'workflow.save':
      return factory.saveWorkflow(state, command.id)
    case 'content.notes':
    case 'content.script':
    case 'content.caption':
    case 'content.rerunScene':
    case 'content.thumbnail':
    case 'content.checklist':
    case 'content.addSource':
      return editContent(state, command, at)
    case 'run.start':
      return runner.startRun(state, command.factoryId, command.scenario, at)
    case 'run.retry':
      return runner.retryRun(state, command.id, at)
    case 'run.continue':
      return runner.continueRun(state, command.id, at)
    case 'run.cancel':
      return runner.cancelRun(state, command.id, at)
    case 'approval.decide':
      return runner.decideApproval(state, command.id, command.decision, at)
    case 'notification.read':
      for (const notice of state.notifications) {
        if (command.ids === 'all' || command.ids.includes(notice.id)) notice.readAt ??= at
      }
      return ok('read')
    case 'preferences.channel':
      state.preferences.channels[command.channel] = command.enabled
      return ok(command.channel)
    case 'preferences.event':
      state.preferences.events[command.event][command.channel] = command.enabled
      return ok(command.event)
    case 'preferences.factory': {
      const byEvent = (state.preferences.factories[command.factoryId] ??= {})
      const preference = (byEvent[command.event] ??= {})
      if (command.value === null) delete preference[command.channel]
      else preference[command.channel] = command.value
      return ok(command.factoryId)
    }
    case 'clock.tick':
      catalog.announceOutages(state, at)
      for (const run of state.runs) {
        if (run.autoplay && run.state === 'running') runner.advanceRun(state, run.id, services, at)
      }
      return ok('tick')
  }
}

type ContentCommand = Extract<WorkspaceCommand, { type: `content.${string}` }>

function editContent(state: WorkspaceState, command: ContentCommand, at: number): Result<string> {
  const target = state.factories.find((f) => f.id === command.id)
  if (!target) return missing
  const { content } = target
  switch (command.type) {
    case 'content.notes':
      content.notes = command.notes.slice(0, 20_000)
      return ok(target.id)
    case 'content.script':
      if (!command.script.trim()) return fail('Write a script before saving.')
      if (command.script === content.script) return ok(target.id)
      content.script = command.script.slice(0, 20_000)
      content.scriptRevision += 1
      runner.invalidateOperations(state, target.id, ['review-script'], 'The script changed.', at)
      return ok(target.id)
    case 'content.addSource': {
      const title = command.title.trim()
      if (!title) return fail('Enter a source title.')
      content.sources.push({
        id: nextId(state, 'source'),
        title: title.slice(0, 120),
        summary: command.summary.trim().slice(0, 500),
        fictional: true,
      })
      return ok(target.id)
    }
    case 'content.checklist': {
      const entry = content.checklist.find((c) => c.id === command.entryId)
      if (!entry) return missing
      entry.done = command.done
      return ok(entry.id)
    }
    case 'content.thumbnail':
    case 'content.caption':
    case 'content.rerunScene': {
      const scene = content.scenes.find((s) => s.id === command.sceneId)
      if (!scene) return missing
      if (command.type === 'content.thumbnail') content.thumbnailSceneId = scene.id
      else if (command.type === 'content.caption') {
        if (command.caption === scene.caption) return ok(scene.id)
        scene.caption = command.caption.slice(0, 300)
        runner.invalidateOperations(
          state,
          target.id,
          ['assemble-timeline'],
          `The caption for “${scene.title}” changed.`,
          at,
        )
      } else {
        // Only this clip is made again. The other scenes keep their revision.
        scene.clipRevision += 1
        runner.invalidateOperations(
          state,
          target.id,
          ['assemble-timeline'],
          `“${scene.title}” has a new clip.`,
          at,
        )
      }
      return ok(scene.id)
    }
  }
}

/** Tells the provider whether a timer tick would change anything. */
export const needsTick = (state: WorkspaceState, now: number) =>
  state.runs.some((r) => r.autoplay && r.state === 'running') || catalog.hasDueOutage(state, now)
