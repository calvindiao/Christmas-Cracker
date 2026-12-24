#!/bin/sh
# 挑出发布贺卡需要的文件，放进 $1。普通网站不需要这一步，直接用整个 public/。
# claude.ai 上不带 .bin（gzip 文件过不了对外分享检查），页面会自动改用 model.json。
set -e
mkdir -p "$1/squishy"; out=$(cd "$1" && pwd)
cd "$(dirname "$0")/../public"
cp -r index.html card assets "$out/"
rm -rf "$out/card/fonts/names" "$out/card/fonts/names.css" "$out/card/lib" "$out/card/send.js" "$out/card/send.css"   # 写署名的页面只在正式网站上用
cp -r squishy/card "$out/squishy/"
for t in gingerbread sock snowman; do
  mkdir -p "$out/squishy/$t"
  for f in card.html app.js sim.js film.js audio.js toy.js model.json albedo.jpg normal.jpg rough.jpg film1.jpg film2.jpg shade.jpg; do
    [ -f "squishy/$t/$f" ] && cp "squishy/$t/$f" "$out/squishy/$t/"
  done
done
cp -r squishy/gingerbread/lib "$out/squishy/gingerbread/"
