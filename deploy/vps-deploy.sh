#!/usr/bin/env bash
# Runs on the VPS every minute (carrental-deploy.timer). When origin/main has a
# new commit whose CI job "verify" passed, build it and swap it in. If the new
# container doesn't become healthy, go back to the previous image and commit.
#   deploy/vps-deploy.sh           deploy if there's something new
#   deploy/vps-deploy.sh --force   rebuild main now, even if already deployed / CI pending
set -euo pipefail

REPO=thehao1505/carrental
DIR=/srv/carrental
STATE=/srv/carrental-data/deployed-sha
FORCE=${1:-}

exec 9>/tmp/carrental-deploy.lock
flock -n 9 || exit 0
cd "$DIR"

git fetch -q origin main
new=$(git rev-parse origin/main)
# Never deploy a main that predates this setup (it has no Dockerfile / compose file).
git cat-file -e "$new:deploy/docker-compose.yml" 2>/dev/null || exit 0
old=$(cat "$STATE" 2>/dev/null || git rev-parse HEAD)
if [[ "$FORCE" != "--force" ]]; then
  [[ "$new" == "$old" ]] && exit 0
  # A commit that failed CI or failed to deploy waits for the next commit (or --force).
  [[ "$(cat /tmp/carrental-skip 2>/dev/null)" == "$new" ]] && exit 0
fi

if [[ "$FORCE" != "--force" ]]; then
  # Public repo: the check-runs API needs no token (60 calls/hour per IP, one per new commit).
  ci=$(curl -fsS -H "Accept: application/vnd.github+json" \
    "https://api.github.com/repos/$REPO/commits/$new/check-runs?check_name=verify" \
    | python3 -c 'import json,sys; r=json.load(sys.stdin)["check_runs"]; print(r[0]["conclusion"] or r[0]["status"] if r else "none")') || ci=unknown
  case "$ci" in
    success) ;;
    queued|in_progress|unknown|none) exit 0 ;;  # try again next minute
    *)
      # Failed CI: say so once per commit, then wait for the next one.
      echo "skip ${new:0:7}: CI $ci"; echo "$new" > /tmp/carrental-skip
      exit 0 ;;
  esac
fi

echo "deploying ${new:0:7} (was ${old:0:7})"
git reset -q --hard "$new"
cd deploy
docker image inspect carrental:latest >/dev/null 2>&1 && docker tag carrental:latest carrental:previous
if docker compose build -q app && docker compose up -d --wait --wait-timeout 180 app; then
  echo "$new" > "$STATE"
  docker compose up -d caddy  # picks up Caddyfile / compose changes
  docker image prune -f >/dev/null
  echo "deployed ${new:0:7}"
else
  echo "deploy of ${new:0:7} FAILED, rolling back to ${old:0:7}" >&2
  git -C "$DIR" reset -q --hard "$old"
  if docker image inspect carrental:previous >/dev/null 2>&1; then
    docker tag carrental:previous carrental:latest
    docker compose up -d --no-build app
  fi
  echo "$new" > /tmp/carrental-skip
  echo "$old" > "$STATE"
  exit 1
fi
