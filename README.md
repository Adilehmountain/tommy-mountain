# tommy-mountain
Actor portfolio for Tommy Mountain | SAG-AFTRA, represented by Aqua Talent.

Live at **tommy-mountain.com** (GitHub Pages, see `CNAME`). The whole site is one file, `index.html`, plus the photos in `assets/img/`. There is no build step.

## Layout: one page, one photo accordion

The page is a menu bar with a **photo accordion** underneath. Each section of the site is one panel of the accordion.

- **Desktop:** the panels sit side by side as slim black-and-white photo strips, each labeled with its number and name. Clicking a strip or a menu item opens that section. Its strip widens, the photo turns to full color and slides back to become the section's image column, and the content appears beside it. Only one section is open at a time. Hovering over a closed strip widens it slightly.
- **Tablet and phone:** the same accordion runs vertically. Each closed section is a photo band. The open one shows its photo across the top and its content underneath, and the page scrolls it into place. The menu sits behind a **Menu** button.

Every section has its own link (`tommy-mountain.com/#resume`, for example), and the browser's Back button steps through the sections viewed. The arrow keys move between strips. Visitors who have reduced motion turned on see the panels switch instantly.

## Sections

The sections and their order mirror the reference site the layout was modeled on (seanmiguelperez.com).

| # | Menu | Id | Reference section | Contents now |
|---|------|----|-------------------|--------------|
| 01 | Home | `#home` | Home | Full-bleed photo, name, IMDb and Actors Access icons, Instagram and YouTube icons |
| 02 | Bio | `#bio` | Bio | Final approved bio plus the training paragraph from the old site |
| 03 | Showreels | `#showreels` | Showreels (4 reels) | Demo Reel (plays the YouTube reel) plus **3 empty reel slots** |
| 04 | Resume | `#resume` | Resume | Resume card that opens the PDF, and his stats |
| 05 | Press | `#press` | Press (EPK + press links) | **Empty**: EPK card and a press links list |
| 06 | Reviews | `#reviews` | Reviews | **Empty**: six quote cards |
| 07 | Gallery | `#gallery` | Gallery | 3 headshots (click to enlarge) plus **4 empty photo slots** |
| 08 | Contact | `#contact` | Contact (agency) | Aqua Talent: Courtney Peldon, email, website, phone, office, plus his direct email |
| 09 | Off Camera | `#off-camera` | Q&Agent (the reference actor's coaching business) | Painter, fantasy reader, dogs, plus **one empty feature column** |

Anything still to fill in is drawn with a dashed border and a gold **TO FILL** tag, so it's easy to spot.

## How to fill things in

- **Strip photo for a section:** each `<section class="panel">` has `--img:url('assets/img/...')` and `--pos:` in its `style`. `--pos` sets the crop, for example `50% 20%`, meaning centered and near the top. On phones, an optional `--pos-m` overrides the crop for the photo band. There are three photos now, so the strips reuse them with different crops. Add more photos to `assets/img/` and give each section its own.
- **Another reel:** copy the featured `.reel-card`, set `data-reel` to the YouTube video id, set `--thumb` to a still, and delete one of the TO FILL cards.
- **Gallery photo:** replace a `.shot-ph` block with a `<button class="shot">` holding an `<img>`, the same as the three that are there.
- **Reviews:** use real quotes only. Replace a placeholder card's text and `<cite>`, and remove the `ph` class and the TO FILL tag.
- **Width of a section's photo column** once it's open: `--media` on that section, for example `#resume { --media: 24%; }`.

## Files

```
index.html                     the site
assets/img/tommy-hero.jpg      leather jacket headshot
assets/img/tommy-profile.jpg   patterned shirt headshot
assets/img/tommy-credits.jpg   corduroy jacket headshot
tests/serve.mjs                local static server
tests/site.test.mjs            end-to-end checks (Playwright)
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

The 56 checks cover: the menu matches the nine sections in order, each menu item and strip opens only its own section, closed sections can't be reached by keyboard, hovering widens a strip, arrow keys and Enter, the Back button, links to a section and an unknown `#hash`, every contact link, the reel player and the gallery lightbox, the phone layout (stacked bands, Menu button, scrolling to the open section, no sideways scroll) and reduced motion. They also check that the earlier effects, the photo strip, embedded photos, em dashes and the duplicate `Index.html` are all gone.
