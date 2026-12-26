# Preview loops

These scripts make the short silent loops on the home page strip.

1. Capture the frames into `work/` (this folder is ignored by git):
   - `node scrollcap.cjs <url> work/h2h 0 <to> <seconds>` for H2H and REINS (the live site, scrolled).
   - `node weathercap.cjs <html> work/weather <scene> <seconds>` for Weather.
   - `FOUR_CLIPS=<four site public/clips> python3 fourframes.py <clip ids>` in `work/` for Four.
2. Set `AFTERHEAR_DEMO` to the Afterhear demo film.
3. Run `zsh make.sh` from this folder. The clips go to `public/videos/`.

You need Playwright, ffmpeg and Pillow.
