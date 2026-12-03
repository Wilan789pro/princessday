# Task 04 – Build all remaining gifts: progress

Resume from this file if the session restarts. Nothing personal lives here.

## Status

- **Part 0: done. Part A (Atelier polish): done.** Next: **Part B** (personal-words pipeline).

## Done

- Part 0
  - Playwright MCP configured in the project's `.mcp.json` (kept out of git via `.git/info/exclude`):
    `cmd /c npx -y @playwright/mcp@0.0.86 --browser=webkit --device="iPhone 17"`.
  - WebKit downloaded for that MCP's Playwright build (1.66.0-alpha-2026-11-18).
  - Frontend Design plugin: the owner installs it with
    `/plugin install frontend-design@claude-plugins-official` (no `claude` CLI on this machine's PATH).
  - Branch `feature/gifts` created from `main` (a08739d).

- Part A – Atelier polish
  - A crown tucks the sunglasses away the first time it goes on (switchable back); Surprise me does the same.
  - Lighter, glossy, reflective lenses with highlights and glints.
  - Only the left earring is drawn (the right ear is always behind her hair).
  - The save line sits below the princess; a still golden glow + sparkle frame marks the moment (works under reduced motion).
  - Actions are one 3-column row of icon + label.
  - QA fix (WebKit/iPhone 17): the princess was clipped at the bottom of the stage – WebKit ignores height:% on the svg in an auto grid row; she is now absolutely placed in the stage.

## Next

1. Part B – personal-words pipeline.
2. Part C – Realm I (gifts 1, 2, 4, 5) → ship.

## Decisions

- `--device="iPhone 17"` instead of `--mobile`: in this MCP version `--mobile` emulates a generic Pixel; Playwright has a real iPhone 17 profile.
- The MCP version is pinned (0.0.86) so it keeps matching the downloaded WebKit build; `@latest` could move and need another download.
- `cmd /c npx` because Windows can't launch `npx` directly as an MCP command.

## Open issues

- The Playwright MCP timed out on first start (npx resolved the package each time, > 30 s). Fixed: it is now installed in ~/.claude/tools/playwright-mcp and launched with `node` (starts in 0.5 s); the tools load in the next session. Until then visual QA runs the same engine and profile (WebKit 27.2, Playwright "iPhone 17", 402×681 @3x) from a script.
- `/plugin` is not available in this environment, so the frontend-design plugin is not installed; design work follows the site's existing style.
