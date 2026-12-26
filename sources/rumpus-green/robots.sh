#!/bin/sh
# Every hole at once, one process each: ./robots.sh [rounds]  or  ./robots.sh daily
if [ "$1" = daily ]; then   # every hole of the day, with its own twist (see ofDay in app.js)
  seq 0 59 | xargs -P 4 -I{} sh -c 't=$(( {} == 2 || {} == 20 ? 0 : ({} + 56) * 11 % 3 )); node robot.mjs {} 2 $([ $t = 1 ] && echo moon; [ $t = 2 ] && echo ice)'
else (seq 0 17; seq 36 41; seq 48 53) | xargs -P 4 -I{} node robot.mjs {} "${1:-1}"; fi
