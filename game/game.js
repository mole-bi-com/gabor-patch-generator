/**
 * Gabor Eye Game - Time Attack 3 Minutes
 */

class GaborGame {
    constructor() {
        // Game settings
        this.GRID_ROWS = 4;
        this.GRID_COLS = 6;
        this.TIME_LIMIT = 180; // 3 minutes in seconds

        // Game state
        this.patches = [];
        this.targetPatch = null;
        this.foundIndices = new Set();
        this.matchingIndices = [];

        // Score tracking
        this.score = 0;
        this.combo = 0;
        this.maxCombo = 0;
        this.foundCount = 0;
        this.totalAttempts = 0;
        this.correctAttempts = 0;

        // Timer
        this.timeRemaining = this.TIME_LIMIT;
        this.timerInterval = null;
        this.isGameActive = false;

        // DOM elements
        this.initDOMElements();
        this.attachEventListeners();
    }

    initDOMElements() {
        this.timerEl = document.getElementById('timer');
        this.scoreEl = document.getElementById('score');
        this.comboEl = document.getElementById('combo');
        this.foundEl = document.getElementById('found');
        this.statusMessageEl = document.getElementById('statusMessage');
        this.targetSectionEl = document.getElementById('targetSection');
        this.targetCanvas = document.getElementById('targetCanvas');
        this.gameBoardEl = document.getElementById('gameBoard');
        this.startBtn = document.getElementById('startBtn');
        this.resetBtn = document.getElementById('resetBtn');
        this.gameOverModal = document.getElementById('gameOverModal');
        this.playAgainBtn = document.getElementById('playAgainBtn');
    }

    attachEventListeners() {
        this.startBtn.addEventListener('click', () => this.startGame());
        this.resetBtn.addEventListener('click', () => this.resetGame());
        this.playAgainBtn.addEventListener('click', () => this.closeModalAndReset());
    }

    startGame() {
        this.isGameActive = true;
        this.timeRemaining = this.TIME_LIMIT;
        this.score = 0;
        this.combo = 0;
        this.maxCombo = 0;
        this.foundCount = 0;
        this.totalAttempts = 0;
        this.correctAttempts = 0;
        this.foundIndices.clear();

        // Generate new grid
        this.generateNewGrid();

        // UI updates
        this.startBtn.style.display = 'none';
        this.resetBtn.style.display = 'inline-block';
        this.targetSectionEl.style.display = 'block';
        this.updateStatusMessage('목표 패턴과 같은 패턴을 찾으세요!', 'normal');

        // Start timer
        this.startTimer();
        this.updateDisplay();
    }

    generateNewGrid() {
        // Generate patches
        this.patches = GaborGenerator.generateGrid(this.GRID_ROWS, this.GRID_COLS);

        // Set first patch as target
        this.targetPatch = this.patches[0].clone();

        // Find all matching patches
        this.matchingIndices = GaborGenerator.findMatches(this.patches, this.targetPatch);

        console.log(`Generated grid with ${this.matchingIndices.length} matching patches`);

        // Render target
        this.targetPatch.render(this.targetCanvas);

        // Render grid
        this.renderGrid();
    }

    renderGrid() {
        this.gameBoardEl.innerHTML = '';

        this.patches.forEach((patch, index) => {
            const cell = document.createElement('div');
            cell.className = 'patch-cell';

            const canvas = document.createElement('canvas');
            canvas.width = 96;
            canvas.height = 96;

            patch.render(canvas);
            cell.appendChild(canvas);

            cell.addEventListener('click', () => this.handlePatchClick(index));

            this.gameBoardEl.appendChild(cell);
        });
    }

    handlePatchClick(index) {
        if (!this.isGameActive) return;
        if (this.foundIndices.has(index)) return;

        this.totalAttempts++;
        const cell = this.gameBoardEl.children[index];

        // Check if clicked patch matches target
        const isMatch = this.matchingIndices.includes(index);

        if (isMatch) {
            // Correct answer
            this.correctAttempts++;
            this.foundIndices.add(index);
            this.foundCount++;
            this.combo++;

            if (this.combo > this.maxCombo) {
                this.maxCombo = this.combo;
            }

            // Calculate score with combo multiplier
            const baseScore = 10;
            const comboMultiplier = 1 + (this.combo - 1) * 0.5;
            const points = Math.floor(baseScore * comboMultiplier);
            this.score += points;

            // Visual feedback
            cell.classList.add('correct', 'found');
            this.updateStatusMessage(`✅ 정답! +${points}점 (콤보 ×${this.combo})`, 'success');

            // Play success sound (optional)
            this.playSound('success');

            // Check if all matching patches found
            const allFound = this.matchingIndices.every(idx => this.foundIndices.has(idx));
            if (allFound) {
                // Generate new target and grid
                setTimeout(() => {
                    this.updateStatusMessage('🎉 모두 찾았습니다! 새로운 패턴이 나타납니다.', 'success');
                    setTimeout(() => {
                        this.generateNewGrid();
                        this.updateStatusMessage('새로운 패턴을 찾으세요!', 'normal');
                    }, 1000);
                }, 500);
            }

        } else {
            // Wrong answer
            cell.classList.add('incorrect');
            this.combo = 0;
            this.updateStatusMessage('❌ 틀렸습니다! 콤보가 초기화되었습니다.', 'error');

            // Play error sound (optional)
            this.playSound('error');

            // Remove incorrect class after animation
            setTimeout(() => {
                cell.classList.remove('incorrect');
            }, 500);
        }

        this.updateDisplay();
    }

    startTimer() {
        this.timerInterval = setInterval(() => {
            this.timeRemaining--;
            this.updateTimerDisplay();

            if (this.timeRemaining <= 0) {
                this.endGame();
            }
        }, 1000);
    }

    updateTimerDisplay() {
        const minutes = Math.floor(this.timeRemaining / 60);
        const seconds = this.timeRemaining % 60;
        const timeString = `${minutes}:${seconds.toString().padStart(2, '0')}`;

        this.timerEl.textContent = timeString;

        // Color coding based on time remaining
        this.timerEl.classList.remove('warning', 'danger');
        if (this.timeRemaining <= 10) {
            this.timerEl.classList.add('danger');
        } else if (this.timeRemaining <= 30) {
            this.timerEl.classList.add('warning');
        }
    }

    updateDisplay() {
        this.scoreEl.textContent = this.score;
        this.comboEl.textContent = this.combo;
        this.foundEl.textContent = this.foundCount;

        // Combo animation
        if (this.combo > 0) {
            this.comboEl.classList.add('active');
            setTimeout(() => this.comboEl.classList.remove('active'), 300);
        }
    }

    updateStatusMessage(message, type = 'normal') {
        this.statusMessageEl.textContent = message;
        this.statusMessageEl.className = 'status-message';

        if (type === 'success') {
            this.statusMessageEl.classList.add('success');
        } else if (type === 'error') {
            this.statusMessageEl.classList.add('error');
        }
    }

    playSound(type) {
        // Optional: Add sound effects
        // You can use Web Audio API or HTML5 Audio
        // For now, this is a placeholder
        console.log(`Sound: ${type}`);
    }

    endGame() {
        this.isGameActive = false;
        clearInterval(this.timerInterval);

        // Calculate accuracy
        const accuracy = this.totalAttempts > 0
            ? Math.round((this.correctAttempts / this.totalAttempts) * 100)
            : 0;

        // Show game over modal
        document.getElementById('finalScore').textContent = this.score;
        document.getElementById('finalFound').textContent = this.foundCount;
        document.getElementById('finalMaxCombo').textContent = this.maxCombo;
        document.getElementById('finalAccuracy').textContent = `${accuracy}%`;

        this.gameOverModal.style.display = 'flex';
    }

    resetGame() {
        clearInterval(this.timerInterval);
        this.isGameActive = false;
        this.timeRemaining = this.TIME_LIMIT;
        this.foundIndices.clear();

        this.startBtn.style.display = 'inline-block';
        this.resetBtn.style.display = 'none';
        this.targetSectionEl.style.display = 'none';

        this.updateTimerDisplay();
        this.score = 0;
        this.combo = 0;
        this.foundCount = 0;
        this.updateDisplay();
        this.updateStatusMessage('시작 버튼을 눌러주세요!', 'normal');

        this.gameBoardEl.innerHTML = '';
    }

    closeModalAndReset() {
        this.gameOverModal.style.display = 'none';
        this.resetGame();
    }
}

// Initialize game when page loads
let game;
document.addEventListener('DOMContentLoaded', () => {
    game = new GaborGame();
});
