#!/usr/bin/env python3
"""Prepare one generated right-facing fighting-game cel for Database upload."""

import argparse
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageOps


def remove_flat_matte(image):
    """Clear an opaque, nearly uniform background connected to the canvas edge."""
    rgb = image.convert("RGB")
    w, h = rgb.size
    corners = [rgb.getpixel(point) for point in ((0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1))]
    color = tuple(sorted(channel)[1] for channel in zip(*corners))
    if any(max(abs(x - y) for x, y in zip(sample, color)) > 22 for sample in corners):
        raise ValueError("The opaque background is not uniform enough to remove cleanly.")
    difference = ImageChops.difference(rgb, Image.new("RGB", rgb.size, color)).split()
    maximum = ImageChops.lighter(ImageChops.lighter(difference[0], difference[1]), difference[2])
    candidates = maximum.point(lambda value: 255 if value <= 23 else 0).convert("L")
    edges = ((x, 0) for x in range(w)), ((x, h - 1) for x in range(w))
    sides = ((0, y) for y in range(h)), ((w - 1, y) for y in range(h))
    for border in (*edges, *sides):
        for point in border:
            if candidates.getpixel(point) == 255:
                ImageDraw.floodfill(candidates, point, 128)
    image.putalpha(candidates.point(lambda value: 0 if value == 128 else 255))
    return image


def finish(source, output, flip=False):
    with Image.open(source) as original:
        image = original.convert("RGBA")
    if image.getchannel("A").getextrema()[0] == 255:
        image = remove_flat_matte(image)
    if flip:
        image = ImageOps.mirror(image)
    alpha = image.getchannel("A").point(lambda value: value if value >= 12 else 0)
    bounds = alpha.getbbox()
    if not bounds or bounds[3] - bounds[1] < 16:
        raise ValueError("No full figure found.")
    image.putalpha(alpha)
    figure = image.crop(bounds)
    width = round(figure.width * 800 / figure.height)
    figure = figure.resize((width, 800), Image.Resampling.LANCZOS)
    output.parent.mkdir(parents=True, exist_ok=True)
    ImageOps.expand(figure, border=8, fill=(0, 0, 0, 0)).save(output, format="PNG", optimize=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("raw", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--flip", action="store_true", help="Mirror art identified as left-facing during review.")
    args = parser.parse_args()
    finish(args.raw, args.output, args.flip)
