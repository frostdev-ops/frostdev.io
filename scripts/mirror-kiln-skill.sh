#!/usr/bin/env bash
# Copy Kiln's agent skill (agent/skills/kiln-modding/ in the Kiln repository, the canonical copy) into
# src/content/kiln-skill/kiln-modding/, which /kiln/agents shows and zips. Edit the skill in Kiln, then run:
#   scripts/mirror-kiln-skill.sh [path to the Kiln checkout]   (default: ../kiln)
# and set kilnSkillUpdated in src/data/kiln.ts to the mirror date.
set -euo pipefail
cd "$(dirname "$0")/.."
kiln=${1:-../kiln}
src=$kiln/agent/skills/kiln-modding
[[ -f $src/SKILL.md ]] || { echo "No skill at $src (pass the Kiln checkout's path)." >&2; exit 1; }
[[ -f $src/references/api-index/INDEX.md ]] || { echo "No generated API index at $src." >&2; exit 1; }
# The page lists the guides explicitly. The generated index is discovered from its files.
listed=$(node --input-type=module -e "import('./src/data/kiln.ts').then(m => console.log(m.kilnSkillFiles.map(f => f.path).sort().join('\n')))")
found=$(cd "$src" && find . -maxdepth 2 -type f -name '*.md' | sed 's|^\./||' | LC_ALL=C sort)
if [[ $listed != "$found" ]]; then
    echo "src/data/kiln.ts kilnSkillFiles does not match the skill's guides:" >&2
    diff <(echo "$listed") <(echo "$found") >&2 || true
    exit 1
fi
dest=src/content/kiln-skill/kiln-modding
rm -rf "$dest"
mkdir -p "$dest/references/api-index"
cp "$src/SKILL.md" "$dest/"
cp "$src"/references/*.md "$dest/references/"
cp "$src"/references/api-index/*.md "$dest/references/api-index/"
echo "Mirrored $(find "$dest" -type f -name '*.md' | wc -l) files from $src"
