#!/usr/bin/env python3
"""Convert rendered PNG slides to high-quality JPEGs (Instagram's API only accepts JPEG).
Usage: python3 src/to_jpg.py <slides_dir>   (needs Pillow: pip install pillow)"""
import glob, os, sys
from PIL import Image
d = sys.argv[1]
for f in sorted(glob.glob(os.path.join(d, "*.png"))):
    Image.open(f).convert("RGB").save(f[:-4] + ".jpg", quality=95)
    print(f[:-4] + ".jpg")
