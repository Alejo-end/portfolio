#!/bin/zsh
# Short silent loops for the home page strip. Each: <alias>-preview.mp4 (540 px high),
# <alias>-preview-small.mp4 (360 px high, phones) and <alias>-preview.jpg (the first frame).
set -e
S=${PREVIEWS_WORK:-./work}
O=${PREVIEWS_OUT:-../../public/videos}
DEMO=${AFTERHEAR_DEMO:?set AFTERHEAR_DEMO to the Afterhear demo film}
STRAY=../../public/media/stray/03-performance.mp4
X264=(-c:v libx264 -preset veryslow -profile:v high -pix_fmt yuv420p -movflags +faststart -an)

# loop <name> <input args...> -- <filter making [v]> <crf> <crf small>
enc() {
  local name=$1 filter=$2 crf=$3 crfs=$4; shift 4
  ffmpeg -v error -y "$@" -filter_complex "$filter;[v]split[a][b];[a]scale=-2:540:flags=lanczos[full];[b]scale=-2:360:flags=lanczos[small]" \
    -map "[full]" $X264 -crf $crf $O/$name-preview.mp4 \
    -map "[small]" $X264 -crf $crfs $O/$name-preview-small.mp4
  ffmpeg -v error -y -i $O/$name-preview.mp4 -frames:v 1 -q:v 3 $O/$name-preview.jpg
}

# A seamless loop from a stretch of film: the last half second dissolves into the
# half second before the first frame, so the end runs on into the start.
xloop() { # start length
  local L=$2 x=0.5
  echo "[0:v]trim=start=$1:duration=$L,setpts=PTS-STARTPTS,fps=30,CROP,split[s1][s2];[s1]trim=0:$x,setpts=PTS-STARTPTS[head];[s2]trim=$x:$L,setpts=PTS-STARTPTS[body];[body][head]xfade=transition=fade:duration=$x:offset=$(( L - 2*x ))[v]"
}

# afterhear: the demo film, "A call. Then it is gone." to "The call is kept."
enc afterhear "$(xloop 31 8.5 | sed 's/CROP/crop=1440:1080:240:0/')" 23 24 -i $DEMO
# stray: the patch playing, its mood turning
enc stray "$(xloop 46 8.5 | sed 's/CROP/crop=1240:620:0:140/')" 24 25 -i $STRAY
# weather: the device's own view, Helsinki, snow at night
enc weather "$(xloop 0 6.5 | sed 's/CROP/null/')" 23 24 -framerate 30 -i $S/weather/f%04d.png
# four: four's own screen frames, GRAIN then CLOUD, at the screen's 15 fps
enc four "[0:v]null[v]" 20 21 -framerate 15 -i $S/four/f%04d.png
# h2h and reins: the live site scrolled down and back up
enc h2h "[0:v]crop=900:900:0:0,split[f][r0];[r0]reverse[r];[f][r]concat=n=2:v=1[v]" 23 24 -framerate 30 -i $S/h2h/f%04d.png
enc reins "[0:v]crop=860:860:20:40,split[f][r0];[r0]reverse[r];[f][r]concat=n=2:v=1[v]" 23 24 -framerate 30 -i $S/reins/f%04d.png
ls -la $O
