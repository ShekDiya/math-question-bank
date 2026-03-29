# MathBank — Math Question Bank

A free, web-based math question bank for students and instructors. Digitize questions from textbooks using Gemini/LLM for LaTeX generation, then import, preview, and manage them through a clean admin interface with full KaTeX rendering.

---

## ✨ Features

- **LaTeX + Markdown rendering** via KaTeX — inline `$...$`, display `$$...$$`, tables, lists
- **MCQ and Subjective** question types with difficulty tagging and source attribution
- **Batch import** from LLM-generated text (via `===QUESTION_SEPARATOR===`)
- **Solution upload** separately from questions
- **Duplicate prevention** via SHA-256 content hashing
- **Image upload for diagrams** — upload a real photo/scan to replace inaccurate LLM-generated SVG graphs
- **Topic filtering** with a hierarchical topic system
- **Admin interface** — question editor with live preview, action menus, raw LaTeX view
- **Report system** — students can flag questions for review
- **Instructor profile** card displayed to students
- **SQLite database** — zero external services, runs fully offline

---

## 🚀 Setup — New Machine

### Prerequisites

- **Node.js v18+** (download from [nodejs.org](https://nodejs.org))
- No other external services required — SQLite is embedded

### 1. Clone the repo

```bash
git clone https://github.com/ShekDiya/math-question-bank.git
cd math-question-bank
```

### 2. Install dependencies

```bash
npm install
```

If `better-sqlite3` fails to build:
```bash
npm rebuild better-sqlite3
```

### 3. Create the environment file

Create a file named `.env` in the project root:

```env
ADMIN_PASSWORD=admin123
```

Change `admin123` to any password you want for the admin panel.

### 4. Run the dev server

```bash
npm run dev
```

App runs at **http://localhost:3000**

The SQLite database (`data/questions.db`) is auto-created on first run — no migrations needed.

---

## 📁 Project Structure

```
math-question-bank/
├── src/
│   ├── app/
│   │   ├── globals.css                   # Entire design system (tokens, layout, animations)
│   │   ├── layout.js                     # Root layout
│   │   ├── page.js                       # Landing page
│   │   ├── practice/page.js              # Student: browse & filter questions
│   │   ├── admin/
│   │   │   ├── page.js                   # Dashboard (stats + quick actions)
│   │   │   ├── login/page.js             # Admin password login
│   │   │   ├── profile/page.js           # Instructor profile editor
│   │   │   ├── topics/page.js            # Topic manager
│   │   │   └── questions/
│   │   │       ├── page.js               # Question list (admin)
│   │   │       ├── new/page.js           # Single question creator
│   │   │       ├── [id]/edit/page.js     # Question editor with image upload
│   │   │       ├── batch/page.js         # Batch import
│   │   │       └── solutions/page.js     # Solution upload
│   │   └── api/
│   │       ├── auth/route.js
│   │       ├── upload/route.js           # Image upload endpoint
│   │       ├── questions/route.js        # GET list, POST create
│   │       ├── questions/[id]/route.js   # GET, PUT, DELETE single
│   │       ├── questions/batch/route.js  # POST batch import
│   │       ├── questions/solutions/route.js
│   │       ├── topics/route.js
│   │       ├── reports/route.js
│   │       └── profile/route.js
│   ├── components/
│   │   ├── MathRenderer.jsx              # LaTeX + tables + SVG/image renderer
│   │   ├── QuestionCard.jsx              # Question display card
│   │   ├── ImageUploader.jsx             # Drag-and-drop image upload component
│   │   ├── SearchBar.jsx                 # URL-synced search
│   │   ├── TopicFilter.jsx               # Filter sidebar
│   │   ├── Navbar.jsx                    # Top navigation
│   │   └── InstructorCard.jsx            # Instructor info display
│   └── lib/
│       ├── db.js                         # SQLite init, WAL mode, migrations
│       ├── schema.js                     # Drizzle ORM schema
│       ├── auth.js                       # Cookie-based admin auth
│       ├── parser.js                     # Batch import parsers
│       └── questionCode.js               # Auto code generator (MCQ-0001, etc.)
├── public/
│   └── uploads/                          # Uploaded diagram images (gitignored)
├── data/
│   └── questions.db                      # SQLite DB (auto-created, gitignored)
├── .env                                  # Admin password (gitignored, create manually)
├── AGENT_GUIDE.md                        # Technical guide for AI agents / contributors
└── package.json
```

---

## 🗄️ Database Schema

| Table | Key Columns |
|---|---|
| `questions` | `id`, `code` (MCQ-0001), `type` (mcq/subjective), `content` (LaTeX), `solution`, `imageUrl`, `solutionImageUrl`, `difficulty`, `source`, `contentHash` |
| `topics` | `id`, `name`, `parentId` |
| `question_topics` | `questionId`, `topicId` (join table) |
| `reports` | `id`, `questionId`, `type`, `description`, `status` |
| `instructor_profile` | `id`, `name`, `title`, `bio`, `imageUrl`, `email` |

The DB is auto-created and auto-migrated on startup. No manual migration commands needed.

---

## 👤 Admin Usage

### Login
Go to `/admin/login` and enter your password from `.env`.

### Adding Questions — Single
`Admin → New Question` — type or paste LaTeX+Markdown with live KaTeX preview. Upload a diagram image if the question has a graph.

### Adding Questions — Batch (recommended)
Use Gemini/ChatGPT to digitize questions from a textbook with this prompt structure:

```
Convert these math questions to LaTeX+Markdown. Separate each with:
===QUESTION_SEPARATOR===
Format: Question text in LaTeX. For MCQ include options (A) (B) (C) (D). 
```

Then paste the output into `Admin → Import Questions`.

### Adding Solutions
Use `Admin → Add Solutions` with the `===SOLUTION_SEPARATOR===` format and `[CODE:MCQ-0001]` tags.

### Uploading Diagram Images
When a question has a graph that was poorly rendered as SVG by the LLM:
1. Open `Admin → Questions` → click ⋮ → **Edit**
2. Scroll to **"Question Diagram / Graph"** section
3. Drag-and-drop or click to upload a photo of the actual graph (JPEG/PNG/WebP/GIF, max 5MB)
4. The uploaded image will automatically **replace the SVG** in the rendered output
5. Click **Save Changes**

---

## 🛠️ Key Technical Notes

### ⚠️ Do NOT add `rehype-raw`
It conflicts with `rehype-katex` — destroys math nodes. SVG rendering is handled by a custom splitter in `MathRenderer.jsx`.

### ⚠️ `remark-gfm` must stay at version 4
`react-markdown@10` requires `remark-gfm@4`. Version 3 causes `TypeError: this.setData is not a function`.

### ⚠️ Schema changes require updating two files
The DB schema is defined in two places (kept manually in sync):
- `src/lib/schema.js` — Drizzle ORM (used for queries)
- `src/lib/db.js` — raw `CREATE TABLE` SQL (used for initialization)

If you add a column, add it to both, and add an `ALTER TABLE` migration block in `db.js`.

### Image uploads
Images are saved to `public/uploads/` with unique filenames. The URL (`/uploads/filename.ext`) is stored in the `image_url` column. The `public/uploads/` folder is gitignored (only `.gitkeep` is committed).

---

## 📦 Dependencies

| Package | Purpose |
|---|---|
| `next@16` | App framework (App Router) |
| `react@19` | UI |
| `better-sqlite3` | Embedded SQLite database |
| `drizzle-orm` | Type-safe SQL query builder |
| `react-markdown` | Markdown renderer |
| `remark-math` + `rehype-katex` | LaTeX math rendering |
| `remark-gfm` | GitHub Flavored Markdown (tables, etc.) |
| `katex` | KaTeX CSS styles |

---

## 🔄 Development Workflow

```bash
npm run dev      # Start dev server (hot reload via Turbopack)
npm run build    # Production build
npm run lint     # ESLint
```

After schema changes:
```bash
# Delete the DB to recreate from scratch (loses all data)
del data\questions.db
npm run dev
```

---

## 🗺️ Roadmap / Known Issues

| Priority | Item | Status |
|---|---|---|
| ✅ Done | Duplicate question prevention (SHA-256 hash) | Complete |
| ✅ Done | Question edit page with live preview | Complete |
| ✅ Done | Action menu (⋮) on question cards | Complete |
| ✅ Done | Image upload to replace inaccurate SVG diagrams | Complete |
| ✅ Done | Batch import feedback UX | Complete |
| 🟡 Planned | Better page naming (Import vs Solutions confusion) | Open |
| 🟡 Planned | Dashboard stats refresh after import | Open |
| 🟡 Planned | Table CSS polish | Open |
| 🟢 Nice-to-have | Student-facing search with keyboard shortcuts | Open |
| 🟢 Nice-to-have | Export questions as PDF | Open |

---

## 📄 License

This is a personal/educational project — no formal license. Feel free to fork and adapt.
