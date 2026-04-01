/**
 * dashboard.js
 * Expanded dashboard rendering using profile + analytics history.
 * Phase 6: Spaced repetition and adaptive analytics integration.
 */

import { loadAnalyticsHistory, getDoctrineBreakdown, getWeakestDoctrines } from './analytics.js';
import { computeCompletionSummary } from './progress.js';
import { loadAchievementDefinitions } from './achievements.js';
import { getDashboardMentorContent } from './character.js';
import { renderMentorPanel } from './ui.js';
import { getSRStats, getReviewCount, getUpcomingReviews } from './spaced-repetition.js';
import { getDoctrineStats } from './adaptive.js';

function escapeHtml(value = '') {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDate(value) {
  if (!value) {
    return '—';
  }
  try {
    return new Date(value).toLocaleString();
  } catch (_error) {
    return value;
  }
}

function formatDuration(ms) {
  const totalSeconds = Math.max(0, Math.round(Number(ms || 0) / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}m ${String(seconds).padStart(2, '0')}s`;
}

function buildDoctrineLabelMap(scenarioCatalog = []) {
  const labelMap = new Map();
  scenarioCatalog.forEach((scenario) => {
    const key = String(scenario.doctrineArea || '').trim().toLowerCase();
    if (key && !labelMap.has(key)) {
      labelMap.set(key, scenario.doctrineArea);
    }
  });
  return labelMap;
}

function scenarioTitleById(scenarioCatalog, scenarioId) {
  return scenarioCatalog.find((scenario) => scenario.id === scenarioId)?.title || scenarioId;
}

function buildRecommendations(profile, analyticsHistory, scenarioCatalog) {
  const recommendations = [];
  const weakest = getWeakestDoctrines(analyticsHistory, 3);
  weakest.forEach((entry) => {
    const matchingScenario = scenarioCatalog.find((scenario) => scenario.doctrineArea === entry.doctrineArea);
    recommendations.push({
      title: matchingScenario?.title || entry.doctrineArea,
      description: `Replay a ${entry.doctrineArea} scenario. Your current average is ${entry.accuracy}%.`,
      scenarioId: matchingScenario?.id || null,
      tag: 'Weak doctrine'
    });
  });

  scenarioCatalog.forEach((scenario) => {
    if (recommendations.length >= 3) {
      return;
    }
    const progress = profile?.scenarioProgress?.[scenario.id];
    if (progress?.unlocked && !progress?.completed) {
      recommendations.push({
        title: scenario.title,
        description: 'Unlocked and ready to clear for the first time.',
        scenarioId: scenario.id,
        tag: 'Unlocked'
      });
    }
  });

  while (recommendations.length < 3 && scenarioCatalog[recommendations.length]) {
    const scenario = scenarioCatalog[recommendations.length];
    recommendations.push({
      title: scenario.title,
      description: scenario.doctrineArea,
      scenarioId: scenario.id,
      tag: 'Suggested'
    });
  }

  return recommendations.slice(0, 3);
}

function calculateStreak(analyticsHistory) {
  if (!Array.isArray(analyticsHistory) || analyticsHistory.length === 0) {
    return 0;
  }

  const dates = new Set();
  analyticsHistory.forEach((session) => {
    if (session.playedAt) {
      const dateKey = session.playedAt.split('T')[0];
      dates.add(dateKey);
    }
  });

  if (dates.size === 0) {
    return 0;
  }

  const sortedDates = Array.from(dates).sort().reverse();
  const today = new Date().toISOString().split('T')[0];
  let streak = 0;
  let checkDate = new Date(today);

  for (let i = 0; i < 365; i++) {
    const dateKey = checkDate.toISOString().split('T')[0];
    if (sortedDates.includes(dateKey)) {
      streak++;
    } else if (streak > 0) {
      break;
    }
    checkDate.setDate(checkDate.getDate() - 1);
  }

  return streak;
}

function renderReviewSummary() {
  const stats = getSRStats();
  const scenarioDue = getReviewCount('scenario-');
  const flashDue = getReviewCount('flash-');
  const totalDue = scenarioDue + flashDue;
  const upcoming = getUpcomingReviews(7);

  const hasReviews = totalDue > 0;

  const forecastHtml = upcoming
    .map((day, idx) => {
      const date = new Date(day.date);
      const dayName = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][date.getDay()];
      const height = Math.max(4, Math.min(60, day.count * 8));
      return `
        <div class="forecast-bar-day">
          <div class="forecast-bar" style="height: ${height}px;" aria-label="${day.count} items on ${day.date}"></div>
          <span class="forecast-bar-label">${dayName}</span>
          ${day.count > 0 ? `<span class="forecast-bar-count">${day.count}</span>` : ''}
        </div>
      `;
    })
    .join('');

  return `
    <div class="dashboard-review-summary surface-card">
      <h3>Today's Review</h3>
      <div class="review-due-count">${totalDue} item${totalDue === 1 ? '' : 's'} due</div>
      <div class="review-due-breakdown">
        <span>${scenarioDue} scenario${scenarioDue === 1 ? '' : 's'}</span> · <span>${flashDue} flashcard${flashDue === 1 ? '' : 's'}</span>
      </div>
      ${hasReviews ? `
        <div class="review-actions">
          <button class="btn btn-primary" onclick="window.location.hash = '#game'">Start Review</button>
          <button class="btn btn-secondary" onclick="window.location.hash = '#flashcards'">Flashcards</button>
        </div>
      ` : ''}
      <div class="review-forecast">
        <h4>Next 7 Days</h4>
        <div class="forecast-bars">
          ${forecastHtml}
        </div>
      </div>
    </div>
  `;
}

function renderDoctrineMastery(profile, scenarios) {
  if (!profile || !scenarios || scenarios.length === 0) {
    return '';
  }

  const stats = getDoctrineStats(profile, scenarios);
  if (stats.size === 0) {
    return '';
  }

  const items = Array.from(stats.entries())
    .map(([area, stat]) => {
      const accuracy = Math.round(stat.recentAccuracy * 100);
      let colorClass = 'mastery-low';
      if (accuracy >= 75) {
        colorClass = 'mastery-high';
      } else if (accuracy >= 50) {
        colorClass = 'mastery-mid';
      }
      return `
        <div class="doctrine-mastery-item">
          <div class="doctrine-mastery-label">
            <strong>${escapeHtml(area)}</strong>
            <span class="doctrine-mastery-attempts">${stat.attempts} attempt${stat.attempts === 1 ? '' : 's'}</span>
          </div>
          <div class="doctrine-mastery-bar">
            <div class="doctrine-mastery-fill ${colorClass}" style="width: ${accuracy}%;" aria-label="${area}: ${accuracy}% mastery"></div>
          </div>
          <span class="doctrine-mastery-score">${accuracy}%</span>
        </div>
      `;
    })
    .join('');

  return `
    <section class="dashboard-panel doctrine-mastery-section" aria-labelledby="doctrine-mastery-heading">
      <h3 id="doctrine-mastery-heading">Doctrine Mastery by Performance</h3>
      <div class="doctrine-mastery-list">
        ${items}
      </div>
    </section>
  `;
}

export async function renderDashboard(profile, scenarioCatalog = []) {
  const analyticsHistory = loadAnalyticsHistory();
  const achievements = await loadAchievementDefinitions();
  const mentor = await getDashboardMentorContent(profile);
  const emptyState = document.getElementById('dashboard-empty-state');
  const content = document.getElementById('dashboard-content');

  const completion = computeCompletionSummary(profile, scenarioCatalog);
  const hasAnyProgress = completion.completed > 0 || analyticsHistory.length > 0;

  if (!hasAnyProgress) {
    if (emptyState) {
      emptyState.classList.remove('hidden');
      emptyState.innerHTML = `
        <div class="dashboard-empty-card">
          <h3>No saved progress yet</h3>
          <p>Complete a scenario to start building XP, unlocks, doctrine mastery, and session history.</p>
        </div>
      `;
    }
    if (content) {
      content.classList.add('hidden');
    }
    renderMentorPanel('dashboard-mentor-panel', mentor);
    return;
  }

  if (emptyState) {
    emptyState.classList.add('hidden');
  }
  if (content) {
    content.classList.remove('hidden');
  }

  const currentXp = Number(profile?.xp || 0);
  const level = Number(profile?.level || 1);
  const xpIntoLevel = currentXp % 250;
  const xpBar = document.getElementById('dashboard-xp-bar');
  if (xpBar) {
    xpBar.style.width = `${Math.min(100, Math.max(0, Math.round((xpIntoLevel / 250) * 100)))}%`;
  }

  const setText = (id, text) => {
    const element = document.getElementById(id);
    if (element) {
      element.textContent = text;
    }
  };

  setText('dashboard-level', `Level ${level}`);
  setText('dashboard-xp', `${currentXp} XP`);
  setText('dashboard-current-streak', `${profile?.streak?.currentDays || 0}-day streak`);
  setText('dashboard-completion-percent', `${completion.completed}/${completion.total} scenarios complete (${completion.percent}%)`);

  // Render "Today's Review" section at the top (before summary grid)
  const reviewSummaryContainer = document.getElementById('dashboard-review-summary-container');
  if (reviewSummaryContainer) {
    reviewSummaryContainer.innerHTML = renderReviewSummary();
  }

  const doctrineRows = getDoctrineBreakdown(analyticsHistory);
  const doctrineContainer = document.getElementById('dashboard-doctrine-breakdown');
  if (doctrineContainer) {
    doctrineContainer.innerHTML = doctrineRows.map((entry) => `
      <div class="doctrine-row">
        <div class="doctrine-row-main">
          <strong>${escapeHtml(entry.doctrineArea)}</strong>
          <span>${entry.attempts} attempt${entry.attempts === 1 ? '' : 's'}</span>
        </div>
        <div class="doctrine-meter" aria-label="${escapeHtml(entry.doctrineArea)} average accuracy ${entry.accuracy}%">
          <span class="doctrine-meter-fill" style="width:${entry.accuracy}%;"></span>
        </div>
        <div class="doctrine-score">${entry.accuracy}%</div>
      </div>
    `).join('');
  }

  // Render Doctrine Mastery by Performance section
  const doctrinePerformanceHtml = renderDoctrineMastery(profile, scenarioCatalog);
  const doctrinePerformanceContainer = document.getElementById('dashboard-doctrine-mastery-container');
  if (doctrinePerformanceContainer && doctrinePerformanceHtml) {
    doctrinePerformanceContainer.innerHTML = doctrinePerformanceHtml;
  }

  const earnedIds = profile?.achievements?.earnedIds || [];
  const achievementGrid = document.getElementById('dashboard-achievements-grid');
  if (achievementGrid) {
    const earnedAchievements = achievements.filter((entry) => earnedIds.includes(entry.id));
    achievementGrid.innerHTML = earnedAchievements.length > 0
      ? earnedAchievements.slice(-8).reverse().map((entry) => `
          <article class="achievement-badge ${profile?.achievements?.seenIds?.includes(entry.id) ? '' : 'is-new'}">
            <div class="achievement-icon">${entry.icon || '🏅'}</div>
            <div>
              <strong>${escapeHtml(entry.title)}</strong>
              <p>${escapeHtml(entry.description)}</p>
            </div>
          </article>
        `).join('')
      : '<p class="muted-copy">No achievements earned yet. Your first clear will show up here.</p>';
  }

  const recommendationsEl = document.getElementById('dashboard-recommendations');
  if (recommendationsEl) {
    const recommendations = buildRecommendations(profile, analyticsHistory, scenarioCatalog);
    recommendationsEl.innerHTML = recommendations.map((entry) => `
      <article class="recommendation-card" data-scenario-id="${escapeHtml(entry.scenarioId || '')}">
        <span class="recommendation-tag">${escapeHtml(entry.tag)}</span>
        <h4>${escapeHtml(entry.title)}</h4>
        <p>${escapeHtml(entry.description)}</p>
      </article>
    `).join('');
  }

  const recentActivityEl = document.getElementById('dashboard-recent-activity');
  if (recentActivityEl) {
    recentActivityEl.innerHTML = analyticsHistory.slice(0, 5).map((session) => `
      <article class="activity-row">
        <div>
          <strong>${escapeHtml(session.mode || 'standard')}</strong>
          <p>${escapeHtml((session.scenarios || []).slice(0, 2).map((scenario) => scenario.title).join(' · ') || 'Completed session')}</p>
        </div>
        <div class="activity-meta">
          <span>${Number(session.percentage || 0)}%</span>
          <span>${escapeHtml(formatDate(session.playedAt))}</span>
        </div>
      </article>
    `).join('');
  }

  const tableBody = document.getElementById('dashboard-session-history-body');
  if (tableBody) {
    tableBody.innerHTML = analyticsHistory.map((session) => `
      <tr>
        <td>${escapeHtml(formatDate(session.playedAt))}</td>
        <td>${escapeHtml(session.mode || 'standard')}</td>
        <td>${Number(session.finalScore || 0)}/${Number(session.maxScore || 0)}</td>
        <td>${Number(session.percentage || 0)}%</td>
        <td>${escapeHtml(session.grade?.letter || '')}</td>
        <td>${escapeHtml(formatDuration(session.totalTimeMs))}</td>
      </tr>
    `).join('');
  }

  renderMentorPanel('dashboard-mentor-panel', mentor);
}
