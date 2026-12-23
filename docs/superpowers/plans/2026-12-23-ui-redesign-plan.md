# PontoWeb UI Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign and visually improve the PontoWeb login and time-tracking (main) screens into a professional, polished, mobile-first product while strictly preserving all existing business logic, Google Drive/Sheets integration, and session management.

**Architecture:** Enhancing `css/styles.css` with a complete design system (cards, typography, modern buttons, status indicators, timeline) and refactoring `js/ui.js` (and supporting HTML/JS) to render rich, structured, responsive UI views for login and time-tracking.

**Tech Stack:** HTML5, CSS3 (variables, grid/flexbox), Vanilla JavaScript (ES modules).

**Spec:** `docs/superpowers/specs/2026-12-23-ui-redesign-design.md`

## Global Constraints
- Fuso horário de exibição e calendário: `America/Sao_Paulo`.
- Static site compatible with GitHub Pages, zero backend servers, no stored tokens in localStorage/sessionStorage.
- Preserve all existing function signatures (`renderApp`, `login`, `logout`, `appendPoint`, `getOrCreateMonthlySheet`, `calculateDaily`, etc.).
- Never expose API tokens, client secrets, or raw error stack traces.

## Review Focus
1. **Network / API Failure & Retry:** When writing a punch fails, the original timestamp is preserved and the retry button correctly attempts re-submission.
2. **Responsive Mobile View:** Buttons, cards, and tables must adapt cleanly to small screens (<480px width) without horizontal overflow or hidden touch targets.
3. **Session Timeout & Logout:** 10-minute inactivity timer and logout correctly reset the UI back to the polished login screen.
4. **Data Integrity:** Calculations (worked hours, expected jornada, daily balance) continue to use exact minute calculations from `core.js`.
5. **Accessibility:** Proper semantic HTML tags, ARIA labels, visible focus rings, and contrast compliance.

---

### Task 1: Design System & CSS Overhaul (`css/styles.css` & `index.html`)

**Files:**
- Modify: `css/styles.css`
- Modify: `index.html`

**Interfaces:**
- Consumes: CSS custom properties (`--bg-color`, `--primary-color`, etc.) and semantic layout structure.
- Produces: Polished CSS classes for `.card`, `.btn-primary`, `.btn-outline`, `.status-badge`, `.timeline`, `.metric-card`, and login hero container.

- [ ] **Step 1: Update `css/styles.css` with professional design system variables, card layouts, typography, and responsive styles**

```css
/* Enhanced design tokens and modern component styles */
```

- [ ] **Step 2: Update `index.html` structure for the modern login screen and container layout**

```html
<!-- Enhanced login wrapper with branding and privacy note -->
```

- [ ] **Step 3: Verify build and styles load correctly**

Run: `npm test` (if applicable) or check static files.
Expected: PASS

- [ ] **Step 4: Commit**

```bash
git add css/styles.css index.html
git commit -m "feat: enhance design system and login screen layout"
```

---

### Task 2: Refactor Time-Tracking (Main) UI (`js/ui.js`)

**Files:**
- Modify: `js/ui.js`
- Modify: `js/main.js` (if needed for integration hooks)

**Interfaces:**
- Consumes: `getOrCreateMonthlySheet`, `appendPoint`, `readRange`, `calculateDaily`, `formatDuration`.
- Produces: `renderApp()` rendering today's header, status hero card, next action button, timeline of punches, summary metrics, and robust feedback/retry states.

- [ ] **Step 1: Update `js/ui.js` to render the modern dashboard layout with timeline, metrics, and stateful punch buttons**

```javascript
export function renderApp() {
    // Renders modern header, status card, action buttons, timeline, and metrics summary
}
```

- [ ] **Step 2: Implement robust loading, success, and error retry handlers in `js/ui.js` preserving original timestamps**

```javascript
async function handleAction(action) {
    // Captures exact click time, attempts API write, displays rich feedback with retry
}
```

- [ ] **Step 3: Run existing tests to verify core logic remains untouched**

Run: `npm test`
Expected: PASS

- [ ] **Step 4: Commit**

```bash
git add js/ui.js js/main.js
git commit -m "feat: refactor main time-tracking UI with timeline and metrics"
```

---

### Task 3: Verification & Integration Testing

**Files:**
- Test: `tests/core.test.js`

**Interfaces:**
- Consumes: Core calculation functions and UI modules.
- Produces: Verified correctness of time calculations and UI rendering structure.

- [ ] **Step 1: Run unit tests**

Run: `npm test`
Expected: All tests pass.

- [ ] **Step 2: Commit final changes**

```bash
git add .
git commit -m "chore: finalize UI redesign and verification"
```
