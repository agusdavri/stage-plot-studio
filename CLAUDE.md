# CLAUDE.md

## Agent & model routing (cost/quality)

Default: work inline in the main session. Spawn subagents ONLY when a task splits into 2+ independent, sizeable tracks (e.g. separate files/features with no shared edits). Never spawn for a single-file change, a quick lookup, or verification of your own routine work.

When you do spawn, pick the cheapest model that meets the bar:

- haiku: read-only search, file discovery, summarizing logs/diffs, mechanical renames.
- sonnet: standard feature work, unit/e2e tests, UI components with a clear spec.
- opus: architecture decisions, cross-cutting refactors, tricky bugs (canvas/drag logic, 3D view, PDF export, state sync).
- fable: never, unless the user explicitly asks.

Rules:

- Max 3 subagents in parallel. Launch independent ones in the same turn.
- Each subagent gets: exact file/dir scope, the deliverable, and a "done when" check. No open-ended exploration.
- Subagents MUST NOT edit the same file. If two tracks touch one file, run them sequentially.
- The main session alone merges results and runs the checks once at the end: `npm run lint`, `npm run format:check`, `npm test`, `npm run build`, `npm run check:size` (and `npm run test:e2e` only when UI flows changed).
- Report at the end: which agents ran, which model, what each changed.
- Stop and ask before adding dependencies, deleting files, or changing more than 10 files.

## Performance budget

- First load (everything downloaded before the first paint: entry JS, preloads, CSS, language dictionary, brand models catalogue) has a target of **250 kB gzip**. `npm run check:size` measures it after `npm run build` and CI runs it; for now going over is only a warning, not a failure, because the user asked to ignore the weight limit and optimize later (DECISIONS.md, point 63). Report the number when you change what loads first.
- Heavy code that the first paint does not need (Three.js, 3D graphics and textures, PDF, secondary pages, dialogs) stays in lazy chunks loaded on demand. Raising the budget is not a reason to put it in the first load.
