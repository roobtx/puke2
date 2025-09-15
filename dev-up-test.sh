#!/usr/bin/env bash
set -euo pipefail

# One-click dev startup + intelligent test runner
# Unified ports: Frontend 3000, Backend 3002, WebSocket 3003

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
KEEP_UP=false
SKIP_INSTALL=false
SKIP_BROWSER_INSTALL=false
PW_WITH_DEPS=false

for arg in "$@"; do
  case "$arg" in
    --keep-up|--no-stop)
      KEEP_UP=true
      shift
      ;;
    --no-install)
      SKIP_INSTALL=true
      shift
      ;;
    --no-browser-install)
      SKIP_BROWSER_INSTALL=true
      shift
      ;;
    --with-deps)
      PW_WITH_DEPS=true
      shift
      ;;
    *) ;;
  esac
done

echo "======================================="
echo "🚀 Start dev and run intelligent test"
echo "   FE: http://localhost:3000"
echo "   API: http://localhost:3002"
echo "   WS:  ws://localhost:3003"
echo "======================================="

# Detect WSL for helpful messaging
IS_WSL=false
if grep -qi microsoft /proc/version 2>/dev/null; then IS_WSL=true; fi

# Ensure root dependencies for Playwright test script (idempotent, skippable)
if ! $SKIP_INSTALL; then
  if [[ ! -d "$ROOT_DIR/node_modules" ]] || [[ ! -d "$ROOT_DIR/node_modules/@playwright" && ! -d "$ROOT_DIR/node_modules/playwright" ]]; then
    echo "📦 Installing root dependencies (playwright, etc.)..."
    (cd "$ROOT_DIR" && (npm ci || npm install))
  else
    echo "✅ Root dependencies present; skipping npm install"
  fi
else
  echo "⏭️  Skipping dependency install (--no-install)"
fi

# Ensure Playwright browsers installed (Chromium for portrait tests)
if command -v npx >/dev/null 2>&1; then
  if ! $SKIP_BROWSER_INSTALL; then
    echo "🧩 Ensuring Playwright browsers are installed (chromium)..."
    if $PW_WITH_DEPS; then
      (cd "$ROOT_DIR" && npx playwright install --with-deps chromium || true)
    else
      (cd "$ROOT_DIR" && npx playwright install chromium >/dev/null 2>&1 || npx playwright install chromium)
    fi
    if $IS_WSL; then
      echo "ℹ️  WSL detected: browsers are installed inside WSL user space"
    fi
  else
    echo "⏭️  Skipping browser install (--no-browser-install)"
  fi
fi

# Start dev environment (installs FE/BE deps if needed)
echo "🎮 Starting dev environment via ./dev-start.sh ..."
bash "$ROOT_DIR/dev-start.sh"

echo "⏳ Waiting 3s before running test ..."
sleep 3

# Run intelligent test (root script targets http://localhost:3000)
echo "🧪 Running intelligent-game-test.js (portrait 475x950) ..."
set +e
node "$ROOT_DIR/intelligent-game-test.js"
TEST_EXIT=$?
set -e

if $KEEP_UP; then
  echo "💡 Keeping services running as requested (--keep-up)."
else
  echo "🛑 Stopping dev environment via ./dev-stop.sh ..."
  bash "$ROOT_DIR/dev-stop.sh" || true
fi

if [[ $TEST_EXIT -eq 0 ]]; then
  echo "✅ Intelligent test finished successfully"
else
  echo "❌ Intelligent test failed (exit $TEST_EXIT)"
fi

exit $TEST_EXIT
