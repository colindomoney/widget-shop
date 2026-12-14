# Voetsek recipes, fetched at the commit pinned in voetsek.toml. First run: just setup
set allow-duplicate-recipes
import? '.voetsek/recipes/local/justfile'
setup:
    @d=.voetsek/recipes; s=$(sed -n 's/^commit = "\([0-9a-f]\{40\}\)"$/\1/p' voetsek.toml); [ "${#s}" = 40 ] || { echo 'voetsek.toml: commit must be one full 40-character SHA' >&2; exit 1; }; [ "$(git --git-dir=$d/.git rev-parse HEAD 2>/dev/null)" = "$s" ] || { rm -rf $d && git init -q $d && git -C $d fetch -q --depth 1 "${VOETSEK_REPO_URL:-ssh://git@git.domoney.online/AI/voetsek.git}" "$s" && git -C $d checkout -q --detach FETCH_HEAD && [ "$(git -C $d rev-parse HEAD)" = "$s" ]; } && just --justfile $d/local/justfile --working-directory . setup
