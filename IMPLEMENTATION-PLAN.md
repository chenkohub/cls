# Implementation Plan: Convert to Interactive Study Tool

**Project:** Checks & Balances — Constitutional Law Study Tool
**Audience:** Law students (1L constitutional law)
**Scope:** Full replacement — rebrand from game to study tool
**Theme:** Parchment / classic (aged paper, serif fonts, constitutional document aesthetic)

---

## Phase 1: CSS Theme Overhaul — "Parchment / Classic"

**Goal:** Replace the current modern blue/red/green UI with a warm, authoritative, constitutional-document aesthetic. Serif typography, aged paper tones, subtle texture.

### 1.1 Typography

Replace the system sans-serif stack with a serif-first stack that evokes legal documents and scholarly texts.

```
--font-family: "Libre Baskerville", "Georgia", "Times New Roman", serif;
--font-display: "Playfair Display", "Georgia", serif;   /* headings, titles */
--font-mono: "IBM Plex Mono", "Courier New", monospace;  /* case citations */
```

Load via Google Fonts in `index.html`:
```html
<link href="https://fonts.googleapis.com/css2?family=Libre+Baskerville:ital,wght@0,400;0,700;1,400&family=Playfair+Display:wght@600;700;800&family=IBM+Plex+Mono:wght@400;500&display=swap" rel="stylesheet">
```

**Why these fonts:**
- **Libre Baskerville** — a web-optimized Baskerville with excellent readability at body sizes. Baskerville is the typeface most associated with legal publishing and the Constitution itself.
- **Playfair Display** — high-contrast display serif for headings. Evokes engraved letterforms found on government buildings and historical documents.
- **IBM Plex Mono** — clean monospace for case citations and legal references. More readable than Courier.

### 1.2 Color Palette

Replace the current palette with warm, paper-inspired tones:

```css
:root {
  /* --- Parchment base --- */
  --color-bg:             #f5f0e8;    /* warm off-white, aged paper */
  --color-surface:        #faf7f2;    /* card/panel backgrounds, lighter parchment */
  --color-surface-alt:    #efe9dd;    /* alternate surface, slightly darker */

  /* --- Ink & text --- */
  --color-text:           #2c2416;    /* dark sepia/brown-black, like old ink */
  --color-text-muted:     #6b5d4f;    /* muted brown for secondary text */
  --color-text-light:     #9c8e7e;    /* light brown for captions, timestamps */

  /* --- Borders & dividers --- */
  --color-border:         #c8bda8;    /* warm tan border */
  --color-border-light:   #ddd4c4;    /* lighter dividers */

  /* --- Branch accents (desaturated, archival tones) --- */
  --color-judiciary:      #4a3c6e;    /* muted plum/purple — judicial robes */
  --color-judiciary-light:#6b5b95;
  --color-judiciary-bg:   #eee8f4;

  --color-executive:      #7c3a2e;    /* muted brick red — presidential seal */
  --color-executive-light:#a0503f;
  --color-executive-bg:   #f4e8e5;

  --color-legislature:    #3d5a3a;    /* muted forest green — Senate chamber */
  --color-legislature-light:#5a7d56;
  --color-legislature-bg: #e8f0e7;

  /* --- Feedback (warm-shifted) --- */
  --color-correct:        #4a7c59;    /* sage green */
  --color-correct-bg:     #e8f0e7;
  --color-partial:        #b8860b;    /* dark goldenrod */
  --color-partial-bg:     #f5f0db;
  --color-incorrect:      #a63d2f;    /* brick red */
  --color-incorrect-bg:   #f4e8e5;

  /* --- Accent --- */
  --color-accent:         #8b6914;    /* antique gold — like gilt lettering */
  --color-accent-hover:   #6d520f;
}
```

### 1.3 Dark Mode (Scholar's Lamp)

Dark mode should feel like a law library at night — dark wood tones, warm amber accents, not cold blue-black.

```css
body.dark-mode {
  --color-bg:             #1c1914;    /* dark walnut */
  --color-surface:        #262119;    /* slightly lighter wood */
  --color-surface-alt:    #302a20;
  --color-text:           #e8e0d4;    /* warm cream text */
  --color-text-muted:     #a89a88;
  --color-text-light:     #7d7166;
  --color-border:         #3d352a;
  --color-border-light:   #4a4035;
  --color-accent:         #c9a84c;    /* brighter gold for dark backgrounds */
}
```

### 1.4 Background Texture

Replace the current radial gradient blobs with a subtle paper texture effect:

```css
body::before {
  content: '';
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: -1;
  background:
    /* Subtle fiber/noise effect via layered gradients */
    repeating-linear-gradient(
      0deg,
      transparent,
      transparent 2px,
      rgba(139, 119, 90, 0.015) 2px,
      rgba(139, 119, 90, 0.015) 4px
    ),
    repeating-linear-gradient(
      90deg,
      transparent,
      transparent 3px,
      rgba(139, 119, 90, 0.01) 3px,
      rgba(139, 119, 90, 0.01) 6px
    ),
    /* Warm vignette */
    radial-gradient(ellipse at center, transparent 50%, rgba(44, 36, 22, 0.06) 100%);
}
```

### 1.5 Component Styling Updates

**Cards/surfaces:** Add subtle inner shadow and slightly rough border to suggest paper edges:
```css
.surface-card {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: 4px;               /* sharper corners — less modern, more print */
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.5), 0 2px 8px rgba(44,36,22,0.08);
}
```

**Buttons:** Warm, understated — more like embossed leather than flat material design:
```css
.choice-btn {
  font-family: var(--font-family);
  border: 1px solid var(--color-border);
  background: var(--color-surface);
  border-radius: 4px;
  transition: var(--transition-base);
}
.choice-btn:hover {
  background: var(--color-surface-alt);
  border-color: var(--color-accent);
  box-shadow: 0 2px 8px rgba(139, 105, 20, 0.12);
}
```

**Reduce border-radius globally** from 8px/12px to 2px–4px. The rounded-modern look conflicts with a classical aesthetic.

### 1.6 Landing Page

Replace the current dark gradient hero with a parchment-toned design:
- Top section: constitutional text watermark in very faint opacity behind the title
- Title in Playfair Display, large, with subtle text-shadow
- Gold accent underline beneath the subtitle
- "We the People..." fragment in italic Baskerville as a decorative element

### 1.7 Files to Modify

| File | Changes |
|------|---------|
| `index.html` | Add Google Fonts link, update meta theme-color to `#f5f0e8`, update title/description |
| `styles.css` | Replace all `:root` CSS variables |
| `css/variables.css` | (If present — may be empty since vars are in styles.css) |
| `css/dark-mode.css` | Replace dark mode variable overrides |
| `css/landing.css` | Redesign hero gradient, typography |
| `css/app-shell.css` | Update header, nav, surface cards |
| `css/game.css` | Update branch badges, choice buttons, scenario area |
| `css/feedback.css` | Update feedback panel colors, textures |
| `css/results.css` | Update grade ring colors, result cards |
| `css/map.css` | Update map canvas colors, region styling |
| `css/components.css` | Update case popups, tooltips |
| `css/surfaces.css` | Update card variants, text colors |
| `css/codex.css` | Update codex/reference page styling |
| `css/extras.css` | Update any additional component styles |
| `css/layout.css` | Update animation colors if branch-specific |
| `css/responsive.css` | Verify new fonts/sizes work at mobile breakpoints |
| `manifest.webmanifest` | Update theme_color, background_color |
| `sw.js` | Bump cache version to force refresh |

---

## Phase 2: Rebrand — Game → Study Tool

**Goal:** Rename, retitle, and reframe everything from "simulation game" to "study tool." No new features — just language and framing.

### 2.1 Title & Branding

**Current:** "Checks & Balances: The Simulation"
**New:** "Checks & Balances: Constitutional Law Study Tool"
(Or shorter: "Checks & Balances" with tagline "Master Constitutional Law")

Update in:
- `index.html` `<title>` and `<meta description>`
- `manifest.webmanifest` (name, short_name, description)
- Header branding text (currently "Checks & Balances / Career Mode")
- Landing page hero text

### 2.2 Navigation Rename

| Current | New | Rationale |
|---------|-----|-----------|
| Home | Home | Keep |
| Campaign | Curriculum | Reframes fixed-sequence play as structured study |
| Library | Scenarios | Clearer for study context |
| My Progress | Progress | Slightly shorter |
| Codex | Case Law | More direct for law students |

### 2.3 Mode Rename

| Current Game Mode | New Study Mode | Purpose |
|-------------------|----------------|---------|
| Standard Mode | Practice | Core study mode — shuffled scenarios with immediate feedback |
| Exam Prep Mode | Exam Simulation | Keep — this directly maps to law student needs |
| Campaign Mode | Guided Study | Fixed doctrinal sequence with precedent threading |
| Free Play | Quick Review | Launch a single scenario |
| Weak Spots Mode | Review Queue | Resurface weak areas (will later gain spaced repetition) |

### 2.4 Scoring Language

| Current | New |
|---------|-----|
| Score: 85/100 | Mastery: 85% |
| Grade: A | Proficiency: Expert |
| Chief Justice / Associate Justice / etc. | Keep as fun titles OR replace with: Distinguished / Proficient / Developing / Beginning |
| "Career Mode" | Remove |
| Achievements | Milestones |

### 2.5 Files to Modify

| File | Changes |
|------|---------|
| `index.html` | Title, meta, header text, nav button labels |
| `game.js` | Mode names, scoring display text, session labels |
| `ui.js` | Screen titles, button labels, live announcements |
| `scenarios.js` | Feedback labels (if any game-specific language) |
| `progress.js` | Profile display labels, grade title mappings |
| `dashboard.js` | Dashboard section headers |
| `map.js` | Campaign → Curriculum labels |
| `library.js` | Library → Scenarios labels, filter names |
| `achievements.js` | Achievement → Milestone language |
| `analytics.js` | Session labels, CSV export headers |
| `router.js` | Route names if changing hash paths (e.g. `#/campaign` → `#/curriculum`) |
| `manifest.webmanifest` | App name, description |

---

## Phase 3: Spaced Repetition System

**Goal:** Add an SM-2-based scheduler so the tool automatically surfaces scenarios for review at optimal intervals. This is the single highest-impact feature for learning outcomes.

### 3.1 Architecture: New Module `spaced-repetition.js`

```
spaced-repetition.js
├── calculateNextReview(quality, previousInterval, easeFactor)
│   └── SM-2 algorithm implementation
├── getReviewQueue(profile)
│   └── Returns scenarios due for review, sorted by urgency
├── recordReview(scenarioId, quality)
│   └── Updates scenario's SR data in profile
└── getScenarioSRData(scenarioId)
    └── Returns { interval, easeFactor, nextReview, reviewCount }
```

### 3.2 SM-2 Algorithm (Simplified)

The SuperMemo SM-2 algorithm is well-established, simple to implement, and doesn't require a server:

```javascript
function calculateNextReview(quality, repetition, previousInterval, easeFactor) {
  // quality: 0-5 (map from scenario score: 0-49%=0, 50-59%=1, 60-69%=2, 70-79%=3, 80-89%=4, 90-100%=5)

  if (quality < 3) {
    // Failed — reset to beginning
    return { repetition: 0, interval: 1, easeFactor };
  }

  // Passed — calculate next interval
  let interval;
  if (repetition === 0) interval = 1;          // 1 day
  else if (repetition === 1) interval = 3;     // 3 days
  else interval = Math.round(previousInterval * easeFactor);

  // Update ease factor (minimum 1.3)
  const newEF = Math.max(1.3, easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)));

  return { repetition: repetition + 1, interval, easeFactor: newEF };
}
```

### 3.3 Data Storage

Add per-scenario SR data to the existing player profile (`cb-sim-profile-v1`):

```javascript
// New field in profile
profile.spacedRepetition = {
  "scenario-001": {
    repetition: 2,
    interval: 6,         // days until next review
    easeFactor: 2.5,
    nextReview: "2026-04-07",  // ISO date
    lastQuality: 4,
    reviewCount: 3
  },
  // ...
}
```

This integrates with the existing localStorage-based profile system — no backend needed.

### 3.4 Review Queue Mode

Transform the current "Weak Spots" mode into a full review queue:

1. On launch, `getReviewQueue()` scans all scenarios in profile
2. Returns scenarios where `nextReview <= today`, sorted by:
   - Overdue items first (most overdue = highest priority)
   - Within same day: lowest ease factor first (hardest material)
3. Session ends when queue is empty or user stops
4. After each scenario, `recordReview()` updates SR data
5. Dashboard shows: "X scenarios due for review today"

### 3.5 Quality Mapping

Map the existing scoring system to SM-2's 0-5 quality scale:

| Scenario Score | SM-2 Quality | Meaning |
|---------------|-------------|---------|
| 90-100% | 5 | Perfect recall |
| 80-89% | 4 | Correct with hesitation |
| 70-79% | 3 | Correct with difficulty |
| 60-69% | 2 | Incorrect but close — treated as fail, reset interval |
| 50-59% | 1 | Incorrect |
| 0-49% | 0 | Complete blank |

### 3.6 Files to Create/Modify

| File | Action |
|------|--------|
| `spaced-repetition.js` | **CREATE** — New module with SM-2 algorithm |
| `progress.js` | Add SR data to profile, add getters/setters |
| `game.js` | Add "Review Queue" as mode, integrate SR recording |
| `ui.js` | Add review count badge to nav, "due today" indicator |
| `dashboard.js` | Add SR statistics panel (retention rate, upcoming reviews) |
| `index.html` | Import new module |
| `sw.js` | Add new module to cache list |

---

## Phase 4: Flashcard Mode for Case Law

**Goal:** Add a flashcard study mode using the existing `cases.json` data. Integrates with the spaced repetition system.

### 4.1 Architecture: New Module `flashcards.js`

The existing `cases.json` already contains 83 entries with: name, year, citation, holding, significance, doctrineAreas, and keyQuote. This is flashcard-ready data.

### 4.2 Flashcard Types

Generate multiple card types per case for deeper learning:

| Card Type | Front | Back |
|-----------|-------|------|
| **Case → Holding** | "Marbury v. Madison (1803)" | Holding + significance |
| **Holding → Case** | "Established judicial review..." | Case name + citation |
| **Quote → Case** | "It is emphatically the province..." | Case name + context |
| **Doctrine → Cases** | "Commerce Clause" | List of key cases with one-line holdings |

### 4.3 UI Design

- Full-width card that flips on click/tap/spacebar
- Front: case name (or prompt) in Playfair Display, centered
- Back: holding text in Baskerville, with citation, significance, and related scenarios listed below
- Navigation: Previous / Flip / Next buttons + keyboard shortcuts (←, Space, →)
- Self-grading: "Again" / "Hard" / "Good" / "Easy" (maps to SM-2 quality 1/2/4/5)
- Filter by doctrine area, difficulty, or review status

### 4.4 Integration with Spaced Repetition

Flashcards use the same SM-2 system as scenarios but with a separate namespace:

```javascript
profile.spacedRepetition["flash-marbury-v-madison-holding"] = { ... }
```

### 4.5 New Route

Add `#/flashcards` route with navigation button labeled "Case Law Cards" (or add as a tab within the existing Codex/Case Law screen).

### 4.6 Files to Create/Modify

| File | Action |
|------|--------|
| `flashcards.js` | **CREATE** — Flashcard engine, card generation, UI rendering |
| `css/flashcards.css` | **CREATE** — Card flip animation, layout |
| `spaced-repetition.js` | Extend to handle flashcard items |
| `cases.js` | Add card-generation helpers |
| `router.js` | Add flashcard route |
| `index.html` | Import new module and CSS, add nav button |

---

## Phase 5: Adaptive Difficulty & Interleaving

**Goal:** Automatically adjust difficulty based on performance and intentionally mix doctrine areas within sessions for better long-term retention.

### 5.1 Adaptive Difficulty

Replace user-selected difficulty with automatic adjustment:

```javascript
function selectDifficulty(doctrineArea, profile) {
  const stats = profile.doctrineStats[doctrineArea];
  if (!stats || stats.attempts < 3) return 'easy';      // New area — start easy
  if (stats.recentAccuracy >= 0.85) return 'hard';       // Mastering — challenge them
  if (stats.recentAccuracy >= 0.65) return 'medium';     // Progressing
  return 'easy';                                          // Struggling — scaffold
}
```

**Track per-doctrine accuracy** using a rolling window of the last 5 attempts (not lifetime average, which is too slow to respond to improvement).

### 5.2 Intentional Interleaving

When building a practice session, interleave doctrine areas:

```javascript
function buildInterleavedSession(scenarios, profile, count = 10) {
  // 1. Group scenarios by doctrine area
  // 2. For each slot, pick from a DIFFERENT doctrine than the previous slot
  // 3. Weight selection toward areas with lower mastery
  // 4. Within each area, apply adaptive difficulty
  // 5. Include 20-30% review items (due in SR system)
}
```

This replaces the current random shuffle with an intentional learning-optimized sequence.

### 5.3 Elaborative Interrogation Prompts

After showing feedback for a scenario, occasionally add a "Explain It" prompt:

- "In your own words, why does the Youngstown framework apply here instead of the unitary executive theory?"
- Free-text input (not graded — the act of generating an explanation is the learning mechanism)
- Optional: show a model answer after the student submits their explanation
- Frequency: every 3rd-4th scenario (not every time — cognitive fatigue)

These could be pre-authored in `scenarios.json` as an optional `elaborationPrompt` field, or generated from existing `overallExplanation` + `otherSide` content.

### 5.4 Files to Create/Modify

| File | Action |
|------|--------|
| `adaptive.js` | **CREATE** — Difficulty selection, interleaving logic |
| `game.js` | Use adaptive module for session building |
| `progress.js` | Add per-doctrine rolling accuracy tracking |
| `scenarios.js` | Add elaboration prompt UI |
| `data/scenarios.json` | Add optional `elaborationPrompt` field to scenarios |

---

## Phase 6: Study Dashboard & Analytics

**Goal:** Transform the existing dashboard from a game stats panel into a study-focused analytics view.

### 6.1 Dashboard Sections

| Section | Content |
|---------|---------|
| **Today's Review** | Scenarios and flashcards due today, one-click launch |
| **Doctrine Mastery Map** | Heatmap of all 20+ doctrine areas. Color = mastery level (red → yellow → green). Click to drill into that area. |
| **Study Streak** | Days in a row studied (research shows streaks are effective for habit formation) |
| **Retention Forecast** | Estimated retention % based on SR data: "If you study today, you'll retain ~92% of material. If you skip 3 days, ~78%." |
| **Weak Areas** | Top 3 doctrine areas with lowest rolling accuracy, with direct links to practice those areas |
| **Session History** | Keep existing session log, relabel columns |

### 6.2 Study Recommendations

Add an intelligent recommendation engine:

```javascript
function getStudyRecommendation(profile) {
  // Priority 1: Overdue SR reviews
  // Priority 2: Doctrine areas below 65% mastery
  // Priority 3: Unseen scenarios in areas with partial coverage
  // Priority 4: Maintenance review of mastered areas (prevent decay)
}
```

Display as a prominent "Recommended Next" card on the home screen.

### 6.3 Files to Modify

| File | Action |
|------|--------|
| `dashboard.js` | Rewrite dashboard layout and sections |
| `css/dashboard.css` | New styles for mastery heatmap, streak, forecast |
| `ui.js` | Add "Recommended Next" to home screen |

---

## Phase 7: Polish & Testing

### 7.1 Accessibility Audit

The existing codebase has strong accessibility foundations (ARIA, skip links, focus management, reduced motion). Verify all new features maintain this:

- Flashcard flip: announce state change to screen readers
- Mastery heatmap: provide text alternative
- SR badges: use `aria-label` not just color

### 7.2 Offline / PWA Updates

- Update service worker cache list with all new modules
- Ensure SR scheduling works fully offline (it should — it's all localStorage + date math)
- Bump cache version constants

### 7.3 Test Coverage

Add tests for new modules:

| Test File | Coverage |
|-----------|----------|
| `tests/spaced-repetition.test.js` | SM-2 calculations, quality mapping, queue ordering |
| `tests/flashcards.test.js` | Card generation from cases.json, type coverage |
| `tests/adaptive.test.js` | Difficulty selection, interleaving distribution |

### 7.4 Data Validation

Extend `scripts/validate-schemas.js` to validate:
- New `elaborationPrompt` fields in scenarios.json
- SR data integrity in profile
- Flashcard coverage (all cases have sufficient data for card generation)

---

## Implementation Order & Dependencies

```
Phase 1: CSS Theme ──────────────────────► (no dependencies, can start immediately)
Phase 2: Rebrand ────────────────────────► (no dependencies, can parallelize with Phase 1)
Phase 3: Spaced Repetition ──────────────► (depends on Phase 2 for mode naming)
Phase 4: Flashcards ─────────────────────► (depends on Phase 3 for SR integration)
Phase 5: Adaptive Difficulty ────────────► (depends on Phase 3 for SR data)
Phase 6: Dashboard Redesign ─────────────► (depends on Phases 3-5 for data to display)
Phase 7: Polish & Testing ──────────────► (depends on all above)
```

**Phases 1 and 2 can be done in parallel** — they touch different concerns (CSS vs. JS/content).
**Phases 3, 4, and 5 are sequential** — each builds on the SR foundation.
**Phase 6 integrates everything** into the dashboard.

---

## Estimated Scope

| Phase | New Files | Modified Files | Rough Size |
|-------|-----------|----------------|------------|
| 1. CSS Theme | 0 | ~14 CSS files + index.html | Medium |
| 2. Rebrand | 0 | ~12 JS files + HTML + manifest | Small-Medium |
| 3. Spaced Repetition | 1 | ~6 files | Medium |
| 4. Flashcards | 2 | ~5 files | Medium |
| 5. Adaptive + Interleaving | 1 | ~4 files | Medium |
| 6. Dashboard | 0 | ~3 files | Medium |
| 7. Testing & Polish | ~3 test files | ~4 files | Small |

**Total new files:** ~7 (3 JS modules, 1 CSS module, 3 test files)
**Total modified files:** ~25 (many touched in multiple phases)

---

## What This Plan Preserves

The existing codebase has several strengths that should NOT be changed:

- **Scenario-based interaction** — the core learning mechanism. Research confirms this is highly effective for law.
- **Multi-step reasoning** (choice → argument builder → counter-argument) — forces deeper processing.
- **Detailed feedback** with case references, professor notes, and "other side" arguments — maps directly to elaborative interrogation.
- **Campaign precedent system** — novel and educationally valuable. Earlier choices affecting later scenarios simulates how legal precedent actually works.
- **Pure vanilla JS / no build step** — keeps the project simple and maintainable.
- **PWA / offline support** — critical for students studying on the go.
- **Accessibility foundations** — WCAG compliance is non-negotiable for educational tools.
- **Data-driven architecture** — all content in JSON means content can be expanded without code changes.
