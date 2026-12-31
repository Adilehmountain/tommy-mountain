#!/usr/bin/env python3
"""Build a single-file offline preview of the site.

Embeds every photo the page uses (once each) and the tab icon, and drops the analytics, so the
result opens by double-click with no internet and no assets folder. Fonts fall
back to system fonts while offline. Run from the repo root:

    python3 tools/build-offline.py [output.html]
"""
import base64, re, sys

out = sys.argv[1] if len(sys.argv) > 1 else "tommy-mountain-preview.html"
s = open("index.html", encoding="utf-8").read()
s = re.sub(r"<!-- Cloudflare Web Analytics -->.*?<!-- End Cloudflare Web Analytics -->\n", "", s, flags=re.S)
s = re.sub(r'<script type="text/javascript">\n    \(function\(c,l,a,r,i,t,y\).*?</script>\n', "", s, flags=re.S)
s = re.sub(r'<link rel="preload" as="image" href="assets/img/[\w/-]+\.jpg">\n', "", s)
s = s.replace("· Actor (Preview)</title>", "· Actor (Offline preview)</title>")

# Tab icon: embed the SVG; the ICO and iPhone icons need the files beside the page, so drop them
svg = open("favicon.svg", encoding="utf-8").read()
s = s.replace('<link rel="icon" href="favicon.svg" type="image/svg+xml">',
              f'<link rel="icon" href="data:image/svg+xml;base64,{base64.b64encode(svg.encode()).decode()}" type="image/svg+xml">')
s = re.sub(r'<link rel="(icon|apple-touch-icon)" href="(favicon\.ico|apple-touch-icon\.png)"[^>]*>\n', "", s)

names = sorted(set(re.findall(r"assets/img/([\w/-]+)\.jpg", s)))
for n in names:
    s = s.replace(f"url('assets/img/{n}.jpg')", f"var(--photo-{n.replace('/', '-')})")
    s = s.replace(f'<img src="assets/img/{n}.jpg"', f'<img data-photo="{n}" src=""')
assert "assets/img" not in s, "a photo reference was not converted"

data = ",\n".join(
    f'    "{n}": "data:image/jpeg;base64,{base64.b64encode(open(f"assets/img/{n}.jpg", "rb").read()).decode()}"'
    for n in names)
loader = f"""<script>
  /* Offline preview: each photo is embedded once here, so this single file works without the assets folder. */
  {{
    const photos = {{
{data}
    }};
    for (const [k, src] of Object.entries(photos)) document.documentElement.style.setProperty('--photo-' + k.replace('/', '-'), `url("${{src}}")`);
    document.addEventListener('DOMContentLoaded', () => {{
      for (const img of document.querySelectorAll('img[data-photo]')) img.src = photos[img.dataset.photo];
    }});
  }}
</script>
"""
s = s.replace("<style>", loader + "<style>", 1)
open(out, "w", encoding="utf-8").write(s)
print(f"{out}: {len(s) // 1024} KB, photos: {', '.join(names)}")
