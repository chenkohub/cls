/**
 * flashcards.js
 * Flashcard mode for self-graded spaced repetition study of case law.
 */

import { recordReview, getReviewQueue, getItemSRData, getSRStore } from './spaced-repetition.js';
import { loadCaseData, getAllCases } from './cases.js';

// ===== State =====
let allCases = [];
let cards = [];
let filteredCards = [];
let currentIndex = 0;
let isFlipped = false;
let sessionReviews = [];
let currentDoctrine = 'all';
let currentStatus = 'all';

// ===== Card Generation =====

function generateCards(cases) {
  const result = [];
  for (const c of cases) {
    const caseId = c.id;

    // Card type 1: Case → Holding
    result.push({
      id: `flash-${caseId}-holding`,
      type: 'case-to-holding',
      caseId,
      doctrineAreas: c.doctrineAreas || [],
      front: {
        title: c.name,
        subtitle: c.year ? `(${c.year})` : '',
        detail: c.citation || ''
      },
      back: {
        title: 'Holding',
        text: c.holding,
        extra: c.significance,
        doctrineAreas: c.doctrineAreas || []
      }
    });

    // Card type 2: Holding → Case
    const holdingPreview = c.holding.length > 150 ? c.holding.slice(0, 150) + '...' : c.holding;
    result.push({
      id: `flash-${caseId}-reverse`,
      type: 'holding-to-case',
      caseId,
      doctrineAreas: c.doctrineAreas || [],
      front: {
        title: 'Identify the Case',
        subtitle: '',
        detail: holdingPreview
      },
      back: {
        title: c.name,
        text: c.year ? `${c.citation} (${c.year})` : c.citation || '',
        extra: c.significance,
        doctrineAreas: c.doctrineAreas || []
      }
    });

    // Card type 3: Quote → Case (only if keyQuote exists)
    if (c.keyQuote) {
      result.push({
        id: `flash-${caseId}-quote`,
        type: 'quote-to-case',
        caseId,
        doctrineAreas: c.doctrineAreas || [],
        front: {
          title: 'Identify the Source',
          subtitle: '',
          detail: `"${c.keyQuote}"`
        },
        back: {
          title: c.name,
          text: c.year ? `${c.citation} (${c.year})` : c.citation || '',
          extra: c.significance,
          doctrineAreas: c.doctrineAreas || []
        }
      });
    }
  }
  return result;
}

// ===== Filtering =====

function isCardDue(cardId) {
  const srData = getItemSRData(cardId);
  if (!srData) {
    return true; // New cards are always "due"
  }
  const today = new Date().toISOString().split('T')[0];
  return srData.nextReview <= today;
}

function isCardNew(cardId) {
  const srData = getItemSRData(cardId);
  return !srData || srData.reviewCount === 0;
}

function applyFilters() {
  filteredCards = cards.filter((card) => {
    // Doctrine filter
    if (currentDoctrine !== 'all') {
      const hasDoctrine = card.doctrineAreas.some(
        (area) => area.toLowerCase() === currentDoctrine.toLowerCase()
      );
      if (!hasDoctrine) return false;
    }

    // Status filter
    if (currentStatus === 'due') {
      if (!isCardDue(card.id)) return false;
    } else if (currentStatus === 'new') {
      if (!isCardNew(card.id)) return false;
    }
    // 'all' status includes everything

    return true;
  });

  // Reset to first card if current index is out of bounds
  if (currentIndex >= filteredCards.length) {
    currentIndex = 0;
  }
}

// ===== UI Rendering =====

function renderCard() {
  if (filteredCards.length === 0) {
    renderEmptyState();
    return;
  }

  const card = filteredCards[currentIndex];
  const frontContent = document.querySelector('.flashcard-front-content');
  const backContent = document.querySelector('.flashcard-back-content');

  // Front side
  frontContent.innerHTML = `
    <div class="flash-title">${card.front.title}</div>
    ${card.front.subtitle ? `<div class="flash-subtitle">${card.front.subtitle}</div>` : ''}
    <div class="flash-detail">${card.front.detail}</div>
  `;

  // Back side
  backContent.innerHTML = `
    <div class="flash-back-title">${card.back.title}</div>
    <div class="flash-back-text">${card.back.text}</div>
    ${card.back.extra ? `<div class="flash-back-extra">${card.back.extra}</div>` : ''}
    ${card.back.doctrineAreas.length > 0 ? `
      <div class="flash-doctrine-tags">
        ${card.back.doctrineAreas.map((area) => `<span class="flash-doctrine-tag">${area}</span>`).join('')}
      </div>
    ` : ''}
  `;

  // Reset flip state
  isFlipped = false;
  const flashcardEl = document.getElementById('flashcard-main');
  flashcardEl.classList.remove('is-flipped');

  // Hide grade controls on new card
  const gradeControls = document.getElementById('flash-grade-controls');
  if (gradeControls) {
    gradeControls.classList.add('hidden');
  }

  // Update progress
  updateProgress();
}

function renderEmptyState() {
  const frontContent = document.querySelector('.flashcard-front-content');
  const backContent = document.querySelector('.flashcard-back-content');

  frontContent.innerHTML = '<div class="flash-title">No Cards Available</div>';
  backContent.innerHTML = '<div class="flash-back-text">Try adjusting your filters or starting a new review session.</div>';

  const flashcardEl = document.getElementById('flashcard-main');
  flashcardEl.classList.add('is-flipped');

  const gradeControls = document.getElementById('flash-grade-controls');
  if (gradeControls) {
    gradeControls.classList.add('hidden');
  }
}

function updateProgress() {
  const progressEl = document.getElementById('flash-progress-text');
  if (progressEl) {
    progressEl.textContent = `${currentIndex + 1} / ${filteredCards.length}`;
  }
}

function flipCard() {
  const flashcardEl = document.getElementById('flashcard-main');
  isFlipped = !isFlipped;
  flashcardEl.classList.toggle('is-flipped', isFlipped);

  // Show grade controls when flipped
  const gradeControls = document.getElementById('flash-grade-controls');
  if (gradeControls && isFlipped && filteredCards.length > 0) {
    gradeControls.classList.remove('hidden');
  } else if (gradeControls) {
    gradeControls.classList.add('hidden');
  }
}

function nextCard() {
  if (currentIndex < filteredCards.length - 1) {
    currentIndex++;
    renderCard();
  }
}

function prevCard() {
  if (currentIndex > 0) {
    currentIndex--;
    renderCard();
  }
}

function gradeCard(quality) {
  if (filteredCards.length === 0) return;

  const card = filteredCards[currentIndex];
  recordReview(card.id, quality);
  sessionReviews.push({ cardId: card.id, quality });

  // Move to next card
  if (currentIndex < filteredCards.length - 1) {
    currentIndex++;
    renderCard();
  } else {
    // Show summary if at end
    showSessionSummary();
  }
}

function showSessionSummary() {
  const summaryEl = document.getElementById('flash-summary');
  if (!summaryEl) return;

  const reviewedCount = sessionReviews.length;
  const avgQuality = reviewedCount > 0
    ? (sessionReviews.reduce((sum, r) => sum + r.quality, 0) / reviewedCount).toFixed(1)
    : '—';

  const countEl = document.getElementById('flash-reviewed-count');
  const avgEl = document.getElementById('flash-avg-quality');

  if (countEl) countEl.textContent = String(reviewedCount);
  if (avgEl) avgEl.textContent = String(avgQuality);

  summaryEl.classList.remove('hidden');

  const flashcardEl = document.getElementById('flashcard-main');
  if (flashcardEl) flashcardEl.classList.add('hidden');

  const controlsEl = document.querySelector('.flashcard-controls');
  if (controlsEl) controlsEl.classList.add('hidden');
}

function resetSession() {
  currentIndex = 0;
  sessionReviews = [];
  const summaryEl = document.getElementById('flash-summary');
  if (summaryEl) summaryEl.classList.add('hidden');

  const flashcardEl = document.getElementById('flashcard-main');
  if (flashcardEl) flashcardEl.classList.remove('hidden');

  const controlsEl = document.querySelector('.flashcard-controls');
  if (controlsEl) controlsEl.classList.remove('hidden');

  applyFilters();
  renderCard();
}

function updateFilterSelects() {
  const doctrineSelect = document.getElementById('flash-doctrine-filter');
  const statusSelect = document.getElementById('flash-status-filter');

  if (doctrineSelect) {
    doctrineSelect.value = currentDoctrine;
  }
  if (statusSelect) {
    statusSelect.value = currentStatus;
  }
}

// ===== Event Listeners =====

function setupEventListeners() {
  // Flip card
  const flashcardEl = document.getElementById('flashcard-main');
  if (flashcardEl) {
    flashcardEl.addEventListener('click', flipCard);
  }

  const flipBtn = document.getElementById('flash-flip');
  if (flipBtn) {
    flipBtn.addEventListener('click', flipCard);
  }

  // Navigation
  const prevBtn = document.getElementById('flash-prev');
  if (prevBtn) {
    prevBtn.addEventListener('click', prevCard);
  }

  const nextBtn = document.getElementById('flash-next');
  if (nextBtn) {
    nextBtn.addEventListener('click', nextCard);
  }

  // Grade buttons
  document.querySelectorAll('.flash-grade-btn').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      const quality = parseInt(e.target.dataset.quality, 10);
      gradeCard(quality);
    });
  });

  // Filters
  const doctrineSelect = document.getElementById('flash-doctrine-filter');
  if (doctrineSelect) {
    doctrineSelect.addEventListener('change', (e) => {
      currentDoctrine = e.target.value;
      applyFilters();
      renderCard();
    });
  }

  const statusSelect = document.getElementById('flash-status-filter');
  if (statusSelect) {
    statusSelect.addEventListener('change', (e) => {
      currentStatus = e.target.value;
      applyFilters();
      renderCard();
    });
  }

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    if (!document.getElementById('flashcard-screen')?.classList.contains('active')) {
      return;
    }

    if (e.key === ' ') {
      e.preventDefault();
      flipCard();
    } else if (e.key === 'ArrowLeft') {
      prevCard();
    } else if (e.key === 'ArrowRight') {
      nextCard();
    }
  });
}

// ===== Public API =====

export async function initFlashcards() {
  await loadCaseData();
  allCases = getAllCases();

  // Generate cards
  cards = generateCards(allCases);

  // Build doctrine filter options
  const doctrineSet = new Set();
  cards.forEach((card) => {
    card.doctrineAreas.forEach((area) => {
      doctrineSet.add(area);
    });
  });
  const uniqueDoctrines = Array.from(doctrineSet).sort();

  // Update doctrine select
  const doctrineSelect = document.getElementById('flash-doctrine-filter');
  if (doctrineSelect) {
    doctrineSelect.innerHTML = '<option value="all">All Doctrines</option>';
    uniqueDoctrines.forEach((doctrine) => {
      const option = document.createElement('option');
      option.value = doctrine;
      option.textContent = doctrine;
      doctrineSelect.appendChild(option);
    });
  }

  // Reset state
  currentIndex = 0;
  isFlipped = false;
  sessionReviews = [];
  currentDoctrine = 'all';
  currentStatus = 'all';

  // Set up event listeners
  setupEventListeners();

  // Apply filters and render first card
  applyFilters();
  renderCard();
}
