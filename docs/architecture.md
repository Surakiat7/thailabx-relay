# Architecture

Relay is one Next.js application. The demo keeps everything in browser memory.

## How a change happens

1. A component calls `run(command)`.
2. `src/state/workspace-reducer.ts` copies the state and applies the command through `src/domain`.
3. A valid result replaces the state. A failed one is discarded, so nothing is half-saved.
4. Components read the new state. Counts, suggestions and badges are always derived from it.

`src/domain` cannot import React, Next.js, features or demo data. ESLint enforces this.

## Decisions

| Decision                                              | Reason                                                        |
| ----------------------------------------------------- | ------------------------------------------------------------- |
| One store in the root layout                          | Internal links and the sign-in preview keep the session.      |
| Time is passed into every domain function             | Tests control the clock.                                      |
| The page renders with a fixed time, then reseeds once | Server and browser markup match.                              |
| Records copy their origin                             | Renaming or removing an account cannot rewrite history.       |
| A run copies its workflow, brief and model names      | Later edits cannot change a run in progress.                  |
| An approval stores a fingerprint of its inputs        | Edited work needs a new review.                               |
| Tool permissions are read again before each call      | A permission removed during review takes effect.              |
| Widget components live in a registry                  | A layout file can name a known widget but cannot supply code. |
| Dashboard selection stays outside the store           | Playhead and selected task are view state.                    |

## Boundaries for later services

| Interface                                     | File                                 | Demo version                               |
| --------------------------------------------- | ------------------------------------ | ------------------------------------------ |
| `WorkspaceRepository`, `FactoryRepository`    | `src/domain/workspace-repository.ts` | `src/data/demo/demo-repository.ts`         |
| `ModelAdapter`, `McpClient`, `OutputComposer` | `src/domain/adapters.ts`             | `src/data/demo/demo-services.ts`           |
| `EmailTransport`                              | `src/domain/email-transport.ts`      | `src/data/demo/preview-email-transport.ts` |

The demo store builds email previews directly and has no send step. `EmailTransport` is the contract a server worker would use.

## Security

- The Content Security Policy allows connections to the app's own origin only.
- Imported text, SVG and HTML are shown as plain text.
- Email previews open in a sandboxed frame without scripts.
- `src/config/env.ts` runs on the server and returns only the email mode and a warning.

## Factory files

An exported file has `schema`, `version`, `title`, `description`, `icon`, `accent`, `widgets` and `stages`. Permissions, briefs, notes, runs and outputs are left out. Imports reject unknown fields and get new IDs.
