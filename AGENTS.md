# DevStash

A developer knowledge hub for snippets, commands, prompts, links, files, notes, images and custom types.

## Context Files

Read the following to get the full context of the project:

- @context/project-overview.md
- @context/coding-standards.md
- @context/ai-interaction.md
- @context/current-feature.md

## Commands

- `npm run dev` / `npm run build` / `npm run start`
- `npm run lint` (eslint flat config, `eslint-config-next` core-web-vitals + typescript)
- `npx tsc --noEmit` — no `typecheck` script; run directly. Verify with `lint + tsc` before calling done; run `build` for CSS-ordering issues.
- No tests, no CI, no `opencode.json` instructions.
