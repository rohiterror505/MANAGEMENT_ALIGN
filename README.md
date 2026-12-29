# aLIGN × Aide et Action — Management Analytics Suite (160 Schools)

Executive-level comparative analytics dashboard built on the **aLIGN** platform to support **Aide et Action**’s mission of equitable, quality education across **160 schools in India** (North: 42 · East: 36 · South: 42 · West: 40).

The suite enables leadership to monitor **academic learning outcomes**, **competency mastery**, **Bloom’s Taxonomy higher-order thinking**, and **equity indicators** (`Gender`, `Category: SC / ST / OBC / General`, and `Board`) across every stage and campus.

- **Live Demo:** https://rohiterror505.github.io/MANAGEMENT_ALIGN/
- **Repository:** https://github.com/rohiterror505/MANAGEMENT_ALIGN

---

## Aligned with Aide et Action’s Priorities

- **Equity & Inclusion Monitoring:** Tracks student performance across **By Gender** (`Boys` vs. `Girls`), **By Category** (`SC`, `ST`, `OBC`, `General`), and **By Board** (`State`, `ICSE`, `CBSE`) for every common subject and learning stage.
- **Early Identification of At-Risk Learners:** Highlights schools and subjects with elevated `<40%` (*Need Improvement*) shares so targeted remedial support can be directed where it matters most.
- **Unified 5-Stage Learning Framework:**
  | Stage | Classes | Common Subjects |
  | --- | --- | --- |
  | **Foundational** | Class 1–2 | Language, Hindi, Mathematics |
  | **Middle** | Class 3–5 | Language, Hindi, Mathematics, EVS |
  | **Preparatory** | Class 6–8 | Language, Hindi, Mathematics, Science, Social Science |
  | **Secondary** | Class 9–10 | Language, Hindi, Mathematics, Science, Social Science |
  | **Senior Secondary** | Class 11–12 | Language, Mathematics, Physics, Chemistry |
- **Full 160-School Transparency:** Every table, map, ranking, and drill-down displays all 160 schools without hidden truncation.
- **Interactive 4-Band Split Bars:** Click any colored band bar to reveal exact percentages:
  - `0–40%` Need Improvement (`#ef4444`)
  - `41–60%` Adequate (`#f59e0b`)
  - `61–80%` Good (`#3b82f6`)
  - `81–100%` Excellent (`#10b981`)
- **Top-Right Descriptors (`i`) Drawer:** Built-in slide-over guide explaining every active view, the 4-band scale, all 5 learning stages, and Bloom’s cognitive levels in plain English.

---

## Sidebar Navigation Architecture

Matches the unified **aLIGN** portal navigation with nested vertical tree lines and active stage indicators:

```text
Dashboard                  → Executive Overview (KPIs, Zone Matrix, 160-School Table)
Users                      → Portal module preview
Student details            → Portal module preview
Question report            → Portal module preview
Assessment                 → Create questions · View my questions · Review questions ·
                             Design test papers · View test papers
Question bank              → Portal module preview
Report
  ├── Management report
  │     ├── Marks-Wise Analysis
  │     │     ├── Foundational (1–2)
  │     │     ├── Middle (3–5)
  │     │     ├── Preparatory (6–8)
  │     │     ├── Secondary (9–10)
  │     │     ├── Senior Secondary (11–12)
  │     │     └── India Map (160) → 5 stages
  │     ├── Competency-Wise
  │     │     ├── Foundational (1–2)
  │     │     ├── Middle (3–5)
  │     │     ├── Preparatory (6–8)
  │     │     ├── Secondary (9–10)
  │     │     ├── Senior Secondary (11–12)
  │     │     └── India Map (160) → 5 stages
  │     ├── Bloom’s Levels
  │     │     ├── Foundational (1–2)
  │     │     ├── Middle (3–5)
  │     │     ├── Preparatory (6–8)
  │     │     ├── Secondary (9–10)
  │     │     ├── Senior Secondary (11–12)
  │     │     └── India Map (160) → 5 stages
  │     └── Compare Schools
  │           └── Foundational · Middle · Preparatory · Secondary · Senior Secondary
  ├── Principal report     → Portal module preview
  ├── Teacher report       → Portal module preview
  └── Student lookup       → Portal module preview
Settings                   → Profile · Academic Year · Permissions
Theme / Notifications / Logout
```

---

## Core Analytical Modules

### 1. Executive Overview (`Dashboard`)
- 5 key management KPIs: `Active Schools`, `Total Students`, `Scoped Academic Avg`, `Need Improvement <40%`, and `Higher-Order Ratio`
- `Zone-Wise Marks & Competency Matrix` (click any zone row to jump to the India Map)
- `Top & Priority 5` watchlists with one-click pin-to-compare
- Full searchable, sortable, CSV-exportable table of all 160 schools

### 2. Marks-Wise Analysis
Three focused views synced with the active sidebar stage:
- **`Subjects Overview`:** Luminous color-coded subject cards featuring a **4-panel grid**:
  - **Overall Performance** (`Group Avg (160)` or `<Zone>` vs. `Group Avg`)
  - **By Gender** (`Boys` vs. `Girls`)
  - **By Category** (`SC`, `ST`, `OBC`, `General`)
  - **By Board** (`State`, `ICSE`, `CBSE`)
  - Full drill-down: **Stage → Subject → Class → Problem Schools**
- **`4-Band Ranking`:** Two-column diverging **Butterfly Scale** (`#1–#80` left, `#81–#160` right), `Best First` / `Worst First`, `Butterfly` / `List` mode, search, pin-to-compare, and CSV export
- **`0% Growth Ratio`:** Growth KPIs (`Growing`, `Flat`, `Declining`, `Mean Growth`), 9-bin histogram around `0%` origin, and diverging lollipop rows across all 160 schools

### 3. Competency-Wise
- Synced with the active **stage** from the sidebar, plus **Class**, **Zone**, and color-coded **Subject** pills
- **`Select Competency`** dropdown (`C-1.1`, `C-1.2`, ...) with clickable at-a-glance bar chart and descriptor bar
- 3 drill-down modes: **`4-Band Scale`** (Butterfly), **`By Zone`**, and **`Problem Schools`** (full 160-school table with clickable 4-band bars & CSV export)

### 4. Bloom’s Levels
- Same stage, class, subject, and zone workflow across all 6 Bloom’s Taxonomy levels:
  - **LOTS:** `Remember`, `Understand`
  - **HOTS:** `Apply`, `Analyze`, `Evaluate`, `Create`
- Live **`LOTS Avg`** and **`HOTS Avg`** badges, clickable overview bar chart, descriptor bar, and **`4-Band Scale`** / **`By Zone`** / **`Problem Schools`** drill-downs

### 5. Integrated India Map Explorer (3 Modes)
- Available directly under **Marks-Wise**, **Competency-Wise**, and **Bloom’s Levels** in the sidebar — with all 5 stages nested under each map entry
- Interactive SVG map of India (`@svg-maps/india`) with **Mode switcher** (`Marks` / `Competency` / `Bloom’s`), **Class**, **Subject**, **Zone/Heatmap toggle**, and **Metric** selector (`Marks Avg`, `At-Risk <40%`, `Excellent 81–100%`, `YoY Growth`)
- Clicking any Zone or State filters all 160 school cards (each with clickable 4-band bars and pin-to-compare)

### 6. Compare Schools (Stage-Synced)
Compare up to **4 pinned schools** side-by-side across **3 modes** and **5 sidebar-synced stages**:
- **`Marks-Wise`:** Common subject bars, 100% stacked 4-band distribution, Boys vs. Girls, scorecard table, and insights
- **`Competency-Wise`:** Subject competency grouped bars, color-coded scorecard with clickable 4-band bars, and insights
- **`Bloom’s Levels`:** 6-level grouped bars, LOTS/HOTS scorecard with clickable 4-band bars, and insights
- Quick presets: `Zone Toppers (4)`, `Top 2 vs Lowest`, `Highest <40% Risk`

---

## Project Structure

```text
src/
├── App.tsx                         # Shell, top utility bar, synced stage/map state & pins
├── index.css                       # Global theme, card surfaces & animations
├── assets/
│   └── align-logo.png              # Official aLIGN logo
├── data/
│   ├── benchmarks.ts               # Zone colors, state-to-zone mapping, subjects
│   ├── schoolsData.ts              # Deterministic 160-school dataset
│   └── stages.ts                   # 5-stage curriculum, luminous subject palette & competencies
├── types/
│   └── school.ts                   # TypeScript interfaces & ActiveView union
├── utils/
│   ├── academicScope.ts            # Grade + common-subject weighting helpers
│   ├── analytics.ts                # Formatting, averages & CSV export helpers
│   └── stageAnalytics.ts           # Stage/Class/Subject Marks, Category, Competency & Bloom's logic
└── components/
    ├── AlignLogo.tsx
    ├── BloomsLevelsView.tsx
    ├── CompareTray.tsx
    ├── CompareView.tsx
    ├── CompetencyWiseView.tsx
    ├── DescriptorsDrawer.tsx       # Top-right (i) Descriptors & Guide slide-over drawer
    ├── ExecutiveOverview.tsx
    ├── FourBandBar.tsx             # Click-to-reveal 4-band percentage bar
    ├── IndiaMapExplorer.tsx        # 3-mode India SVG map explorer
    ├── MarksWisePanels.tsx         # 4-Band Butterfly Scale & 0% Growth Ratio
    ├── MarksWiseView.tsx
    ├── ScientificScopeBar.tsx
    ├── Sidebar.tsx                 # Full aLIGN tree sidebar with nested stages & maps
    └── ViewTabs.tsx
```

---

## Tech Stack

- **React 18** + **TypeScript** + **Vite 6**
- **Tailwind CSS v4**
- **Recharts** (bar charts, stacked 4-band charts, histograms, tooltips)
- **`@svg-maps/india`** (interactive India SVG map)
- **`lucide-react`** (icons)

---

## Local Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

*(Note: `vite.config.ts` sets `base: '/MANAGEMENT_ALIGN/'` for GitHub Pages deployment, so locally open `http://localhost:5173/MANAGEMENT_ALIGN/`.)*

---

## Deployment

- **`main`** contains the full source code and documentation.
- **`gh-pages`** contains the compiled production bundle (`dist/`).
- **Live URL:** https://rohiterror505.github.io/MANAGEMENT_ALIGN/

© sanskrit-e-solutions · aLIGN Management Suite for Aide et Action
