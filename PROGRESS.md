# Task 04 – Build all remaining gifts: progress

Resume from this file if the session restarts. Nothing personal lives here.

## Status

- **Part 0 (tool setup): done.** Next: **Part A** (Atelier polish) on `feature/gifts`.

## Done

- Part 0
  - Playwright MCP configured in the project's `.mcp.json` (kept out of git via `.git/info/exclude`):
    `cmd /c npx -y @playwright/mcp@0.0.86 --browser=webkit --device="iPhone 17"`.
  - WebKit downloaded for that MCP's Playwright build (1.66.0-alpha-2026-11-18).
  - Frontend Design plugin: the owner installs it with
    `/plugin install frontend-design@claude-plugins-official` (no `claude` CLI on this machine's PATH).
  - Branch `feature/gifts` created from `main` (a08739d).

## Next

1. After the restart: confirm the Playwright MCP tools (WebKit / iPhone 17 screenshot of http://localhost:5173) and the frontend-design skill.
2. Part A – Atelier polish.
3. Part B – personal-words pipeline.
4. Part C – Realm I (gifts 1, 2, 4, 5) → ship.

## Decisions

- `--device="iPhone 17"` instead of `--mobile`: in this MCP version `--mobile` emulates a generic Pixel; Playwright has a real iPhone 17 profile.
- The MCP version is pinned (0.0.86) so it keeps matching the downloaded WebKit build; `@latest` could move and need another download.
- `cmd /c npx` because Windows can't launch `npx` directly as an MCP command.

## Open issues

- None yet.
