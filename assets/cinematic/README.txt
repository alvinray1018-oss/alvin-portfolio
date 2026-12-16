CINEMATIC HERO SEQUENCE

Source: Alvin's approved portrait video (8 s, 1280x720, 24 fps, 192 frames).
Audio is not used. The video file itself is not in the repo; only frames are.

desktop/  96 WebP frames (every 2nd source frame), 1280x720, quality 80, ~1.6 MB
mobile/   64 WebP frames (every 3rd source frame), 720x720 crop around the
          face (x offset 408) scaled to 600x600, quality 76, ~0.8 MB
poster.webp / poster-mobile.webp  frame 1, shown before any frame loads and
          as the still image for reduced motion, Save-Data, low-power devices
          and short screens.

manifest.json "keys" maps scroll progress to a position in the video:
  0-25% scroll  -> first 19% of the video (the slow look-left opening)
  25-50% scroll -> 19-57% (the head turn, where most motion happens)
  50-75% scroll -> 57-100% (settles on camera)
  75-100% scroll -> last frame held while the page hands off to the console

To replace the footage (FFmpeg):
  ffmpeg -i hero.mp4 -an -vf "select='not(mod(n\,2))',setpts=N/TB" -fps_mode passthrough -c:v libwebp -quality 80 -compression_level 6 desktop/frame_%03d.webp
  ffmpeg -i hero.mp4 -an -vf "select='not(mod(n\,3))',setpts=N/TB,crop=720:720:408:0,scale=600:600" -fps_mode passthrough -c:v libwebp -quality 76 -compression_level 6 mobile/frame_%03d.webp
  ffmpeg -i hero.mp4 -frames:v 1 -c:v libwebp -quality 86 poster.webp
  ffmpeg -i hero.mp4 -frames:v 1 -vf "crop=720:720:408:0,scale=600:600" -c:v libwebp -quality 84 poster-mobile.webp
Then update "count" in manifest.json and bump ?v= in index.html.
Keep headings and buttons out of the video: the page draws them as HTML.
