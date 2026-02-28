# MathBank — Complete Implementation Plan

## Overview

A web-based math question bank system for a mathematics instructor. Two roles: **Admin** (content manager) and **Student** (practice user). Questions support rich math content (LaTeX equations, Markdown tables, inline SVG diagrams) and are organized by topics.

---

## Tech Stack

| Layer | Choice | Rationale |
|---|---|---|
| **Framework** | Next.js 16 (App Router, Turbopack) | Full-stack, SSR, API routes |
| **Math Rendering** | KaTeX via `rehype-katex` + `remark-math` | 10-100x faster than MathJax |
| **Rich Text** | `react-markdown` + `remark-gfm` | Markdown tables, bold, italic, lists |
| **Diagrams** | Inline SVG (split-render in `MathRenderer`) | AI generates SVG directly; no manual conversion |
| **Database** | SQLite via `better-sqlite3` | Zero cost, zero config, file-based |
| **ORM** | Drizzle ORM | Lightweight, type-safe |
| **Auth** | Simple admin password (env var `ADMIN_PASSWORD`) | Cookie-based session |
| **Styling** | Vanilla CSS with custom properties | Math-themed design system |

---

## Project Structure

```
math-system/
├── src/
│   ├── app/
│   │   ├── layout.js                        # Root layout
│   │   ├── page.js                          # Landing page (hero + stats)
│   │   ├── globals.css                      # Design system
│   │   ├── practice/
│   │   │   └── page.js                      # Student: browse & filter questions
│   │   ├── admin/
│   │   │   ├── page.js                      # Admin: dashboard with stats
│   │   │   ├── login/page.js                # Admin: login
│   │   │   ├── profile/page.js              # Admin: instructor profile editor
│   │   │   ├── topics/page.js               # Admin: manage topics/subtopics
│   │   │   └── questions/
│   │   │       ├── page.js                  # Admin: list/search all questions
│   │   │       ├── new/page.js              # Admin: create single question
│   │   │       ├── batch/page.js            # Admin: batch import questions
│   │   │       └── solutions/page.js        # Admin: upload solutions
│   │   └── api/
│   │       ├── auth/route.js                # Login/logout
│   │       ├── questions/route.js           # CRUD + search + pagination
│   │       ├── questions/[id]/route.js      # Single question GET/PUT/DELETE
│   │       ├── questions/batch/route.js     # Batch import
│   │       ├── questions/solutions/route.js # Solution upload
│   │       ├── topics/route.js              # Topic CRUD
│   │       ├── reports/route.js             # Report CRUD
│   │       └── profile/route.js             # Instructor profile GET/PUT
│   ├── components/
│   │   ├── MathRenderer.jsx                 # KaTeX + GFM tables + inline SVG
│   │   ├── QuestionCard.jsx                 # Question display with report icon
│   │   ├── SearchBar.jsx                    # URL-synced search
│   │   ├── TopicFilter.jsx                  # Sidebar filters
│   │   ├── Navbar.jsx                       # Navigation bar
│   │   └── InstructorCard.jsx               # Instructor profile display
│   └── lib/
│       ├── db.js                            # SQLite init + Drizzle instance
│       ├── schema.js                        # Drizzle ORM schema
│       ├── auth.js                          # Cookie-based auth helpers
│       ├── parser.js                        # Batch question/solution parsers
│       └── questionCode.js                  # Auto code generator (MCQ-0001)
├── data/
│   └── questions.db                         # SQLite database file
├── public/
│   └── uploads/                             # Instructor photo, diagrams
├── .env                                     # ADMIN_PASSWORD=admin123
├── drizzle.config.js
├── next.config.mjs                          # serverExternalPackages: ['better-sqlite3']
└── package.json
```

---

## Database Schema

```sql
instructor_profile
├── id (PK, auto)
├── name (TEXT, default 'Instructor')
├── title (TEXT, nullable)
├── bio (TEXT, nullable)
├── image_url (TEXT, nullable)
├── email (TEXT, nullable)
├── updated_at (TEXT, auto)

topics
├── id (PK, auto)
├── name (TEXT, UNIQUE)
├── parent_id (FK → topics.id, nullable)   -- for subtopics
├── created_at (TEXT, auto)

questions
├── id (PK, auto)
├── code (TEXT, UNIQUE)                     -- auto: "MCQ-0001", "SUB-0001"
├── type (TEXT, 'mcq' | 'subjective')
├── content (TEXT, NOT NULL)                -- raw LaTeX+Markdown
├── solution (TEXT, nullable)               -- can be added later
├── solution_image_url (TEXT, nullable)
├── image_url (TEXT, nullable)
├── difficulty (TEXT, nullable)             -- easy/medium/hard
├── source (TEXT, nullable)                 -- book name, page
├── created_at (TEXT, auto)
├── updated_at (TEXT, auto)

question_topics (M:N junction)
├── question_id (FK → questions.id, CASCADE)
├── topic_id (FK → topics.id, CASCADE)

reports
├── id (PK, auto)
├── question_id (FK → questions.id, CASCADE)
├── type (TEXT, 'incorrect' | 'unclear' | 'formatting' | 'other')
├── description (TEXT, nullable)
├── status (TEXT, default 'pending')
├── created_at (TEXT, auto)
```

---

## Content Input Pipeline

### How It Works

```
📸 Photo(s) of book pages
    ↓
🤖 Paste into Gemini/ChatGPT with standardized prompt
    ↓
📋 AI outputs structured LaTeX+Markdown in code block
    ↓
📝 Paste into Admin → Import Questions page
    ↓
👁 Preview all parsed questions with rendered math
    ↓
✅ Assign topics → Import all → Question codes generated
```

### Content Rendering Stack

The `MathRenderer` component handles three content types:
1. **LaTeX math** → `remark-math` + `rehype-katex` (inline `$...$` and display `$$...$$`)
2. **Markdown tables** → `remark-gfm` (GitHub Flavored Markdown)
3. **SVG diagrams** → Custom splitter extracts `<svg>` blocks and renders via `dangerouslySetInnerHTML`

> **Important:** `rehype-raw` was removed because it conflicts with KaTeX's math node processing. SVGs are handled via the splitter approach instead.

---

## AI Prompt Templates

### Gem 1: Question Digitizer

Use this prompt in Google Gemini (as a Gem) or ChatGPT to convert book photos into structured questions:

````
You are a math content digitizer. Convert ALL math questions from the uploaded image(s)
into the structured format below.

RULES:
- Output EVERYTHING inside a single code block (triple backticks) so formatting is preserved
- Use $...$ for inline math and $$...$$ for display math (LaTeX)
- For tables, use standard Markdown table syntax
- For diagrams/figures/graphs/geometric shapes: output ACTUAL inline SVG code directly.
  Do NOT describe diagrams in text — generate the real <svg>...</svg> markup.
  SVG style rules:
  - Use viewBox for scaling (e.g., viewBox="0 0 300 200")
  - Set width="100%" and max-width="400px" so it fits the card layout
  - Use stroke="#334155" for lines, fill="none" for shapes by default
  - Use font-family="serif" font-size="14" for math labels
  - Use stroke-dasharray="5,5" for dashed lines
  - Use fill with low opacity (e.g., fill="rgba(59,130,246,0.1)") for shaded regions
  - Add text labels for vertices, side lengths, angles, axis values
  - For coordinate axes: include arrow markers, axis labels, tick marks
  - Keep it clean and minimal — no unnecessary decoration
- Separate each question using exactly: ===QUESTION_SEPARATOR===
- Include ALL questions visible in the image(s), numbered as they appear
- MCQ options should be part of the question text as (a), (b), (c), (d)
- Do NOT add any text outside the code block

FORMAT FOR EACH QUESTION:

[TYPE: mcq OR subjective]
[SOURCE: book/page if visible, otherwise leave empty]

[QUESTION]
<the full question in LaTeX-embedded Markdown>
<for MCQ: include options (a), (b), (c), (d) here>
<if diagram needed, place inline SVG here within the question text>

[SOLUTION]
<solution if visible in image, in same LaTeX format>
<for MCQ: state correct option, e.g. "(b)">
<if solution has a diagram, place inline SVG here too>
<if no solution visible, write: NONE>

===QUESTION_SEPARATOR===

EXAMPLE OUTPUT (inside code block):

[TYPE: mcq]
[SOURCE: RD Sharma Ch.3 Pg.45]

[QUESTION]
If $f(x) = x^2 + 3x + 2$, then $f'(1)$ is equal to:

(a) $3$
(b) $5$
(c) $7$
(d) $2$

[SOLUTION]
$f'(x) = 2x + 3$, so $f'(1) = 2(1) + 3 = 5$
Correct option: **(b)**

===QUESTION_SEPARATOR===

[TYPE: subjective]
[SOURCE: RD Sharma Ch.3 Pg.46]

[QUESTION]
Evaluate the following integral:
$$\int_0^{\pi/2} \sin^2(x) \, dx$$

[SOLUTION]
Using the identity $\sin^2(x) = \frac{1 - \cos(2x)}{2}$:
$$\int_0^{\pi/2} \frac{1 - \cos(2x)}{2} \, dx = \frac{\pi}{4}$$

===QUESTION_SEPARATOR===

[TYPE: subjective]
[SOURCE: ]

[QUESTION]
In the figure below, $\triangle ABC$ is right-angled at $B$. Find $\angle BAC$.

<svg viewBox="0 0 250 200" width="100%" style="max-width:300px" xmlns="http://www.w3.org/2000/svg">
  <polygon points="30,170 30,30 220,170" fill="none" stroke="#334155" stroke-width="2"/>
  <rect x="30" y="155" width="15" height="15" fill="none" stroke="#334155" stroke-width="1.5"/>
  <text x="20" y="20" font-family="serif" font-size="16" fill="#334155">A</text>
  <text x="20" y="190" font-family="serif" font-size="16" fill="#334155">B</text>
  <text x="225" y="190" font-family="serif" font-size="16" fill="#334155">C</text>
  <text x="10" y="105" font-family="serif" font-size="13" fill="#64748b">3 cm</text>
  <text x="115" y="190" font-family="serif" font-size="13" fill="#64748b">4 cm</text>
  <text x="130" y="90" font-family="serif" font-size="13" fill="#64748b">5 cm</text>
</svg>

[SOLUTION]
$\tan(\angle BAC) = \frac{BC}{AB} = \frac{4}{3}$, so $\angle BAC = \tan^{-1}\left(\frac{4}{3}\right) \approx 53.13°$
````

**Usage:** Paste one or more book page images into Gemini → Copy the code block output → Paste into Admin → Import Questions → Parse → Assign topics → Import.

---

### Gem 2: Solution Digitizer

Use this prompt when you want to upload solutions for questions that already exist in the system. You need the question codes (e.g., MCQ-0001, SUB-0003) which are shown on each question card.

````
You are a math solution writer. Convert the solutions from the uploaded image(s)
into structured LaTeX+Markdown format.

I will provide the question codes. Match each solution to its question code.

RULES:
- Output EVERYTHING inside a single code block (triple backticks)
- Use $...$ for inline math and $$...$$ for display math (LaTeX)
- Separate each solution using exactly: ===SOLUTION_SEPARATOR===
- Each solution MUST start with [CODE: <question_code>]
- If a question code is not provided, use [CODE: UNKNOWN] and describe the question briefly
- For tables in solutions, use standard Markdown table syntax
- For diagrams/figures/graphs in solutions: output ACTUAL inline SVG code directly.
  Do NOT describe diagrams in text — generate the real <svg>...</svg> markup.
  SVG style rules:
  - Use viewBox for scaling (e.g., viewBox="0 0 300 200")
  - Set width="100%" and max-width="400px"
  - Use stroke="#334155" for lines, fill="none" for shapes by default
  - Use font-family="serif" font-size="14" for math labels
  - Use stroke-dasharray="5,5" for dashed lines
  - Use fill with low opacity for shaded regions (e.g., fill="rgba(59,130,246,0.1)")
  - For coordinate axes: include arrows, tick marks, axis labels
  - Keep diagrams clean and minimal

FORMAT:

[CODE: MCQ-0042]
[SOLUTION]
$f'(x) = 2x + 3$, so $f'(1) = 2(1) + 3 = 5$
Correct option: **(b)**

===SOLUTION_SEPARATOR===

[CODE: SUB-0018]
[SOLUTION]
Using integration by parts, let $u = x$ and $dv = e^x dx$...
$$\int x e^x dx = xe^x - e^x + C$$

===SOLUTION_SEPARATOR===

[CODE: SUB-0025]
[SOLUTION]
The area under the curve $y = x^2$ from $x = 0$ to $x = 2$ is:
$$A = \int_0^2 x^2 \, dx = \frac{x^3}{3}\Big|_0^2 = \frac{8}{3}$$

<svg viewBox="0 0 300 220" width="100%" style="max-width:400px" xmlns="http://www.w3.org/2000/svg">
  <defs><marker id="ah" markerWidth="8" markerHeight="6" refX="8" refY="3" orient="auto"><path d="M0,0 L8,3 L0,6" fill="#334155"/></marker></defs>
  <line x1="40" y1="180" x2="280" y2="180" stroke="#334155" stroke-width="1.5" marker-end="url(#ah)"/>
  <line x1="40" y1="180" x2="40" y2="10" stroke="#334155" stroke-width="1.5" marker-end="url(#ah)"/>
  <path d="M40,180 Q140,165 160,140 Q200,80 240,10" fill="none" stroke="#3b82f6" stroke-width="2"/>
  <path d="M40,180 Q140,165 160,140 Q200,80 240,10 L240,180 Z" fill="rgba(59,130,246,0.1)"/>
  <line x1="240" y1="10" x2="240" y2="180" stroke="#334155" stroke-width="1" stroke-dasharray="5,5"/>
  <text x="140" y="160" font-family="serif" font-size="13" fill="#64748b">A = 8/3</text>
  <text x="280" y="195" font-family="serif" font-size="13" fill="#334155">x</text>
  <text x="25" y="15" font-family="serif" font-size="13" fill="#334155">y</text>
  <text x="38" y="195" font-family="serif" font-size="12" fill="#64748b">0</text>
  <text x="235" y="195" font-family="serif" font-size="12" fill="#64748b">2</text>
</svg>

===SOLUTION_SEPARATOR===
````

**Usage:** Provide question codes with solution images → Paste AI output into Admin → Add Solutions → Batch Upload → Parse → Review matched pairs → Save All.

---

## Key Features

### Student Side
- **Practice page** (`/practice`): Browse all questions with search, filter by topic/type/difficulty
- **Question cards**: Rendered math + SVG, solution toggle, report button
- **Instructor card**: Shows instructor photo, name, title in sidebar

### Admin Side
- **Dashboard** (`/admin`): Stats (total, MCQ count, subjective, pending reports, without solution)
- **Import Questions** (`/admin/questions/batch`): Paste AI output → parse → preview → assign topics → import
- **Add Solutions** (`/admin/questions/solutions`): Single (by code) or batch (with separators)
- **Create Question** (`/admin/questions/new`): Split-pane editor with live KaTeX preview
- **All Questions** (`/admin/questions`): Search, filter by solution status, delete
- **Topic Manager** (`/admin/topics`): Create/delete topics and subtopics
- **Profile Editor** (`/admin/profile`): Name, title, bio, email, image URL

### Question Codes
- Auto-generated on creation: `MCQ-0001`, `MCQ-0002`, `SUB-0001`, etc.
- Displayed on every question card for easy reference
- Used to link solutions to questions in batch solution upload
- Searchable by admin and students

---

## How to Run

```bash
cd "d:\Personal Projects-1\Math System Prototype\math-system"
npm run dev
# Open http://localhost:3000
```

**Admin password:** `admin123` (configurable in `.env`)

### Student Access Options

| Option | How | Cost |
|---|---|---|
| **Local only** | `npm run dev` → `localhost:3000` | ₹0 |
| **Same WiFi** | Access via local IP (e.g., `192.168.1.x:3000`) | ₹0 |
| **ngrok** | `ngrok http 3000` → public URL | ₹0 |
| **Vercel** | Push to GitHub → deploy (needs Turso for SQLite cloud) | ₹0 |

---

## Environment Variables

```env
ADMIN_PASSWORD=admin123
```

---

## Dependencies

```json
{
  "dependencies": {
    "better-sqlite3": "^12.6.2",
    "drizzle-orm": "^0.45.1",
    "katex": "^0.16.33",
    "next": "16.1.6",
    "react": "19.2.3",
    "react-dom": "19.2.3",
    "react-markdown": "^10.1.0",
    "rehype-katex": "^7.0.1",
    "remark-gfm": "^4.0.1",
    "remark-math": "^6.0.0"
  },
  "devDependencies": {
    "drizzle-kit": "^0.31.9",
    "eslint": "^9",
    "eslint-config-next": "16.1.6"
  }
}
```

> **Note:** `rehype-raw` is installed but NOT used — it conflicts with KaTeX. SVG rendering is handled by the custom splitter in `MathRenderer.jsx`. It can be safely uninstalled.

---

## Known Constraints & Decisions

1. **No `rehype-raw`**: Conflicts with `rehype-katex` (destroys math nodes). SVGs are split-rendered instead.
2. **`remark-gfm` must be v4**: v3 is incompatible with `react-markdown` v10 (`this.setData is not a function` error).
3. **SQLite WAL mode**: Enabled for better concurrent read performance.
4. **Foreign keys ON**: Cascade deletes work correctly.
5. **Question content stores raw LaTeX**: The `content` column IS the source — no separate rawContent needed.
6. **No student auth**: Anyone with the URL can browse. Admin routes are password-protected.
