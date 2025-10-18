<?php

/**
 * Generate a grid of Gabor patches matching the reference image
 * This creates a 4x6 grid (24 patches total) with various orientations and frequencies
 */

require_once("src/libgabor.php");

// Create output directory if it doesn't exist
if (!file_exists('output')) {
    mkdir('output', 0777, true);
}
if (!file_exists('tmp')) {
    mkdir('tmp', 0777, true);
}

// Standard parameters for all patches
$size = 96;          // Size in pixels
$std = 12;           // Standard deviation for Gaussian envelope
$env = "gaussian";   // Envelope type
$phase = 0.0;        // Phase offset

// Color scheme: black and white gratings on gray background
$color0 = array(128, 128, 128);  // Gray background
$color1 = array(255, 255, 255);  // White
$color2 = array(0, 0, 0);        // Black

// Define the grid parameters (4 rows x 6 columns)
// Orientations in degrees and frequencies
$grid_config = array(
    // Row 1: Diagonal orientations with varying frequency
    array(
        array('orient' => 45, 'freq' => 0.08),
        array('orient' => 0, 'freq' => 0.10),
        array('orient' => 90, 'freq' => 0.05),
        array('orient' => 0, 'freq' => 0.15),
        array('orient' => 45, 'freq' => 0.12),
        array('orient' => 90, 'freq' => 0.08)
    ),
    // Row 2: Mixed orientations
    array(
        array('orient' => 0, 'freq' => 0.08),
        array('orient' => 45, 'freq' => 0.10),
        array('orient' => 135, 'freq' => 0.10),
        array('orient' => 90, 'freq' => 0.12),
        array('orient' => 0, 'freq' => 0.05),
        array('orient' => 45, 'freq' => 0.08)
    ),
    // Row 3: Higher frequency patterns
    array(
        array('orient' => 90, 'freq' => 0.15),
        array('orient' => 0, 'freq' => 0.12),
        array('orient' => 45, 'freq' => 0.05),
        array('orient' => 90, 'freq' => 0.10),
        array('orient' => 135, 'freq' => 0.08),
        array('orient' => 0, 'freq' => 0.10)
    ),
    // Row 4: Various orientations
    array(
        array('orient' => 0, 'freq' => 0.05),
        array('orient' => 45, 'freq' => 0.15),
        array('orient' => 90, 'freq' => 0.08),
        array('orient' => 135, 'freq' => 0.12),
        array('orient' => 45, 'freq' => 0.10),
        array('orient' => 90, 'freq' => 0.15)
    )
);

echo "Generating Gabor patch grid (4x6 = 24 patches)...\n\n";

$patch_count = 0;

// Generate all patches
foreach ($grid_config as $row_idx => $row) {
    foreach ($row as $col_idx => $params) {
        $patch_count++;
        $orient = $params['orient'];
        $freq = $params['freq'];

        $filename = sprintf(
            "output/gabor_r%d_c%d_o%d_f%.3f.png",
            $row_idx + 1,
            $col_idx + 1,
            $orient,
            $freq
        );

        generate_gabor(
            $orient,
            $size,
            $env,
            $std,
            $freq,
            $phase,
            $color0,
            $color1,
            $color2,
            $filename
        );

        echo "[$patch_count/24] Generated: $filename (orient={$orient}°, freq={$freq})\n";
    }
}

echo "\n✓ All 24 Gabor patches generated successfully!\n";
echo "Output directory: output/\n";
echo "\nTo create a combined grid image, you can use ImageMagick:\n";
echo "montage output/gabor_*.png -tile 6x4 -geometry +2+2 -background gray output/gabor_grid_combined.png\n";

?>
