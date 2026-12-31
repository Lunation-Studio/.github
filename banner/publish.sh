#!/bin/sh
# Puts the pictures of a folder on the `banner` branch, in place of what is there:
#   sh banner/publish.sh <folder>
set -eu

folder=$(cd "$1" && pwd)
if [ -n "${GITHUB_ACTIONS:-}" ]; then
	git config user.name 'github-actions[bot]'
	git config user.email '41898282+github-actions[bot]@users.noreply.github.com'
fi

index=$(mktemp -d)
trap 'rm -rf "$index"' EXIT
export GIT_INDEX_FILE="$index/index"
git --work-tree="$folder" add -f -- "$folder/hero-light.webp" "$folder/hero-dark.webp"
commit=$(git commit-tree "$(git write-tree)" -m 'banner: draw the day')
git push --force origin "$commit:refs/heads/banner"
