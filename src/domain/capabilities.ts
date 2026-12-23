import type { CapabilityDefinition, ModelDefinition, PortType } from './models'

/** The catalog is data. A new capability needs an entry here, not a new code path. */
export const capabilities: CapabilityDefinition[] = [
  {
    id: 'text.generate',
    label: 'Write text',
    accepts: ['text', 'research', 'sources', 'code', 'document'],
    produces: 'text',
  },
  { id: 'research.collect', label: 'Research', accepts: ['text', 'sources'], produces: 'research' },
  { id: 'code.generate', label: 'Write code', accepts: ['text'], produces: 'code' },
  { id: 'code.review', label: 'Review code', accepts: ['code'], produces: 'review' },
  { id: 'image.generate', label: 'Create images', accepts: ['text'], produces: 'image' },
  { id: 'speech.synthesize', label: 'Synthesize speech', accepts: ['text'], produces: 'audio' },
  { id: 'music.generate', label: 'Create music', accepts: ['text'], produces: 'audio' },
  { id: 'video.generate', label: 'Create video', accepts: ['image', 'text'], produces: 'video' },
  {
    id: 'audio.transcribe',
    label: 'Transcribe audio',
    accepts: ['audio', 'video'],
    produces: 'text',
  },
  { id: 'text.translate', label: 'Translate text', accepts: ['text'], produces: 'text' },
]

export const findCapability = (id: string) => capabilities.find((c) => c.id === id)

/** Explains why a model cannot take a stage. An empty list means it fits. */
export function modelMismatch(
  model: ModelDefinition,
  capabilityId: string,
  incoming: PortType[] = [],
): string[] {
  const capability = findCapability(capabilityId)
  if (!capability) return [`“${capabilityId}” is not in the capability catalog.`]
  const reasons: string[] = []
  if (!model.enabled) reasons.push(`${model.name} is disabled.`)
  if (!model.capabilities.includes(capabilityId)) {
    reasons.push(`${model.name} does not support “${capability.label}”.`)
  }
  if (!model.outputKinds.includes(capability.produces)) {
    reasons.push(`${model.name} cannot produce ${capability.produces}.`)
  }
  const unsupported = [...new Set(incoming)].filter(
    (port) => capability.accepts.includes(port) && !model.inputKinds.includes(port),
  )
  if (unsupported.length > 0) reasons.push(`${model.name} cannot read ${unsupported.join(', ')}.`)
  return reasons
}

/** Input and output kinds implied by a set of capabilities, used as form defaults. */
export function kindsFor(capabilityIds: string[]): { inputs: PortType[]; outputs: PortType[] } {
  const chosen = capabilities.filter((c) => capabilityIds.includes(c.id))
  return {
    inputs: [...new Set(chosen.flatMap((c) => c.accepts))],
    outputs: [...new Set(chosen.map((c) => c.produces))],
  }
}
