CINEMATIC IMAGE SEQUENCE

The hero currently uses portrait-cutout.webp (Alvin's real headshot with the
background removed; the face is not altered) plus CSS lighting layers.

To add a real scroll-controlled sequence:
1. Make a short video of the portrait (for example with Google Flow,
   image-to-video, 4 to 6 seconds, subtle camera push-in, no face changes).
2. Extract frames (needs FFmpeg):
   desktop, 1920 wide, 12 fps:
     ffmpeg -i hero.mp4 -vf "fps=12,scale=1920:-2" -c:v libwebp -quality 72 desktop/frame_%03d.webp
   mobile, 900 wide, 8 fps:
     ffmpeg -i hero.mp4 -vf "fps=8,scale=900:-2" -c:v libwebp -quality 70 mobile/frame_%03d.webp
3. Count the files and put the numbers in manifest.json ("count").
4. Commit and push. The page loads frame 1 first, then the rest nearest to
   the current scroll position, and skips any missing frame.

The sequence is not loaded when the visitor prefers reduced motion or has
Save-Data on; the layered portrait is shown instead.
Keep headings and buttons out of the video: the page draws them as HTML.
