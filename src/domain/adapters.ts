import type { FactoryInstance, McpServer, McpTool, Run, Stage, UsageUnits } from './models'

export type StageRequest = {
  stage: Stage
  factory: FactoryInstance
  brief: string
  inputs: { label: string; output: string }[]
  attempt: number
}

/** Programmatic model access. Unrelated to the account profiles people sign in with. */
export interface ModelAdapter {
  run(request: StageRequest): { output: string; usage: UsageUnits }
}

export type McpFailure = 'server-offline' | 'tests-failed'

/** One client per server. Results stay `unknown` until the runner validates them. */
export interface McpClient {
  call(
    server: McpServer,
    tool: McpTool,
    request: StageRequest & { scenario: Run['scenario'] },
  ): { ok: true; result: unknown } | { ok: false; code: McpFailure; message: string }
}

export interface OutputComposer {
  compose(run: Run, factory: FactoryInstance): { title: string; summary: string; body: string }
}

export type RunnerServices = { models: ModelAdapter; mcp: McpClient; composer: OutputComposer }
