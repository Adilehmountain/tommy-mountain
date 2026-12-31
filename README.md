# tommy-mountain
Actor portfolio for Tommy Mountain | SAG-AFTRA, represented by Aqua Talent.

Live at **tommy-mountain.com** (GitHub Pages, see `CNAME`). The whole site is one file, `index.html`, plus the photos in `assets/img/`. There is no build step.

## Layout: one page, one photo accordion

The page is a menu bar with a **photo accordion** underneath. Each section of the site is one panel of the accordion.

- **Desktop:** the panels sit side by side as slim black-and-white photo strips, each labeled with its number and name. Clicking a strip or a menu item opens that section. Its strip widens, the photo turns to full color and slides back to become the section's image column, and the content appears beside it. Only one section is open at a time. Hovering over a closed strip widens it slightly.
- **Tablet and phone:** the same accordion runs vertically. Each closed section is a photo band. The open one shows its photo across the top and its content underneath, and the page scrolls it into place. The menu sits behind a **Menu** button.

Every section has its own link (`tommy-mountain.com/#resume`, for example), and the browser's Back button steps through the sections viewed. The arrow keys move between strips. Visitors who have reduced motion turned on see the panels switch instantly.

**Entrance:** on each page load the photo strips rise out of the dark one after another, left to right, while a gold line draws across under the menu bar. His name then sharpens into focus, and the menu and links settle in last. It takes about 2.4 seconds and never blocks a click. The timings are the `.intro` rules near the end of the `<style>` block. Visitors with reduced motion turned on skip it.

**Gallery motion:** the hover pop-out is the `.shot:hover` rules (inside `@media (hover: hover)`, so phones and tablets skip it), and the scroll reveal is the `.gallery.reveal` rules plus the script under "Scroll reveal". It waits until the Gallery has finished opening, so no photo rises in unseen.

**Tab icon:** `favicon.svg` is his **T.M.** monogram from the menu bar, drawn as outlines in the site's serif, so it looks the same in every browser. `favicon.ico` is the fallback for older browsers, and `apple-touch-icon.png` is the icon an iPhone uses when someone saves the site to the home screen.

## Sections

The section order follows the reference site the layout was modeled on (seanmiguelperez.com). Its Press, Reviews and Q&Agent sections were left out on purpose.

| # | Menu | Id | Contents now |
|---|------|----|--------------|
| 01 | Home | `#home` | Full-bleed photo, name, brand-colored IMDb, Actors Access, Instagram and YouTube icons |
| 02 | Bio | `#bio` | Four-paragraph bio: credits, modeling & networks, representation, off camera (see `docs/bio-draft.md`) |
| 03 | Showreels | `#showreels` | 12 YouTube reels. The fireman scene is featured large, with *2 Broke Girls* and *You're the Worst* stacked beside it. The other nine run three across. Each one plays in a pop-up player. |
| 04 | Resume | `#resume` | Image of his resume (`assets/img/resume-tommy-mountain.jpg`); clicking it downloads the PDF (`assets/docs/Tommy-Mountain-Resume.pdf`) straight away. Also his stats |
| 05 | Gallery | `#gallery` | 22 photos from `assets/img/gallery/` laid out as a flat top row (photos 1 to 3), a large feature block (photos 4 to 6) and masonry columns for the rest (click to enlarge). The group and red carpet shots (Siberia premiere, Siberia cast, Lupus LA) are spaced into separate columns on desktop and kept apart on phones. On a computer, pointing at a photo lifts it forward with a gold edge and a gold **+** while the rest dim to black-and-white. On every screen, photos rise into place as they scroll into view. |
| 06 | Contact | `#contact` | Aqua Talent: Courtney Peldon, email, website, phone, office, plus his direct email |

Every section is filled in. No placeholders are left.

## How to fill things in

- **Strip photo for a section:** each `<section class="panel">` has `--img:url('assets/img/...')` and `--pos:` in its `style`. `--pos` sets the crop, for example `50% 20%`, meaning centered and near the top. On phones, an optional `--pos-m` overrides the crop for the photo band. Home uses the leather jacket, Bio the patterned shirt, Showreels the red jacket, Resume the navy jacket, Gallery the dark denim jacket & Contact the corduroy jacket.
- **Another reel, or a new order:** each reel is a `.reel-card`. Copy one and change the YouTube id in both `data-reel` and the `--thumb` link (`https://i.ytimg.com/vi/VIDEO_ID/hqdefault.jpg`), then the title and the line under it. The first card is the large featured one, and it uses `maxresdefault.jpg` in place of `hqdefault.jpg` for a sharper still. Not every video has that size, so open the link first, and fall back to `hqdefault.jpg` if it shows a grey box.
- **Gallery photo:** put the file in `assets/img/gallery/` and add a `<button class="shot">` holding its `<img>` (with `width` and `height`), the same as the others. The columns fit any shape.
- **Copyright year:** the footer shows 2027 and moves forward on its own each New Year, so it never needs editing.
- **New resume:** save the new PDF over `assets/docs/Tommy-Mountain-Resume.pdf` (keep the name, and both links keep working), then export page 1 as an image and save it over `assets/img/resume-tommy-mountain.jpg`. The PDF is served from the site itself, not Google Drive, so visitors get it as an instant download with no Drive page or sign-in.
- **Where the eyes sit on phones:** each section's `style` has `--eye` (how far down the photo his eyes are, from 0 to 1) and `--ar` (the photo's height divided by its width). On phones the crop keeps the eyes on the centre line of each closed band, and, for sections with class `eyes-m` (Bio, Showreels, Resume, Contact), of the open photo too, zooming in slightly when the eyes sit too high to centre otherwise. `eyes-band` (Home, Gallery) applies it to the closed band only. `--ex` sets the sideways crop. After swapping a section photo, update `--eye` and `--ar` to match.
- **Width of a section's photo column** once it's open: `--media` on that section, for example `#resume { --media: 24%; }`.

## Files

```
index.html                     the site
favicon.svg                    tab icon: T.M. monogram (favicon.ico and apple-touch-icon.png are its copies)
assets/img/tommy-hero.jpg      leather jacket headshot
assets/img/tommy-profile.jpg   patterned shirt headshot
assets/img/tommy-credits.jpg   corduroy jacket headshot (Contact strip)
assets/img/tommy-red-jacket.jpg    red jacket portrait (Showreels strip)
assets/img/tommy-navy-jacket.jpg   navy jacket headshot (Resume strip)
assets/docs/Tommy-Mountain-Resume.pdf   the resume visitors download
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

The 90 checks cover: the copyright year, clicking the resume downloads the PDF with no new tab, the two home subtitles on one line each on phones, the eyes centred in every phone photo band and open photo, the gallery hover pop-out and scroll reveal (and that the reveal is skipped for reduced motion), the first-load entrance (plays, finishes, leaves the page as normal, skipped for reduced motion), the gold line under the menu bar, the tab icon files, the twelve reels in order with the fireman scene featured and the rest in even rows, the menu matches the six sections in order, each menu item and strip opens only its own section, closed sections can't be reached by keyboard, hovering widens a strip, arrow keys and Enter, the Back button, links to a section and an unknown `#hash`, every contact link, the reel player and the gallery lightbox, the bio text set in the serif, justified with no indents, the brand-colored Home icons, the resume image, the twenty-two gallery photos, its top row and feature block, and the group and red carpet shots kept in separate columns, which photo each section uses, the phone layout (stacked bands, Menu button, scrolling to the open section, no sideways scroll) and reduced motion. They also check that the removed sections, the earlier effects, the photo strip, embedded photos, em dashes and the duplicate `Index.html` are all gone.
