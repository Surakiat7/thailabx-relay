'use client'

import { PauseIcon, PlayIcon, RefreshCwIcon } from 'lucide-react'
import { useState } from 'react'
import { CheckField, TextAreaField, TextField } from '@/components/shared/fields'
import { EmptyState } from '@/components/shared/page'
import { Button } from '@/components/ui/button'
import type { Scene } from '@/domain/models'
import { cn } from '@/lib/utils'
import { useCommand, useWorkspace } from '@/state/workspace-provider'
import { sceneAt, useDashboard, type WidgetProps } from './dashboard-context'

const descriptions = [
  'Bangkok street at sunrise',
  'People cycling through Bangkok',
  'Bangkok riverside in the evening',
]

/** Shows one strip of the shared sheet. The strip keeps its shape and the frame crops it. */
export function SceneImage({ scene, className }: { scene: Scene; className?: string }) {
  return (
    <div
      role="img"
      aria-label={descriptions[scene.spriteColumn] ?? scene.title}
      className={cn('relative overflow-hidden', className)}
    >
      <div
        className="absolute inset-x-0 top-1/2 aspect-[1619/2913] -translate-y-1/2 bg-[url(/bangkok.webp)] bg-size-[300%_100%]"
        style={{ backgroundPosition: `${scene.spriteColumn * 50}% 0` }}
      />
    </div>
  )
}

const NoScenes = () => (
  <EmptyState title="No scenes yet">Scenes come with the Video Content template.</EmptyState>
)
const seconds = (n: number) => `0:${String(Math.floor(n)).padStart(2, '0')}`

export function StoryboardWidget({ widget, factory }: WidgetProps) {
  const { state } = useWorkspace()
  const command = useCommand()
  const { playhead, seek } = useDashboard()
  const { scenes } = factory.content
  if (scenes.length === 0) return <NoScenes />
  const selected = sceneAt(scenes, playhead)
  const canRerun = state.runs.some(
    (r) =>
      r.factoryId === factory.id &&
      r.stages.some((s) => s.stage.operation === 'video.generate' && s.outputRevision > 0),
  )
  return (
    <ol className="grid gap-4 cards:grid-cols-3">
      {scenes.slice(0, widget.limit).map((scene) => (
        <li
          key={scene.id}
          data-scene={scene.id}
          className={cn(
            'grid min-w-0 content-start gap-2.5 rounded-lg border p-2.5',
            selected?.id === scene.id && 'border-primary bg-accent',
          )}
        >
          <button
            type="button"
            aria-pressed={selected?.id === scene.id}
            onClick={() => seek(scene.startSec)}
            className="grid gap-2 rounded-md text-left"
          >
            <SceneImage scene={scene} className="aspect-[4/3] rounded-md" />
            <span className="flex flex-wrap justify-between gap-x-2">
              <span className="font-medium wrap-anywhere">{scene.title}</span>
              <span className="text-xs text-muted-foreground tabular-nums">
                {scene.startSec}–{scene.endSec}s
              </span>
            </span>
          </button>
          {widget.view === 'detailed' && (
            <TextAreaField
              label="Caption"
              aria-label={`Caption for ${scene.title}`}
              rows={3}
              maxLength={300}
              value={scene.caption}
              onChange={(e) =>
                command({
                  type: 'content.caption',
                  id: factory.id,
                  sceneId: scene.id,
                  caption: e.target.value,
                })
              }
            />
          )}
          <Button
            variant="outline"
            size="sm"
            disabled={!canRerun}
            title={canRerun ? undefined : 'Run the workflow first'}
            aria-label={`Remake clip for ${scene.title}`}
            onClick={() =>
              command(
                { type: 'content.rerunScene', id: factory.id, sceneId: scene.id },
                `New simulated clip for “${scene.title}”`,
              )
            }
          >
            <RefreshCwIcon /> Remake clip
          </Button>
          <span className="text-xs text-muted-foreground">Clip version {scene.clipRevision}</span>
        </li>
      ))}
    </ol>
  )
}

export function VideoPreviewWidget({ factory }: WidgetProps) {
  const { playhead, playing, setPlaying } = useDashboard()
  const scene = sceneAt(factory.content.scenes, playhead)
  if (!scene) return <NoScenes />
  return (
    <div className="mx-auto grid w-full max-w-64 gap-3">
      <div className="relative">
        <SceneImage scene={scene} className="aspect-[9/16] rounded-xl" />
        <p
          data-testid="preview-caption"
          className="absolute inset-x-3 bottom-5 rounded-md bg-black/70 px-3 py-2 text-center leading-relaxed font-medium text-white wrap-anywhere"
        >
          {scene.caption || '…'}
        </p>
      </div>
      <div className="flex items-center justify-between">
        <Button variant="outline" size="sm" onClick={() => setPlaying(!playing)}>
          {playing ? <PauseIcon /> : <PlayIcon />}
          {playing ? 'Pause' : 'Play'}
        </Button>
        <span className="text-xs text-muted-foreground tabular-nums">
          {seconds(playhead)} / {seconds(factory.content.durationSec)}
        </span>
      </div>
      <p className="text-xs text-muted-foreground">
        Still images with captions. No video was rendered.
      </p>
    </div>
  )
}

const waveform = Array.from(
  { length: 60 },
  (_, i) => 25 + Math.round(Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.31)) * 70),
)
const Waveform = ({ progress, className }: { progress: number; className?: string }) => (
  <div aria-hidden className={cn('flex items-center gap-px', className)}>
    {waveform.map((height, i) => (
      <span
        key={i}
        className={cn(
          'flex-1 rounded-full',
          i / waveform.length < progress ? 'bg-primary' : 'bg-input',
        )}
        style={{ height: `${height}%` }}
      />
    ))}
  </div>
)

export function TimelineWidget({ factory }: WidgetProps) {
  const { playhead, seek } = useDashboard()
  const { scenes, durationSec } = factory.content
  if (scenes.length === 0 || durationSec === 0) return <NoScenes />
  const percent = (value: number) => `${(value / durationSec) * 100}%`
  const selected = sceneAt(scenes, playhead)
  const track = (label: string, tone: string, text: (scene: Scene) => string) => (
    <div className="relative h-10">
      {scenes.map((scene) => (
        <button
          key={scene.id}
          type="button"
          aria-label={`${label}: ${scene.title}`}
          onClick={() => seek(scene.startSec)}
          style={{
            left: percent(scene.startSec),
            width: `calc(${percent(scene.endSec - scene.startSec)} - 3px)`,
          }}
          className={cn(
            'absolute inset-y-0 truncate rounded-md border px-2 text-left text-xs',
            tone,
            selected?.id === scene.id && 'border-primary',
          )}
        >
          {text(scene)}
        </button>
      ))}
    </div>
  )
  return (
    <div className="grid gap-2">
      <input
        type="range"
        aria-label="Playhead"
        aria-valuetext={`${playhead.toFixed(0)} seconds`}
        min={0}
        max={durationSec}
        step={0.25}
        value={playhead}
        onChange={(e) => seek(Number(e.target.value))}
        className="w-full accent-primary"
      />
      <div aria-hidden className="flex justify-between text-xs text-muted-foreground tabular-nums">
        {Array.from({ length: 6 }, (_, i) => (
          <span key={i}>{Math.round((durationSec / 5) * i)}s</span>
        ))}
      </div>
      <div className="relative grid gap-1.5">
        {track('Scene', 'bg-accent', (s) => s.title)}
        {track('Caption', 'bg-warning-soft', (s) => s.caption)}
        <Waveform progress={playhead / durationSec} className="h-10 rounded-md border px-2" />
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 w-0.5 bg-destructive"
          style={{ left: percent(playhead) }}
        />
      </div>
    </div>
  )
}

export function VoiceTrackWidget({ factory }: WidgetProps) {
  const { state } = useWorkspace()
  const { playhead } = useDashboard()
  const { durationSec } = factory.content
  const stage = factory.workflow.stages.find((s) => s.operation === 'speech.synthesize')
  if (!stage) return <EmptyState title="No narration step" />
  return (
    <div className="grid gap-3">
      <p>
        <span className="text-muted-foreground">Voice:</span>{' '}
        {state.models.find((m) => m.id === stage.modelId)?.name ?? 'No model'}
      </p>
      <Waveform progress={durationSec ? playhead / durationSec : 0} className="h-20" />
      <p className="text-xs text-muted-foreground">Visual only. There is no audio in this demo.</p>
    </div>
  )
}

export function CaptionsWidget({ widget, factory }: WidgetProps) {
  const { playhead, seek } = useDashboard()
  const { scenes } = factory.content
  if (scenes.length === 0) return <NoScenes />
  const selected = sceneAt(scenes, playhead)
  return (
    <ol className="grid gap-1">
      {scenes.slice(0, widget.limit).map((scene) => (
        <li key={scene.id}>
          <button
            type="button"
            onClick={() => seek(scene.startSec)}
            className={cn(
              'flex w-full gap-3 rounded-md px-2 py-2 text-left hover:bg-muted',
              selected?.id === scene.id && 'bg-accent',
            )}
          >
            <span className="shrink-0 text-xs leading-5 text-muted-foreground tabular-nums">
              {seconds(scene.startSec)}
            </span>
            <span className="min-w-0 wrap-anywhere">{scene.caption}</span>
          </button>
        </li>
      ))}
    </ol>
  )
}

export function ScriptWidget({ factory }: WidgetProps) {
  const { hooks, script, scriptRevision } = factory.content
  return <ScriptEditor key={scriptRevision} factoryId={factory.id} hooks={hooks} script={script} />
}

function ScriptEditor({
  factoryId,
  hooks,
  script,
}: {
  factoryId: string
  hooks: string[]
  script: string
}) {
  const command = useCommand()
  const [text, setText] = useState(script)
  return (
    <div className="grid gap-3">
      {hooks.length > 0 && (
        <div className="grid gap-1.5">
          <h3 className="text-xs font-medium text-muted-foreground">Hook ideas</h3>
          {hooks.map((hook) => (
            <button
              key={hook}
              type="button"
              onClick={() => setText((t) => [hook, ...t.split('\n').slice(1)].join('\n'))}
              className="rounded-md border px-3 py-2 text-left hover:bg-muted"
            >
              {hook}
            </button>
          ))}
        </div>
      )}
      <TextAreaField
        label="Script"
        rows={5}
        value={text}
        hint="Saving a new script means later steps need another run."
        onChange={(e) => setText(e.target.value)}
      />
      <Button
        className="justify-self-start"
        disabled={text === script}
        onClick={() =>
          command({ type: 'content.script', id: factoryId, script: text }, 'Script saved')
        }
      >
        Save script
      </Button>
    </div>
  )
}

export function ThumbnailsWidget({ factory }: WidgetProps) {
  const command = useCommand()
  const { scenes, thumbnailSceneId } = factory.content
  if (scenes.length === 0) return <NoScenes />
  return (
    <div role="group" aria-label="Thumbnail" className="grid grid-cols-3 gap-3">
      {scenes.map((scene) => (
        <button
          key={scene.id}
          type="button"
          aria-pressed={scene.id === thumbnailSceneId}
          onClick={() => command({ type: 'content.thumbnail', id: factory.id, sceneId: scene.id })}
          className={cn(
            'grid gap-1.5 rounded-lg border p-1.5 text-xs',
            scene.id === thumbnailSceneId && 'border-primary bg-accent',
          )}
        >
          <SceneImage scene={scene} className="aspect-[9/16] rounded-md" />
          {scene.id === thumbnailSceneId ? 'Chosen' : 'Choose'}
        </button>
      ))}
    </div>
  )
}

export function ReleaseChecklistWidget({ factory }: WidgetProps) {
  const command = useCommand()
  const { checklist } = factory.content
  if (checklist.length === 0) return <EmptyState title="No checklist" />
  return checklist.map((entry) => (
    <CheckField
      key={entry.id}
      label={entry.label}
      checked={entry.done}
      onChange={(done) =>
        command({ type: 'content.checklist', id: factory.id, entryId: entry.id, done })
      }
    />
  ))
}

export function SourcesWidget({ widget, factory }: WidgetProps) {
  const command = useCommand()
  const [title, setTitle] = useState('')
  const { sources } = factory.content
  return (
    <div className="grid gap-3">
      {sources.length === 0 && <p className="text-muted-foreground">No sources yet.</p>}
      <ul className="grid gap-2">
        {sources.slice(0, widget.limit).map((source) => (
          <li key={source.id}>
            <details className="rounded-lg border p-3">
              <summary className="font-medium wrap-anywhere">
                {source.title}{' '}
                <span className="ml-1 text-xs font-normal text-warning">Fictional</span>
              </summary>
              <p className="mt-2 text-muted-foreground wrap-anywhere">
                {source.summary || 'No summary.'}
              </p>
            </details>
          </li>
        ))}
      </ul>
      <form
        className="flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (
            command({
              type: 'content.addSource',
              id: factory.id,
              title,
              summary: 'Added by hand for this demo.',
            }).ok
          )
            setTitle('')
        }}
      >
        <TextField
          label="Add a sample source"
          className="flex-1"
          value={title}
          maxLength={120}
          onChange={(e) => setTitle(e.target.value)}
        />
        <Button type="submit" variant="outline">
          Add
        </Button>
      </form>
    </div>
  )
}
