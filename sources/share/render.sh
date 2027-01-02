#!/bin/sh
# Makes public/share.jpg and public/<project>/share.jpg from share.html. Needs macOS and Google Chrome.
cd "$(dirname "$0")" || exit 1
tmp=$(mktemp -d)
for id in home shan-shui blocked-by-square human-entertainer mutemi-app; do
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --user-data-dir="$tmp/profile" --hide-scrollbars \
    --allow-file-access-from-files --window-size=1200,630 --virtual-time-budget=3000 --screenshot="$tmp/$id.png" "file://$PWD/share.html#$id" 2>/dev/null
  out=../../public/$id/share.jpg
  [ "$id" = home ] && out=../../public/share.jpg
  sips -s format jpeg -s formatOptions 88 "$tmp/$id.png" --out "$out" >/dev/null
done
rm -r "$tmp"
