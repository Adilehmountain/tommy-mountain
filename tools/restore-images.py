#!/usr/bin/env python3
"""Rebuild assets/img/*.jpg from the photos embedded in the original page.

The GitHub connector used for the first push of this branch can only upload
text, so the three photos are restored from commit 69393db, where they sit
inside index.html as base64. Run from the repo root:

    python3 tools/restore-images.py
"""
import base64, hashlib, os, re, subprocess

SOURCE = "69393db"  # last commit with the photos embedded in index.html
PHOTOS = {  # position among the page's embedded images -> file
    0: "assets/img/tommy-hero.jpg",
    11: "assets/img/tommy-profile.jpg",
    12: "assets/img/tommy-credits.jpg",
}

html = subprocess.run(["git", "show", f"{SOURCE}:index.html"],
                      capture_output=True, text=True, check=True).stdout
images = re.findall(r"data:image/\w+;base64,([A-Za-z0-9+/=]+)", html)
os.makedirs("assets/img", exist_ok=True)
for index, path in PHOTOS.items():
    data = base64.b64decode(images[index])
    with open(path, "wb") as f:
        f.write(data)
    print(f"{path}: {len(data)} bytes, md5 {hashlib.md5(data).hexdigest()}")
