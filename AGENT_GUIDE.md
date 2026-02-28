# MathBank — Agent Handoff Guide

Read this document before making any changes to the project.

---

## 1. Setup — Before You Start

### Prerequisites
- **Node.js** must be installed (v18+)
- No other database or external service is required (SQLite is embedded)

### Install & Run
```bash
cd "d:\Personal Projects-1\Math System Prototype\math-system"
npm install
npm run dev
# App runs at http://localhost:3000
```

### Verify It Works
1. Open `http://localhost:3000` — you should see the landing page with "Master Mathematics, One Question at a Time"
2. Go to `http://localhost:3000/admin/login` and log in with password `admin123`
3. Check `http://localhost:3000/practice` — should show existing questions with rendered math

If the app crashes on start, check:
- `better-sqlite3` may need to be rebuilt: `npm rebuild better-sqlite3`
- The `.env` file must exist with `ADMIN_PASSWORD=admin123`
- `next.config.mjs` must have `serverExternalPackages: ['better-sqlite3']`

---

## 2. Key Files to Understand

Read these files first to understand the architecture:

| File | Purpose |
|---|---|
| `IMPLEMENTATION_PLAN.md` | Full architecture, schema, prompts, tech decisions |
| `NEXT_STEPS.md` | Prioritized list of bugs to fix and improvements to make |
| `src/lib/schema.js` | Drizzle ORM schema — defines all database tables |
| `src/lib/db.js` | SQLite initialization, table creation, WAL mode |
| `src/lib/parser.js` | Batch import/solution parsers (separator-based) |
| `src/components/MathRenderer.jsx` | **Critical** — renders LaTeX, tables, and SVGs |
| `src/app/globals.css` | Entire design system (CSS custom properties, layout, animations) |

---

## 3. Critical Technical Constraints

### ⚠️ Do NOT add `rehype-raw` to `MathRenderer.jsx`

`rehype-raw` was tested and **removed** because it conflicts with `rehype-katex`. When `rehype-raw` re-parses the HTML tree, it destroys the math nodes that `remark-math` creates, causing a `TypeError` and breaking all LaTeX rendering.

**SVG diagrams** are handled by a custom splitter in `MathRenderer.jsx` that extracts `<svg>` blocks from content and renders them via `dangerouslySetInnerHTML`. This is intentional.

### ⚠️ `remark-gfm` must be version 4

`react-markdown@10` requires `remark-gfm@4`. Version 3 causes `TypeError: this.setData is not a function`. If you update any `remark-*` or `react-markdown` packages, test that tables still render.

### ⚠️ SQLite database is auto-created

The database file lives at `data/questions.db`. It's auto-created on first run by `src/lib/db.js`. If you modify the schema, you need to update BOTH:
1. `src/lib/schema.js` (Drizzle ORM schema — used for queries)
2. `src/lib/db.js` (the raw `CREATE TABLE IF NOT EXISTS` SQL — used for initialization)

These two must stay in sync. Drizzle migrations are NOT used in this prototype — the table creation is manual.

### ⚠️ Content column stores raw LaTeX

The `content` column in the `questions` table stores the original LaTeX+Markdown source text. There is no separate "rendered" vs "raw" column. The `MathRenderer` component renders it on-the-fly.

---

## 4. Database State

The database may already contain questions from testing. To check:

```bash
# Open SQLite directly (if sqlite3 CLI is installed)
sqlite3 data/questions.db "SELECT code, type, substr(content, 1, 60) FROM questions;"
```

Or check via the admin UI at `http://localhost:3000/admin/questions`.

To start fresh (delete all data):
```bash
# Delete the DB file — it will be recreated on next server start
del data\questions.db
```

---

## 5. What Needs to Be Done

See `NEXT_STEPS.md` for the full prioritized list. The critical items are:

1. **Duplicate question prevention** — Add `content_hash` column, check before insert
2. **Import feedback UX** — Move success message inline near the Import button
3. **Question edit page** — Create `/admin/questions/[id]/edit/page.js`
4. **Delete button overlaps question code** — Restructure card layout
5. **Confusing page names** — Rename and add format detection warnings
6. **Report icon** — Replace bug SVG with flag icon

---

## 6. File Structure Quick Reference

```
src/
├── app/
│   ├── globals.css                          # ALL styles (design tokens, layout, animations)
│   ├── layout.js                            # Root layout
│   ├── page.js                              # Landing page
│   ├── practice/page.js                     # Student: browse + filter
│   ├── admin/
│   │   ├── page.js                          # Dashboard (stats + quick actions)
│   │   ├── login/page.js                    # Password login
│   │   ├── profile/page.js                  # Instructor profile editor
│   │   ├── topics/page.js                   # Topic manager
│   │   └── questions/
│   │       ├── page.js                      # Question list (admin)
│   │       ├── new/page.js                  # Single question creator
│   │       ├── batch/page.js                # Batch import (===QUESTION_SEPARATOR===)
│   │       └── solutions/page.js            # Solution upload (===SOLUTION_SEPARATOR===)
│   └── api/                                 # All API routes
│       ├── auth/route.js
│       ├── questions/route.js               # GET (list+search+filter), POST (create)
│       ├── questions/[id]/route.js          # GET, PUT, DELETE single question
│       ├── questions/batch/route.js         # POST batch import
│       ├── questions/solutions/route.js     # POST solution upload
│       ├── topics/route.js
│       ├── reports/route.js
│       └── profile/route.js
├── components/
│   ├── MathRenderer.jsx                     # LaTeX + tables + SVG renderer
│   ├── QuestionCard.jsx                     # Question display card
│   ├── SearchBar.jsx                        # URL-synced search input
│   ├── TopicFilter.jsx                      # Filter sidebar
│   ├── Navbar.jsx                           # Top navigation
│   └── InstructorCard.jsx                   # Instructor info display
└── lib/
    ├── db.js                                # Database init
    ├── schema.js                            # Drizzle schema
    ├── auth.js                              # Cookie auth helpers
    ├── parser.js                            # Batch parsers
    └── questionCode.js                      # Code generator (MCQ-0001)
```

---

## 7. Testing Changes

After making changes:
1. Refresh the browser (Turbopack hot-reload usually handles this)
2. Test the specific page you changed
3. Always verify the **Practice page** (`/practice`) still renders math correctly — this is the most sensitive page due to KaTeX
4. If you change `MathRenderer.jsx`, test with content that includes:
   - Inline math: `$x^2 + 3x$`
   - Display math: `$$\int_0^1 x\,dx$$`
   - Markdown table: `| x | f(x) |`
   - Inline SVG: `<svg>...</svg>`
5. If you change the database schema, delete `data/questions.db` and restart

---

## 8. Admin Password

Set in `.env`:
```env
ADMIN_PASSWORD=admin123
```

The auth system uses a simple cookie (`admin_token`) set to the password value. No hashing. This is a prototype — production would use proper auth.
