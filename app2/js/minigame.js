// js/minigame.js
import { getDecks } from './data.js';
import { showToast } from './utils.js';

// ===== STATE =====
let decks = [];
let selectedDeck = null;
let currentGame = null;
let gameState = {};

// ===== DOM REFS =====
const globalDeckSelect = document.getElementById('globalDeckSelect');
const gamesGrid = document.querySelector('.games-grid');
const gameArea = document.getElementById('gameArea');
const gameContent = document.getElementById('gameContent');
const gameTitle = document.getElementById('gameTitle');
const backToGamesBtn = document.getElementById('backToGamesBtn');

// ===== LOAD DECKS =====
function loadDecks() {
    decks = getDecks();
    globalDeckSelect.innerHTML = '<option value="">-- Chọn bộ thẻ --</option>';
    decks.forEach(deck => {
        const opt = document.createElement('option');
        opt.value = deck.id;
        const cardCount = deck.flashcards?.length || 0;
        opt.textContent = deck.name + ` (${cardCount} thẻ)`;
        globalDeckSelect.appendChild(opt);
    });
}

// ===== GAME BLAST =====
function renderBlastGame() {
    const deck = selectedDeck;
    if (!deck || !deck.flashcards || deck.flashcards.length < 2) {
        showToast('Bộ thẻ cần ít nhất 2 thẻ!', 'error');
        return;
    }

    const cards = [...deck.flashcards].sort(() => Math.random() - 0.5);
    const questions = cards.slice(0, Math.min(10, cards.length));
    let currentIndex = 0;
    let score = 0;
    let streak = 0;
    let maxStreak = 0;
    let answered = false;

    gameState = { questions, currentIndex, score, streak, maxStreak, answered };

    gameContent.innerHTML = `
        <div class="blast-game">
            <div class="game-progress-bar">
                <span id="blastProgress">1/${questions.length}</span>
                <div class="progress-track">
                    <div id="blastProgressFill" style="width:${(1/questions.length)*100}%;"></div>
                </div>
            </div>
            <div class="game-score-bar">
                <span>⭐ Điểm: <strong id="blastScore">0</strong></span>
                <span>🔥 Streak: <strong id="blastStreak">0</strong></span>
            </div>
            <div class="question-box">
                <div class="question-number" id="blastQNumber">Câu 1</div>
                <div class="question-text" id="blastQuestion">${escapeHtml(questions[0].question || 'Câu hỏi')}</div>
                <div class="options-grid" id="blastOptions"></div>
            </div>
            <button class="btn btn-primary" id="blastNextBtn" style="display:none;">
                <i class="fas fa-arrow-right"></i> Câu tiếp theo
            </button>
        </div>
    `;

    renderBlastQuestion(questions, 0);
}

function renderBlastQuestion(questions, index) {
    const card = questions[index];
    const total = questions.length;
    gameState.currentIndex = index;
    gameState.answered = false;

    document.getElementById('blastProgress').textContent = `${index + 1}/${total}`;
    document.getElementById('blastProgressFill').style.width = `${((index + 1) / total) * 100}%`;
    document.getElementById('blastQNumber').textContent = `Câu ${index + 1}`;
    document.getElementById('blastQuestion').textContent = card.question || 'Câu hỏi';

    // Tạo đáp án
    const correct = card.answer || 'Đáp án';
    const wrongs = questions
        .filter((c, i) => i !== index)
        .map(c => c.answer || 'Đáp án')
        .filter(a => a !== correct)
        .sort(() => Math.random() - 0.5)
        .slice(0, 3);

    const options = [
        { text: correct, correct: true },
        ...wrongs.map(text => ({ text, correct: false }))
    ].sort(() => Math.random() - 0.5);

    const container = document.getElementById('blastOptions');
    container.innerHTML = options.map((opt, i) => `
        <button class="option-btn blast-opt" data-correct="${opt.correct}">
            <span class="letter">${String.fromCharCode(65 + i)}.</span>
            ${escapeHtml(opt.text)}
        </button>
    `).join('');

    // Sự kiện
    document.querySelectorAll('.blast-opt').forEach(btn => {
        btn.addEventListener('click', handleBlastAnswer);
    });

    document.getElementById('blastNextBtn').style.display = 'none';
    updateBlastScore();
}

function handleBlastAnswer(e) {
    if (gameState.answered) return;
    const btn = e.currentTarget;
    const isCorrect = btn.dataset.correct === 'true';

    gameState.answered = true;
    if (isCorrect) {
        gameState.score++;
        gameState.streak++;
        if (gameState.streak > gameState.maxStreak) gameState.maxStreak = gameState.streak;
        btn.classList.add('correct');
    } else {
        gameState.streak = 0;
        btn.classList.add('incorrect');
        document.querySelectorAll('.blast-opt').forEach(b => {
            if (b.dataset.correct === 'true') b.classList.add('correct');
        });
    }

    updateBlastScore();
    document.getElementById('blastNextBtn').style.display = 'block';

    // Kiểm tra kết thúc
    if (gameState.currentIndex >= gameState.questions.length - 1) {
        document.getElementById('blastNextBtn').textContent = '🎉 Xem kết quả';
        document.getElementById('blastNextBtn').onclick = () => {
            showBlastResult();
        };
    } else {
        document.getElementById('blastNextBtn').onclick = () => {
            renderBlastQuestion(gameState.questions, gameState.currentIndex + 1);
        };
    }
}

function updateBlastScore() {
    document.getElementById('blastScore').textContent = gameState.score;
    document.getElementById('blastStreak').textContent = gameState.streak;
}

function showBlastResult() {
    const total = gameState.questions.length;
    const correct = gameState.score;
    const percent = Math.round((correct / total) * 100);
    gameContent.innerHTML = `
        <div class="game-result">
            <div class="result-icon ${percent >= 70 ? 'win' : 'lose'}">
                <i class="fas ${percent >= 70 ? 'fa-trophy' : 'fa-frown'}"></i>
            </div>
            <h2>${percent >= 70 ? '🎉 Xuất sắc!' : '💪 Cố gắng hơn nhé!'}</h2>
            <p>Bạn đã trả lời đúng <strong>${correct}/${total}</strong> câu (${percent}%)</p>
            <div class="result-details">
                <span>⭐ Điểm: <strong>${correct}</strong></span>
                <span>🔥 Streak max: <strong>${gameState.maxStreak}</strong></span>
            </div>
            <button class="btn btn-primary" onclick="window.location.reload()">
                <i class="fas fa-redo"></i> Chơi lại
            </button>
        </div>
    `;
}

// ===== GAME MATCH =====
function renderMatchGame() {
    const deck = selectedDeck;
    if (!deck || !deck.flashcards || deck.flashcards.length < 4) {
        showToast('Bộ thẻ cần ít nhất 4 thẻ!', 'error');
        return;
    }

    const cards = [...deck.flashcards].sort(() => Math.random() - 0.5);
    const pairs = cards.slice(0, Math.min(8, cards.length));
    let matches = [];
    let selectedLeft = null;
    let attempts = 0;

    // Xáo trộn
    const leftItems = [...pairs].sort(() => Math.random() - 0.5);
    const rightItems = [...pairs].sort(() => Math.random() - 0.5);

    gameState = { pairs, matches, selectedLeft, attempts, leftItems, rightItems };

    gameContent.innerHTML = `
        <div class="match-game">
            <div class="match-header">
                <span>🔄 Đã ghép: <strong id="matchProgress">0/${pairs.length}</strong></span>
                <span>⭐ Điểm: <strong id="matchScore">0</strong></span>
                <span>🔄 Lượt thử: <strong id="matchAttempts">0</strong></span>
            </div>
            <div class="match-area">
                <div class="match-col left-col">
                    <h4><i class="fas fa-question-circle"></i> Câu hỏi</h4>
                    <div id="matchLeft" class="match-items"></div>
                </div>
                <div class="match-col right-col">
                    <h4><i class="fas fa-check-circle"></i> Đáp án</h4>
                    <div id="matchRight" class="match-items"></div>
                </div>
            </div>
            <div id="matchFeedback" class="match-feedback"></div>
            <button class="btn btn-success" id="matchCheckBtn" style="margin-top:16px;">
                <i class="fas fa-check"></i> Kiểm tra
            </button>
        </div>
    `;

    renderMatchItems(leftItems, rightItems, pairs);
}

function renderMatchItems(leftItems, rightItems, pairs) {
    const leftContainer = document.getElementById('matchLeft');
    const rightContainer = document.getElementById('matchRight');
    const matchedIds = gameState.matches.map(m => m.pairId);

    leftContainer.innerHTML = leftItems.map(item => {
        const isMatched = matchedIds.includes(item.id);
        return `
            <div class="match-item ${isMatched ? 'matched' : ''}" data-id="${item.id}" data-side="left">
                ${isMatched ? '<i class="fas fa-check-circle matched-icon"></i>' : ''}
                <span>${escapeHtml(item.question)}</span>
            </div>
        `;
    }).join('');

    rightContainer.innerHTML = rightItems.map(item => {
        const isMatched = matchedIds.includes(item.id);
        return `
            <div class="match-item ${isMatched ? 'matched' : ''}" data-id="${item.id}" data-side="right">
                ${isMatched ? '<i class="fas fa-check-circle matched-icon"></i>' : ''}
                <span>${escapeHtml(item.answer)}</span>
            </div>
        `;
    }).join('');

    // Sự kiện click
    document.querySelectorAll('#matchLeft .match-item:not(.matched)').forEach(el => {
        el.addEventListener('click', () => selectMatchLeft(el.dataset.id));
    });
    document.querySelectorAll('#matchRight .match-item:not(.matched)').forEach(el => {
        el.addEventListener('click', () => selectMatchRight(el.dataset.id));
    });

    // Nút kiểm tra
    document.getElementById('matchCheckBtn').onclick = checkMatchResult;
    updateMatchStats();
}

function selectMatchLeft(id) {
    document.querySelectorAll('#matchLeft .match-item').forEach(el => el.classList.remove('selected'));
    const el = document.querySelector(`#matchLeft .match-item[data-id="${id}"]`);
    if (el) {
        el.classList.add('selected');
        gameState.selectedLeft = id;
    }
}

function selectMatchRight(id) {
    if (!gameState.selectedLeft) {
        showToast('Chọn một câu hỏi trước!', 'info');
        return;
    }

    const leftItem = gameState.pairs.find(p => p.id === gameState.selectedLeft);
    const rightItem = gameState.pairs.find(p => p.id === id);

    if (!leftItem || !rightItem) return;

    const isCorrect = leftItem.id === rightItem.id;

    if (isCorrect) {
        gameState.matches.push({ pairId: leftItem.id });
        showToast('✅ Ghép đúng!', 'success');
    } else {
        gameState.attempts++;
        showToast('❌ Sai rồi, thử lại!', 'error');
    }

    gameState.selectedLeft = null;
    renderMatchItems(gameState.leftItems, gameState.rightItems, gameState.pairs);

    if (gameState.matches.length === gameState.pairs.length) {
        setTimeout(showMatchResult, 500);
    }
}

function checkMatchResult() {
    if (gameState.matches.length === gameState.pairs.length) {
        showMatchResult();
    } else {
        showToast(`Đã ghép ${gameState.matches.length}/${gameState.pairs.length} cặp`, 'info');
    }
}

function updateMatchStats() {
    document.getElementById('matchProgress').textContent = `${gameState.matches.length}/${gameState.pairs.length}`;
    document.getElementById('matchScore').textContent = gameState.matches.length;
    document.getElementById('matchAttempts').textContent = gameState.attempts;
}

function showMatchResult() {
    const total = gameState.pairs.length;
    const correct = gameState.matches.length;
    gameContent.innerHTML = `
        <div class="game-result">
            <div class="result-icon win"><i class="fas fa-trophy"></i></div>
            <h2>🎉 Hoàn thành!</h2>
            <p>Bạn đã ghép đúng <strong>${correct}/${total}</strong> cặp</p>
            <div class="result-details">
                <span>⭐ Điểm: <strong>${correct}</strong></span>
                <span>🔄 Lượt thử: <strong>${gameState.attempts}</strong></span>
            </div>
            <button class="btn btn-primary" onclick="window.location.reload()">
                <i class="fas fa-redo"></i> Chơi lại
            </button>
        </div>
    `;
}

// ===== GAME FLASHCARD =====
function renderFlashcardGame() {
    const deck = selectedDeck;
    if (!deck || !deck.flashcards || deck.flashcards.length < 2) {
        showToast('Bộ thẻ cần ít nhất 2 thẻ!', 'error');
        return;
    }

    const cards = [...deck.flashcards].sort(() => Math.random() - 0.5);
    const flashCards = cards.slice(0, Math.min(10, cards.length));
    let currentIndex = 0;
    let isFlipped = false;
    let score = 0;
    let timer = 30;
    let timerInterval = null;

    gameState = { flashCards, currentIndex, isFlipped, score, timer, timerInterval };

    gameContent.innerHTML = `
        <div class="flashcard-game">
            <div class="flashcard-header">
                <span>⏱️ <strong id="flashcardTimer">30</strong>s</span>
                <span>📖 <strong id="flashcardProgress">1/${flashCards.length}</strong></span>
                <span>⭐ <strong id="flashcardScore">0</strong></span>
            </div>
            <div class="flashcard-container" id="flashcardContainer">
                <div class="flashcard-inner" id="flashcardInner">
                    <div class="flashcard-face front">
                        <span class="flashcard-label">Câu hỏi</span>
                        <p class="flashcard-text" id="flashcardQuestion">${escapeHtml(flashCards[0].question || 'Câu hỏi')}</p>
                        <span class="flashcard-hint">Nhấp vào để lật</span>
                    </div>
                    <div class="flashcard-face back">
                        <span class="flashcard-label">Đáp án</span>
                        <p class="flashcard-text" id="flashcardAnswer">${escapeHtml(flashCards[0].answer || 'Đáp án')}</p>
                        <span class="flashcard-hint">Nhớ chưa?</span>
                    </div>
                </div>
            </div>
            <div class="flashcard-actions">
                <button class="btn btn-outline" id="flashcardPrev"><i class="fas fa-chevron-left"></i></button>
                <button class="btn btn-success" id="flashcardKnow"><i class="fas fa-check"></i> Biết</button>
                <button class="btn btn-danger" id="flashcardDontKnow"><i class="fas fa-times"></i> Chưa biết</button>
                <button class="btn btn-outline" id="flashcardNext"><i class="fas fa-chevron-right"></i></button>
            </div>
        </div>
    `;

    renderFlashcard(flashCards, 0);
    startFlashcardTimer();
}

function renderFlashcard(cards, index) {
    const card = cards[index];
    gameState.currentIndex = index;
    gameState.isFlipped = false;

    document.getElementById('flashcardProgress').textContent = `${index + 1}/${cards.length}`;
    document.getElementById('flashcardQuestion').textContent = card.question || 'Câu hỏi';
    document.getElementById('flashcardAnswer').textContent = card.answer || 'Đáp án';
    document.getElementById('flashcardInner').classList.remove('flipped');

    // Sự kiện lật thẻ
    document.getElementById('flashcardContainer').onclick = () => {
        document.getElementById('flashcardInner').classList.toggle('flipped');
        gameState.isFlipped = !gameState.isFlipped;
    };

    // Nút điều hướng
    document.getElementById('flashcardPrev').onclick = () => {
        if (index > 0) renderFlashcard(cards, index - 1);
    };
    document.getElementById('flashcardNext').onclick = () => {
        if (index < cards.length - 1) renderFlashcard(cards, index + 1);
    };

    // Nút đánh giá
    document.getElementById('flashcardKnow').onclick = () => {
        gameState.score++;
        document.getElementById('flashcardScore').textContent = gameState.score;
        if (index < cards.length - 1) renderFlashcard(cards, index + 1);
        else showFlashcardResult();
    };
    document.getElementById('flashcardDontKnow').onclick = () => {
        if (index < cards.length - 1) renderFlashcard(cards, index + 1);
        else showFlashcardResult();
    };

    updateFlashcardScore();
}

function startFlashcardTimer() {
    let time = 30;
    document.getElementById('flashcardTimer').textContent = time;
    gameState.timerInterval = setInterval(() => {
        time--;
        document.getElementById('flashcardTimer').textContent = time;
        if (time <= 0) {
            clearInterval(gameState.timerInterval);
            showFlashcardResult();
        }
    }, 1000);
}

function updateFlashcardScore() {
    document.getElementById('flashcardScore').textContent = gameState.score;
}

function showFlashcardResult() {
    if (gameState.timerInterval) {
        clearInterval(gameState.timerInterval);
    }
    const total = gameState.flashCards.length;
    const correct = gameState.score;
    gameContent.innerHTML = `
        <div class="game-result">
            <div class="result-icon ${correct >= total/2 ? 'win' : 'lose'}">
                <i class="fas ${correct >= total/2 ? 'fa-trophy' : 'fa-frown'}"></i>
            </div>
            <h2>${correct >= total/2 ? '🎉 Tốt lắm!' : '💪 Cần cố gắng hơn!'}</h2>
            <p>Bạn đã nhớ <strong>${correct}/${total}</strong> thẻ</p>
            <div class="result-details">
                <span>⭐ Điểm: <strong>${correct}</strong></span>
                <span>⏱️ Thời gian: <strong>${30 - gameState.timer}s</strong></span>
            </div>
            <button class="btn btn-primary" onclick="window.location.reload()">
                <i class="fas fa-redo"></i> Chơi lại
            </button>
        </div>
    `;
}

// ===== UTILITY =====
function escapeHtml(text) {
    if (!text) return '';
    const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' };
    return text.replace(/[&<>"']/g, m => map[m]);
}

function showGame(gameType) {
    const deckId = globalDeckSelect.value;
    if (!deckId) {
        showToast('Vui lòng chọn bộ thẻ trước!', 'warning');
        return;
    }

    selectedDeck = decks.find(d => d.id === deckId);
    if (!selectedDeck) {
        showToast('Không tìm thấy bộ thẻ!', 'error');
        return;
    }

    if (!selectedDeck.flashcards || selectedDeck.flashcards.length < 2) {
        showToast('Bộ thẻ cần có ít nhất 2 thẻ!', 'error');
        return;
    }

    currentGame = gameType;
    gamesGrid.style.display = 'none';
    gameArea.style.display = 'block';

    const gameNames = {
        blast: 'Game Blast',
        match: 'Ghép Thẻ',
        flashcard: 'Flashcard Rush'
    };
    gameTitle.textContent = gameNames[gameType] || 'Game';

    switch (gameType) {
        case 'blast':
            renderBlastGame();
            break;
        case 'match':
            renderMatchGame();
            break;
        case 'flashcard':
            renderFlashcardGame();
            break;
        default:
            gameContent.innerHTML = '<p>Game đang phát triển</p>';
    }
}

// ===== EVENTS =====
document.addEventListener('DOMContentLoaded', () => {
    loadDecks();

    // Nút chơi game
    document.querySelectorAll('.play-btn').forEach(btn => {
        btn.addEventListener('click', function(e) {
            e.stopPropagation();
            const game = this.dataset.game;
            showGame(game);
        });
    });

    // Click vào card game
    document.querySelectorAll('.game-card').forEach(card => {
        card.addEventListener('click', function() {
            const game = this.dataset.game;
            showGame(game);
        });
    });

    // Quay lại
    backToGamesBtn.addEventListener('click', () => {
        gameArea.style.display = 'none';
        gamesGrid.style.display = 'grid';
        if (gameState.timerInterval) {
            clearInterval(gameState.timerInterval);
        }
    });
});