#!/bin/bash
# Publish _site to the gh-pages branch.
set -euo pipefail
cd "$(dirname "$0")/.."
[ -s _site/index.html ] || { echo "run bin/build.sh first"; exit 1; }
remote=$(git remote get-url origin)
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
cp -r _site/. "$tmp"; touch "$tmp/.nojekyll"
git -C "$tmp" init -q -b gh-pages
git -C "$tmp" config user.name "$(git config user.name)"
git -C "$tmp" config user.email "$(git config user.email)"
git -C "$tmp" add -A
git -C "$tmp" commit -qm "Deploy $(git rev-parse --short HEAD)"
git -C "$tmp" push -qf "$remote" gh-pages
