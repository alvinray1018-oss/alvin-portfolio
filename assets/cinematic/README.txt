CINEMATIC HERO CLIP

Source: Alvin's approved portrait video (8 s, 1280x720, 24 fps). Only a short
segment is used: source frames 60-134 (2.5 s to 5.6 s). It starts after the
blink, with both eyes open in a three-quarter view, turns to the camera and
ends on a relaxed smile. Audio removed.

hero.webm / hero.mp4   3.1 s, 920x720 (head and shoulders, cropped x 360-1280),
                       shadows lifted slightly (gamma 1.1). ~65 KB / ~205 KB.
poster-start.webp      first frame, shown until the clip plays
poster-end.webp        last frame, the still for reduced motion, Save-Data,
                       deep links and when autoplay is refused

The clip plays once at natural speed, never loops, never reverses and is not
tied to scroll. Scroll only moves the light, the type and the workflow line.

Rebuild (FFmpeg):
  VF="trim=start_frame=60:end_frame=135,setpts=PTS-STARTPTS,crop=920:720:360:0,eq=gamma=1.1:brightness=0.015"
  ffmpeg -i source.mp4 -an -vf "$VF" -c:v libx264 -pix_fmt yuv420p -crf 23 -preset slow -movflags +faststart hero.mp4
  ffmpeg -i source.mp4 -an -vf "$VF" -c:v libvpx-vp9 -b:v 0 -crf 36 -row-mt 1 hero.webm
  ffmpeg -i hero.mp4 -frames:v 1 -c:v libwebp -quality 86 poster-start.webp
  ffmpeg -sseof -0.05 -i hero.mp4 -frames:v 1 -c:v libwebp -quality 86 poster-end.webp
Keep headings and buttons out of the video: the page draws them as HTML.
