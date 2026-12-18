#!/usr/bin/env bash
# Run from the repository root on Linux x86-64 (our GitHub runners).
set -euo pipefail

readonly version=8.30.1
readonly sha256=551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
curl --fail --silent --show-error --location --retry 3 \
  --output "$tmp/gitleaks.tar.gz" \
  "https://github.com/gitleaks/gitleaks/releases/download/v${version}/gitleaks_${version}_linux_x64.tar.gz"
printf '%s  %s\n' "$sha256" "$tmp/gitleaks.tar.gz" | sha256sum --check --status
tar -xzf "$tmp/gitleaks.tar.gz" -C "$tmp" gitleaks

# No report artifacts or matching values in public Actions logs.
status=0
"$tmp/gitleaks" git --config .gitleaks.toml --no-banner --redact=100 --exit-code 23 --log-opts='--all HEAD' . >"$tmp/scan.log" 2>&1 || status=$?
case "$status" in
  0) echo 'Git secret scan passed.' ;;
  23) echo '::error::Possible secret detected. Review the scan privately and rotate any real credential.' ;;
  *) echo '::error::Git secret scan did not complete.' ;;
esac
exit "$status"
