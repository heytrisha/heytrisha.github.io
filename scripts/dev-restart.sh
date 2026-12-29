#!/bin/sh
# Restart the dev server: kill any instance for this project, then start one.
# Heads-up: every restart re-optimizes deps, so open browser tabs need one
# hard refresh (Cmd+Shift+R) afterwards.
PATTERN="heytrisha.github.io/node_modules/.*astro.mjs dev"

if pkill -f "$PATTERN" 2>/dev/null; then
  echo "[dev-restart] stopped stale dev server(s)"
  sleep 1
fi

exec corepack pnpm dev
