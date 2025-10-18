/**
 * Gabor Pattern Connection Puzzle Game
 */

class PuzzlePatch extends GaborPatch {
    constructor(orient, freq, row, col) {
        super(orient, freq, 70, 18); // 70px size, std=18 wider
        this.row = row;
        this.col = col;
        this.gridIndex = row * 7 + col;
    }
}

class PuzzleGame {
    constructor() {
        // Grid settings
        this.GRID_SIZE = 7;
        this.CELL_SIZE = 70;
        this.GAP = 8;
        this.TARGET_SHAPE = 'pentagon'; // 오각형
        this.TARGET_POINTS = 5;

        // Game state
        this.patches = [];
        this.targetPattern = null;
        this.pentagonIndices = [];
        this.connectedPath = [];
        this.isDrawing = false;
        this.currentLine = [];

        // Canvas for drawing lines
        this.lineCanvas = null;
        this.lineCtx = null;

        // DOM elements
        this.initDOMElements();
        this.attachEventListeners();
        this.initGame();
    }

    initDOMElements() {
        this.puzzleGrid = document.getElementById('puzzleGrid');
        this.lineCanvas = document.getElementById('lineCanvas');
        this.targetPreview = document.getElementById('targetPreview');
        this.connectedEl = document.getElementById('connected');
        this.statusMessageEl = document.getElementById('statusMessage');
        this.resetBtn = document.getElementById('resetBtn');
        this.hintBtn = document.getElementById('hintBtn');
        this.backBtn = document.getElementById('backBtn');
        this.successModal = document.getElementById('successModal');
        this.nextLevelBtn = document.getElementById('nextLevelBtn');
        this.backToMenuBtn = document.getElementById('backToMenuBtn');
    }

    attachEventListeners() {
        this.resetBtn.addEventListener('click', () => this.resetGame());
        this.hintBtn.addEventListener('click', () => this.showHint());
        this.backBtn.addEventListener('click', () => window.location.href = 'index.html');
        this.nextLevelBtn.addEventListener('click', () => this.resetGame());
        this.backToMenuBtn.addEventListener('click', () => window.location.href = 'index.html');
    }

    initGame() {
        // Generate pentagon pattern placement
        this.generatePentagonLayout();

        // Fill grid with patterns
        this.generateGrid();

        // Setup line canvas
        this.setupLineCanvas();

        // Render target preview
        this.renderTargetPreview();

        // Update display
        this.updateDisplay();
    }

    generatePentagonLayout() {
        // Pentagon vertices in 7x7 grid (approximate positions)
        // Center at (3, 3), distribute 5 points around it
        const center = { row: 3, col: 3 };
        const radius = 2;

        this.pentagonIndices = [
            { row: 1, col: 3 },  // Top
            { row: 2, col: 5 },  // Top-right
            { row: 4, col: 5 },  // Bottom-right
            { row: 5, col: 2 },  // Bottom-left
            { row: 3, col: 1 }   // Top-left
        ];

        // Create target pattern (random orientation and frequency)
        const targetOrient = GaborGenerator.ORIENTATIONS[Math.floor(Math.random() * GaborGenerator.ORIENTATIONS.length)];
        const targetFreq = GaborGenerator.FREQUENCIES[Math.floor(Math.random() * GaborGenerator.FREQUENCIES.length)];
        this.targetPattern = new GaborPatch(targetOrient, targetFreq);

        console.log(`Pentagon layout:`, this.pentagonIndices);
        console.log(`Target pattern: orient=${targetOrient}°, freq=${targetFreq}`);
    }

    generateGrid() {
        this.patches = [];

        for (let row = 0; row < this.GRID_SIZE; row++) {
            for (let col = 0; col < this.GRID_SIZE; col++) {
                // Check if this position is part of pentagon
                const isPentagonPoint = this.pentagonIndices.some(p => p.row === row && p.col === col);

                let patch;
                if (isPentagonPoint) {
                    // Use target pattern
                    patch = new PuzzlePatch(this.targetPattern.orient, this.targetPattern.freq, row, col);
                } else {
                    // Random pattern
                    const randomPatch = GaborGenerator.random();
                    patch = new PuzzlePatch(randomPatch.orient, randomPatch.freq, row, col);
                }

                this.patches.push(patch);
            }
        }

        this.renderGrid();
    }

    renderGrid() {
        this.puzzleGrid.innerHTML = '';

        this.patches.forEach((patch, index) => {
            const cell = document.createElement('div');
            cell.className = 'grid-cell';
            cell.dataset.index = index;
            cell.dataset.row = patch.row;
            cell.dataset.col = patch.col;

            const canvas = document.createElement('canvas');
            canvas.width = this.CELL_SIZE;
            canvas.height = this.CELL_SIZE;

            patch.render(canvas);
            cell.appendChild(canvas);

            // Event listeners for drag drawing
            cell.addEventListener('mousedown', (e) => this.startDrawing(e, index));
            cell.addEventListener('mouseenter', (e) => this.continueDrawing(e, index));
            cell.addEventListener('mouseup', () => this.endDrawing());

            // Touch events
            cell.addEventListener('touchstart', (e) => {
                e.preventDefault();
                this.startDrawing(e, index);
            });
            cell.addEventListener('touchmove', (e) => {
                e.preventDefault();
                const touch = e.touches[0];
                const element = document.elementFromPoint(touch.clientX, touch.clientY);
                if (element && element.classList.contains('grid-cell')) {
                    const idx = parseInt(element.dataset.index);
                    this.continueDrawing(e, idx);
                }
            });
            cell.addEventListener('touchend', (e) => {
                e.preventDefault();
                this.endDrawing();
            });

            this.puzzleGrid.appendChild(cell);
        });
    }

    setupLineCanvas() {
        // Set canvas size to match grid
        const gridWidth = this.CELL_SIZE * this.GRID_SIZE + this.GAP * (this.GRID_SIZE - 1);
        this.lineCanvas.width = gridWidth;
        this.lineCanvas.height = gridWidth;
        this.lineCtx = this.lineCanvas.getContext('2d');
    }

    startDrawing(e, index) {
        const patch = this.patches[index];

        // Check if it matches target pattern
        if (!patch.matches(this.targetPattern)) {
            this.showMessage('❌ 목표 패턴과 다른 패턴입니다!', 'error');
            return;
        }

        this.isDrawing = true;
        this.connectedPath = [index];
        this.currentLine = [this.getCellCenter(index)];

        // Visual feedback
        this.updateCellStates();
        this.drawLines();
    }

    continueDrawing(e, index) {
        if (!this.isDrawing) return;

        const patch = this.patches[index];

        // Check if already in path
        if (this.connectedPath.includes(index)) {
            // Allow closing the loop if it's the first point and we have 5 points
            if (index === this.connectedPath[0] && this.connectedPath.length === this.TARGET_POINTS) {
                this.endDrawing(true);
            }
            return;
        }

        // Check if it matches target pattern
        if (!patch.matches(this.targetPattern)) {
            this.showMessage('❌ 다른 패턴입니다! 같은 패턴만 연결하세요.', 'error');
            return;
        }

        // Check adjacency (allow diagonal)
        const lastIndex = this.connectedPath[this.connectedPath.length - 1];
        if (!this.isAdjacent(lastIndex, index)) {
            this.showMessage('⚠️ 인접한 칸만 연결할 수 있습니다!', 'error');
            return;
        }

        // Add to path
        this.connectedPath.push(index);
        this.currentLine.push(this.getCellCenter(index));

        // Update display
        this.updateCellStates();
        this.drawLines();
        this.updateDisplay();

        // Check if completed
        if (this.connectedPath.length === this.TARGET_POINTS) {
            this.showMessage('✨ 5개 연결 완료! 첫 번째 점으로 돌아가 닫으세요!', 'success');
        }
    }

    endDrawing(completed = false) {
        if (!this.isDrawing) return;

        this.isDrawing = false;

        if (completed && this.connectedPath.length === this.TARGET_POINTS) {
            // Verify it's the pentagon
            if (this.verifyPentagon()) {
                this.onPuzzleCompleted();
            } else {
                this.showMessage('❌ 올바른 오각형이 아닙니다. 다시 시도하세요!', 'error');
                this.resetPath();
            }
        } else if (this.connectedPath.length < this.TARGET_POINTS) {
            this.showMessage('💡 5개의 점을 모두 연결하세요!', 'error');
            this.resetPath();
        }
    }

    isAdjacent(index1, index2) {
        const row1 = Math.floor(index1 / this.GRID_SIZE);
        const col1 = index1 % this.GRID_SIZE;
        const row2 = Math.floor(index2 / this.GRID_SIZE);
        const col2 = index2 % this.GRID_SIZE;

        const rowDiff = Math.abs(row1 - row2);
        const colDiff = Math.abs(col1 - col2);

        // Adjacent includes diagonal (row/col diff <= 1)
        return rowDiff <= 1 && colDiff <= 1 && (rowDiff + colDiff) > 0;
    }

    getCellCenter(index) {
        const row = Math.floor(index / this.GRID_SIZE);
        const col = index % this.GRID_SIZE;

        const x = col * (this.CELL_SIZE + this.GAP) + this.CELL_SIZE / 2;
        const y = row * (this.CELL_SIZE + this.GAP) + this.CELL_SIZE / 2;

        return { x, y };
    }

    drawLines() {
        this.lineCtx.clearRect(0, 0, this.lineCanvas.width, this.lineCanvas.height);

        if (this.currentLine.length < 2) return;

        this.lineCtx.strokeStyle = '#10b981';
        this.lineCtx.lineWidth = 4;
        this.lineCtx.lineCap = 'round';
        this.lineCtx.lineJoin = 'round';

        this.lineCtx.beginPath();
        this.lineCtx.moveTo(this.currentLine[0].x, this.currentLine[0].y);

        for (let i = 1; i < this.currentLine.length; i++) {
            this.lineCtx.lineTo(this.currentLine[i].x, this.currentLine[i].y);
        }

        this.lineCtx.stroke();

        // Draw circles at each point
        this.currentLine.forEach(point => {
            this.lineCtx.beginPath();
            this.lineCtx.arc(point.x, point.y, 6, 0, 2 * Math.PI);
            this.lineCtx.fillStyle = '#10b981';
            this.lineCtx.fill();
        });
    }

    updateCellStates() {
        const cells = this.puzzleGrid.querySelectorAll('.grid-cell');
        cells.forEach((cell, index) => {
            cell.classList.remove('selected', 'connected', 'wrong', 'hint');

            if (this.connectedPath.includes(index)) {
                cell.classList.add('connected');
            }
        });
    }

    verifyPentagon() {
        // Check if connected path matches pentagon indices
        const connectedSet = new Set(this.connectedPath);
        const pentagonSet = new Set(this.pentagonIndices.map(p => p.row * this.GRID_SIZE + p.col));

        if (connectedSet.size !== pentagonSet.size) return false;

        for (let idx of connectedSet) {
            if (!pentagonSet.has(idx)) return false;
        }

        return true;
    }

    onPuzzleCompleted() {
        this.showMessage('🎉 오각형 완성! 축하합니다!', 'success');

        // Mark cells as completed
        const cells = this.puzzleGrid.querySelectorAll('.grid-cell');
        this.connectedPath.forEach(index => {
            cells[index].style.borderColor = '#10b981';
            cells[index].style.backgroundColor = 'rgba(16, 185, 129, 0.3)';
        });

        // Show success modal
        setTimeout(() => {
            this.successModal.style.display = 'flex';
        }, 1000);
    }

    resetPath() {
        this.connectedPath = [];
        this.currentLine = [];
        this.isDrawing = false;

        this.updateCellStates();
        this.lineCtx.clearRect(0, 0, this.lineCanvas.width, this.lineCanvas.height);
        this.updateDisplay();
    }

    resetGame() {
        this.successModal.style.display = 'none';
        this.resetPath();
        this.initGame();
        this.showMessage('같은 패턴 5개를 드래그로 연결하여 오각형을 만드세요!', 'normal');
    }

    showHint() {
        // Highlight pentagon cells
        const cells = this.puzzleGrid.querySelectorAll('.grid-cell');
        this.pentagonIndices.forEach(p => {
            const index = p.row * this.GRID_SIZE + p.col;
            cells[index].classList.add('hint');
        });

        this.showMessage('💡 힌트: 주황색 테두리가 목표 패턴입니다!', 'success');

        // Remove hint after 3 seconds
        setTimeout(() => {
            cells.forEach(cell => cell.classList.remove('hint'));
        }, 3000);
    }

    renderTargetPreview() {
        const preview = new GaborPatch(this.targetPattern.orient, this.targetPattern.freq, 60, 15);
        preview.render(this.targetPreview);
    }

    updateDisplay() {
        this.connectedEl.textContent = `${this.connectedPath.length} / ${this.TARGET_POINTS}`;
    }

    showMessage(message, type = 'normal') {
        this.statusMessageEl.textContent = message;
        this.statusMessageEl.className = 'status-message';

        if (type === 'success') {
            this.statusMessageEl.classList.add('success');
        } else if (type === 'error') {
            this.statusMessageEl.classList.add('error');
        }
    }
}

// Initialize game when page loads
let puzzleGame;
document.addEventListener('DOMContentLoaded', () => {
    puzzleGame = new PuzzleGame();
});

// Handle mouse up outside grid
document.addEventListener('mouseup', () => {
    if (puzzleGame && puzzleGame.isDrawing) {
        puzzleGame.endDrawing();
    }
});
