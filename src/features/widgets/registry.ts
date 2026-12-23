import {
  ActivityIcon,
  BookOpenIcon,
  BotIcon,
  CaptionsIcon,
  CheckCheckIcon,
  ClapperboardIcon,
  ClipboardListIcon,
  CodeIcon,
  CoinsIcon,
  FileTextIcon,
  FlaskConicalIcon,
  GalleryVerticalEndIcon,
  GaugeIcon,
  ImageIcon,
  ListChecksIcon,
  ListTodoIcon,
  MicIcon,
  NotebookPenIcon,
  SmartphoneIcon,
  TimerIcon,
  TriangleAlertIcon,
  WorkflowIcon,
  type LucideIcon,
} from 'lucide-react'
import type { ComponentType } from 'react'
import type { WidgetInstance, WidgetKind } from '@/domain/models'
import { CodeChangesWidget, TaskQueueWidget, TestResultsWidget } from './coding-widgets'
import type { WidgetProps } from './dashboard-context'
import {
  AccountUsageWidget,
  ApprovalQueueWidget,
  ErrorListWidget,
  ModelAssignmentWidget,
  NotesWidget,
  OutputGalleryWidget,
  ProjectBriefWidget,
  RunTimelineWidget,
  TokenUsageWidget,
  WorkflowWidget,
} from './shared-widgets'
import {
  CaptionsWidget,
  ReleaseChecklistWidget,
  ScriptWidget,
  SourcesWidget,
  StoryboardWidget,
  ThumbnailsWidget,
  TimelineWidget,
  VideoPreviewWidget,
  VoiceTrackWidget,
} from './video-widgets'

type Binding = WidgetInstance['binding']
export type WidgetDefinition = {
  label: string
  icon: LucideIcon
  defaultSpan: number
  minSpan: number
  bindings: Binding[]
  /** Settings this widget reads, so the editor never offers one that does nothing. */
  options: ('limit' | 'filter' | 'view')[]
  Renderer: ComponentType<WidgetProps>
}

const define = (
  label: string,
  icon: LucideIcon,
  [defaultSpan, minSpan]: [number, number],
  Renderer: ComponentType<WidgetProps>,
  options: WidgetDefinition['options'] = [],
  bindings: Binding[] = ['factory'],
): WidgetDefinition => ({ label, icon, defaultSpan, minSpan, Renderer, options, bindings })

const both: Binding[] = ['factory', 'workspace']

/** Components live here, outside saved configuration. A layout file can only name one of these kinds. */
export const widgetRegistry: Record<WidgetKind, WidgetDefinition> = {
  'task-queue': define('Task queue', ListTodoIcon, [4, 3], TaskQueueWidget, [
    'limit',
    'filter',
    'view',
  ]),
  'code-changes': define('Code changes', CodeIcon, [8, 5], CodeChangesWidget, ['view']),
  'test-results': define('Test results', FlaskConicalIcon, [4, 3], TestResultsWidget, [
    'limit',
    'view',
  ]),
  workflow: define('Workflow', WorkflowIcon, [8, 4], WorkflowWidget),
  storyboard: define('Storyboard', ClapperboardIcon, [8, 6], StoryboardWidget, ['limit', 'view']),
  'video-preview': define('Video preview', SmartphoneIcon, [4, 3], VideoPreviewWidget),
  timeline: define('Timeline', TimerIcon, [8, 5], TimelineWidget),
  'voice-track': define('Voice track', MicIcon, [4, 3], VoiceTrackWidget),
  captions: define('Captions', CaptionsIcon, [4, 3], CaptionsWidget, ['limit']),
  script: define('Hooks and script', FileTextIcon, [6, 4], ScriptWidget),
  thumbnails: define('Thumbnails', ImageIcon, [4, 3], ThumbnailsWidget),
  'release-checklist': define('Release checklist', ListChecksIcon, [4, 3], ReleaseChecklistWidget),
  'project-brief': define('Project brief', ClipboardListIcon, [6, 3], ProjectBriefWidget),
  sources: define('Sources', BookOpenIcon, [6, 4], SourcesWidget, ['limit']),
  notes: define('Notes', NotebookPenIcon, [6, 3], NotesWidget),
  'run-timeline': define(
    'Runs',
    ActivityIcon,
    [6, 4],
    RunTimelineWidget,
    ['limit', 'filter'],
    both,
  ),
  'output-gallery': define(
    'Output gallery',
    GalleryVerticalEndIcon,
    [6, 4],
    OutputGalleryWidget,
    ['limit', 'view'],
    both,
  ),
  'approval-queue': define(
    'Review queue',
    CheckCheckIcon,
    [4, 3],
    ApprovalQueueWidget,
    ['limit'],
    both,
  ),
  'account-usage': define(
    'Account usage',
    GaugeIcon,
    [4, 3],
    AccountUsageWidget,
    ['limit'],
    ['workspace'],
  ),
  'error-list': define('Errors', TriangleAlertIcon, [4, 3], ErrorListWidget, ['limit'], both),
  'token-usage': define('Usage by unit', CoinsIcon, [4, 3], TokenUsageWidget, [], both),
  'model-assignment': define('Model assignments', BotIcon, [4, 3], ModelAssignmentWidget, [
    'limit',
  ]),
}

export const widgetTitle = (widget: WidgetInstance) =>
  widget.title || widgetRegistry[widget.kind].label
