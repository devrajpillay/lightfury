#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
g++ -O3 -ffast-math -std=c++17 tools/peaks.cpp -o tools/peaks
tools/peaks | convert ppm:- -sampling-factor 4:4:4 -quality 94 assets/peaks.jpg
