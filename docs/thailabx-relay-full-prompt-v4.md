# Relay by thailabx • Factory Studio V4 • Full coding prompt

## Assignment

This is one self-contained assignment. Read sections 1–13 before coding. The demo includes the personal workspace, Factory Studio, AI models, simulated MCP servers, an in-app notification center and Resend email previews. Section 10 is a design plan only. Treat the private preview as the visual reference. The engineering requirements also include builder improvements to implement beyond the preview. Never assume those improvements already exist.

If you have the kit, read AGENTS.md and run `node scripts/check-kit.mjs` from the repository root to check assets and fixtures before scaffolding. This check is separate from application tests. Keep all supplied files. If you have only this Markdown, follow the inline specifications, embedded logo and default data. Use local placeholders for any missing artwork without blocking on login or asking for credentials.

Act as the accountable Engineering Manager and hands-on Staff Software Engineer for **Relay**, a personal AI workspace. Build the working project in the current repository. Recommended repository name is `thailabx-relay`. Use English for code, commit subjects, and interface copy to match the preview. Report progress and the final walkthrough in Thai. Explain unfamiliar short forms the first time you use them in user documentation.

**Identity.** Use the literal lowercase brand `thailabx`, product `Relay`, repository and package `thailabx-relay`, parent domain `thailabx.com` and planned web origin `https://relay.thailabx.com`. Preserve the original logo. These names do not imply any DNS setup or deployment.

**Current milestone — interactive demo only.** Deliver all demo workflows, tests and developer documentation in this run. The architecture must accommodate a future Supabase implementation. Section 10 is a design note for later work. Do not implement it, request credentials, modify cloud services, publish the repository or deploy anything during this assignment.

### The problem you must solve

JJ has projects spread across multiple Claude profiles and other AI tools. When one account reaches a limit, JJ needs to keep the work, open the latest saved artifact, add relevant context and continue with another authorized profile. The product succeeds if the original work remains findable, its authorship stays accurate and JJ can inspect exactly what would be carried forward.

When available, use the existing private Relay preview as a visual reference only. The name thailabx in this specification supersedes older branding. It may require its owner's login. Use the specifications and embedded logo below even if the link cannot be opened. Do not request access, extract browser state or block progress. When an existing preview checkout is available, preserve its visual behavior while splitting the implementation into maintainable features.

## 1. Operate in four roles

Use these as review perspectives within one accountable engineering effort.

| Responsibility | What you own | Required result |
| --- | --- | --- |
| Engineering Manager | Scope, product outcomes, dependencies, risk, milestones | Brief plan with deliverables and acceptance checks. Start coding after the plan. |
| Staff Engineer | Architecture, typed domain rules, interfaces, data ownership | A small modular app with a single source of truth. Document choices affecting future integration. |
| Product and Frontend Engineer | Reference fidelity, design tokens, responsive layout, accessibility, interaction quality | Complete keyboard-accessible workflows with realistic demo state. |
| Quality and Security Engineer | Independent review of assumptions, test design, regression checks | Run the quality gates, fix failures and report evidence and remaining limitations honestly. |

Start by inspecting the repository including applicable instructions, tracked files, Git status, framework configuration, lockfile and existing design system. Respect user edits. Preserve a compatible existing setup. Avoid overwriting a nonempty directory with a scaffolding command. If this prompt kit is the only content, initialize in a temporary sibling folder and merge only the intended scaffolding, or scaffold manually. Keep the kit and the brand asset intact.

Give a short implementation plan with risks, assumptions and order of work, then execute it without pausing for routine decisions. Complete a vertical slice first. Make account switching, opening a saved copy and creating a handoff work together before filling in secondary screens. Add tests alongside each slice. No empty pages, simulated engineering reports, fake successful network requests or dead controls.

## 2. Technical decisions

- Use a **single Next.js App Router application**, React, strict TypeScript, Tailwind CSS 4, shadcn/ui with Radix primitives, Lucide icons and Zod for runtime validation. Prefer a current patched stable Next.js 16 release compatible with the repository. Verify dependencies against the installed versions before using their APIs.
- On a fresh repo use Node.js 24 LTS (long-term support), pnpm and a committed lockfile. Pin the exact tested pnpm version in `packageManager`, record Node in `.nvmrc`, and declare compatible engines. Retain a working existing package manager if migrating. Use only one lockfile and adjust commands consistently.
- Install **all available shadcn/ui components** for the selected official registry and style into `src/components/ui`. For a fresh app initialize with the CLI and run `pnpm dlx shadcn@latest add --all` after confirming options. Select New York, neutral base, CSS variables and the Lucide icon set where supported. Check for conflicts before writes. Do not bulk overwrite local customizations. Record any actual registry failures or unavailable components. Install their required dependencies and type-check the entire collection.
- Import individual components where needed. Keep generated primitives separate from product-specific composites. Avoid a giant barrel import, duplicate button implementations and another full UI library. One shared set of semantic tokens controls typography, focus, radius, surfaces, spacing, status, shadows and motion.
- Use React Server Components for static route content and a small client-side workspace provider in the shared workspace layout. Isolate interactive controls and browser APIs in client components. Keep state across internal navigation. Initialize time-dependent demo fixtures once after hydration or pass a stable initial timestamp. Never generate random values in render.
- Use a reducer and selectors or the existing typed store for in-memory data. Keep search, filters and selected trace IDs in the URL where useful. Keep temporary form input inside forms. Avoid introducing a cache layer, second store or separate backend without a demonstrated need.
- Use Vitest and Testing Library for unit and component checks, Playwright for browser workflows, ESLint flat configuration, Prettier and strict type-checking. Prefer installed or self-hosted assets for fonts and icons. The demo must run without accounts, databases, Docker, paid services or runtime network calls to third parties.

## 3. Repository structure and ownership

Treat this as the target organization. Create files when they contain real behavior. Adapt aliases to an existing checkout without duplicating the app root.

```text
thailabx-relay/
  AGENTS.md
  START-HERE.md
  README.md
  scripts/check-kit.mjs
  examples/
    factories/
    model-catalog.json
    mcp-catalog.json
    recent-runs.json
    notification-policy.json
  .env.example
  .gitignore
  .nvmrc
  components.json
  package.json
  pnpm-lock.yaml
  next.config.ts
  tsconfig.json
  eslint.config.mjs
  vitest.config.ts
  playwright.config.ts
  public/
    relay.svg
    covers.webp
    bangkok.webp
    providers/
  src/
    app/
      layout.tsx
      globals.css
      (auth)/login/page.tsx
      (workspace)/
        layout.tsx
        page.tsx
        overview/page.tsx
        factories/page.tsx
        factories/new/page.tsx
        factories/[factoryId]/layout.tsx
        factories/[factoryId]/page.tsx
        factories/[factoryId]/workflow/page.tsx
        factories/[factoryId]/outputs/page.tsx
        factories/[factoryId]/runs/page.tsx
        factories/[factoryId]/settings/page.tsx
        models/page.tsx
        mcp/page.tsx
        accounts/page.tsx
        artifacts/page.tsx
        context/page.tsx
        wiki/page.tsx
        orchestrator/page.tsx
        traces/page.tsx
        advisor/page.tsx
        notifications/page.tsx
        settings/notifications/page.tsx
        settings/page.tsx
        error.tsx
        loading.tsx
      not-found.tsx
    components/
      ui/
      brand/relay-logo.tsx
      layout/
      shared/
    features/
      factories/
      factory-builder/
      model-catalog/
      mcp/
      workflows/
      widgets/
      accounts/
      artifacts/
      context/
      wiki/
      handoff/
      orchestration/
      traces/
      advisor/
      notifications/
      search/
    domain/
      models.ts
      workspace-repository.ts
      notification-policy.ts
      email-transport.ts
    data/
      demo/
        fixtures.ts
        demo-repository.ts
        preview-email-transport.ts
    state/
      workspace-provider.tsx
      workspace-reducer.ts
      selectors.ts
    config/
      env.ts
      routes.ts
      providers.ts
    lib/
      utils.ts
      format.ts
      validation/
  tests/
    e2e/
    fixtures/
  docs/
    architecture.md
    integrations.md
    thailabx-relay-full-prompt-v4.md
    environment.th.md
  .github/workflows/ci.yml
```

Keep route files thin. They compose feature views, read route state and set metadata. A feature can own `components/`, `hooks/`, `schemas.ts`, `selectors.ts`, `service.ts` and colocated tests as needed. Put cross-feature data types and contracts in the domain layer. Keep that layer independent of React, routing, UI and data clients. The repository interface exposes use cases such as listing profiles, obtaining a snapshot and saving a handoff. Only its demo implementation is needed now.

Use one authoritative collection for each entity. For example, a demo repository may create a validated seed and return domain changes which a reducer applies once. It must not maintain its own second mutable copy. Cross-feature actions go through typed commands or shared domain functions. Do not import another feature's private component tree. Centralize routes, provider metadata, error handling and any future transport. Avoid layers that merely forward a call.

### Conventions

Use kebab-case files and directories, PascalCase React components and type names, camelCase functions and variables, `useXxx` hooks, named exports except framework entry points, and `@/*` aliases. Use stable entity IDs as keys. Prefer discriminated unions and exhaustive switches. Validate unknown input at boundaries. Avoid explicit `any`, blanket lint suppressions, untyped casts and non-null assertions masking missing data. Separate business logic from presentation. Prefer clear domain names over catch-all service files. Keep comments focused on intent.

Use Conventional Commits with meaningful scopes such as `feat(handoff): preserve source snapshot in simulated sessions`, `fix(accounts): keep provider order stable on switch`, and `test(traces): cover overlapping spans`. Keep diffs focused. Suggest commit boundaries in your summary. Do not commit, push, reset, force-push or open a pull request unless the user requests it.

## 4. Brand and visual contract

Use the exact Relay logo from the reference. Write this one line as UTF-8 with a single trailing line feed to `public/relay.svg` if missing. If the kit supplies it, reuse it directly. Preserve the shape, blue, white, viewBox, corner radius and orientation. Exclude this file from formatting and SVG optimization. Use it for the sidebar, sign-in screen and document icon via the Next.js metadata icons configuration. Ignore or remove a freshly scaffolded default favicon if it shadows the brand. Keep the word “Relay” separate as live text.

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36" fill="none"><rect x="1" y="1" width="34" height="34" rx="10" fill="#315BFA"/><path d="m8 21 7-12h7l-7 12zM14 27l7-12h7l-7 12z" fill="white"/></svg>
```

Expected SHA-256 checksum for the 208-byte file is `cd08366dc12d9093da8d707bdb3c65f0594d6171bea041de30cafb2fd731d844`. Check with Node's built-in file and crypto libraries. Preserve line endings with a scoped `.gitattributes` rule. Use an empty alt text next to the wordmark and an accessible name when displayed alone.

| Element | Reference treatment |
| --- | --- |
| Canvas and surfaces | Light workspace #F8F9FC, white panels, #E3E7EE borders, restrained shadows, 14px card corners |
| Type | Locally bundled Inter Variable, Thai-capable fallback, ink #191F2D, secondary #646E81, 29px page title, 16px section titles, 14px controls, 12–13px secondary metadata |
| Brand | 33px sidebar mark, 24px bold Relay wordmark, thailabx workspace with Personal subtitle, JJ avatar and Demo mode |
| Primary action | #315CF6, white text, 36px desktop height, 8px radius. Use visible keyboard focus. |
| Layout | Fixed 224px desktop sidebar, 63px header, 34px horizontal padding, 24px vertical rhythm, content max width 1600px |
| Dashboard | Four equal account cards, 16px gaps. Under them a 1.88 to 1 graph and artifact split, 20px gap. Recent traces spans the full content width. |
| Diagram | Pale 15px dotted grid, smooth thin blue connectors, small port circles, animated dashes for running samples, blue central Layers node, white outer nodes and subtle shadows |

Keep the dashboard compact and readable. Match the sample at approximately 1348 × 926. Avoid a landing page, marketing hero, global gradients and crowded badges. Use correct provider logos from permitted local assets, include attribution where required and use a text fallback for an unknown provider. Never replace the Relay logo with a generic icon.

At approximately 1050px move to two account columns and a stacked graph. Below 820px use an accessible sidebar drawer. At 390px maintain two compact account cards per row when legible, reflow actions, prevent graph labels from colliding and allow table-only horizontal scrolling. Use a one-column fallback when needed. Handle long titles, Thai strings, zoom and reduced motion. All map actions need a keyboard equivalent.

## 5. Screens and interactions

### Workspace and overview

Open the Factory Studio gallery at `/` in demo mode. Set the document title to “Relay · thailabx”. The original Overview is at `/overview`. Start the sidebar with the brand and workspace chooser. Place Factory Studio, AI models and MCP servers under Studio. Place Overview, Accounts, Artifacts, Context and LLM Wiki under Workspace. Group Orchestrator, Agent traces and Advisor under Agents. Put Help & guides, Settings and the JJ demo profile at the bottom. Include sidebar collapse, breadcrumbs, search, notification bell and a mobile-visible Demo badge. Mount state above all these pages so internal navigation preserves the current workspace.

The Overview header reads “Your AI accounts, artifacts, and agent activity in one place.” Place Handoff and Add account at the right. Follow with AI accounts and Manage accounts, the orchestration map next to five recent artifacts, and Recent traces. Preserve this order and the direct path to handoff. “View all” links navigate to the relevant lists. All counts, recent rows, highlights and notifications derive from the same state.

### Accounts at `/accounts`

Group profiles by provider. Support add, edit, select and remove with confirmation. Disallow duplicate labels within one provider after trimming and case folding. If the last selected profile is removed, pick an available fallback for that provider or leave the provider empty. Preserve saved work and display its historical source label. Use human-readable account names. Email addresses, passwords, provider keys and tokens are unnecessary.

Seed the following fictional profiles. Keep provider order stable on switching.

| Provider | Selected profile | Sample usage | Alternate | Meter |
| --- | --- | --- | --- | --- |
| Claude | Personal | 82% | Work, 18% | #D97755 |
| ChatGPT | Work | 46% | Personal, 9% | #0EAA85 |
| Gemini | Personal | 63% | None | #4384F8 |
| Perplexity | Research | 28% | None | #14949D |

Click the label or overflow menu to open an account picker showing all profiles for that provider, usage, selected check, Add account and Prepare handoff. Add from this dialog preselects that provider. Selection changes only Relay's in-memory target. A usage value accepts 0 through 100 or unknown. Show unknown explicitly. Never imply usage is measured live. No login automation, cookie collection, limit circumvention or browser profile changes.

### Artifacts at `/artifacts`

Provide searchable, filterable rows with type icon, title, provider, originating profile, relative update time and saved-copy status. Open a detail dialog or side sheet showing content, copy, edit, delete and handoff. Allow a new text/code snapshot or an HTTPS reference. Reference-only items visibly say “Link only” and never claim a local copy. Handoff of a reference includes its link and a warning about source access. Any optional file selection stays in memory and requires an explicit user action. No URL fetch or remote preview.

Seed these items in this exact recency order with meaningful fictional content.

| Title | Origin | Age at initial load | Content |
| --- | --- | --- | --- |
| Dashboard layout.tsx | Claude Personal | 2 minutes | Small React dashboard layout with a responsive grid |
| API design spec.md | ChatGPT Work | 15 minutes | Paginated workspace artifact list contract |
| Auth flow.svg | Gemini Personal | 32 minutes | Non-executing source for a three-step login diagram |
| Usage analytics.py | Claude Personal | 1 hour | Average known usage, handling an empty list |
| Agent config.json | ChatGPT Work | 2 hours | Advisor with read-only context and wiki sources |

Render code, SVG and HTML as plain escaped text by default. Never execute imported scripts, components or Markdown HTML. If Markdown preview is added, sanitize it, restrict protocols and prevent remote image requests. Reject credential-bearing URLs and unsafe protocols. If supporting file import, cap total demo batch size at 3 MB before reading, validate formats, show actionable errors and avoid partial writes. Use fictional text only in tests.

### Context and LLM Wiki

At `/context` show notes, simulated sessions and saved handoffs with titles, searchable bodies, source and timestamp. Support create, inspect, edit, delete, copy and attach to handoff. The initial context “Relay design decisions” describes the profile boundary and links to `[[Session isolation]]`.

At `/wiki` provide searchable Markdown pages, linked notes and backlinks. Include “Session isolation” and “Handoff checklist”. Resolve `[[Page name]]`, aliases and optional .md suffixes consistently. Handle cycles, missing or ambiguous targets without silently selecting the wrong document. Open a linked page with one click. No recursive ingestion. LLM means large language model. This wiki is a collection of user-curated project knowledge.

### Handoff, the critical workflow

Offer a single reusable Handoff experience from Overview, switcher, artifact, context and wiki pages. A source detail action preselects that exact item. A candidate destination with the same provider and a different profile from the source is a good default. Keep the currently selected profile if it is already a valid different destination. The user can choose another provider or cancel.

1. Show source, target, usage, and checkboxes for artifacts, context and wiki pages. Provide a task/next-step field and a readable preview with character count. No implicit inclusion of unrelated material.
2. Compose a deterministic plain-text package with the requested goal, source metadata, each selected title, kind, version and content or link. Deduplicate by stable item ID. Include a warning for unavailable content. Do not invent missing context. Only copy after an explicit click.
3. Disable simulation until a valid destination and useful input exist. If a selected record changed, require the user to review the updated preview before confirming. Prevent duplicate submissions.
4. “Simulate handoff” creates one immutable handoff snapshot, selects the destination, and opens a new Context entry such as “Handoff to Claude · Work”. Preserve the exact reviewed content, source labels, versions, destination and time. If the user edits the resulting context note, keep the original handoff snapshot separately. No service is contacted. Cancel must have no side effects.

### Orchestrator and traces

At `/orchestrator` reuse the Overview map at larger size. Place Claude Code, Codex and Gemini CLI on the left, Orchestrator in the center, LLM Wiki and Advisor on the right. Use responsive SVG connectors and keyboard-operable labeled nodes. Map controls include zoom in, zoom out, fit and expand. Selecting an agent opens filtered traces. The center opens the orchestration view or a run list there. Wiki and Advisor navigate to their sections. Show a clear Demo label. Use subtle motion only when an example run is marked running.

At `/traces` show task, agent, status, duration, tokens and start time. Offer search, agent and status filters, clear filters, and an inspectable detail timeline with span names, parent, duration, result and relevant error text. Use a stable trace ID and distinct span IDs. Calculate elapsed time from bounds rather than summing parallel steps. Do not double-count tokens in child and parent spans.

Seed “Refactor authentication flow” by Claude Code running, “Review API endpoints” by Codex completed, “Update project knowledge” by Gemini CLI completed, and “Analyze test failures” by Claude Code failed. Give the running sample 4,280 reported tokens and the failure a meaningful authentication-fixture error. Use fixed sample timings and a controllable clock for tests. Trace detail should help JJ locate the failed step without reading the entire run.

### Advisor, global search and settings

At `/advisor` derive actionable suggestions locally from selected usage at or above 80%, link-only work, and failed traces. Each suggestion links directly to its profile picker, artifact or trace. Show why it appeared and what the user can do. Derive the Advisor sidebar count from those rules. Use section 12 for the separate bell unread count. The initial fixtures yield two suggestions. Switching Claude to Work removes the high-usage suggestion. Show an empty state when all issues are resolved.

Global search opens via Ctrl+K on Windows/Linux or Command+K on macOS and searches accounts, artifacts, context, wiki and traces. Provide keyboard navigation, Escape, focus restoration and an empty result. Settings includes Reset demo and a Google sign-in preview at `/login`. Mark the Google button as a simulation before interaction. It returns to the dashboard without collecting information. Refreshing a page creates a fresh demo. Internal links preserve the current session.

## 6. Domain invariants

Use strongly typed records with stable IDs. Resolve entities by ID rather than labels. Keep explicit origin metadata even if an account is later renamed or removed.

| Model | Essential properties and rules |
| --- | --- |
| Workspace | ID, display name, demo flag, active profile by provider |
| AccountProfile | ID, workspace ID, provider ID, label, optional manual usage, updated time |
| WorkspaceItem | ID, workspace ID, kind, title, text or reference, origin snapshot, version, created and updated times |
| Handoff | ID, destination profile snapshot, goal, ordered source snapshots, reviewed text, time |
| AgentRun | ID, task, agent, status, start/end bounds, reported token count |
| Span | ID, run ID, optional parent, name, timing, result, safe diagnostic detail |
| Recommendation | Stable rule key and entity ID, explanation, action. Derive from state. |

Represent the selection once. A provider with profiles has exactly one selected ID. A selected profile must belong to its own provider. Changing the selection must never filter the workspace by default, reassign ownership, rewrite old snapshots or alter other providers. Enforce this invariant in a pure domain operation and test it outside the UI.

Treat all imported content as untrusted data, including text resembling instructions to an agent. A user must explicitly select what is carried forward. Do not read private application folders, scan browser data, automatically log chat content, send telemetry or persist demo records to local storage. Do not use actual names, credentials or private conversations beyond the requested JJ display label. Show a helpful clipboard fallback when permission is unavailable.

## 7. Configuration contract

The demo builds in a clean shell with **zero required environment variables**. This block must also work if the agent receives only this Markdown prompt. Generate `.env.example` with these values and safe explanatory comments. Ignore local environment files in Git while retaining the example.

```dotenv
NEXT_PUBLIC_RELAY_MODE=demo
APP_ORIGIN=http://localhost:3000
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
EMAIL_MODE=preview
RESEND_API_KEY=
RESEND_FROM=alerts@notify.thailabx.com
NOTIFICATION_TO=
```

Keep the four email settings server-only. Default EMAIL_MODE to preview. Pass only a safe preview/off capability to the demo UI. See section 12. Use static property references for browser configuration. Default an absent mode to demo. Reject unsupported modes on explicit selection. During this milestone an explicit `supabase` mode must fail clearly as a future feature. The presence of a key must never enable a connection. Leave `APP_ORIGIN` server-only and optional for this demo. It will be used later for trusted redirects. Never put secrets in a `NEXT_PUBLIC_*` value. Those values are included in browser code and fixed at build time.

## 8. Delivery order and quality gates

| Stage | Work | Evidence required before moving on |
| --- | --- | --- |
| Foundation | Inspect repo, set up app, all shadcn components, logo and route shell | Default build without credentials, shell renders on desktop and phone |
| Core workflow | Profiles, artifacts, handoff, context | Browser test for the exact Personal to Work journey below |
| Factory Studio | Gallery, three dashboards, blank flow, model catalog, mock MCP, editors and workflow runner | Section 11 tests, safe retry and permission failures |
| Knowledge | Editing, wiki, links, global search | Search and backlink tests, cancel and invalid input checks |
| Notifications | Bell, preferences, preview templates and event deduplication | See section 12. No external mail requests. |
| Observability | Map, traces, advisor, notifications | Accurate filters and elapsed time, failed step reachable from Advisor |
| Finish | Responsive audit, docs, accessibility, regression tests | Clean install, lint, types, tests, production build, browser checks and a truthful summary |

Provide scripts named `dev`, `build`, `start`, `lint`, `typecheck`, `format:check`, `test` and `test:e2e`. Lint with ESLint directly. Set up continuous integration for pushes and pull requests using the pinned toolchain and a frozen lockfile. Exclude generated build outputs. Format authored code without mutating the exact logo. A fresh checkout should support the following after initial lockfile creation.

```bash
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm format:check
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm test:e2e
```

Configure Playwright to launch the app automatically. Install operating-system browser dependencies in continuous integration when necessary. Run against a clean environment with no real credentials. Fail tests on uncaught page errors. Verify mobile at 390 × 844 and desktop at 1440 × 900. Capture screenshots of the gallery, all three factory dashboards, layout editor, Overview and Handoff for visual checks. Freeze fixture time and disable motion for deterministic screenshots. Ensure accessible names, visible focus, logical tab order, Escape, reduced motion, sufficient contrast, no page-wide horizontal scroll, and informative empty/error states.

## 9. Mandatory acceptance scenario

1. Start on Factory Studio, verify the three built-in factory cards, then open Overview. Assert Claude Personal at 82%, ChatGPT Work at 46%, and two advisor items.
2. Switch Claude to Work. Assert 18% usage, unchanged provider card order, unchanged ChatGPT and one advisor item.
3. Open “Dashboard layout.tsx”. Assert that it still reads Claude Personal and has a body. Open Handoff. The preselected destination must be Claude Work.
4. Select “Relay design decisions” and “Session isolation”. Add the next task “Continue the responsive dashboard”. Confirm that the preview contains only the requested sources and goal. Cancel, verify no new entry and repeat.
5. Simulate once. Assert exactly one new Context entry with correct provenance, no provider network traffic, and a matching reviewed copy. Edit a source and assert the recorded copy is unchanged.
6. Select the failed run from Advisor. Verify the named error step and its duration. Verify global search can open the new Context entry. Reset the demo and verify the original seed.
7. Add unit tests for duplicate labels, unknown and zero usage, removal of an active account, link-only warnings, malformed input, wiki cycles, parallel spans and deterministic ordering. Test a long Thai title and an HTML string that must stay inert.

## 10. Future integration design — documentation only

Record this section in `docs/integrations.md`. Do not create accounts, make migrations, add live authentication handlers, provision services or build connectors in this milestone.

The next explicitly approved phase can implement Google sign-in through Supabase Auth and private storage. Use the current official Next.js server-side integration, separate browser and server clients and server-verified identity for protected reads and writes. Keep secure cookies and redirect handling aligned with the supported integration. Use a server-capable Next.js deployment for that future phase. An exported static frontend alone does not supply a server callback. Keep Relay sign-in separate from provider profile selection.

Plan normalized workspace, account profile, item, version, handoff, run and span tables with ownership, foreign keys, version conflict checks and indexes for the most common filters. Enable Row Level Security on all exposed user tables. Deny cross-workspace reads and writes and test with two users. Use private storage with scoped policies for files. Preserve snapshots if a source profile is removed. Use user-scoped access and a publishable key. No privileged service key is required for the proposed browser-facing workflow. For an owner-only deployment explicitly restrict enrollment and access before opening the site.

| Setting | Where it belongs in that future phase |
| --- | --- |
| NEXT_PUBLIC_RELAY_MODE | App build environment set to supabase after the adapter exists |
| APP_ORIGIN | Trusted server-side origin for that deployment, no path or trailing slash |
| NEXT_PUBLIC_SUPABASE_URL | Hosted Supabase project URL |
| NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY | Supabase project publishable key |
| Google OAuth client ID and secret | Google provider configuration inside Supabase Auth. Keep the secret out of the application and Git. |

For hosted Supabase with a local Next.js app, register the local app origin `http://localhost:3000` in the appropriate Google web client. The Google authorized redirect URI is the exact provider callback from Supabase, typically `https://<project-ref>.supabase.co/auth/v1/callback`. The Supabase allowed return URL for the proposed application callback is `http://localhost:3000/auth/callback`. After deployment, set the Google origin and Supabase Site URL to `https://relay.thailabx.com` and allow `https://relay.thailabx.com/auth/callback` in Supabase. Keep the Google provider redirect on the hosted Supabase callback. Use environment-specific clients and avoid wildcard redirects. Verify deployment and domain control before enabling redirects.

A later provider integration must use documented capabilities and explicit authorization. Maintain a capability matrix covering manual snapshot import, official export formats, profile launch, usage visibility and traces. Support unavailable values honestly. A reference link may require the original login. A saved copy must contain the actual data. A future local companion or agent integration needs a separate approved design. No background ingestion or agent execution is included here.

Official references for implementation-time checks

- [Next.js installation](https://nextjs.org/docs/app/getting-started/installation)
- [Next.js environment variables](https://nextjs.org/docs/app/guides/environment-variables)
- [shadcn/ui CLI](https://ui.shadcn.com/docs/cli)
- [Supabase server clients](https://supabase.com/docs/guides/auth/server-side/creating-a-client)
- [Supabase Google provider](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)
- [Supabase Row Level Security](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Claude export limitations](https://support.claude.com/en/articles/9450526-export-your-claude-data)

## 11. Factory Studio, AI models and MCP



Integrate these features in the existing Relay shell. A user must be able to create a custom factory without new code. Resolve widgets, assignments and capabilities by stable IDs. Never branch on display names.

**Scope stays at an interactive demo.** Use deterministic fixtures and local in-memory state. No real model requests, network discovery, agent execution, account login, local background service, key collection, cloud deployment or publication. Do not generate or buy media. Place a visible Demo badge on every simulated run, connection and output. No new environment variables are required.

### A. Product contract

A single thailabx workspace owns multiple factories. Each factory is a saved working environment for one kind of output. It has its own dashboard layout, workflow, model assignments, approved MCP tools, inputs, artifacts and runs. Users can create additional types of factory without changing React code. Keep account profiles and model definitions reusable across factories, with independent assignments. Switching a factory never changes the selected login profile or mutates another factory.

- Start on Factory Studio. Keep Overview accessible from the sidebar. Show the active factory name next to a switcher with All factories, Coding Factory, Video Content Factory, Research Factory, created instances and Create factory.
- Add a Studio navigation group with Factories, AI models and MCP servers. Within a factory expose Dashboard, Workflow, Outputs, Runs and Settings. Provide Edit layout and Run demo at the top.
- For a new app, serve the same gallery at `/` and `/factories`. Use `/factories/new` for a Create factory dialog or page. Provide `/factories/[factoryId]` and workflow, outputs, runs and settings subpages. Add `/models` and `/mcp`. Prefer an ordinary Next.js build that supports dynamic routes. If extending a static export, keep its hash navigation and serve the export with a static server. Disallow stale IDs with a helpful gallery link. New in-memory IDs should work without a rebuild.
- Preserve deep links for the private preview. Support `#factories`, `#factory/coding`, `#factory/video`, `#factory/research`, `#factory/video/Workflow`, `#models`, `#mcp` and `#overview` on first load and back/forward. Translate allowlisted fragments into internal routes if necessary. Prevent redirect loops.
- Allow create from template, blank, duplicate, rename, change icon and accent, archive and restore. Use stable IDs. Duplicating copies dashboard and workflow definitions into an independent draft, never run history, output data, tool grants or credentials. Require explicit review of model and tool bindings before the first demo run.
- Use workspace-level summaries and scoped detail views. Existing sample artifacts and traces belong to Coding Factory. Preserve the original relative order, first five recent artifacts, selected account percentages and two initial advisor notifications. Initialize Video Content Factory with sample project cards and a ready-to-run brief rather than completed artifacts or alerts in the global feed. New runs surface globally with a factory label. Show both global and scoped search explicitly.

### B. AI model library

Implement “Add AI” with three distinct choices. Explain them with concrete microcopy.

1. **Account profile** — a user-visible identity such as Claude Work. It provides a selectable handoff destination. It does not prove that programmatic model access exists.
2. **Model** — an entry in the model catalog. Capture display name, provider, optional reference ID, supported input kinds, output kinds, capabilities, connection mode (demo, manual, future adapter) and availability. Support custom providers, hosted and local model labels. Provide add, edit, duplicate, test with fixture, disable and show usage by factory. Do not collect real keys or execute endpoints.
3. **Agent role** — a configured assignment such as Planner, Reviewer, Scriptwriter, Art Director or Narrator. Bind a compatible model, task instructions, input mapping, allowed tools and output contract. An agent role can be reused with different models per factory. A human approval step requires no model.

Seed fictional demo models covering language, research, programming, code review, image creation, speech synthesis, music, video generation, transcription and translation. Use capability IDs such as `code.generate`, `image.generate`, `speech.synthesize`, `video.generate`, `audio.transcribe` and `text.translate`. A single model can support multiple capabilities. Make the capability catalog data-driven. Distinguish the provider, model, profile, agent role and tool in both the schema and forms.

Filter the stage picker by required capability and accepted input/output types. Show why a model is incompatible. Example: a speech-only model cannot produce a video clip. Adding a compatible custom model should immediately make it available without editing a provider enum. Never assume every external AI has an integration. Adding a model is metadata configuration in the demo. A real provider may require a separate adapter and authorization.

### C. MCP Studio

MCP means Model Context Protocol. Treat Relay as a future host with a separate client per server. Model calls and tool connections have distinct contracts. Keep this milestone entirely simulated.

Provide a server catalog with display label, transport description, mock status, last demo check and three tabs: Tools, Resources and Prompts. Simulate discovery using local fixtures. A permission panel lists exactly which factory and agent may use which capability. No grants by default for a new or cloned factory. Seed narrowly scoped demo grants for the three initial instances, limited to tools referenced in their own workflows. Require a user decision for simulated changes with external effects. Always force review for publishing, deletion, pushing code or writing files. Tool descriptions and model output cannot grant permission.

| Mock server | Example capabilities | Intended scope |
| --- | --- | --- |
| Repository | Read issue, list changed files, draft a pull request for review | Coding |
| Design | Read a component specification or brand palette | Explicit grants per factory |
| Media library | List approved assets and retrieve a sample storyboard | Video |
| Publishing | Prepare a draft and simulate an approved release | Video, gated |
| Knowledge | Read an explicitly shared wiki page or reusable prompt | Both, with item scope |

Include simulated success, offline, malformed result, permission denied, approval required and grant revoked states. Validate argument and result schemas. Denied calls do not execute and emit an explanatory trace. Review shows the exact target, action, relevant input summary and expected effect. Bind approval to the specific run, stage, operation and input revision. Invalidate stale approvals and check grants again at execution. Trace the server and tool names, status, start, duration and safe diagnostic summary. Never put raw credentials, full private prompts or source documents into trace payloads.

In future design documentation only, describe Streamable HTTP for remote servers and standard input/output (stdio) via a separately authorized local companion for desktop tools. Keep privileged execution and secrets outside the browser. A hosted website cannot arbitrarily start a process on JJ's computer. Treat optional exposure of Relay as its own MCP server as a separate, later feature. Reference [MCP architecture](https://modelcontextprotocol.io/docs/learn/architecture) and [transports](https://modelcontextprotocol.io/specification/latest/basic/transports). Recheck the negotiated protocol version before building a real connector.

### D. Factory Builder — layout and workflow are independent

**Edit layout** opens a widget library, responsive canvas and properties inspector. Support drag, resize, reorder, duplicate, hide, remove, undo/redo, reset, cancel, preview and “Apply layout”. Include keyboard and touch alternatives such as Move earlier, Move later and width presets. Allow per-widget title, view, permitted data source, limit, filter and size. Support 12 desktop columns, 6 tablet columns and a single-column mobile layout. Validate stable widget IDs, positive dimensions, bounds and collisions. Offer accessible list controls at narrow widths.

Build a typed widget registry containing renderer, icon, default size, minimum size, schema, allowed data bindings and empty state. Register reusable widgets such as task board, run timeline, output gallery, approval queue, notes, account usage, error list, project brief, token usage and model assignment. Add specialized widgets for code diff, test results, storyboard, voice track, scene timeline, captions and video preview. Only accept validated configuration data. Never execute arbitrary JavaScript, HTML or remote component URLs from a template.

**Edit workflow** opens a separate stage editor. Allow adding, configuring, moving, connecting, duplicating and removing stages. Support model, MCP tool, human approval, manual task and output stages. Show dependencies and typed input/output ports. Permit parallel independent stages and joins. Use a directed acyclic graph, meaning no cycles. Reject cycles, dangling references, incompatible outputs and missing mandatory input before running. Moving a widget cannot change execution order. Changing a workflow cannot silently rearrange widgets.

Use Save draft, Validate, Run demo and Reset demo actions. Persist edits for the current in-memory session, including internal navigation. Clearly explain that reload resets the demo. Support local download and import of versioned factory JSON (JavaScript Object Notation). Export layout, workflow and safe configuration only. Exclude secrets, live grants, documents, private account identifiers, outputs and run history. Validate schema, size, version, IDs, bindings and permissions before committing imports. Reject malformed imports atomically. Rebind model and server references explicitly when unavailable. A successful import creates a new independent draft.

### E. Three built-in factory templates and a blank option

#### Coding Factory

Show a compact developer workspace. Use a task queue, branch and issue summary, code diff with readable added and removed lines, test status, agent timeline, reviewer approval and pull request draft. Keep code and diagnostics readable with a monospaced font. An example brief is “Fix the duplicate sign-in redirect”.

Workflow sequence — read a mock issue via MCP → plan → implement a patch → run simulated tests and perform code review in parallel → join results → human review → create a local pull request draft. Include one selectable failing-test scenario. On failure, preserve successful upstream outputs, explain the failing step, allow retry and invalidate affected downstream results. No actual repository action is allowed.

#### Video Content Factory

Show a production workspace for a vertical 9:16 short. Use a brief card, hooks and script editor, scene storyboard, portrait preview, voice track, captions, time ruler, thumbnail choices and a release checklist. Use a visibly different composition from Coding Factory while sharing the Relay sidebar, typography, controls and logo. Use the supplied Bangkok stills, synchronized text and a simulated playhead. Label voice controls as visual-only. Do not claim that a video was rendered.

Workflow sequence — topic → draft hooks and script → approve script → storyboard and narration in parallel → create simulated clips from approved scene data → assemble scene timeline, captions and audio → final review → simulated publishing draft. Support retrying one scene without changing unrelated scenes. Editing an approved script invalidates dependent scene outputs and approvals.

Use the demo topic “What if Bangkok had no cars for one day?” Provide a Thai hook “ถ้ากรุงเทพฯ ไม่มีรถยนต์สักวัน จะเกิดอะไรขึ้น?” Seed three scenes spanning 0–4, 4–11 and 11–20 seconds. Show the selected scene in the portrait preview with matching captions. Let JJ select a scene, change its caption and scrub the 20-second timeline. Show the changes in the preview. The final action creates a local draft only.

#### Research Factory

Seed “How do urban bike lanes affect local shops?” with a project brief, three inspectable fictional source records, a workflow preview and editable notes. Use the Knowledge mock server to gather sources, then research, summarize, review and save a report. Include a source list in the draft. Never present fictional sources as evidence.

#### Blank factory test

A fourth instance must be possible through the interface alone. Create “Market Research Lab”, choose research and summarization models, add a source list, notes, review queue and output gallery. Connect a question to a research stage, then summary, human check and report. Use sample sources labeled fictional. Verify this works without a new route or hard-coded factory type.

### F. Architecture and state

Extend the existing modular Next.js application. Add `features/factories`, `features/factory-builder`, `features/model-catalog`, `features/mcp`, `features/workflows` and `features/widgets` under `src`. Prefer existing folders when their responsibilities match. Keep browser interaction and rendering separate from pure domain transitions. Avoid a separate application or duplicated dashboard per industry.

Define typed and runtime-validated models for FactoryTemplate, FactoryInstance, LayoutRevision, WidgetInstance, ModelDefinition, AgentAssignment, McpServerDescriptor, ToolGrant, WorkflowRevision, Stage, Run, Span, Approval and Output. Keep the framework-specific widget component registry separate from serializable configuration. Reuse existing WorkspaceItem and AgentRun models, adding scope and provenance. Track factory ID, workflow revision, run ID, stage ID and output revision. Reuse the trace inspector for AI stages, tools and approvals.

Provide stable boundaries for ModelAdapter, McpClient, WorkflowRunner and FactoryRepository. Use deterministic in-memory implementations only. Represent run states as queued, running, awaiting approval, succeeded, failed or cancelled. Derive the existing trace labels from these states. Freeze each run's workflow revision, input snapshots and model assignments. Re-evaluate current tool grants before any simulated action. Make retry and repeated clicks idempotent. Cancel releases timers and prevents late results. Do not sum overlapping durations or combine incomparable units. Distinguish text tokens, image counts and audio/video seconds. Show unknown costs as unavailable.

Keep the source factory's data private by default. Cross-factory transfer uses the existing Handoff flow with explicit item selection, destination factory, optional target profile, reviewed snapshot and provenance. Example: send only the approved release summary from Coding Factory to Video Content Factory as a new brief. Show the resulting brief with a link to its source. Do not auto-include patches, hidden notes, tool permissions or private repository contents.

### G. Completion tests

Run all original checks and add these browser and domain tests.

1. Open each factory and assert different widget composition. Move and resize a Coding widget. Verify Video layout and both workflows stay unchanged. Test Cancel, undo, redo and keyboard reordering.
2. Add a custom speech model. Assign it to narration, reject it for clip generation and explain why. Disable it and verify affected draft stages become visibly unavailable.
3. Create Market Research Lab from blank, run its review flow, duplicate it, verify no grants are inherited, and round-trip its safe configuration. Reject an invalid version, unknown widget and cycle with no partial changes.
4. Simulate a denied MCP tool, an offline server and a revoked permission while approval is pending. Inspect the resulting redacted traces. Verify no real network calls, no local processes and no publication.
5. Run Coding in the failing-test scenario. Retry, approve and inspect the draft. Transfer only the approved release summary to Video and verify the original snapshot remains unchanged.
6. Approve the Video script, simulate production, edit a caption, scrub to 12 seconds and verify scene three. Re-run a single scene. Verify stale final approval cannot be reused and that the finish action remains a simulation.
7. Validate the existing Claude Personal to Work handoff and the new factory workflows at phone and desktop widths. Verify scoped search, accessible controls, no overflow, no leaked state, reset behavior and deterministic test clocks.

If `examples/factories/` is present, use the supplied JSON blueprints as seed design inputs. They describe the intended compositions and stage order. Normalize them into the validated application schema with explicit typed port mappings. Do not assume the examples are production connectors or blindly trust imported grants. Include a short Thai walkthrough of the three factories, how to create another one, and what remains simulated in the final engineering report.

### H. Visual parity and fixture contract

| View | Default presentation |
| --- | --- |
| Gallery | Factory Studio heading, “Build and manage your AI workflows in one place.”, Create factory, My factories count, Archived, grid/list switch, three illustrated cards and Recent runs table |
| Factory cards | A 3:1 cover, title, one-line description, stage count, distinct assigned model count, permitted tool count and menu |
| Active factory | All factories, colored icon, title, switcher, Edit layout, Run demo. Tabs in order are Dashboard, Workflow, Outputs, Runs, Settings. |
| Coding | Blue #3261ED. First row Task queue 4 and Code changes 8. Second row Test results 4 and Workflow 8. Selecting a task updates the filename and dark diff viewer with labeled additions and deletions. |
| Video | Purple #8B50E2. First row Storyboard 8 and Video preview 4. Second row Timeline 8 and Voice track 4. Captions inside the storyboard. |
| Research | Teal #059787. First row Project brief 7 and Sources 5. Second row Workflow 7 and Notes 5. |
| Blank | Project brief 6 and Notes 6, no stages, no grants and no history. Offer this only in the creation dialog. |

The numbers beside widgets are desktop spans out of 12. Keep extra widgets in the library. At 1090px stack the widget grid and use two gallery columns. At 680px use one gallery column. Preserve image proportions. Display the three gallery illustrations from `/covers.webp` (1254 × 1254), top to bottom Coding, Video, Research. Use background-size 100% 300% with vertical positions 0%, 50%, 100%. The scene sheet at `/bangkok.webp` (1619 × 971) contains three vertical strips. From left to right they show City at sunrise, Bikes on the move, A riverside evening. Position horizontally at 0%, 50%, 100% with 300% background width. Use aspect-correct clipping for other ratios. Provide accessible text for meaningful previews. Reuse both assets locally.

The built-in data should match these labels and stage assignments. Use these specifications even if the coding tool sees only this prompt.

- Coding (7) — Read issue via Repository.read_issue, Plan via Claude, Write patch via Codex, Test patch via Repository.check_patch, Code review via Claude Code, Approve patch by a human, Draft pull request locally. Tests and review depend on patch. Approval waits for both.
- Video (8) — Draft script via Claude, Approve script by a human, Storyboard via Frame, Narration via Narrator, Create clips via Motion, Edit timeline manually, Final review by a human, Save video draft via Publishing.create_draft. Storyboard and narration depend on the approved script. Clips need the storyboard. Join clips with narration in the timeline.
- Research (5) — Gather sources via Knowledge.list_sources, Research via Gemini, Summarize via Claude, Approve report by a human, Write report locally.
- Seed 11 sample entries covering 10 capabilities. Include Claude, Codex, Claude Code, Gemini, Perplexity, Frame, Narrator, Motion, Soundtrack, Transcript and Translator. Treat these as demo assignments. Mock Repository, Design, Media library, Publishing and Knowledge servers. Expose scope, tool counts and a Test demo connection action.
- Seed gallery run rows for Fix duplicate sign-in redirect (4/7 running), Bangkok without cars (6/8 in review), Urban mobility trends (5/5 completed), Review workspace permissions (7/7 completed). Preserve the separate original trace samples. Clicking a run opens step details, approval or retry as appropriate.
- Normalize JSON into typed domain records. Imports create fresh instance IDs. Catalog records describe capabilities and never grant access. Validate and seed initial grants inside a trusted demo initializer. Exclude grants from shareable templates.
- A completed run produces one output, one artifact and one trace linked by stable IDs. Repeated clicks cannot duplicate them. Offer cross-factory handoff on completed outputs. Preview any replacement of a destination brief before confirmation. Preserve source snapshots.
- Keep the final editorial approval separate from the exact simulated publishing draft acknowledgement. No real uploads or account actions. On invalidation, tell the user which downstream steps need rerunning.

### I. Environment and acceptance

Validate a clean build without an environment file and again with the supplied sample values. No key collection or real calls. Use the environment guide in the kit when available. Report how the personal handoff, Coding to Video transfer and custom factory were tested.

## 12. Notification center and Resend

### Deliver now — a working local simulation

Build a notification center shared by all factories. Supply a type-safe email transport contract, a preview implementation and a disabled implementation. Resend is the chosen production delivery service. For this milestone keep all outbound transports disconnected, even if valid keys exist. Only the preview and off modes are valid in demo. If an operator mistakenly sets EMAIL_MODE=resend in demo, disable email with an actionable configuration warning. Never attempt to validate a key by calling an external service.

Place a bell in the desktop and mobile header. Open an accessible popover with unread count, timestamp in Bangkok time, factory, short reason and one primary action. Include All, Unread, Mark all read and View all. Use /notifications for the full list, with factory and event filters, independent read state, pagination or progressive loading, empty states and a Settings link. Visiting a row marks it read and navigates to the actual record. Resolve missing or archived targets gracefully. Opening an email link must never approve, retry, publish or change accounts.

Initialize with exactly two unread entries derived from the active usage warning and failed trace. Seed creation, browsing, hydration, refresh and reset never produce email. The Advisor count tracks active issues independently of read state. Resolving an issue marks its matching item resolved and read, while keeping history. An active warning must not be recreated on every render or profile switch. Keep notification state in the same session store as the workspace. Reset restores fixture state.

At /settings/notifications expose channel controls, global defaults, per-factory overrides and a read-only recipient label “Workspace owner”. Account alerts are workspace-scoped. Use the nearest explicit override before falling back to the global event preference. A disabled global channel always wins. Preserve in-app history when email is disabled. Show effective settings and explain why an event is muted. Never accept an arbitrary email address. In demo use “Preview email” with a simulated preview log. Clearly show “Preview only · No email sent”. Display a sample subject, text and accessible HTML with the same sanitized content. Never show provider delivery status in the preview. Previewing twice must not create two notification events.

Use examples/notification-policy.json when present. All five in-app event types start enabled. The following email choices describe eligibility when the channel is enabled. They are product defaults, adjustable by the owner.

| Transition | Email default | Target and suppression |
| --- | --- | --- |
| run.failed | On | Failed trace and step. One per failed attempt, regardless of how many spans report the error. |
| approval.requested | On | Review the pending step. One per approval request ID and revision. Cancel queued reminders for stale approvals. |
| usage.threshold | On | Account details. Use known usage only. Once per profile, threshold and quota window at 80% and 100%. Crossing both at once emits only the higher level. Re-arm after an observed reset or new window. |
| mcp.disconnected | On | Affected server. Trigger after 60 continuous seconds offline following a connected state. Re-arm on recovery. Ignore manual disabling and initial offline fixtures. |
| run.succeeded | Off | Output detail. Allow opt-in per factory. Once per successful run, irrespective of artifact count. |

Build events from committed domain transitions. Give each a stable occurrence ID, owner, workspace, optional factory, typed target, safe reason code and timestamp. Keep read state, workflow state and email state independent. Never send private artifact contents, inputs, prompts, stack traces, access tokens, raw tool payloads or attachments. Use controlled labels and escaped template fields. Suppress tracking pixels. Use a concise subject such as “[Relay] Coding Factory · Run failed”, a safe summary, Bangkok timestamp and one “View trace” link. Generate a plain-text equivalent. A demo preview navigates internally. Real links must be built on the server from trusted APP_ORIGIN and allowlisted routes using validated IDs. Re-check access after login. Preserve only a safe internal return path.

### Later implementation contract — Resend transport, only after separate authorization

Use a server-only module and the official Resend Node.js SDK. Require live authenticated owner mode, EMAIL_MODE=resend, a verified sender, nonempty RESEND_API_KEY and one explicitly configured NOTIFICATION_TO. For this installation the intended recipient is the single mailbox specified in the private operator settings. The kit provides .env.owner.local as a reference for the operator only. Never import it into the demo. Never derive the address from the current Google login, a request, an imported template or a model. Ignore user-controlled recipient fields including cc and bcc. Fail closed on missing, malformed or multiple addresses. Never expose a public send endpoint or accept client-authored messages. Do not let a missing mail key break the in-app inbox.

The planned app origin is https://relay.thailabx.com. Use “Relay by thailabx” as display name with alerts@notify.thailabx.com after verifying notify.thailabx.com. Use a sending-only key restricted to this domain and store it on the server. Keep personal configuration out of version control, logs, screenshots, analytics and browser bundles. Disable email in CI and previews. A future test-send control requires an authenticated owner, explicit confirmation and a rate limit. It must use a fixed message and the same single recipient.

Persist the notification and a pending email outbox record atomically with the originating change. Enforce a unique key for workspace, owner, occurrence and channel. The worker claims an item using an expiring lease, rechecks eligibility, permission and current relevance, and sends an immutable payload with a stable Resend idempotency key derived from the outbox ID. Record the returned provider ID as accepted, never delivered without verified delivery evidence. Handle returned errors and thrown exceptions. Back off on timeouts, rate limits and temporary provider failures, respect Retry-After, cap attempts within 24 hours of the first try and flag ambiguous older requests for manual review. Permanent failures stay visible to the owner. An email failure must never replay the originating job or block in-app notifications. Never backfill demo events when delivery is switched on.

### Required checks

1. Open the initial bell, mark both rows read and confirm that Advisor still has two issues. Switch Claude to Work and check the issue count falls to one. Verify that zero preview emails were queued from the seed.
2. Fail a Coding run and verify one inbox entry, one eligible preview and the correct trace. Replay the event and rerender. Check no duplicate item. Request a Video approval and follow the link without granting approval.
3. Drive usage through unknown, 79, 80, 81 and 100 percent and reset. Simulate a 59-second outage and recovery, then a 60-second outage. Verify threshold, outage and reset behavior with a fake clock.
4. Mute a factory, then enable success mail for a different factory. Verify that the global off switch wins and that previews redact sensitive data. Check keyboard and mobile interactions, in-app links and expired approvals.
5. Assert zero outbound provider calls, including with dummy configuration present. Verify a dummy secret and a dummy private recipient never appear in browser assets, rendered markup, fixtures or logs. Use a fake transport for future retry tests. Never send a test message during the demo build.

Resend references for the later phase

- [Next.js integration](https://resend.com/docs/send-with-nextjs)
- [Sending domains](https://resend.com/docs/dashboard/domains/introduction)
- [API keys](https://resend.com/docs/dashboard/api-keys/introduction)
- [Retry protection](https://resend.com/docs/dashboard/emails/idempotency-keys)

## 13. Final response to JJ

Include the notification checks, disabled delivery state and remaining sender verification steps. Do not print the owner mailbox or any keys. Finish implementation before replying. In Thai, summarize what works, the exact commands to run locally, where the logo and domain logic live, which tests actually passed or were blocked, and what is simulated. Include a short walkthrough of the Personal to Work handoff. Clearly distinguish engineering recommendations from user requirements. Keep the scope at the demo milestone even if credentials happen to exist.
