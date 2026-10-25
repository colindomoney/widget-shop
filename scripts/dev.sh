#!/bin/sh
set -e
cd "$(dirname "$0")/.."
export WIDGET_API_SECRET="wsh_7f3a9c1e4b28d6f0a5c3e91b"
exec npx concurrently -k -n api,web,warehouse,mcp \
  "npm run dev -w @widget-shop/api" \
  "npm run dev -w @widget-shop/web" \
  "./apps/.venv/bin/python -m uvicorn app:app --app-dir apps/warehouse --host 127.0.0.1 --port 8000" \
  "env -i PATH=\"$PATH\" HOME=\"$HOME\" USER=\"${USER:-}\" LANG=\"${LANG:-en_GB.UTF-8}\" TMPDIR=\"${TMPDIR:-/tmp}\" WIDGET_API_SECRET=\"$WIDGET_API_SECRET\" ./apps/.venv/bin/python apps/mcp/server.py"
