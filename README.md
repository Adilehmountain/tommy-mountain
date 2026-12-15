# tommy-mountain
Actor portfolio for Tommy Mountain | SAG-AFTRA, represented by Aqua Talent.

Live at **tommy-mountain.com** (GitHub Pages, see `CNAME`). The whole site is one file, `index.html`, plus the assets below. There is no build step.

## Page structure

The menu bar at the top links to the four sections, in page order. The link for the section you're viewing is underlined in gold, and a thin gold line along the bottom of the bar shows how far down the page you are. The **Resume** button stays in the bar on desktop. On phones it drops out of the bar and the resume link sits in the credits.

| # | Menu | Section id | What it is |
|---|------|-----------|------------|
| 01 | Range | `#range` | Hero: name, intro, headshot with the **genre grade dial** |
| 02 | Reel | `#reel` | **Scroll-to-scrub** preview, plus "Watch the full reel" (YouTube overlay) |
| 03 | Profile | `#profile` | "The file.": training, stats, second photo |
| 04 | Contact | `#contact` | **Closing credits**: representation, links, closing title card |

The **focus pull** effect applies across all sections.

## The four effects

**Genre grade dial (Range).** Drag across the headshot, use the slider, tap the photo, or click a stop. The grade moves between Natural, Sci-fi, Crime and Comedy, in the order of the target genres. Each grade is a row in the `GRADES` table in the script: CSS filter values (saturation, contrast, brightness), plus four blend layers (a soft-light color wash, a multiply shade, screen key lights from the left and right) and a vignette. To retune a look, edit its numbers in that table. The first time the photo scrolls into view, the dial runs through every grade once so visitors can see what it does.

**Scroll-to-scrub reel (Reel).** The section is 320vh tall, with a 16:9 frame pinned to the screen. Scrolling through the section moves the clip forward and back, with a running timecode at 24 fps.

> The clip that ships now, `assets/reel/scrub.mp4`, is a **placeholder** made from the three headshots (slow pushes with crossfades). Swap in a 6 to 10 second piece of class or set footage.

To swap the clip, export it silent, 16:9, then run:

```bash
ffmpeg -i your-clip.mov -vf "scale=960:-2,fps=24" -an -c:v libx264 -crf 28 -preset slow -g 6 -keyint_min 6 -sc_threshold 0 -movflags +faststart assets/reel/scrub.mp4
```

```bash
ffmpeg -y -i assets/reel/scrub.mp4 -frames:v 1 -q:v 4 assets/reel/scrub-poster.jpg
```

`-g 6` (a keyframe every 6 frames) is what makes the scrubbing smooth. Keep the file under about 3 MB. The server has to support HTTP Range requests for seeking, which GitHub Pages does.

**Focus pull (sitewide).** Each element marked `data-focus="0|1|2"` sits on a focal plane. As a section scrolls in from the bottom, each plane comes into focus in turn (depth 0, then 1, then 2), like a camera's focus moving between planes, and planes go soft again as they slide under the menu bar. Anything already on screen when the page opens starts sharp.

**Closing credits (Contact).** Representation, links and the photography credit are laid out like end credits, with each line fading in at the bottom of the screen and out under the menu bar. **Roll credits** scrolls the page by itself at credit speed. Any scroll, tap or key press stops it. The page ends on a full-screen title card.

All four effects respect `prefers-reduced-motion`: blur and fades turn off, the dial changes instantly, and the content stays fully usable.

## Files

```
index.html                  the site
assets/img/tommy-hero.jpg   hero headshot (Range, and the grade dial)
assets/img/tommy-profile.jpg  Profile photo
assets/img/tommy-credits.jpg  closing title card backdrop
assets/reel/scrub.mp4       scroll-scrub clip (placeholder, see above)
assets/reel/scrub-poster.jpg  first frame of the clip
tests/serve.mjs             local static server with Range support
tests/site.test.mjs         end-to-end checks (Playwright)
```

## Preview and test locally

To preview, run this and open http://localhost:8765/:

```bash
node tests/serve.mjs
```

To run the tests:

```bash
node tests/site.test.mjs
```

The tests cover the menu and the section highlighting, each grade and dragging across the photo, scrub accuracy and the pinned frame, focus at load and on entry, Roll credits and stopping it, every contact link, the reel overlay, phone layout (no sideways scroll, menu on one line) and reduced motion. They also check that the photo strip, embedded photos, em dashes and the duplicate `Index.html` are gone for good.
