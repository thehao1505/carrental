#!/usr/bin/env bash
# Deploys happen by themselves: merge to main, CI passes, the VPS picks it up
# within a minute (deploy/README.md). This forces it now and shows the log:
#   scripts/deploy-vps.sh
set -euo pipefail
HOST="${DEPLOY_HOST:-ubuntu@149.118.150.92}"
KEY="${DEPLOY_KEY:-$HOME/.ssh/app-server-oracle-kulai.key}"
ssh -i "$KEY" "$HOST" "/srv/carrental/deploy/vps-deploy.sh --force && cd /srv/carrental/deploy && docker compose ps"
