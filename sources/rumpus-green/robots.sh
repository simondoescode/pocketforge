#!/bin/sh
# Every hole at once, one process each: ./robots.sh [rounds]  or  ./robots.sh daily
if [ "$1" = daily ]; then   # every hole of the day, with its own twist (see ofDay in app.js)
  seq 0 219 | xargs -P 4 -I{} sh -c 't=$(( {} % 3 )); case {} in 2|20|103|112|121|124|131|134|143|146|178|202|205|209|212) t=0;; esac   # no moon with geysers or trampolines, no ice with cracking floors
    node robot.mjs {} 2 $([ $t = 1 ] && echo moon; [ $t = 2 ] && echo ice)'
else (seq 0 17; seq 36 41; seq 48 53; seq 60 2 218) | xargs -P 4 -I{} node robot.mjs {} "${1:-1}"; fi
