#!/bin/sh
# Picks the files needed to publish the card and puts them into $1. An ordinary website does not need this step and can use the whole of public/.
# Leaves .bin files out for claude.ai (gzip files do not pass its check for outside sharing). The page then uses model.json by itself.
set -e
mkdir -p "$1/squishy"; out=$(cd "$1" && pwd)
cd "$(dirname "$0")/../public"
cp -r index.html en card assets "$out/"
rm -rf "$out/card/fonts/names" "$out/card/fonts/names.css" "$out/card/lib" "$out/card/send.js" "$out/card/send.css"   # The sender page is only used on the real website
cp -r squishy/card "$out/squishy/"
for t in gingerbread sock snowman; do
  mkdir -p "$out/squishy/$t"
  for f in card.html app.js sim.js film.js audio.js toy.js model.json albedo.jpg normal.jpg rough.jpg film1.jpg film2.jpg shade.jpg; do
    [ -f "squishy/$t/$f" ] && cp "squishy/$t/$f" "$out/squishy/$t/"
  done
done
cp -r squishy/gingerbread/lib "$out/squishy/gingerbread/"
