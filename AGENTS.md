# Relay engineering rules

Read `docs/thailabx-relay-full-prompt-v4.md` before changing code. The current milestone is an interactive demo. The future integration section is a design reference. Keep the app usable without environment files, Google credentials, Supabase, paid services, Docker or external infrastructure.

## Product guarantees

- Switching accounts changes only the destination for one provider. Preserve workspace visibility, source names and previous snapshots.
- Require explicit inclusion and a preview before a handoff. Simulate in memory only. No live login, agent execution or provider traffic.
- Keep `public/relay.svg` identical to the supplied mark. Exclude it from formatters and optimization. Use the same asset for branding and document icons.
- Never read other applications' credentials, cookies or private folders. Treat user content as untrusted. Render code inertly. Never add real user data to fixtures.
- Reference-only links and independent saved copies must remain distinguishable. Avoid false claims about availability or account usage.

## Application

Use one Next.js App Router application with strict TypeScript, Tailwind CSS and shadcn/ui. Keep route components small and separate feature views from domain operations. Use a single typed store, selectors for derived state and a clear adapter boundary. Group product code by feature. Keep generated primitives in `src/components/ui`. Import components directly. Use shared semantic tokens and accessible controls.

Use kebab-case filenames, PascalCase components and types, camelCase functions, typed hooks and explicit validation of unknown input. Prefer named exports except framework entry points. No explicit any or broad type-check bypass. Keep provider data and routes centralized.

## Change process

Inspect instructions, working tree, package manager and lockfile. Preserve user work. In an empty project with this kit, scaffold in a temporary sibling and merge deliberately. Keep one package manager. For new work use pnpm and pin its tested version. Review diffs, run checks and fix regressions. Do not publish or modify external resources without an explicit request.

Use Conventional Commits if asked to commit. Example subjects include `feat(handoff): snapshot selected sources` and `fix(accounts): preserve account provenance`.

## Review

Run lint, type checking, formatting check, unit tests, production build and Playwright browser tests. Check desktop and mobile. The primary regression test is Claude Personal → Claude Work → original artifact → Handoff with a context note and wiki page → one saved session. Test keyboard-only use, no provider calls, invalid data and empty states. Report real results and blockers in Thai. Do not claim unverified work passed.


## Factory Studio
Read section 11 in the master prompt. Use typed, versioned layout and workflow definitions. Create the three built-in factories from data. Let a user build another one in the interface. Keep tool permissions scoped and private, simulate MCP discovery and prevent real actions. Copy no credentials or grants when duplicating factories. Verify layout independence, model compatibility, stage approval, trace visibility and reviewed cross-factory handoff.

## Preview parity and environment

Start on the Factory Studio gallery. Retain Overview and the original dashboard navigation. Seed Coding, Video Content and Research, plus Blank as a creation option only. Initialize the demo without environment variables. Validate the kit with node scripts/check-kit.mjs before scaffolding. Do not confuse that check with application tests. Use docs/environment.th.md for environment boundaries. Preserve the supplied asset sprites and immutable logo. Do not check in personal settings.

## thailabx identity and notifications

The application is Relay by thailabx. Use thailabx-relay for the repository and package name. Preserve the existing Relay mark. The planned origin is https://relay.thailabx.com.

Implement the notification center and Resend preview in section 12. Keep inbox state independent from Advisor and email delivery. Test deduplication, preferences, redaction, navigation and zero outbound calls. Do not send mail or change domain records. Preserve .gitignore coverage of .env.owner.local. Never open, commit, log, embed or bundle private environment files. Use .env.example for the documented keys.
