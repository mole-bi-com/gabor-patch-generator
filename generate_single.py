#!/usr/bin/env python3
"""
Generate a single Gabor patch with specified parameters
"""

import numpy as np
from PIL import Image
import math
import sys

def generate_gabor(orient, size, env, std, freq, phase, color0, color1, color2, outfile):
    """Generate and save a Gabor patch."""
    orient_rad = math.radians(orient)
    img_array = np.zeros((size, size, 4), dtype=np.uint8)

    for rx in range(size):
        for ry in range(size):
            dx = rx - 0.5 * size
            dy = ry - 0.5 * size
            t = math.atan2(dy, dx) + orient_rad
            r = math.sqrt(dx * dx + dy * dy)
            x = r * math.cos(t)
            y = r * math.sin(t)

            amp = 0.5 + 0.5 * math.cos(2 * math.pi * (x * freq + phase))

            if env == "gaussian":
                f = math.exp(-0.5 * (x / std) ** 2 - 0.5 * (y / std) ** 2)
            else:
                f = 1

            red = color1[0] * amp + color2[0] * (1 - amp)
            green = color1[1] * amp + color2[1] * (1 - amp)
            blue = color1[2] * amp + color2[2] * (1 - amp)

            if color0[0] < 0:
                alpha = int(255 * f)
                img_array[ry, rx] = [int(red), int(green), int(blue), alpha]
            else:
                red = red * f + color0[0] * (1 - f)
                green = green * f + color0[1] * (1 - f)
                blue = blue * f + color0[2] * (1 - f)
                img_array[ry, rx] = [int(red), int(green), int(blue), 255]

    img = Image.fromarray(img_array, 'RGBA')
    img.save(outfile)
    print(f"✓ Generated: {outfile}")

if __name__ == "__main__":
    # Parameters
    orient = 45      # 45 degrees
    freq = 0.025     # Very low frequency (very thick lines)
    size = 96
    std = 12
    env = "gaussian"
    phase = 0.0

    color0 = (128, 128, 128)  # Gray background
    color1 = (0, 0, 0)         # Black (inverted)
    color2 = (255, 255, 255)  # White (inverted)

    outfile = "output/gabor_single_45deg_0.025freq_inverted.png"

    print(f"Generating Gabor patch:")
    print(f"  Orientation: {orient}°")
    print(f"  Frequency: {freq}")
    print(f"  Size: {size}px")

    generate_gabor(orient, size, env, std, freq, phase, color0, color1, color2, outfile)

    print(f"\nSaved to: {outfile}")
