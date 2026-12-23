import { routes } from '@/config/routes'
import type { NotificationTarget, NotificationType, WorkspaceState } from '@/domain/models'

export const eventLabels: Record<NotificationType, string> = {
  'run.failed': 'Run failed',
  'approval.requested': 'Approval needed',
  'usage.threshold': 'Usage threshold reached',
  'mcp.disconnected': 'MCP server disconnected',
  'run.succeeded': 'Output ready',
}
export const eventActions: Record<NotificationType, string> = {
  'run.failed': 'View trace',
  'approval.requested': 'Review step',
  'usage.threshold': 'View account',
  'mcp.disconnected': 'View server',
  'run.succeeded': 'View output',
}

/** Returns null when the record is gone, so the interface can say so instead of opening a dead link. */
export function targetHref(target: NotificationTarget, state: WorkspaceState): string | null {
  switch (target.kind) {
    case 'trace':
      return state.traces.some((t) => t.id === target.traceId)
        ? routes.traces({ trace: target.traceId, span: target.spanId })
        : null
    case 'approval':
      return state.runs.some((r) => r.id === target.runId)
        ? routes.run(target.factoryId, target.runId)
        : null
    case 'account':
      return state.profiles.some((p) => p.id === target.profileId)
        ? routes.accounts(target.profileId)
        : null
    case 'server':
      return state.servers.some((s) => s.id === target.serverId)
        ? routes.mcp(target.serverId)
        : null
    case 'output':
      return state.outputs.some((o) => o.id === target.outputId)
        ? routes.output(target.factoryId, target.outputId)
        : null
  }
}
