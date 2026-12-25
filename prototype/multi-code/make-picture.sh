#!/usr/bin/env bash
# Turns fixture/letter.pdf into a photo-like picture and a short film for the camera tests.
set -euo pipefail
cd "$(dirname "$0")/fixture"
pdftoppm -r 200 -png letter.pdf page
# A slightly turned, slightly blurred page on a desk, as a 1920 x 1080 camera sees it.
magick page-1.png -resize 1500x -background '#8a7a66' -rotate 4 -gravity center -extent 1700x2300 \
	-blur 0x0.8 -brightness-contrast -8x-15 desk.png
# The film moves down over the page, so not all codes are visible at once.
ffmpeg -y -loglevel error -loop 1 -i desk.png -t 6 -r 10 \
	-vf "crop=1700:956:0:'(ih-956)*t/6',scale=1920:1080,format=yuvj420p" -q:v 3 camera.mjpeg
