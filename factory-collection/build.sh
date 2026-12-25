#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
stage=$(mktemp -d)
trap 'rm -rf "$stage"' EXIT
gashan_commit=1c9c0ba94850197e4a4bd632e0bcfef997e0c9e2
if [[ -n ${GASHAN_CHECKOUT:-} ]]; then
  git -C "$GASHAN_CHECKOUT" archive "$gashan_commit" gashan-scrap-works | tar -x -C "$stage"
else
  git init --quiet "$stage/git"
  git -C "$stage/git" fetch --quiet --depth 1 https://github.com/Hibiki2026/factory.git "$gashan_commit"
  test "$(git -C "$stage/git" rev-parse FETCH_HEAD)" = "$gashan_commit"
  git -C "$stage/git" archive FETCH_HEAD gashan-scrap-works | tar -x -C "$stage"
fi
dist=factory-hub-dist
rm -rf "$dist"
mkdir -p "$dist/games"
cp factory-collection/{cross-promo.js,cross-promo.css,mini-footage.mp4,mini-footage.jpg,mini-promo-art.webp,badminton-promo.webp,hib-brawl-promo.mp4,hib-brawl-promo.webp} "$dist/"
cp factory-collection/{index.html,hub.css,announcements.js,announcements.css,gashan-press.webp,scrap-works-cover.webp,pitagora-factory-cover.webp,transitions.css,transitions.js,new-game-launch.js,launch-scene.js,press.css,press.js,cloth.css,cloth.js,deep-1000-cover.webp,demolition-master-cover.webp,workshop-new-scenes.js,miniature-city-cover.webp,domino-workshop-cover.webp} "$dist/"
cp assets/thumbnails/scrap-works.svg tutorial-mode.js workshop-tutorial.js "$dist/"
cp games/deep-clean/thumbnail.jpg "$dist/deep-clean.jpg"
cp -R "$stage/gashan-scrap-works" "$dist/games/gashan"
patch --batch --fuzz=0 -d "$dist/games/gashan" -p1 < factory-collection/gashan-tutorial.patch
node factory-collection/extend-automation.cjs "$dist/games/gashan"
cp -R games/{scrap-works,deep-clean,pitagora-factory,deep-1000,demolition-master,miniature-city,domino-workshop} "$dist/games/"
# Instrument every published page, including the separately imported Gashan game.
cp factory-collection/game-report.js "$dist/"
node scripts/add-game-reports.cjs "$dist"
cp quality-ui.js "$dist/"
node scripts/add-quality.cjs "$dist"
# Prevent accidental native selection in the lobby and every direct game URL.
cp factory-collection/game-selection.css "$dist/"
node factory-collection/add-game-selection.cjs "$dist"
# Supply the exact Three.js version SCRAP WORKS already uses via a local URL.
base=https://raw.githubusercontent.com/mrdoob/three.js/r160
target="$dist/games/scrap-works"
curl -fsSL --retry 2 --max-time 45 "$base/build/three.module.js" -o "$target/three.module.js"
curl -fsSL --retry 2 --max-time 45 "$base/LICENSE" -o "$target/THREE-LICENSE.txt"
(cd "$target"; sha256sum -c <<'CHECKSUMS'
76dea8151bc9352aef3528b4262e249b2604f62543828328db978d060d61a495  three.module.js
852e0e8699169bf9f6fdc6bda3e682d078dcbc738b5d33e74df594721bff271d  THREE-LICENSE.txt
CHECKSUMS
)
sed -i "s#https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js#./three.module.js#" "$dist/games/scrap-works/world.js"
rm -f "$dist/games/deep-clean/"{README.md,*.cjs}
# Supply exact same browser dependencies locally for the Pitagora game.
pit="$dist/games/pitagora-factory"
cp "$target/"{three.module.js,THREE-LICENSE.txt} "$pit/"
sed -i 's#https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js#./three.module.js#' "$pit/three-view.js"

# Keep demolition game locally served with the same pinned Three.js module.
cp "$target/three.module.js" "$dist/games/demolition-master/three.module.js"
cp "$target/THREE-LICENSE.txt" "$dist/games/demolition-master/THREE-LICENSE.txt"
sed -i 's#https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js#./three.module.js#' "$dist/games/demolition-master/index.html"

# Serve pinned Three.js locally for Miniature City, including on restricted networks.
cp "$target/three.module.js" "$dist/games/miniature-city/three.module.js"
cp "$target/THREE-LICENSE.txt" "$dist/games/miniature-city/THREE-LICENSE.txt"



# Generate complete first-parent history from this exact Workshop checkout.
cp factory-collection/{updates.js,updates.css} "$dist/"
if [[ $(git rev-parse --is-shallow-repository) == true ]]; then
  revision=$(git rev-parse HEAD)
  git fetch --quiet --unshallow --filter=blob:none https://github.com/Hibiki2026/Mini-games.git "$revision"
  test "$(git rev-parse --is-shallow-repository)" = false
fi
node scripts/update-history/generate.cjs workshop "$dist/update-history.json"
cp "$dist/update-history.json" "$dist/update-history-backup.json"
