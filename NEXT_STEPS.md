# MathBank — Next Steps (Bugs & Improvements)

These are known issues and improvements discovered during prototype testing. They should be addressed before adding new features.

---

## 🔴 Critical Fixes

### 1. Duplicate Question Prevention

**Problem:** No dedup check. Pressing Import button twice creates duplicate questions with different codes (MCQ-0014–MCQ-0018, then MCQ-0019–MCQ-0023 — identical content).

**What to do:**
- Add a `content_hash` column (TEXT) to the `questions` table
- Generate a SHA-256 hash of normalized content (trimmed, lowercased) before insert
- In the batch import API (`/api/questions/batch`):
  - Check each question's hash against existing hashes
  - Skip duplicates and return them in the response with `status: 'duplicate'`
- In the batch import UI:
  - Show duplicate questions with a yellow warning badge ("⚠ Already exists as MCQ-0010")
  - Auto-deselect duplicates from import
- Apply same hash check in single question creation (`/api/questions` POST)
- DB migration: add column + backfill hashes for existing questions

**Files to modify:**
- `src/lib/schema.js` — add `contentHash` column
- `src/lib/db.js` — add column to CREATE TABLE + add utility function to compute hash
- `src/app/api/questions/route.js` — check hash before insert
- `src/app/api/questions/batch/route.js` — check hashes, return duplicate info
- `src/app/admin/questions/batch/page.js` — show duplicate warnings in preview

---

### 2. Import Feedback Not Visible + Double-Click Prevention

**Problem:** Success banner shows at top of page, Import button is at bottom. User doesn't see feedback → presses multiple times → creates duplicates.

**What to do:**
- After successful import: **replace the Import button inline** with a green success message showing codes
  - Example: "✓ Imported 5 questions (MCQ-0014 – MCQ-0018) · [Import More]"
  - The "[Import More]" link resets the page state
- Disable the Import button immediately on click (already partially done with `saving` state)
- After import success: clear the parsed items array OR mark them as "imported" visually
- Add a **floating toast notification system** (bottom-right corner, auto-dismiss after 5s) for use across all pages

**Files to modify:**
- `src/app/admin/questions/batch/page.js` — inline success state, button replacement
- `src/app/globals.css` — toast notification styles (position: fixed, bottom-right)
- Consider creating a reusable `Toast` component for profile save, solution upload, etc.

---

## 🟡 Important Improvements

### 3. Question Edit Page with Raw LaTeX View

**Problem:** Admin can't view or edit the raw LaTeX source for existing questions. The admin question list only shows rendered output. No way to fix typos in LaTeX.

**What to do:**
- Create `/admin/questions/[id]/edit/page.js` — split-pane editor (same layout as question creator)
  - Left: raw LaTeX textarea (editable)
  - Right: live KaTeX preview
  - Pre-populate with existing question data
  - Save updates via PUT to `/api/questions/[id]`
- On admin QuestionCard: add "Edit" link that goes to this page
- Optional: add a "View Source" toggle on QuestionCard in admin mode that shows raw LaTeX in a monospace code block inline

**Files to create:**
- `src/app/admin/questions/[id]/edit/page.js`

**Files to modify:**
- `src/components/QuestionCard.jsx` — add Edit link for admin mode

---

### 4. Confusing Page Names & Navigation

**Problem:** "Batch Import" and "Upload Solutions" pages look too similar. User pasted question content into the solutions page (wrong page). No format detection or clear visual differentiation.

**What to do:**
- Rename page titles:
  - Batch import → **"📥 Import Questions"**
  - Solutions upload → **"📝 Add Solutions"**
- Add **format detection** in the Solutions page:
  - If pasted content contains `===QUESTION_SEPARATOR===`, show a warning banner:
    "⚠ This looks like question content. Did you mean [Import Questions](/admin/questions/batch)?"
- Add format detection in the Import Questions page:
  - If content contains `===SOLUTION_SEPARATOR===` or `[CODE:`, show similar redirect warning
- Add **breadcrumbs** on all admin pages: `Admin > Questions > Import`
- Use distinct accent colors: Import Questions = indigo, Add Solutions = green
- Dashboard quick-action buttons: add short descriptions below each label

**Files to modify:**
- `src/app/admin/questions/batch/page.js` — rename, add detection
- `src/app/admin/questions/solutions/page.js` — rename, add detection
- `src/components/Navbar.jsx` — consider adding breadcrumbs

---

### 5. Admin Question List — Delete Button Overlaps Question Code

**Problem:** Delete button and question code are both positioned at top-right of the question card, overlapping visually.

**What to do:**
- Move question code to **top-left** (after type badge, before topic badge) — it's metadata
- Replace the bare "Delete" text button with a **⋮ three-dot action menu** (top-right) containing:
  - Edit → links to `/admin/questions/[id]/edit`
  - View Source → toggles raw LaTeX view
  - Delete → with confirmation dialog
- This also prevents accidental deletes

**Files to modify:**
- `src/app/admin/questions/page.js` — restructure card layout, add action menu
- `src/app/globals.css` — dropdown menu styles

---

### 6. Report "Bug" Icon Not Recognizable

**Problem:** The small bug SVG icon on question cards doesn't look like a bug at small sizes. Users don't understand what it does.

**What to do:**
- Replace with a **flag icon** (🚩) — universally recognized as "report/flag"
- Increase size slightly (18-20px instead of 16px)
- Add tooltip on hover: "Report an issue"
- Keep the subtle appearance (muted until hover)

**Files to modify:**
- `src/components/QuestionCard.jsx` — replace bug SVG with flag SVG

---

## 🟢 Nice-to-Have Polish

### 7. Table CSS Improvements

**Problem:** Markdown tables render as HTML tables but lack proper styling (no borders, no padding, cramped layout).

**What to do:**
- Add table styles to `globals.css`:
  ```css
  .math-renderer table { width: 100%; border-collapse: collapse; margin: 1rem 0; }
  .math-renderer th, .math-renderer td { border: 1px solid var(--color-border); padding: 0.5rem 0.75rem; text-align: left; }
  .math-renderer th { background: var(--color-surface-muted); font-weight: 600; }
  ```

**Files to modify:**
- `src/app/globals.css`

---

### 8. Dashboard Stats Should Refresh After Import

**Problem:** After batch importing questions, navigating back to dashboard shows stale counts.

**What to do:**
- Dashboard already fetches stats on mount. The issue may be client-side caching.
- Ensure the dashboard page uses `cache: 'no-store'` or `revalidate: 0` in its fetch calls
- Or convert stats to a client component that fetches on mount

---

### 9. Uninstall Unused `rehype-raw` Package

**Problem:** `rehype-raw` is installed but not used (removed due to KaTeX conflict). It's dead weight.

**What to do:**
```bash
npm uninstall rehype-raw
```

---

## Priority Order

1. **Duplicate prevention + import feedback** (fixes #1 and #2 — the two critical bugs)
2. **Question edit page** (fix #3 — admin needs this for corrections)
3. **Delete/code overlap + action menu** (fix #5 — visual bug)
4. **Page naming + format detection** (fix #4 — prevents wrong-page errors)
5. **Report icon** (fix #6 — minor UX)
6. **Table CSS** (fix #7 — polish)
7. **Dashboard refresh + cleanup** (fixes #8, #9 — minor)
