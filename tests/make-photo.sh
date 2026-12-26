#!/usr/bin/env bash
# Turns fixture/paper.pdf into a slightly turned, slightly blurred photo on a desk.
set -euo pipefail
cd "$(dirname "$0")/../fixture"
pdftoppm -r 200 -singlefile -png paper.pdf paper
magick paper.png -resize 1400x -background '#8a7a66' -rotate 3 -blur 0x0.8 \
	-brightness-contrast -8x-15 photo.png
# The same photo as a short film for the camera: it moves down, so not all codes are visible at once.
ffmpeg -y -loglevel error -loop 1 -i photo.png -t 6 -r 10 \
	-vf "scale=1700:-1,crop=1700:956:0:'(ih-956)*t/6',scale=1920:1080,format=yuvj420p" \
	-q:v 3 camera.mjpeg </dev/null
