# ALIGN — Management Analytics Suite (160 Schools)

Executive multi-school comparative analytics dashboard for **160 K–12 campuses across India** (North, East, South, and West zones), built with React, TypeScript, Vite, Tailwind CSS, Recharts, and `@svg-maps/india`.

## Reports Included
1. **Executive Overview** — Portfolio KPIs, Zone-Wise Performance Matrix, Balance Matrix preview, Bloom’s Taxonomy Question Bank Analytics, live Executive Insights, and searchable CSV-exportable 160-school League Table.
2. **India Map Explorer** — Interactive SVG map of India with clickable North / East / South / West hubs and states, Zone vs. Heatmap view, regional insights, and one-click pin-to-compare.
3. **Balance Matrix (2×2)** — Academic Avg (`%`) vs. Co-Curricular Avg (`%`) split at the live Group Average with YoY Cycle Shift arrows, bubble sizing, and 6-pillar activity breakdown.
4. **Threshold & Growth** — Uncluttered two-tab view featuring the **40% Origin Performance Scale** (`<40%` Critical, `40–60%` Adequate, `61–80%` Good, `81–100%` Excellent) and the **0% Origin Growth Ratio Scale**.
5. **Core Competency (Bloom’s Taxonomy)** — Grade 3, 6, and 9 mastery across *Remember*, *Understand*, *Apply*, *Analyze*, *Evaluate*, and *Create* (LOTS vs. HOTS), Zone × Level heatmap, and location-tier progression.
6. **Compare Schools** — Pin 2–4 campuses from any zone (with one-click presets) for a 5-Pillar Strategic Radar, Marks Range Distribution, Co-Curricular comparison, and executive scorecard.

## Local Development
```bash
npm install
npm run dev
```

## Production Build & GitHub Pages Hosting
Automatically built and deployed via `.github/workflows/deploy.yml` on every push to `main`.
