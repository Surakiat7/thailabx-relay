import type { ModelDefinition, Stage, StageKind } from '@/domain/models'

export const stageKindLabels: Record<StageKind, string> = {
  model: 'AI model',
  mcp: 'MCP tool',
  approval: 'Human approval',
  manual: 'Manual task',
  output: 'Output',
}

export function stageWorker(stage: Stage, models: ModelDefinition[]): string {
  if (stage.kind === 'model') return models.find((m) => m.id === stage.modelId)?.name ?? 'No model'
  if (stage.kind === 'mcp') return stage.operation
  return stageKindLabels[stage.kind]
}
