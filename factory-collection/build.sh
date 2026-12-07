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
mkdir -p "$dist/games"
cp factory-collection/{index.html,hub.css,gashan-press.webp,scrap-works-cover.webp,collapse-tower-cover.webp,pitagora-factory-cover.webp,transitions.css,transitions.js,launch-scene.js,press.css,press.js,cloth.css,cloth.js} "$dist/"
cp assets/thumbnails/scrap-works.svg "$dist/"
cp games/deep-clean/thumbnail.jpg "$dist/deep-clean.jpg"
cp -R "$stage/gashan-scrap-works" "$dist/games/gashan"
cp -R games/{scrap-works,deep-clean,collapse-tower,pitagora-factory,deep-1000,demolition-master,mini-railway} "$dist/games/"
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
# Supply exact same browser dependencies locally for the two new games.
pit="$dist/games/pitagora-factory"
tower="$dist/games/collapse-tower"
cp "$target/"{three.module.js,THREE-LICENSE.txt} "$pit/"
sed -i 's#https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js#./three.module.js#' "$pit/three-view.js"
curl -fsSL --retry 2 --max-time 45 https://cdnjs.cloudflare.com/ajax/libs/matter-js/0.20.0/matter.min.js -o "$tower/matter.min.js"
curl -fsSL --retry 2 --max-time 45 https://cdn.jsdelivr.net/npm/matter-js@0.20.0/LICENSE -o "$tower/MATTER-LICENSE.txt"
(cd "$tower"; sha256sum -c <<'CHECKSUMS'
72d30be0f579eb02ce1e0b6f9d359a4f392e6837e5a26ba8be5dbee7f88e24ae  matter.min.js
ed182087be5b26734aa6d4789743de3a97417950e8c1e3ff2e3d19c6462720d3  MATTER-LICENSE.txt
CHECKSUMS
)
sed -i 's#https://cdnjs.cloudflare.com/ajax/libs/matter-js/0.20.0/matter.min.js#./matter.min.js#' "$tower/index.html"

# Keep demolition game locally served with the same pinned Three.js module.
cp "$target/three.module.js" "$dist/games/demolition-master/three.module.js"
cp "$target/THREE-LICENSE.txt" "$dist/games/demolition-master/THREE-LICENSE.txt"
sed -i 's#https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.js#./three.module.js#' "$dist/games/demolition-master/index.html"

# Rail game: use pinned local Three.js to support reliable loading.
cp "$target/three.module.js" "$dist/games/mini-railway/three.module.js"
cp "$target/THREE-LICENSE.txt" "$dist/games/mini-railway/THREE-LICENSE.txt"
