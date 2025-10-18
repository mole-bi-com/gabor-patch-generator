/**
 * Gabor Patch Generator for JavaScript
 * Generates Gabor patches on HTML5 Canvas
 */

class GaborPatch {
    constructor(orient, freq, size = 96, std = 24, phase = null) {
        this.orient = orient;      // Orientation in degrees
        this.freq = freq;          // Spatial frequency
        this.size = size;          // Size in pixels
        this.std = std;            // Standard deviation (wider for low freq visibility)
        // Auto-adjust phase for low frequencies to center the black line
        this.phase = phase !== null ? phase : (freq < 0.02 ? 0.5 : 0.0);  // Phase offset

        // Colors
        this.color0 = [255, 255, 255]; // White background
        this.color1 = [255, 255, 255]; // White
        this.color2 = [0, 0, 0];       // Black
    }

    /**
     * Check if two patches match (same orientation and frequency)
     */
    matches(other) {
        const orientTolerance = 2;  // ±2 degrees
        const freqTolerance = 0.01; // ±0.01

        const orientMatch = Math.abs(this.orient - other.orient) <= orientTolerance;
        const freqMatch = Math.abs(this.freq - other.freq) <= freqTolerance;

        return orientMatch && freqMatch;
    }

    /**
     * Render the Gabor patch to a canvas
     */
    render(canvas) {
        const ctx = canvas.getContext('2d');
        const imageData = ctx.createImageData(this.size, this.size);
        const data = imageData.data;

        // Convert orientation to radians
        const orientRad = (this.orient * Math.PI) / 180;

        for (let rx = 0; rx < this.size; rx++) {
            for (let ry = 0; ry < this.size; ry++) {
                // Distance from center
                const dx = rx - 0.5 * this.size;
                const dy = ry - 0.5 * this.size;

                // Angle of the pixel
                const t = Math.atan2(dy, dx) + orientRad;

                // Distance from center
                const r = Math.sqrt(dx * dx + dy * dy);

                // Coordinates in unrotated image
                const x = r * Math.cos(t);
                const y = r * Math.sin(t);

                // Amplitude without envelope (0 to 1)
                let amp = 0.5 + 0.5 * Math.cos(2 * Math.PI * (x * this.freq + this.phase));

                // Increase contrast - make black lines darker
                // Lower frequency patterns get much more contrast
                const contrastPower = this.freq < 0.02 ? 0.4 : 0.8;
                amp = Math.pow(amp, contrastPower);

                // Apply Gaussian envelope
                const f = Math.exp(-0.5 * Math.pow(x / this.std, 2) - 0.5 * Math.pow(y / this.std, 2));

                // Calculate RGB values
                let red = this.color1[0] * amp + this.color2[0] * (1 - amp);
                let green = this.color1[1] * amp + this.color2[1] * (1 - amp);
                let blue = this.color1[2] * amp + this.color2[2] * (1 - amp);

                // Apply envelope with background
                red = red * f + this.color0[0] * (1 - f);
                green = green * f + this.color0[1] * (1 - f);
                blue = blue * f + this.color0[2] * (1 - f);

                // Set pixel in imageData
                const idx = (ry * this.size + rx) * 4;
                data[idx] = Math.round(red);
                data[idx + 1] = Math.round(green);
                data[idx + 2] = Math.round(blue);
                data[idx + 3] = 255; // Alpha
            }
        }

        ctx.putImageData(imageData, 0, 0);
    }

    /**
     * Create a copy of this patch
     */
    clone() {
        return new GaborPatch(this.orient, this.freq, this.size, this.std, this.phase);
    }

    /**
     * Get a unique identifier for this patch configuration
     */
    getId() {
        return `o${this.orient.toFixed(0)}_f${this.freq.toFixed(3)}`;
    }
}

/**
 * Generate random Gabor patch parameters
 */
class GaborGenerator {
    static ORIENTATIONS = [0, 45, 90, 135];
    static FREQUENCIES = [0.01, 0.05, 0.075];

    static random() {
        const orient = this.ORIENTATIONS[Math.floor(Math.random() * this.ORIENTATIONS.length)];
        const freq = this.FREQUENCIES[Math.floor(Math.random() * this.FREQUENCIES.length)];
        return new GaborPatch(orient, freq);
    }

    /**
     * Generate a grid of random Gabor patches
     * Ensures at least 2-3 matching pairs exist in the grid
     */
    static generateGrid(rows, cols) {
        const patches = [];
        const totalPatches = rows * cols;

        // Generate random patches
        for (let i = 0; i < totalPatches; i++) {
            patches.push(this.random());
        }

        // Ensure at least 2-3 matching patches for the target
        // Replace some random patches with duplicates
        const numDuplicates = 2 + Math.floor(Math.random() * 2); // 2-3 duplicates
        const targetPatch = patches[0].clone();

        for (let i = 1; i <= numDuplicates; i++) {
            const randomIdx = Math.floor(Math.random() * (totalPatches - 1)) + 1;
            patches[randomIdx] = targetPatch.clone();
        }

        return patches;
    }

    /**
     * Find all matching patches in an array
     */
    static findMatches(patches, target) {
        return patches
            .map((patch, index) => ({ patch, index }))
            .filter(item => item.patch.matches(target))
            .map(item => item.index);
    }
}
