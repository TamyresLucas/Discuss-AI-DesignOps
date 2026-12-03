#!/usr/bin/env bash
# Fails (exit 1) and names every file over its limit. Run from the repo root.
# Limits: .claude/docs-lean.json {"claudeMax":10000,"docMax":35000,"docsDir":"docs"}, or env CLAUDE_MAX / DOC_MAX / DOCS_DIR.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
get() { [ -f .claude/docs-lean.json ] && node -e "const v=require('./.claude/docs-lean.json')['$1']; if(v!==undefined) process.stdout.write(String(v))" || true; }
CLAUDE_MAX=${CLAUDE_MAX:-$(get claudeMax)}; CLAUDE_MAX=${CLAUDE_MAX:-10000}
DOC_MAX=${DOC_MAX:-$(get docMax)}; DOC_MAX=${DOC_MAX:-35000}
DOCS_DIR=${DOCS_DIR:-$(get docsDir)}; DOCS_DIR=${DOCS_DIR:-docs}
fail=0
check() { [ -f "$1" ] || return 0; n=$(wc -m < "$1" | tr -d ' ')
  if [ "$n" -gt "$2" ]; then echo "TOO BIG: $1 is $n characters (limit $2). Move detail to a topic file (keep-docs-lean)."; fail=1; fi; }
check CLAUDE.md "$CLAUDE_MAX"
[ -d "$DOCS_DIR" ] && while IFS= read -r f; do check "$f" "$DOC_MAX"; done < <(find "$DOCS_DIR" -name '*.md' | sort)
[ "$fail" -eq 0 ] && echo "Doc sizes OK (CLAUDE.md $( [ -f CLAUDE.md ] && wc -m < CLAUDE.md | tr -d ' ' || echo 0)/$CLAUDE_MAX)"
exit $fail
