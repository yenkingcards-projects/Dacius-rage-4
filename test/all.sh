#!/bin/sh
# Every check, at once: outposts can be walked, models build, and a bot can win all six. About a minute.
cd "$(dirname "$0")/.." && node test/story.mjs || exit 1
node test/layout.mjs | tail -2; node test/models.mjs | tail -1; node test/pace.mjs | tail -1
for i in 0 1 2 3 4 5; do (perl -e "alarm 55; exec @ARGV" node test/play.mjs $i "$@" 2>&1 | cut -c1-420 | tail -8) & done; wait
