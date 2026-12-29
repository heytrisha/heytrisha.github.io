#!/bin/sh
# Start exactly ONE dev server for this project.
#
# Why: duplicate dev servers are a top cause of "case studies lost their
# styles and images". Each server start re-optimizes Vite dependencies;
# a browser tab still holding the previous server's optimized-chunk URLs
# then gets "504 Outdated Optimize Dep" and stays broken until a manual
# hard refresh. Guarding to a single server removes the whole class.
PATTERN="heytrisha.github.io/node_modules/.*astro.mjs dev"

if pgrep -f "$PATTERN" >/dev/null 2>&1; then
  echo "[dev] already running -> http://localhost:4321"
  echo "[dev] to restart it fresh: make dev-restart"
  exit 0
fi

exec corepack pnpm dev
