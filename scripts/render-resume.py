import glob
import os
import re
import subprocess
import sys
import tempfile

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PDF = os.path.join(ROOT, "assets", "resume", "Rayner_Dcunha_Resume.pdf")
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "assets", "images")
DPI = 150
QUALITY = 82

info = subprocess.run(["pdfinfo", PDF], capture_output=True, text=True, check=True).stdout
pages = int(re.search(r"^Pages:\s+(\d+)", info, re.M).group(1))

os.makedirs(OUT, exist_ok=True)
for old in glob.glob(os.path.join(OUT, "resume-page-*.webp")):
    os.remove(old)

with tempfile.TemporaryDirectory() as tmp:
    subprocess.run(["pdftoppm", "-r", str(DPI), "-png", PDF, os.path.join(tmp, "p")], check=True)
    files = sorted(glob.glob(os.path.join(tmp, "p-*.png")))
    for n, path in enumerate(files, 1):
        Image.open(path).convert("RGB").save(
            os.path.join(OUT, "resume-page-%d.webp" % n), "WEBP", quality=QUALITY, method=6
        )

print("%d pages rendered to %s" % (pages, OUT))
