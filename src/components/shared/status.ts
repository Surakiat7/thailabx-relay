import type { Approval, McpServer, RunState, StageRunState, TraceStatus } from '@/domain/models'

export type StatusValue = RunState | StageRunState | TraceStatus | McpServer['status']
export type ApprovalState = Approval['state']
