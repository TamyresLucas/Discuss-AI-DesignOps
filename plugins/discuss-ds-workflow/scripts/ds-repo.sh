#!/usr/bin/env bash
# Print the design-system checkout path (may contain spaces: quote it).
set -euo pipefail
source "$(dirname "$0")/lib.sh"
ds_repo
