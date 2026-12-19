#!/bin/bash
# Client du banc d'essai (serve.mjs, à côté ; catalogue des testeurs : docs/testing/profiles.md).
# Usage : pd.sh PORT <ordre> [arguments]. Les ordres (texte repris tel quel dans les consignes des testeurs) :
#  eval 'js'            run JS in the page (app = window.__app); use `return` to get a value back
#  advance [hours] [1]  play time like the real game (stops on decisions/scenes/idle ships); refuses if a window is open
#                       or a ship waits for orders (add 1 to play on anyway, like pressing ▶ with an idle ship)
#  autopilot DAYS [1|0] [leaning]  fast-forward DAYS with an automatic captain sailing your ships (1 = it also buys/sells ships;
#                       leaning vertueux|batisseur|conquerant = that captain's habits); auto-answers receipts, fines, incidents
#  routine DAYS [1]     play like advance for up to DAYS days, clicking Collect on plain payments; stops on anything else
#  shot FILE [selector] screenshot (whole 2560x1440 screen, or one element). .jpg recommended
#  clip FILE x,y,w,h    screenshot of a region (zoom on small text)
#  click 'selector'     Playwright selector: CSS, or text=Accept, or 'button:has-text("Buy")'
#  clickxy X Y          click at screen coordinates (2560x1440 space)
#  key KEY              keyboard key (Space, Escape, Tab…)
#  select 'selector' 'option label'  pick an option in a drop-down menu (<select>), returns its options
#  status               compact summary of what the screen shows: date, money, office, reputation, victory rings, ships waiting, ranking, game over
#  savefile FILE        write the game to FILE on disk (do it at every check-in) · loadfile FILE  load it back (from the title screen or in game)
#  text [selector] [max]  visible text of an element (default body)
#  buttons [selector]   visible buttons/tabs/links with their centre @x,y (2560x1440 screen space) for clickxy
#  hover X Y            move the mouse there (tooltips); returns any tooltip text found
#  wheel X Y DY         mouse wheel at X,Y (map zoom: negative DY zooms in)
#  live MS [speed]      let the game clock run in real time for MS ms (max 15000) at speed 1-3, then freeze again
P=$1; C=$2; shift 2
case $C in
  eval) curl -s "localhost:$P/eval" --data-binary "$1";;
  advance) curl -s "localhost:$P/advance?h=${1:-24}&anyway=${2:-0}";;
  autopilot) curl -s "localhost:$P/autopilot?days=${1:-30}&fleet=${2:-0}&leaning=${3:-}";;
  routine) curl -s "localhost:$P/routine?days=${1:-30}&anyway=${2:-0}";;
  shot) if [ -n "$2" ]; then curl -s -G "localhost:$P/shot" --data-urlencode "path=$1" --data-urlencode "sel=$2"; else curl -s -G "localhost:$P/shot" --data-urlencode "path=$1"; fi;;
  clip) curl -s -G "localhost:$P/shot" --data-urlencode "path=$1" --data-urlencode "clip=$2";;
  click) curl -s -G "localhost:$P/click" --data-urlencode "sel=$1";;
  clickxy) curl -s -G "localhost:$P/click" --data-urlencode "x=$1" --data-urlencode "y=$2";;
  key) curl -s -G "localhost:$P/key" --data-urlencode "k=$1";;
  text) curl -s -G "localhost:$P/text" --data-urlencode "sel=${1:-body}" --data-urlencode "max=${2:-6000}";;
  buttons) curl -s -G "localhost:$P/buttons" --data-urlencode "sel=${1:-body}";;
  hover) curl -s -G "localhost:$P/hover" --data-urlencode "x=$1" --data-urlencode "y=$2";;
  wheel) curl -s -G "localhost:$P/wheel" --data-urlencode "x=$1" --data-urlencode "y=$2" --data-urlencode "dy=${3:--300}";;
  live) curl -s -G "localhost:$P/live" --data-urlencode "ms=${1:-4000}" --data-urlencode "speed=${2:-1}";;
  status) curl -s "localhost:$P/status";;
  savefile) curl -s -G "localhost:$P/savefile" --data-urlencode "path=$1";;
  loadfile) curl -s -G "localhost:$P/loadfile" --data-urlencode "path=$1";;
  select) curl -s -G "localhost:$P/select" --data-urlencode "sel=$1" --data-urlencode "label=$2";;
  *) echo "unknown command";;
esac
echo
