#!/usr/bin/env bash
# Runs on the application server. Called by GitHub Actions over SSH:
#   bash /opt/bugtracker/deploy.sh <image-tag>
# Pulls the given image tag, restarts the stack and waits for the healthchecks.
# If the new version is unhealthy, it rolls back to the previously deployed tag.
set -euo pipefail

NEW_TAG="${1:?usage: deploy.sh <image-tag>}"
APP_DIR=/opt/bugtracker
STATE_FILE="$APP_DIR/.deployed_tag"

cd "$APP_DIR"
PREV_TAG="$(cat "$STATE_FILE" 2>/dev/null || echo "")"

up() {
  IMAGE_TAG="$1" docker compose pull --quiet client server
  IMAGE_TAG="$1" docker compose up -d --no-build --remove-orphans --wait --wait-timeout 180
}

echo "==> Deploying tag ${NEW_TAG} (previous: ${PREV_TAG:-none})"
start=$(date +%s)

if up "$NEW_TAG"; then
  echo "$NEW_TAG" > "$STATE_FILE"
  echo "==> Deployed ${NEW_TAG} in $(( $(date +%s) - start ))s"
  # Make Prometheus re-read its config and alert rules if they changed
  docker compose kill -s SIGHUP prometheus > /dev/null 2>&1 || true
  docker image prune -f --filter "until=168h" > /dev/null
  exit 0
fi

echo "!! New version is unhealthy" >&2
docker compose logs --no-color --tail 50 server client >&2 || true

if [ -n "$PREV_TAG" ]; then
  echo "==> Rolling back to ${PREV_TAG}" >&2
  up "$PREV_TAG"
  echo "==> Rollback finished in $(( $(date +%s) - start ))s" >&2
fi
exit 1
