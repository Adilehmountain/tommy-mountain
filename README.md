# tommy-mountain
Actor portfolio for Tommy Mountain | SAG-AFTRA, represented by Aqua Talent.

Live at **tommy-mountain.com** (GitHub Pages, see `CNAME`). The whole site is one file, `index.html`, plus the photos in `assets/img/`. There is no build step.

## Layout: one page, one photo accordion

The page is a menu bar with a **photo accordion** underneath. Each section of the site is one panel of the accordion.

- **Desktop:** the panels sit side by side as slim black-and-white photo strips, each labeled with its number and name. Clicking a strip or a menu item opens that section. Its strip widens, the photo turns to full color and slides back to become the section's image column, and the content appears beside it. Only one section is open at a time. Hovering over a closed strip widens it slightly.
- **Tablet and phone:** the same accordion runs vertically. Each closed section is a photo band. The open one shows its photo across the top and its content underneath, and the page scrolls it into place. The menu sits behind a **Menu** button.

Every section has its own link (`tommy-mountain.com/#resume`, for example), and the browser's Back button steps through the sections viewed. The arrow keys move between strips. Visitors who have reduced motion turned on see the panels switch instantly.

## Sections

The section order follows the reference site the layout was modeled on (seanmiguelperez.com). Its Press, Reviews and Q&Agent sections were left out on purpose.

| # | Menu | Id | Contents now |
|---|------|----|--------------|
| 01 | Home | `#home` | Full-bleed photo, name, brand-colored IMDb, Actors Access, Instagram and YouTube icons |
| 02 | Bio | `#bio` | Four-paragraph bio: credits, modeling & networks, representation, off camera (see `docs/bio-draft.md`) |
| 03 | Showreels | `#showreels` | Demo Reel (plays the YouTube reel) plus **3 empty reel slots** |
| 04 | Resume | `#resume` | Image of his resume (`assets/img/resume-tommy-mountain.jpg`) that opens the PDF, and his stats |
| 05 | Gallery | `#gallery` | 17 photos from `assets/img/gallery/` laid out as a flat top row (photos 1 to 3), a large feature block (photos 4 to 6) and masonry columns for the rest (click to enlarge) |
| 06 | Contact | `#contact` | Aqua Talent: Courtney Peldon, email, website, phone, office, plus his direct email |

Anything still to fill in is drawn with a dashed border and a gold **TO FILL** tag, so it's easy to spot.

## How to fill things in

- **Strip photo for a section:** each `<section class="panel">` has `--img:url('assets/img/...')` and `--pos:` in its `style`. `--pos` sets the crop, for example `50% 20%`, meaning centered and near the top. On phones, an optional `--pos-m` overrides the crop for the photo band. Home uses the leather jacket, Bio the patterned shirt, Showreels the red jacket, Resume the navy jacket, Gallery the dark denim jacket & Contact the corduroy jacket.
- **Another reel:** copy the featured `.reel-card`, set `data-reel` to the YouTube video id, set `--thumb` to a still, and delete one of the TO FILL cards.
- **Gallery photo:** put the file in `assets/img/gallery/` and add a `<button class="shot">` holding its `<img>` (with `width` and `height`), the same as the others. The columns fit any shape.
- **New resume:** export page 1 of the PDF as an image, save it over `assets/img/resume-tommy-mountain.jpg`, and point the two Drive links at the new PDF.
- **Width of a section's photo column** once it's open: `--media` on that section, for example `#resume { --media: 24%; }`.

## Files

```
index.html                     the site
assets/img/tommy-hero.jpg      leather jacket headshot
assets/img/tommy-profile.jpg   patterned shirt headshot
assets/img/tommy-credits.jpg   corduroy jacket headshot (Contact strip)
assets/img/tommy-red-jacket.jpg    red jacket portrait (Showreels strip)
assets/img/tommy-navy-jacket.jpg   navy jacket headshot (Resume strip)
assets/img/tommy-denim-jacket.jpg  dark denim jacket portrait (Gallery strip)
tests/serve.mjs                local static server
tests/site.test.mjs            end-to-end checks (Playwright)
tools/build-offline.py         builds a one-file offline preview with the photos embedded
tools/restore-images.py        rebuilds the three original photos from the old embedded page
docs/bio-draft.md              bio drafts, notes and the reference site's bio
```

## Preview and test locally

To preview, run this and open http://localhost:8765/:

```bash
node tests/serve.mjs
```

To make a single-file copy you can open offline by double-click:

```bash
python3 tools/build-offline.py
```

To run the tests:

```bash
node tests/site.test.mjs
```

The 66 checks cover: the menu matches the six sections in order, each menu item and strip opens only its own section, closed sections can't be reached by keyboard, hovering widens a strip, arrow keys and Enter, the Back button, links to a section and an unknown `#hash`, every contact link, the reel player and the gallery lightbox, the bio text set in the serif, justified with no indents, the brand-colored Home icons, the resume image, the seventeen gallery photos and its top row and feature block, which photo each section uses, the phone layout (stacked bands, Menu button, scrolling to the open section, no sideways scroll) and reduced motion. They also check that the removed sections, the earlier effects, the photo strip, embedded photos, em dashes and the duplicate `Index.html` are all gone.
