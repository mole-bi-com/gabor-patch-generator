#!/usr/bin/env python3
"""
Generate a grid of Gabor patches matching the reference image
Creates a 4x6 grid (24 patches total) with various orientations and frequencies
"""

import numpy as np
from PIL import Image
import os
import math

def generate_gabor(orient, size, env, std, freq, phase, color0, color1, color2, outfile):
    """
    Generate and save a Gabor patch.

    Parameters:
    - orient: Orientation in degrees
    - size: Size in pixels
    - env: Envelope type (gaussian, linear, circle, rectangle)
    - std: Standard deviation for Gaussian envelope
    - freq: Spatial frequency
    - phase: Phase offset
    - color0: Background RGB tuple (or (-1,-1,-1) for transparent)
    - color1: Foreground color 1 RGB tuple
    - color2: Foreground color 2 RGB tuple
    - outfile: Output filename
    """

    # Convert orientation to radians
    orient_rad = math.radians(orient)

    # Create image array
    img_array = np.zeros((size, size, 4), dtype=np.uint8)

    for rx in range(size):
        for ry in range(size):
            # Distance from center
            dx = rx - 0.5 * size
            dy = ry - 0.5 * size

            # Angle of the pixel
            t = math.atan2(dy, dx) + orient_rad

            # Distance from center
            r = math.sqrt(dx * dx + dy * dy)

            # Coordinates in unrotated image
            x = r * math.cos(t)
            y = r * math.sin(t)

            # Amplitude without envelope (0 to 1)
            amp = 0.5 + 0.5 * math.cos(2 * math.pi * (x * freq + phase))

            # Apply envelope
            if env == "gaussian":
                f = math.exp(-0.5 * (x / std) ** 2 - 0.5 * (y / std) ** 2)
            elif env == "linear":
                f = max(0, (0.5 * size - r) / (0.5 * size))
            elif env == "circle":
                f = 1 if r <= 0.5 * size else 0
            else:  # rectangle
                f = 1

            # Calculate RGB values
            red = color1[0] * amp + color2[0] * (1 - amp)
            green = color1[1] * amp + color2[1] * (1 - amp)
            blue = color1[2] * amp + color2[2] * (1 - amp)

            # Apply envelope and background
            if color0[0] < 0:  # Transparent background
                alpha = int(255 * f)
                img_array[ry, rx] = [int(red), int(green), int(blue), alpha]
            else:  # Opaque with background
                red = red * f + color0[0] * (1 - f)
                green = green * f + color0[1] * (1 - f)
                blue = blue * f + color0[2] * (1 - f)
                img_array[ry, rx] = [int(red), int(green), int(blue), 255]

    # Save image
    img = Image.fromarray(img_array, 'RGBA')
    img.save(outfile)

def main():
    # Create output directory
    os.makedirs('output', exist_ok=True)

    # Standard parameters
    size = 96
    std = 12
    env = "gaussian"
    phase = 0.0

    # Colors: black and white gratings on gray background
    color0 = (128, 128, 128)  # Gray background
    color1 = (255, 255, 255)  # White
    color2 = (0, 0, 0)         # Black

    # Define grid configuration (4 rows x 6 columns)
    grid_config = [
        # Row 1: Diagonal orientations with varying frequency
        [
            {'orient': 45, 'freq': 0.08},
            {'orient': 0, 'freq': 0.10},
            {'orient': 90, 'freq': 0.05},
            {'orient': 0, 'freq': 0.15},
            {'orient': 45, 'freq': 0.12},
            {'orient': 90, 'freq': 0.08}
        ],
        # Row 2: Mixed orientations
        [
            {'orient': 0, 'freq': 0.08},
            {'orient': 45, 'freq': 0.10},
            {'orient': 135, 'freq': 0.10},
            {'orient': 90, 'freq': 0.12},
            {'orient': 0, 'freq': 0.05},
            {'orient': 45, 'freq': 0.08}
        ],
        # Row 3: Higher frequency patterns
        [
            {'orient': 90, 'freq': 0.15},
            {'orient': 0, 'freq': 0.12},
            {'orient': 45, 'freq': 0.05},
            {'orient': 90, 'freq': 0.10},
            {'orient': 135, 'freq': 0.08},
            {'orient': 0, 'freq': 0.10}
        ],
        # Row 4: Various orientations
        [
            {'orient': 0, 'freq': 0.05},
            {'orient': 45, 'freq': 0.15},
            {'orient': 90, 'freq': 0.08},
            {'orient': 135, 'freq': 0.12},
            {'orient': 45, 'freq': 0.10},
            {'orient': 90, 'freq': 0.15}
        ]
    ]

    print("Generating Gabor patch grid (4x6 = 24 patches)...\n")

    patch_count = 0
    patch_files = []

    # Generate all patches
    for row_idx, row in enumerate(grid_config):
        for col_idx, params in enumerate(row):
            patch_count += 1
            orient = params['orient']
            freq = params['freq']

            filename = f"output/gabor_r{row_idx+1}_c{col_idx+1}_o{orient:03d}_f{freq:.3f}.png"

            generate_gabor(
                orient, size, env, std, freq, phase,
                color0, color1, color2, filename
            )

            patch_files.append(filename)
            print(f"[{patch_count}/24] Generated: {filename} (orient={orient}°, freq={freq})")

    # Create combined grid image
    print("\nCreating combined grid image...")
    create_grid_image(patch_files, 6, 4, 'output/gabor_grid_combined.png')

    print("\n✓ All 24 Gabor patches generated successfully!")
    print("Individual patches: output/gabor_r*_c*.png")
    print("Combined grid: output/gabor_grid_combined.png")

def create_grid_image(image_files, cols, rows, output_file):
    """Combine individual patches into a grid image"""
    # Load first image to get dimensions
    first_img = Image.open(image_files[0])
    img_width, img_height = first_img.size

    # Create canvas for grid (with 2px spacing)
    spacing = 2
    grid_width = cols * img_width + (cols + 1) * spacing
    grid_height = rows * img_height + (rows + 1) * spacing

    grid = Image.new('RGB', (grid_width, grid_height), color=(128, 128, 128))

    # Place each image in the grid
    for idx, img_file in enumerate(image_files):
        img = Image.open(img_file).convert('RGB')
        row = idx // cols
        col = idx % cols
        x = col * img_width + (col + 1) * spacing
        y = row * img_height + (row + 1) * spacing
        grid.paste(img, (x, y))

    grid.save(output_file)

if __name__ == "__main__":
    main()
