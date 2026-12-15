// End-to-end checks for the single-page site.
// Run: node tests/site.test.mjs   (needs Playwright with Chromium installed)
import { createRequire } from 'node:module';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { serve } from './serve.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = new URL('..', import.meta.url);
const PORT = 8799;
const URL_ = `http://localhost:${PORT}/`;

let failures = 0, passes = 0;
const ok = (cond, msg) => { if (cond) { passes++; console.log('  ✓ ' + msg); } else { failures++; console.log('  ✗ ' + msg); } };
const wait = ms => new Promise(r => setTimeout(r, ms));
const scrollTo = (p, y) => p.evaluate(y => window.scrollTo({ top: y, behavior: 'instant' }), y);

// ── Static checks ─────────────────────────────────────────────
console.log('Static');
const html = readFileSync(new URL('index.html', ROOT), 'utf8');
ok(!readdirSync(ROOT).includes('Index.html'), 'capitalized Index.html duplicate is gone');
ok(!/marquee/i.test(html), 'photo strip (marquee) fully removed');
ok(!/data:image\/(jpeg|png|webp);base64/.test(html), 'no base64 photos embedded in the page');
ok(html.length < 100_000, `page HTML is light (${(html.length / 1024).toFixed(1)} KB)`);
ok(!html.includes('—'), 'no em dashes anywhere in the page');
for (const f of ['assets/img/tommy-hero.jpg', 'assets/img/tommy-profile.jpg', 'assets/img/tommy-credits.jpg', 'assets/reel/scrub.mp4', 'assets/reel/scrub-poster.jpg'])
  ok(existsSync(new URL(f, ROOT)), `asset exists: ${f}`);
ok(html.includes('static.cloudflareinsights.com') && html.includes('clarity.ms'), 'analytics snippets preserved');

const server = await serve(PORT);
const browser = await chromium.launch();

async function open(viewport, opts = {}) {
  const ctx = await browser.newContext({ viewport, ...opts });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route(/cloudflareinsights|clarity\.ms|youtube\.com/, r => r.abort());
  await page.goto(URL_, { waitUntil: 'load' });
  return { ctx, page, errors };
}

try {
  // ── Desktop ─────────────────────────────────────────────────
  console.log('Desktop 1440x900');
  {
    const { ctx, page, errors } = await open({ width: 1440, height: 900 });
    const vh = 900;

    // Menu bar
    const links = await page.$$eval('.nav-links a', as => as.map(a => a.getAttribute('href')));
    ok(JSON.stringify(links) === JSON.stringify(['#range', '#reel', '#profile', '#contact']), 'menu lists the four sections in page order');
    for (const id of ['range', 'reel', 'profile', 'contact'])
      ok(await page.$(`section#${id}`) !== null, `section #${id} exists`);
    ok(await page.$eval('[data-spy="range"]', a => a.getAttribute('aria-current')) === 'true', 'Range is active at load');

    // Focus pull at load: hero is sharp
    const heroBlur = await page.$$eval('#range [data-focus]', els => els.map(e => e.style.filter || 'none'));
    ok(heroBlur.every(f => f === 'none'), 'hero is fully in focus at load');

    // Grade dial: stop buttons
    await page.click('.dial-stop[data-stop="2"]');
    await wait(1200);
    const crime = await page.evaluate(() => ({
      name: document.getElementById('grade-name').textContent,
      wash: getComputedStyle(document.getElementById('grade')).getPropertyValue('--g-wash-a').trim(),
      val: +document.getElementById('grade-range').value,
    }));
    ok(crime.name === 'Crime' && Math.abs(crime.val - 2) < 0.01, 'Crime stop sets the dial to Crime');
    ok(Math.abs(+crime.wash - 0.8) < 0.02, 'Crime grade applies the sodium wash layer');

    // Grade dial: drag across the photo
    const box = await (await page.$('#grade')).boundingBox();
    await page.mouse.move(box.x + box.width * 0.8, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.2, box.y + box.height / 2, { steps: 12 });
    await page.mouse.up();
    await wait(600);
    const afterDrag = await page.$eval('#grade-range', r => +r.value);
    ok(afterDrag < 1.01, `dragging left across the photo moves the grade down (now ${afterDrag})`);

    // Keyboard on the range input
    await page.focus('#grade-range');
    await page.keyboard.press('End');
    await wait(500);
    ok((await page.$eval('#grade-name', e => e.textContent)) === 'Comedy', 'keyboard End jumps to Comedy');

    // Reel scrub
    const reel = await page.$eval('#reel', e => ({ top: e.offsetTop, h: e.offsetHeight }));
    await scrollTo(page, reel.top + 10);
    await page.waitForFunction(() => document.getElementById('scrub-video').readyState >= 1, null, { timeout: 8000 });
    await scrollTo(page, reel.top + 0.5 * (reel.h - vh));
    await wait(1500);
    const mid = await page.evaluate(() => { const v = document.getElementById('scrub-video'); return { t: v.currentTime, d: v.duration }; });
    ok(Math.abs(mid.t / mid.d - 0.5) < 0.06, `halfway through the section scrubs to halfway in the clip (${mid.t.toFixed(2)}s of ${mid.d.toFixed(2)}s)`);
    ok(await page.$eval('[data-spy="reel"]', a => a.getAttribute('aria-current')) === 'true', 'Reel is active in the menu while scrubbing');
    const stuck = await page.$eval('.reel-sticky', e => Math.round(e.getBoundingClientRect().top));
    ok(stuck === 0, 'reel frame is pinned while scrubbing');
    await scrollTo(page, reel.top + 0.98 * (reel.h - vh));
    await wait(1500);
    const end = await page.evaluate(() => { const v = document.getElementById('scrub-video'); return v.currentTime / v.duration; });
    ok(end > 0.9, 'scrolling to the end of the section reaches the end of the clip');

    // Focus pull on the profile: blurred below the fold, sharp when framed
    const prof = await page.$eval('#profile', e => e.offsetTop);
    await scrollTo(page, prof - vh * 0.85);
    await wait(300);
    const before = await page.$eval('#profile .bio-text', e => e.style.filter);
    await scrollTo(page, prof - 40);
    await wait(300);
    const after = await page.$eval('#profile .bio-text', e => e.style.filter || 'none');
    ok(/blur\(/.test(before), `profile text is out of focus as it enters (${before})`);
    ok(after === 'none', 'profile text is in focus once framed');
    ok(await page.$eval('[data-spy="profile"]', a => a.getAttribute('aria-current')) === 'true', 'Profile is active in the menu');

    // Menu navigation
    await page.click('.nav-links a[href="#contact"]');
    await wait(1600);
    ok(await page.$eval('[data-spy="contact"]', a => a.getAttribute('aria-current')) === 'true', 'clicking Contact lands on the credits');

    // Credits roll
    await page.click('#roll-btn');
    await wait(900);
    const y0 = await page.evaluate(() => scrollY);
    await wait(1200);
    const y1 = await page.evaluate(() => scrollY);
    ok(y1 - y0 > 50, `Roll credits auto-scrolls (${y1 - y0}px in 1.2s)`);
    ok(await page.$eval('#roll-btn', b => b.getAttribute('aria-pressed')) === 'true', 'roll button reports pressed while rolling');
    await page.mouse.wheel(0, 10);
    await wait(200);
    const y2 = await page.evaluate(() => scrollY);
    await wait(600);
    const y3 = await page.evaluate(() => scrollY);
    ok(Math.abs(y3 - y2) < 2, 'any wheel input stops the roll');

    // All contact links present
    for (const href of ['tel:+13109588889', 'mailto:info@aquatalent.com', 'mailto:thomasjmountain@gmail.com',
      'https://www.imdb.com/name/nm4530214/', 'https://resumes.actorsaccess.com/854703-2365414',
      'https://instagram.com/tommymountain', 'https://youtube.com/@tommy.mountain'])
      ok(await page.$(`#contact a[href="${href}"]`) !== null, `credits link: ${href}`);

    // Title card readable at the very end
    await scrollTo(page, 1e6);
    await wait(400);
    const titleOpacity = await page.$eval('.title-name', e => +getComputedStyle(e).opacity);
    ok(titleOpacity > 0.95, 'closing title card is fully visible at the end of the page');

    // Reel overlay
    await page.click('.credit-pair button[data-open-reel]');
    ok(await page.$eval('#reel-overlay', e => e.classList.contains('is-open')), 'Watch reel opens the overlay');
    ok((await page.$eval('#reel-iframe', f => f.src)).includes('youtube.com/embed/tcdgfJEDyTY'), 'overlay loads the YouTube reel');
    await page.keyboard.press('Escape');
    ok(!(await page.$eval('#reel-overlay', e => e.classList.contains('is-open'))), 'Escape closes the overlay');

    ok(errors.length === 0, `no script errors (${errors.join('; ') || 'none'})`);
    await ctx.close();
  }

  // ── Mobile ──────────────────────────────────────────────────
  console.log('Mobile (iPhone 13)');
  {
    const { ctx, page, errors } = await open(undefined, { ...require('playwright').devices['iPhone 13'] });
    const w = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
    ok(w[0] <= w[1], `no sideways scroll (${w[0]} <= ${w[1]})`);
    const navFits = await page.$eval('.nav', n => n.scrollWidth <= n.clientWidth + 1);
    ok(navFits, 'menu bar fits on one line');
    ok(!(await page.$eval('.nav-cta', e => e.offsetParent !== null)), 'resume button collapses into the credits on phones');
    const heroBlur = await page.$$eval('#range [data-focus]', els => els.map(e => e.style.filter || 'none'));
    ok(heroBlur.every(f => f === 'none'), 'hero is in focus at load on phones');
    ok(errors.length === 0, 'no script errors on mobile');
    await ctx.close();
  }

  // ── Reduced motion ──────────────────────────────────────────
  console.log('Reduced motion');
  {
    const { ctx, page } = await open({ width: 1280, height: 800 }, { reducedMotion: 'reduce' });
    const prof = await page.$eval('#profile', e => e.offsetTop);
    await scrollTo(page, prof - 700);
    await wait(300);
    const filters = await page.$$eval('[data-focus]', els => els.map(e => getComputedStyle(e).filter));
    ok(filters.every(f => f === 'none'), 'no blur anywhere when the visitor prefers reduced motion');
    await page.click('.dial-stop[data-stop="1"]');
    ok((await page.$eval('#grade-name', e => e.textContent)) === 'Sci-fi', 'grade dial still works, instantly');
    await ctx.close();
  }
} finally {
  await browser.close();
  server.close();
}

console.log(`\n${passes} passed, ${failures} failed`);
process.exit(failures ? 1 : 0);
