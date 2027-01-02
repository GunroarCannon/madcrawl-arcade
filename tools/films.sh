#!/bin/sh
# Records the little films that play on the cabinets. sh tools/films.sh outdir id:from[:seed] id:from ...   Needs NAPI_CANVAS and FFMPEG set.
o=$1; shift; for a in "$@"; do IFS=: read -r id from seed <<X
$a
X
node tools/playtest.js "$id" --film "$o/$id.webp" --from "${from:-12}" --secs 4 --skill 1 --seed "${seed:-3}"; done
