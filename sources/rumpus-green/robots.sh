#!/bin/sh
# Every hole at once, one process each: ./robots.sh [rounds]  or  ./robots.sh daily
if [ "$1" = daily ]; then   # every hole of the day, with its own twist (see ofDay in app.js)
  seq 0 35 | xargs -P 4 -I{} sh -c 't=$(( {} % 18 == 2 ? 0 : ({} + 32) * 23 % 3 )); node robot.mjs {} 2 $([ $t = 1 ] && echo moon; [ $t = 2 ] && echo ice)'
else seq 0 17 | xargs -P 4 -I{} node robot.mjs {} "${1:-1}"; fi
