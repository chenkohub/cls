// adaptive.js — Adaptive difficulty selection and intentional interleaving
// Adjusts scenario difficulty based on per-doctrine performance
// and builds sessions that mix doctrine areas for better retention.

/**
 * Get per-doctrine rolling accuracy from the player profile.
 * Uses the last 5 attempts per doctrine area for responsiveness.
 * @param {object} profile - player profile from progress.js
 * @param {Array} scenarios - all scenarios
 * @returns {Map<string, { attempts: number, recentAccuracy: number, totalAttempts: number }>}
 */
export function getDoctrineStats(profile, scenarios) {
  const stats = new Map();

  if (!profile || !profile.scenarioProgress) return stats;

  // Group scenarios by doctrine area
  const byDoctrine = new Map();
  for (const s of scenarios) {
    const area = s.doctrineArea;
    if (!byDoctrine.has(area)) byDoctrine.set(area, []);
    byDoctrine.get(area).push(s);
  }

  for (const [area, areaScenarios] of byDoctrine) {
    // Collect all attempts for this doctrine, sorted by most recent
    const attempts = [];
    for (const s of areaScenarios) {
      const progress = profile.scenarioProgress?.[s.id];
      if (progress && progress.bestScore !== undefined) {
        attempts.push({
          scenarioId: s.id,
          score: progress.bestScore,
          // If there's a timestamp, use it for sorting; otherwise use score as proxy
          timestamp: progress.lastPlayedAt ? new Date(progress.lastPlayedAt).getTime() : 0
        });
      }
    }

    // Sort by most recent first
    attempts.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));

    // Take last 5 for rolling accuracy
    const recent = attempts.slice(0, 5);
    const recentAccuracy = recent.length > 0
      ? recent.reduce((sum, a) => sum + a.score, 0) / recent.length / 100
      : 0;

    stats.set(area, {
      attempts: recent.length,
      recentAccuracy,
      totalAttempts: attempts.length
    });
  }

  return stats;
}

/**
 * Select appropriate difficulty for a doctrine area based on performance.
 * @param {string} doctrineArea
 * @param {Map} doctrineStats - from getDoctrineStats()
 * @returns {'easy' | 'medium' | 'hard'}
 */
export function selectDifficulty(doctrineArea, doctrineStats) {
  const stats = doctrineStats.get(doctrineArea);
  if (!stats || stats.attempts < 3) return 'easy';      // New area — start easy
  if (stats.recentAccuracy >= 0.85) return 'hard';       // Mastering — challenge
  if (stats.recentAccuracy >= 0.65) return 'medium';     // Progressing
  return 'easy';                                          // Struggling — scaffold
}

/**
 * Build an interleaved study session.
 * Mixes doctrine areas intentionally and weights toward weaker areas.
 * @param {Array} scenarios - all available scenarios
 * @param {object} profile - player profile
 * @param {object} options
 * @param {number} options.count - target session length (default 10)
 * @param {string} [options.branch] - optional branch filter
 * @param {string} [options.difficulty] - if 'adaptive', use adaptive; otherwise use fixed
 * @returns {Array} selected scenarios in interleaved order
 */
export function buildInterleavedSession(scenarios, profile, options = {}) {
  const count = options.count || 10;
  const branch = options.branch || 'all';
  const useAdaptive = options.difficulty === 'adaptive' || options.difficulty === 'all';

  // Filter by branch if specified
  let pool = branch === 'all'
    ? [...scenarios]
    : scenarios.filter(s => s.branch === branch);

  if (pool.length === 0) return [];

  const doctrineStats = getDoctrineStats(profile, scenarios);

  // Group available scenarios by doctrine area
  const byDoctrine = new Map();
  for (const s of pool) {
    const area = s.doctrineArea;
    if (!byDoctrine.has(area)) byDoctrine.set(area, []);
    byDoctrine.get(area).push(s);
  }

  // Calculate weights: lower accuracy = higher weight
  const areaWeights = new Map();
  let totalWeight = 0;
  for (const [area, areaScenarios] of byDoctrine) {
    const stats = doctrineStats.get(area);
    // Weight: inverse of accuracy (higher weight for weaker areas)
    // New areas get a moderate weight to ensure coverage
    let weight;
    if (!stats || stats.attempts === 0) {
      weight = 0.6; // Moderate weight for unseen areas
    } else {
      weight = 1 - stats.recentAccuracy + 0.1; // minimum 0.1 even for mastered areas
    }
    areaWeights.set(area, weight);
    totalWeight += weight;
  }

  // Build session with interleaving
  const selected = [];
  const usedIds = new Set();
  let lastArea = null;

  for (let i = 0; i < count && usedIds.size < pool.length; i++) {
    // Weighted random selection of doctrine area (excluding last area for interleaving)
    const area = weightedAreaSelect(areaWeights, totalWeight, lastArea, byDoctrine, usedIds);
    if (!area) break;

    // Select a scenario from this area
    const candidates = byDoctrine.get(area).filter(s => !usedIds.has(s.id));
    if (candidates.length === 0) continue;

    // If adaptive, filter by appropriate difficulty
    let scenario;
    if (useAdaptive) {
      const targetDiff = selectDifficulty(area, doctrineStats);
      const diffCandidates = candidates.filter(s => s.difficulty === targetDiff);
      scenario = diffCandidates.length > 0
        ? diffCandidates[Math.floor(Math.random() * diffCandidates.length)]
        : candidates[Math.floor(Math.random() * candidates.length)];
    } else {
      // If fixed difficulty, filter accordingly
      if (options.difficulty && options.difficulty !== 'all' && options.difficulty !== 'adaptive') {
        const diffCandidates = candidates.filter(s => s.difficulty === options.difficulty);
        scenario = diffCandidates.length > 0
          ? diffCandidates[Math.floor(Math.random() * diffCandidates.length)]
          : candidates[Math.floor(Math.random() * candidates.length)];
      } else {
        scenario = candidates[Math.floor(Math.random() * candidates.length)];
      }
    }

    selected.push(scenario);
    usedIds.add(scenario.id);
    lastArea = area;
  }

  return selected;
}

/**
 * Weighted random area selection that avoids repeating the last area
 */
function weightedAreaSelect(areaWeights, totalWeight, lastArea, byDoctrine, usedIds) {
  // Build eligible areas (have remaining scenarios)
  const eligible = [];
  let eligibleWeight = 0;

  for (const [area, weight] of areaWeights) {
    const remaining = byDoctrine.get(area)?.filter(s => !usedIds.has(s.id)) || [];
    if (remaining.length === 0) continue;
    if (area === lastArea && areaWeights.size > 1) continue; // Skip last area for interleaving
    eligible.push({ area, weight });
    eligibleWeight += weight;
  }

  if (eligible.length === 0) {
    // Fallback: allow last area if it's the only one with remaining scenarios
    for (const [area] of areaWeights) {
      const remaining = byDoctrine.get(area)?.filter(s => !usedIds.has(s.id)) || [];
      if (remaining.length > 0) return area;
    }
    return null;
  }

  // Weighted random pick
  let r = Math.random() * eligibleWeight;
  for (const { area, weight } of eligible) {
    r -= weight;
    if (r <= 0) return area;
  }

  return eligible[eligible.length - 1].area;
}
