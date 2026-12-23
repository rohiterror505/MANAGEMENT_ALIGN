# aLIGN — Management Analytics Suite (160 Schools)

Executive-level comparative analytics dashboard for managing **160 schools across India** (North: 42 · East: 36 · South: 42 · West: 40), focused purely on **Marks-Wise**, **Competency-Wise**, and **Bloom’s Taxonomy Levels** reporting.

- **Live Demo:** https://rohiterror505.github.io/MANAGEMENT_ALIGN/
- **Repository:** https://github.com/rohiterror505/MANAGEMENT_ALIGN

---

## Core Design Principles

- **Management-only scope** across all 160 campuses (zero clutter, zero third-party trademarks, copyright-safe aLIGN branding)
- **Unified 5-stage structure** across every analytical view:
  | Stage | Classes | Common Subjects |
  | --- | --- | --- |
  | **Foundational** | Class 1–2 | Language, Hindi, Mathematics |
  | **Middle** | Class 3–5 | Language, Hindi, Mathematics, EVS |
  | **Preparatory** | Class 6–8 | Language, Hindi, Mathematics, Science, Social Science |
  | **Secondary** | Class 9–10 | Language, Hindi, Mathematics, Science, Social Science |
  | **Senior Secondary** | Class 11–12 | Language, Mathematics, Physics, Chemistry |
- **No social-group (SC/ST/OBC) or co-curricular clutter** — focused strictly on **Marks**, **Competencies**, and **Bloom’s Taxonomy**
- **Consistent filters everywhere** — Stage, Class, Subject, and Zone (`All India Zones (160)` or individual Zone)
- **Full 160-school visibility** across tables, maps, and charts (no arbitrary row truncation)
- **Interactive 4-Band Split Bars** — click any colored bar to toggle exact percentages:
  - `0–40%` Need Improvement (`#ef4444`)
  - `41–60%` Adequate (`#f59e0b`)
  - `61–80%` Good (`#3b82f6`)
  - `81–100%` Excellent (`#10b981`)

---

## Dashboard Views (6)

### 1. Executive Overview
- 5 Marks & Competency KPIs (`Active Schools`, `Total Students`, `Scoped Academic Avg`, `Need Improvement <40%`, `Higher-Order Ratio`)
- `Zone-Wise Marks & Competency Matrix` (click any zone row to jump to India Map)
- `Top & Priority 5` watchlists (click to pin for comparison)
- Full searchable, sortable, CSV-exportable `School Table` (all 160 schools)

### 2. Marks-Wise Analysis
Three focused tabs inside a single view:
- **`Subjects Overview`:** Color-coded common subject cards showing **Group Avg (160)** (or `<Zone>` vs. `Group Avg`), **By Gender**, **By Location**, and **By Board**, with full drill-down: **Stage → Subject → Class → Problem Schools**
- **`4-Band Ranking`:** Two-column diverging **Butterfly Scale** (`#1–#80` left, `#81–#160` right), `Best First` / `Worst First`, `Butterfly` / `List` mode, hover tooltips, search, pin-to-compare, and CSV export
- **`0% Growth Ratio`:** Growth KPIs (`Growing`, `Flat`, `Declining`, `Mean Growth`), 9-bin histogram around `0%` origin, and diverging lollipop rows across all 160 schools

### 3. Competency-Wise
- 5-stage selector + **Class** & **Zone** dropdowns + color-coded **Subject** pills
- Colored subject banner with **`Select Competency`** dropdown (`C-1.1`, `C-1.2`, ...)
- **At-a-glance bar chart** (click any competency bar to switch focus) + **Descriptor comparison bar**
- 3 drill-down modes: **`4-Band Scale`** (Butterfly), **`By Zone`**, and **`Problem Schools`** (full 160-school table with clickable 4-band split bars & CSV export)

### 4. Bloom’s Levels
- Same clean stage, class, subject, and zone workflow across all 6 Bloom’s Taxonomy levels:
  - **LOTS:** `Remember`, `Understand`
  - **HOTS:** `Apply`, `Analyze`, `Evaluate`, `Create`
- Live **`LOTS Avg`** and **`HOTS Avg`** badges, clickable overview bar chart, descriptor bar, and **`4-Band Scale`** / **`By Zone`** / **`Problem Schools`** drill-downs

### 5. India Map Explorer
- Interactive SVG map of India (`@svg-maps/india`) with **Stage**, **Class**, **Subject**, **Zone/Heatmap toggle**, and **Metric** dropdown (`Marks Avg`, `At-Risk <40%`, `Excellent 81–100%`, `YoY Growth`)
- Selecting a metric automatically switches the map into **Heatmap** mode
- Clicking any Zone or State filters all 160 school cards (each with clickable 4-band split bars and pin-to-compare)
- **`Zone Chart`** tab comparing North, East, South, and West against the Group Average

### 6. Compare Schools
Compare up to **4 pinned schools** side-by-side across **3 modes**:
- **`Marks-Wise`:** Common subject bar chart, 100% stacked 4-band distribution, Boys vs. Girls chart, scorecard table, and insights
- **`Competency-Wise`:** Subject competency grouped bars, color-coded scorecard with clickable 4-band bars, and insights
- **`Bloom’s Levels`:** 6-level grouped bars, LOTS/HOTS scorecard with clickable 4-band bars, and insights
- Quick presets: `Zone Toppers (4)`, `Top 2 vs Lowest`, `Highest <40% Risk`

---

## Project Structure

```text
src/
├── App.tsx                         # Shell, navigation, global state & pins
├── assets/
│   └── align-logo.png              # Official aLIGN logo
├── data/
│   ├── benchmarks.ts               # Zone colors, state-to-zone mapping, subjects
│   ├── schoolsData.ts              # Deterministic 160-school synthetic dataset
│   └── stages.ts                   # 5-stage curriculum & competency code catalog
├── types/
│   └── school.ts                   # TypeScript interfaces & ActiveView union
├── utils/
│   ├── academicScope.ts            # Grade + common-subject weighting helpers
│   ├── analytics.ts                # Formatting, averages & CSV export helpers
│   └── stageAnalytics.ts           # Stage/Class/Subject Marks, Competency & Bloom's logic
└── components/
    ├── AlignLogo.tsx
    ├── CompareTray.tsx
    ├── CompareView.tsx
    ├── CompetencyWiseView.tsx
    ├── BloomsLevelsView.tsx
    ├── ExecutiveOverview.tsx
    ├── FourBandBar.tsx             # Click-to-reveal 4-band percentage bar
    ├── IndiaMapExplorer.tsx
    ├── MarksWisePanels.tsx         # 4-Band Butterfly Scale & 0% Growth Ratio
    ├── MarksWiseView.tsx
    ├── ScientificScopeBar.tsx
    ├── Sidebar.tsx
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

- **`main`** contains the full source code.
- **`gh-pages`** contains the compiled production bundle (`dist/`).
- Live URL: https://rohiterror505.github.io/MANAGEMENT_ALIGN/

© sanskrit-e-solutions · aLIGN Management Suite
