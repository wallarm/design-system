#!/usr/bin/env bash
# Both the CI and local Docker images must match the exact test runner version.
set -eu
cd "$(dirname "$0")/../.."
version=$(sed -nE "s|^  ['\"]?@playwright/test['\"]?: *['\"]?([0-9]+\\.[0-9]+\\.[0-9]+)['\"]? *$|\\1|p" pnpm-workspace.yaml)
if [[ ! "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
  echo 'Expected one exact @playwright/test version in the pnpm catalog' >&2
  exit 1
fi
echo "$version"
