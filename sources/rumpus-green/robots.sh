#!/bin/sh
# Every hole at once, one process each: ./robots.sh [rounds]
seq 0 17 | xargs -P 4 -I{} node robot.mjs {} "${1:-1}"
