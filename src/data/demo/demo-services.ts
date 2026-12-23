import type { McpClient, ModelAdapter, OutputComposer, RunnerServices } from '@/domain/adapters'
import type { FactoryContent, UsageUnits } from '@/domain/models'

const firstLine = (text: string) => text.trim().split('\n')[0]?.slice(0, 120) ?? ''

const patchText = (content: FactoryContent) =>
  content.tasks[0]?.diff
    .map((line) => ({ add: '+ ', remove: '- ', context: '  ' })[line.type] + line.text)
    .join('\n') ?? '// Sample patch'

const sourceList = (content: FactoryContent) =>
  content.sources.map((s, i) => `${i + 1}. ${s.title} (fictional) — ${s.summary}`).join('\n')

const usageByCapability: Record<string, UsageUnits> = {
  'text.generate': { tokens: 640 },
  'research.collect': { tokens: 1280 },
  'code.generate': { tokens: 1920 },
  'code.review': { tokens: 860 },
  'image.generate': { images: 3 },
  'speech.synthesize': { audioSeconds: 20 },
  'music.generate': { audioSeconds: 20 },
  'video.generate': { videoSeconds: 20 },
  'audio.transcribe': { tokens: 210 },
  'text.translate': { tokens: 240 },
}

/** Same request, same answer. Nothing leaves the browser. */
const models: ModelAdapter = {
  run({ stage, factory, brief, inputs }) {
    const { content } = factory
    const topic = firstLine(brief) || factory.title
    const generic = `Sample result for “${topic}”, based on ${inputs.map((i) => i.label).join(' and ') || 'the brief'}.`
    const outputs: Record<string, string> = {
      'text.generate': content.script || generic,
      'research.collect': content.sources.length
        ? `Notes from fictional sources about “${topic}”:\n${sourceList(content)}`
        : generic,
      'code.generate': patchText(content),
      'code.review': 'The change is small and focused. No blocking comments in this sample review.',
      'image.generate': content.scenes.map((s) => `${s.title}: still frame`).join('\n') || generic,
      'speech.synthesize': 'Visual-only narration track. No audio file was created.',
      'music.generate': 'Visual-only music track. No audio file was created.',
      'video.generate':
        content.scenes
          .map((s) => `${s.title}: simulated clip, revision ${s.clipRevision}`)
          .join('\n') || generic,
    }
    return {
      output: outputs[stage.operation] ?? generic,
      usage: usageByCapability[stage.operation] ?? {},
    }
  },
}

const mcp: McpClient = {
  call(server, tool, { factory, brief, attempt, scenario }) {
    if (server.simulation === 'malformed') return { ok: true, result: { unexpected: true } }
    if (tool.id === 'Repository.check_patch' && scenario === 'failing-tests' && attempt === 1) {
      return {
        ok: false,
        code: 'tests-failed',
        message:
          '1 of 4 checks failed: “redirects once after sign-in” expected 1 redirect, received 2.',
      }
    }
    const results: Record<string, { summary: string; body: string }> = {
      'Repository.read_issue': {
        summary: `Sample issue: ${firstLine(brief)}`,
        body: 'Signing in sends the person through the callback twice. Keep the first redirect only.',
      },
      'Repository.check_patch': { summary: '4 of 4 simulated checks passed.', body: '' },
      'Knowledge.list_sources': {
        summary: `${factory.content.sources.length} fictional sources found.`,
        body: sourceList(factory.content),
      },
      'Publishing.create_draft': {
        summary: 'Local publishing draft saved.',
        body: 'Simulation only. Nothing was uploaded.',
      },
    }
    return {
      ok: true,
      result: results[tool.id] ?? { summary: `${tool.name} returned a sample record.`, body: '' },
    }
  },
}

const composer: OutputComposer = {
  compose(run, factory) {
    const { content } = factory
    const operations = run.stages.map((s) => s.stage.operation)
    const topic = firstLine(run.brief) || run.title
    const steps = run.stages.map((s) => `- ${s.stage.label}: done`).join('\n')
    const sources = content.sources.length
      ? `\n\n## Sources (fictional samples)\n\n${sourceList(content)}`
      : ''
    if (operations.includes('pull-request-draft')) {
      const summary = `Release summary: “${topic}”. People now reach their workspace with a single redirect after signing in. Simulated checks and review passed.`
      return {
        title: `Pull request draft: ${topic}`,
        summary,
        body: `${summary}\n\n## Steps\n\n${steps}\n\n## Patch\n\n${patchText(content)}`,
      }
    }
    if (operations.includes('Publishing.create_draft')) {
      const summary = `Video draft: “${topic}”. ${content.scenes.length} scenes, ${content.durationSec} seconds, vertical 9:16.`
      const captions = content.scenes
        .map((s) => `${s.startSec}–${s.endSec}s ${s.title}: ${s.caption}`)
        .join('\n')
      return {
        title: `Video draft: ${topic}`,
        summary,
        body: `${summary}\n\nThis is a plan with captions. No video was rendered.\n\n## Captions\n\n${captions}`,
      }
    }
    const summary = `Report draft: “${topic}”. Sample findings for layout and workflow testing only.`
    return {
      title: `Report: ${topic}`,
      summary,
      body: `${summary}\n\n## Notes\n\n${content.notes || 'No notes yet.'}${sources}\n\n## Steps\n\n${steps}`,
    }
  },
}

export const demoServices: RunnerServices = { models, mcp, composer }
