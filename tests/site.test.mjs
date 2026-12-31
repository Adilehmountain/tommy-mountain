// End-to-end checks for the single-page photo accordion site.
// Run: node tests/site.test.mjs   (needs Playwright with Chromium installed)
import { createRequire } from 'node:module';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { serve } from './serve.mjs';

const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const ROOT = new URL('..', import.meta.url);
const PORT = 8799;
const BASE = `http://localhost:${PORT}/`;
const SECTIONS = ['home', 'bio', 'showreels', 'resume', 'gallery', 'contact'];
const LABELS = ['Home', 'Bio', 'Showreels', 'Resume', 'Gallery', 'Contact'];

let failures = 0, passes = 0;
const ok = (cond, msg) => { if (cond) { passes++; console.log('  ✓ ' + msg); } else { failures++; console.log('  ✗ ' + msg); } };
const wait = ms => new Promise(r => setTimeout(r, ms));
const openId = p => p.$eval('.panel.is-open', e => e.id);
const openCount = p => p.$$eval('.panel.is-open', els => els.length);

// ── Static checks ─────────────────────────────────────────────
console.log('Static');
const html = readFileSync(new URL('index.html', ROOT), 'utf8');
ok(!readdirSync(ROOT).includes('Index.html'), 'capitalized Index.html duplicate is gone');
ok(!/marquee/i.test(html), 'photo strip (marquee) is gone');
ok(!/data-focus|scrub|grade-|credit-roll|roll-btn/.test(html), 'earlier effects (focus pull, scrub reel, grade dial, credits roll) are fully stripped');
ok(!/id="(press|reviews|off-camera)"/.test(html) && !/#(press|reviews|off-camera)"/.test(html), 'Press, Reviews and Off Camera sections are removed');
ok(!/data:image\/(jpeg|png|webp);base64/.test(html), 'no base64 photos embedded in the page');
ok(!/class="bio-lead"/.test(html), 'bio has no separate lead style');
ok(!html.includes('\u2014'), 'no em dashes anywhere in the page');
ok(!existsSync(new URL('assets/reel', ROOT)), 'unused reel assets removed');
ok(html.includes('static.cloudflareinsights.com') && html.includes('clarity.ms'), 'analytics snippets preserved');
const REELS = ['oGZdHpFuavg', 'l_ryEB8mLYY', 'RbZ5VH8AqF4', 'o8N1v7AcWEg', 'hse7vYILjfk', 'ql9-BNm5bqw', 'ncErUOiT8As', 'o8fB2s82LZY', '1GO_R6ajtTI', 'yItChcG4PZ0', 'YJHXRNjQAsU', 'z-SS9fYsTdE'];
const reelIds = [...html.matchAll(/data-reel="([\w-]+)"/g)].map(m => m[1]);
ok(JSON.stringify(reelIds) === JSON.stringify(REELS), `Showreels holds the twelve reels in order, fireman scene first (${reelIds.length})`);
ok(!html.includes('tcdgfJEDyTY'), 'the old demo reel (no longer on YouTube) is gone');
ok(!/class="[^"]*\bph\b|To fill/.test(html), 'no "To fill" placeholders are left on the page');
const fav = readFileSync(new URL('favicon.svg', ROOT), 'utf8');
ok(/rel="icon" href="favicon\.svg"/.test(html) && /rel="icon" href="favicon\.ico"/.test(html) && /rel="apple-touch-icon" href="apple-touch-icon\.png"/.test(html), 'tab icon links: SVG, ICO fallback and iPhone home-screen icon');
ok(/<path [^>]*d="M/.test(fav) && !/<text/.test(fav) && existsSync(new URL('favicon.ico', ROOT)) && existsSync(new URL('apple-touch-icon.png', ROOT)), 'tab icon is the T.M. initials drawn as outlines (no font needed), with ICO and PNG copies');

const server = await serve(PORT);
const browser = await chromium.launch();

async function load(opts) {
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/cloudflareinsights|clarity\.ms|youtube\.com|ytimg\.com/, r => r.abort());
  return { ctx, page, errors };
}

try {
  // ── Desktop ─────────────────────────────────────────────────
  console.log('Desktop 1440x900');
  {
    const { ctx, page, errors } = await load({ viewport: { width: 1440, height: 900 } });
    await page.goto(BASE);

    // First-load entrance: starts dark, then everything settles in and the class is cleared
    const early = await page.evaluate(() => ({
      intro: document.documentElement.classList.contains('intro'),
      name: +getComputedStyle(document.querySelector('.home-name')).opacity,
      photo: document.querySelector('#home .panel-media').getAnimations().length,
    }));
    ok(early.intro && early.name < 0.5 && early.photo > 0, `entrance plays on first load (name opacity ${early.name.toFixed(2)} at start, photos animating)`);
    await wait(2900);
    const settled = await page.evaluate(() => {
      const n = getComputedStyle(document.querySelector('.home-name'));
      const l = getComputedStyle(document.getElementById('nav'), '::after');
      return { intro: document.documentElement.classList.contains('intro'), name: +n.opacity, blur: n.filter, transform: n.transform,
        media: [...document.querySelectorAll('.panel-media')].every(m => +getComputedStyle(m).opacity === 1),
        line: l.backgroundImage.includes('gradient') && +l.opacity > 0.3 && l.transform === 'none' };
    });
    ok(!settled.intro && settled.name === 1 && settled.blur === "none" && settled.transform === "none" && settled.media, 'entrance finishes in under 3 seconds and leaves the page exactly as normal');
    ok(settled.line, 'menu bar has its thin gold line underneath');

    const menu = await page.$$eval('.menu a', as => as.map(a => [a.getAttribute('href'), a.textContent.trim()]));
    ok(JSON.stringify(menu.map(m => m[0])) === JSON.stringify(SECTIONS.map(s => '#' + s)), 'menu links match the six sections, in order');
    ok(JSON.stringify(menu.map(m => m[1])) === JSON.stringify(LABELS), 'menu labels read Home, Bio, Showreels, Resume, Gallery, Contact');
    ok(JSON.stringify(await page.$$eval('.panel', ps => ps.map(p => p.id))) === JSON.stringify(SECTIONS), 'accordion panels appear in the same order as the menu');
    ok(await openId(page) === 'home' && await openCount(page) === 1, 'Home is the only open panel at load');
    ok(await page.$eval('.menu a[data-open="home"]', a => a.getAttribute('aria-current')) === 'true', 'menu marks Home as current');

    const fits = await page.evaluate(() => {
      const acc = document.getElementById('acc').getBoundingClientRect();
      return Math.round(acc.bottom) <= innerHeight && document.documentElement.scrollHeight <= innerHeight + 1;
    });
    ok(fits, 'whole accordion fits the screen below the menu (no page scroll)');

    const stripW = await page.$eval('#bio', e => e.getBoundingClientRect().width);
    ok(stripW >= 60 && stripW <= 70, `closed panels are slim photo strips (${Math.round(stripW)}px)`);

    // Every menu item opens its panel
    for (const id of SECTIONS) {
      await page.click(`.menu a[data-open="${id}"]`);
      await wait(900);
      const state = await page.evaluate(id => {
        const p = document.getElementById(id);
        return {
          open: p.classList.contains('is-open'),
          count: document.querySelectorAll('.panel.is-open').length,
          expanded: p.querySelector('.strip').getAttribute('aria-expanded'),
          inert: p.querySelector('.panel-body').inert,
          width: p.getBoundingClientRect().width,
          current: document.querySelector(`.menu a[data-open="${id}"]`).getAttribute('aria-current'),
          hash: location.hash,
          titleVisible: p.querySelector('.panel-body').checkVisibility({ visibilityProperty: true, opacityProperty: true }),
        };
      }, id);
      ok(state.open && state.count === 1 && state.expanded === 'true' && !state.inert && state.width > 800 && state.current === 'true' && state.hash === '#' + id && state.titleVisible,
        `menu "${id}" opens that panel alone (${Math.round(state.width)}px wide)`);
    }

    // Clicking a photo strip opens it
    await page.click('#gallery .strip');
    await wait(900);
    ok(await openId(page) === 'gallery', 'clicking a photo strip opens that section');
    ok(await page.$eval('#home .panel-body', b => b.inert), 'closed sections are inert (not reachable by keyboard)');

    // Hover peek on a closed strip
    const before = await page.$eval('#contact', e => e.getBoundingClientRect().width);
    await page.hover('#contact .strip');
    await wait(900);
    const after = await page.$eval('#contact', e => e.getBoundingClientRect().width);
    ok(after > before + 20, `hovering a closed strip widens it (${Math.round(before)} to ${Math.round(after)}px)`);

    // Keyboard: arrows move between strips, Enter opens
    await page.focus('#bio .strip');
    await page.keyboard.press('ArrowRight');
    ok(await page.evaluate(() => document.activeElement.closest('.panel').id) === 'showreels', 'ArrowRight moves focus to the next strip');
    await page.keyboard.press('Enter');
    await wait(900);
    ok(await openId(page) === 'showreels', 'Enter opens the focused strip');

    // Back button returns to the previous section
    await page.goBack();
    await wait(900);
    ok(await openId(page) === 'gallery', 'browser Back reopens the previous section');

    // Links that must be on the page
    for (const href of ['https://www.imdb.com/name/nm4530214/', 'https://resumes.actorsaccess.com/854703-2365414',
      'https://instagram.com/tommymountain', 'https://youtube.com/@tommy.mountain',
      'assets/docs/Tommy-Mountain-Resume.pdf',
      'mailto:info@aquatalent.com', 'tel:+13108598889', 'mailto:thomasjmountain@gmail.com'])
      ok(await page.$(`a[href="${href}"]`) !== null, `link present: ${href}`);
    const copy = await page.textContent('#contact');
    ok(/© 2027 Tommy Mountain/.test(copy) && !/© 2026/.test(copy), 'copyright reads © 2027 Tommy Mountain');
    const bio = await page.textContent('#bio');
    ok(bio.includes('American actor and proud SAG-AFTRA member of 10+ years') && bio.includes('fast-rising world of verticals.') && bio.includes('pack of big dogs'), 'Bio section shows the new four-paragraph bio');
    ok(!bio.includes('binge-ready') && !/crime,/.test(bio), 'Bio drops the cut phrases (binge-ready series, crime)');
    const photos = await page.$$eval('.panel', ps => Object.fromEntries(ps.map(p => [p.id, (p.getAttribute('style').match(/assets\/img\/([\w-]+)\.jpg/) || [])[1]])));
    ok(JSON.stringify(photos) === JSON.stringify({ home: 'tommy-hero', bio: 'tommy-profile', showreels: 'tommy-red-jacket', resume: 'tommy-navy-jacket', gallery: 'tommy-denim-jacket', contact: 'tommy-credits' }), `each section uses its chosen photo (${JSON.stringify(photos)})`);

    // Home icons: brand-colored marks, bigger tiles
    await page.click('.menu a[data-open="home"]');
    await wait(900);
    const icons = await page.$$eval('#home .icon', as => as.map(a => ({ label: a.getAttribute('aria-label'), w: a.getBoundingClientRect().height, svg: a.querySelector('svg')?.innerHTML || '' })));
    ok(JSON.stringify(icons.map(i => i.label)) === JSON.stringify(['IMDb', 'Actors Access', 'Instagram', 'YouTube']), 'Home shows IMDb, Actors Access, Instagram and YouTube icons');
    ok(icons.every(i => i.w >= 50 && i.w <= 60), `icon tiles are bigger but modest, heights (${icons.map(i => Math.round(i.w)).join(', ')}px)`);
    ok(icons[0].svg.includes('#F5C518') && icons[2].svg.includes('radialGradient') && icons[3].svg.includes('#FF0000'), 'icons use the brand colors (IMDb yellow, Instagram gradient, YouTube red)');

    // Bio: every paragraph in the same serif, justified, no indent
    await page.click('.menu a[data-open="bio"]');
    await wait(900);
    const paras = await page.$$eval('#bio .bio-text p', ps => ps.map(p => { const c = getComputedStyle(p); return [c.fontFamily, c.fontSize, c.textIndent, c.textAlign]; }));
    ok(paras.length === 4 && paras.every(x => JSON.stringify(x) === JSON.stringify(paras[0])) && /Instrument Serif/.test(paras[0][0]) && parseFloat(paras[0][2]) === 0 && paras[0][3] === 'justify', `all four bio paragraphs share the serif, justified with no indent (${paras[0]})`);

    // Resume: the real resume page, linked to the PDF
    await page.click('.menu a[data-open="resume"]');
    await wait(900);
    const resumeImg = await page.$eval('#resume .paper img', i => [i.complete && i.naturalWidth, i.closest('a').href]);
    ok(resumeImg[0] === 1100 && resumeImg[1].endsWith('assets/docs/Tommy-Mountain-Resume.pdf'), 'resume shows the real resume image, linked to the PDF');
    {
      await page.$eval('#resume-tab', b => b.click()); await wait(1300);
      const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 8000 }), page.click('#resume .paper')]);
      const file = await dl.path(), head = (await import('node:fs')).readFileSync(file).subarray(0, 5).toString();
      ok(dl.suggestedFilename() === 'Tommy-Mountain-Resume.pdf' && head === '%PDF-' && page.context().pages().length === 1,
        `clicking the resume downloads Tommy-Mountain-Resume.pdf straight away, no new tab (${dl.suggestedFilename()})`);
      const [dl2] = await Promise.all([page.waitForEvent('download', { timeout: 8000 }), page.click('#resume .download')]);
      ok(dl2.suggestedFilename() === 'Tommy-Mountain-Resume.pdf', 'the "Click the picture to download" link downloads it too');
    }

    // Gallery: the twenty-two chosen photos and nothing else
    await page.click('.menu a[data-open="gallery"]');
    await wait(900);
    await page.$$eval('#gallery img', imgs => imgs.forEach(i => { i.loading = 'eager'; }));
    await page.waitForFunction(() => [...document.querySelectorAll('#gallery img')].every(i => i.complete));
    const gal = await page.$$eval('#gallery .shot', els => els.map(e => [e.tagName === 'BUTTON' && e.querySelectorAll('img').length === 1, e.querySelector('img')?.naturalWidth || 0]));
    ok(gal.length === 22 && gal.every(([c, w]) => c && w >= 300), `gallery holds the twenty-two chosen photos, none tiny, all loaded (${gal.length})`);
    const groups = await page.$$eval('#gallery .shot img', is => is.filter(i => /siberia-premiere-group|siberia-cast|lupus-la-red-carpet/.test(i.src))
      .map(i => { const b = i.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.bottom)]; }));
    const apart = groups.every((a, i) => groups.every((b, j) => i === j || (a[0] !== b[0] && (a[1] > b[2] + 100 || b[1] > a[2] + 100))));
    ok(groups.length === 3 && new Set(groups.map(g => g[0])).size === 3 && apart, `group and red carpet shots sit in three different columns, well apart (${groups.map(g => g[0] + '@' + g[1])})`);
    // Hover pop-out and scroll reveal
    const sec = await page.$('#gallery-body');
    await sec.evaluate(e => e.scrollTo(0, 0));
    await wait(1200);
    const firstIn = await page.$$eval('#gallery .shot', els => els.slice(0, 3).every(e => e.classList.contains('in') && +getComputedStyle(e).opacity === 1));
    const lastHidden = await page.$eval('#gallery .gcols', g => { const all = [...g.querySelectorAll('.shot')]; return all.filter(e => !e.classList.contains('in')).length; });
    ok(firstIn && lastHidden > 0, `photos in view have risen in; photos further down wait until scrolled to (${lastHidden} still waiting)`);
    await sec.evaluate(e => e.scrollTo(0, e.scrollHeight));
    await wait(1600);
    ok(await page.$$eval('#gallery .shot', els => els.filter(e => { const r = e.getBoundingClientRect(); return r.top < innerHeight - 120 && r.bottom > 200; }).every(e => e.classList.contains('in'))), 'scrolling down reveals the photos that come into view');
    const target = (await page.$$('#gallery .gcols .shot.in'))[0];
    await target.hover();
    await wait(700);
    const pop = await page.evaluate(() => {
      const h = document.querySelector('#gallery .shot:hover');
      const other = [...document.querySelectorAll('#gallery .shot')].find(e => e !== h && e.classList.contains('in'));
      const cs = getComputedStyle(h);
      return { t: cs.transform, z: cs.zIndex, shadow: cs.boxShadow, plus: +getComputedStyle(h, '::after').opacity, dim: getComputedStyle(other).filter };
    });
    ok(pop.t !== 'none' && pop.z === '2' && pop.shadow.includes('rgba') && pop.plus === 1 && pop.dim.includes('grayscale'), `hovered photo pops forward with a shadow and a gold +, the others dim (${pop.t.slice(0, 32)}, ${pop.dim})`);
    await page.mouse.move(5, 5);
    ok(/#lightbox img \{[^}]*width: auto/.test(html), 'enlarged photos never stretch past their real size, so small ones stay sharp');
    const lay = await page.$$eval('#gallery .shot', els => els.map(e => { const r = e.getBoundingClientRect(); return [e.querySelector('img').src.split('/').pop().replace('.jpg', ''), Math.round(r.top), Math.round(r.bottom), Math.round(r.width)]; }));
    const [s1, s2, s3, f1, f2, f3] = lay;
    ok([s1, s2, s3].map(x => x[0]).join() === 'subway-phone,street-golden-hour,downtown-stool' && Math.abs(s1[1] - s3[1]) <= 1 && Math.abs(s1[2] - s2[2]) <= 2 && Math.abs(s1[2] - s3[2]) <= 2, `gallery top row is subway, golden hour street, downtown stool, flat (${[s1, s2, s3].map(x => x[0] + ' ' + x[1] + '-' + x[2])})`);
    ok([f1, f2, f3].map(x => x[0]).join() === 'bandana-editorial,bar-booth,tree-scarf' && f1[1] > s1[2] && Math.abs(f1[2] - f3[2]) <= 3 && f1[3] > 300 && f2[3] > 300, `feature block: bandana large beside booth and tree, level, bigger than a column (${[f1, f2, f3].map(x => x[0] + ' w' + x[3])})`);
    ok(!(await page.$('#gallery .ph')) && !(await page.$('#gallery img[src*="tommy-"]')), 'gallery has no placeholders and none of the section photos');

    // Reel player and gallery lightbox
    await page.click('.menu a[data-open="showreels"]');
    await wait(900);
    const reels = await page.$$eval('#showreels .reel-card', cs => cs.map(c => {
      const r = c.querySelector('.reel-thumb').getBoundingClientRect();
      return { id: c.querySelector('[data-reel]').dataset.reel, title: c.querySelector('.reel-cap strong').textContent,
        thumb: getComputedStyle(c.querySelector('.reel-thumb')).backgroundImage, x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), b: Math.round(r.bottom) };
    }));
    ok(reels.every(r => r.thumb.includes(`i.ytimg.com/vi/${r.id}/`)) && reels.every(r => r.title.length > 3), 'every reel card shows its own YouTube still and a title');
    const [f, r2, r3, r4] = reels;
    ok(f.title.includes('Fireman') && f.w > r2.w * 1.8 && r2.x > f.x + f.w && r3.x === r2.x && r3.y > r2.y && r3.b <= f.b + 80 && r4.y > f.b, `fireman scene is featured large, with the next two reels stacked beside it (featured ${f.w}px, others ${r2.w}px)`);
    ok(new Set(reels.slice(3).map(r => r.w)).size === 1 && reels.slice(3).filter(r => r.y === r4.y).length === 3, 'the remaining nine reels run three across in even rows');
    await page.click('[data-reel="oGZdHpFuavg"]');
    ok(await page.$eval('#player', d => d.open), 'play button opens the reel player');
    ok((await page.$eval('#player iframe', f => f.src)).includes('youtube.com/embed/oGZdHpFuavg'), 'player loads the YouTube reel');
    await page.keyboard.press('Escape');
    await wait(100);
    ok(!(await page.$eval('#player', d => d.open)) && (await page.$eval('#player iframe', f => f.getAttribute('src'))) === '', 'Escape closes the player and stops the video');
    await page.click('.menu a[data-open="gallery"]');
    await wait(900);
    await page.click('#gallery .shot');
    ok(await page.$eval('#lightbox', d => d.open), 'gallery photo opens in the lightbox');
    await page.keyboard.press('Escape');

    ok(errors.length === 0, `no script errors (${errors.join('; ') || 'none'})`);
    await ctx.close();
  }

  // ── Deep link ───────────────────────────────────────────────
  console.log('Deep link');
  {
    const { ctx, page } = await load({ viewport: { width: 1280, height: 800 } });
    await page.goto(BASE + '#contact');
    await wait(300);
    ok(await openId(page) === 'contact', 'opening the URL with #contact starts on Contact');
    await page.goto(BASE + '#nonsense');
    await wait(300);
    ok(await openId(page) === 'home', 'an unknown #hash falls back to Home');
    await ctx.close();
  }

  // ── Phone ───────────────────────────────────────────────────
  console.log('Phone (iPhone 13)');
  {
    const { ctx, page, errors } = await load({ ...devices['iPhone 13'] });
    await page.goto(BASE);
    await page.waitForFunction(() => !document.documentElement.classList.contains('intro'));   // let the entrance finish
    const subs = await page.evaluate(() => ['.home-tag', '.home-credit'].map(sel => {
      const e = document.querySelector(sel), r = document.createRange(); r.selectNodeContents(e);
      const box = r.getBoundingClientRect(); return { lines: Math.round(box.height / parseFloat(getComputedStyle(e).lineHeight)), fits: box.width <= e.clientWidth + 1 };
    }));
    ok(subs.every(x => x.lines === 1 && x.fits), `home subtitles each sit on one line, fully visible (${JSON.stringify(subs)})`);
    // Eyes on the centre line of every photo band, and of the open photo for Bio, Showreels, Resume and Contact
    const eyeAt = id => page.$eval('#' + id, sec => {
      const el = sec.querySelector('.panel-media'), r = el.getBoundingClientRect(), cs = getComputedStyle(el);
      const ar = +cs.getPropertyValue('--ar'), e = +cs.getPropertyValue('--eye'), [sw] = cs.backgroundSize.split(' ');
      const W = sw === 'cover' ? Math.max(r.width, r.height / ar) : parseFloat(sw), h = W * ar, py = cs.backgroundPositionY;
      const off = py.endsWith('%') ? (r.height - h) * parseFloat(py) / 100 : parseFloat(py);
      return [Math.round(off + e * h - r.height / 2), Math.round(off), Math.round(off + h - r.height)];
    });
    const centred = ([d, top, bottom]) => Math.abs(d) <= 2 && top <= 0 && bottom >= 0;
    await page.$eval('#bio-tab', b => b.click()); await wait(1300);
    const bands = {};
    for (const id of ['home', 'showreels', 'resume', 'gallery', 'contact']) bands[id] = await eyeAt(id);
    const opened = {};
    for (const id of ['bio', 'showreels', 'resume', 'contact']) { await page.$eval(`#${id}-tab`, b => b.click()); await wait(1300); opened[id] = await eyeAt(id); }
    ok(Object.values(bands).every(centred), `closed photo bands show the eyes on their centre line, no gaps (${Object.entries(bands).map(([k, v]) => k + ' ' + v[0]).join(', ')})`);
    ok(Object.values(opened).every(centred), `open photos for Bio, Showreels, Resume and Contact centre the eyes (${Object.entries(opened).map(([k, v]) => k + ' ' + v[0]).join(', ')})`);
    await page.$eval('#home-tab', b => b.click()); await wait(1300);
    await page.evaluate(() => scrollTo(0, 0));
    const w = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
    ok(w[0] <= w[1], `no sideways scroll (${w[0]} <= ${w[1]})`);
    const stacked = await page.$$eval('.panel', ps => ps.every((p, i, a) => i === 0 || p.getBoundingClientRect().top >= a[i - 1].getBoundingClientRect().bottom - 1));
    ok(stacked, 'accordion stacks vertically as photo bands');
    const homeMedia = await page.$eval('#home .panel-media', e => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; });
    ok(homeMedia[0] === 390 && homeMedia[1] > 400, `Home photo fills the screen width (${homeMedia.join('x')})`);
    ok(await page.$eval('.menu', m => getComputedStyle(m).display) === 'none', 'menu is tucked behind the Menu button');
    await page.tap('#menu-toggle');
    ok(await page.$eval('.menu', m => getComputedStyle(m).display) !== 'none', 'Menu button reveals all six sections');
    await page.tap('.menu a[data-open="resume"]');
    await wait(1500);
    ok(await openId(page) === 'resume', 'choosing Resume from the menu opens it');
    const top = await page.$eval('#resume', e => Math.round(e.getBoundingClientRect().top));
    const navH = await page.$eval('#nav', e => Math.round(e.getBoundingClientRect().height));
    ok(Math.abs(top - navH) <= 4, `page scrolls so Resume sits under the menu bar (top ${top}px, bar ${navH}px)`);
    ok(await page.$eval('.menu', m => getComputedStyle(m).display) === 'none', 'menu closes after choosing a section');
    const bodyH = await page.$eval('#resume .panel-body', e => e.getBoundingClientRect().height);
    ok(bodyH > 300, `open section shows its content (${Math.round(bodyH)}px)`);
    ok(errors.length === 0, 'no script errors on the phone');
    await ctx.close();
  }

  // ── Reduced motion ──────────────────────────────────────────
  console.log('Reduced motion');
  {
    const { ctx, page } = await load({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' });
    await page.goto(BASE);
    ok(!(await page.$eval('.gallery', g => g.classList.contains('reveal'))), 'no gallery scroll reveal when the visitor prefers reduced motion');
    ok(!(await page.evaluate(() => document.documentElement.classList.contains('intro'))) && await page.$eval('.home-name', e => +getComputedStyle(e).opacity) === 1, 'no entrance animation when the visitor prefers reduced motion');
    await page.click('.menu a[data-open="bio"]');
    await wait(50);
    const w = await page.$eval('#bio', e => e.getBoundingClientRect().width);
    ok(w > 700, `panels switch instantly when the visitor prefers reduced motion (${Math.round(w)}px after 50ms)`);
    await ctx.close();
  }
} finally {
  await browser.close();
  server.close();
}

console.log(`\n${passes} passed, ${failures} failed`);
process.exit(failures ? 1 : 0);
