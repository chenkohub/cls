// spaced-repetition.js — SM-2 based spaced repetition scheduler
// Works entirely with localStorage, no backend needed.

const SR_VERSION = 1;

/**
 * Map a scenario percentage score (0-100) to SM-2 quality (0-5)
 */
export function scoreToQuality(percentScore) {
  if (percentScore >= 90) return 5;
  if (percentScore >= 80) return 4;
  if (percentScore >= 70) return 3;
  if (percentScore >= 60) return 2;
  if (percentScore >= 50) return 1;
  return 0;
}

/**
 * SM-2 algorithm: calculate next review parameters
 * @param {number} quality - 0-5 quality rating
 * @param {number} repetition - current repetition count
 * @param {number} previousInterval - previous interval in days
 * @param {number} easeFactor - current ease factor (minimum 1.3)
 * @returns {{ repetition: number, interval: number, easeFactor: number }}
 */
export function calculateNextReview(quality, repetition, previousInterval, easeFactor) {
  if (quality < 3) {
    // Failed — reset to beginning
    return { repetition: 0, interval: 1, easeFactor };
  }

  let interval;
  if (repetition === 0) interval = 1;
  else if (repetition === 1) interval = 3;
  else interval = Math.round(previousInterval * easeFactor);

  const newEF = Math.max(1.3,
    easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))
  );

  return { repetition: repetition + 1, interval, easeFactor: newEF };
}

/**
 * Get the SR data store from localStorage
 */
export function getSRStore() {
  try {
    const raw = localStorage.getItem('cb-sim-sr-v1');
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch { return {}; }
}

/**
 * Save the SR data store to localStorage
 */
export function saveSRStore(store) {
  localStorage.setItem('cb-sim-sr-v1', JSON.stringify(store));
}

/**
 * Get SR data for a specific item (scenario or flashcard)
 * @param {string} itemId - e.g., "scenario-001" or "flash-marbury-holding"
 * @returns {{ repetition: number, interval: number, easeFactor: number, nextReview: string, lastQuality: number, reviewCount: number } | null}
 */
export function getItemSRData(itemId) {
  const store = getSRStore();
  return store[itemId] || null;
}

/**
 * Record a review for an item, updating its SR schedule
 * @param {string} itemId
 * @param {number} quality - 0-5
 */
export function recordReview(itemId, quality) {
  const store = getSRStore();
  const existing = store[itemId] || {
    repetition: 0,
    interval: 0,
    easeFactor: 2.5,
    nextReview: null,
    lastQuality: 0,
    reviewCount: 0
  };

  const result = calculateNextReview(
    quality,
    existing.repetition,
    existing.interval,
    existing.easeFactor
  );

  const nextDate = new Date();
  nextDate.setDate(nextDate.getDate() + result.interval);

  store[itemId] = {
    repetition: result.repetition,
    interval: result.interval,
    easeFactor: result.easeFactor,
    nextReview: nextDate.toISOString().split('T')[0],
    lastQuality: quality,
    reviewCount: existing.reviewCount + 1
  };

  saveSRStore(store);
  return store[itemId];
}

/**
 * Record a scenario review using its percentage score
 * @param {string} scenarioId
 * @param {number} percentScore - 0-100
 */
export function recordScenarioReview(scenarioId, percentScore) {
  const quality = scoreToQuality(percentScore);
  return recordReview(`scenario-${scenarioId}`, quality);
}

/**
 * Get all items due for review (nextReview <= today)
 * @param {string} [prefix] - optional prefix filter, e.g. "scenario-" or "flash-"
 * @returns {Array<{ itemId: string, data: object, daysOverdue: number }>}
 */
export function getReviewQueue(prefix) {
  const store = getSRStore();
  const today = new Date().toISOString().split('T')[0];
  const queue = [];

  for (const [itemId, data] of Object.entries(store)) {
    if (prefix && !itemId.startsWith(prefix)) continue;
    if (!data.nextReview) continue;
    if (data.nextReview <= today) {
      const overdueDays = Math.floor(
        (new Date(today) - new Date(data.nextReview)) / (1000 * 60 * 60 * 24)
      );
      queue.push({ itemId, data, daysOverdue: overdueDays });
    }
  }

  // Sort: most overdue first, then lowest ease factor
  queue.sort((a, b) => {
    if (b.daysOverdue !== a.daysOverdue) return b.daysOverdue - a.daysOverdue;
    return a.data.easeFactor - b.data.easeFactor;
  });

  return queue;
}

/**
 * Get count of items due for review today
 * @param {string} [prefix]
 * @returns {number}
 */
export function getReviewCount(prefix) {
  return getReviewQueue(prefix).length;
}

/**
 * Get overall SR statistics
 * @returns {{ totalTracked: number, dueToday: number, avgEaseFactor: number, totalReviews: number }}
 */
export function getSRStats() {
  const store = getSRStore();
  const entries = Object.values(store);
  const today = new Date().toISOString().split('T')[0];

  let dueToday = 0;
  let totalEF = 0;
  let totalReviews = 0;

  for (const data of entries) {
    if (data.nextReview && data.nextReview <= today) dueToday++;
    totalEF += data.easeFactor;
    totalReviews += data.reviewCount;
  }

  return {
    totalTracked: entries.length,
    dueToday,
    avgEaseFactor: entries.length ? +(totalEF / entries.length).toFixed(2) : 2.5,
    totalReviews
  };
}

/**
 * Get upcoming reviews for the next N days
 * @param {number} days
 * @returns {Array<{ date: string, count: number }>}
 */
export function getUpcomingReviews(days = 7) {
  const store = getSRStore();
  const counts = {};

  const today = new Date();
  for (let i = 0; i <= days; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() + i);
    counts[d.toISOString().split('T')[0]] = 0;
  }

  for (const data of Object.values(store)) {
    if (data.nextReview && counts[data.nextReview] !== undefined) {
      counts[data.nextReview]++;
    }
  }

  return Object.entries(counts).map(([date, count]) => ({ date, count }));
}
