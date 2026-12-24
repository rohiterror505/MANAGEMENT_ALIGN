import React, { useEffect } from 'react';
import { X, Info, Layers, Brain, BarChart3, Lightbulb, BookOpen, Award, Map as MapIcon, GitCompareArrows, LayoutGrid } from 'lucide-react';
import { ActiveView } from '../types/school';
import { LEARNING_STAGES } from '../data/stages';
import { BLOOM_LEVEL_DEFS } from '../utils/stageAnalytics';

interface DescriptorsDrawerProps {
  open: boolean;
  onClose: () => void;
  activeView: ActiveView;
}

const VIEW_GUIDES: Record<ActiveView, { title: string; icon: React.FC<{ className?: string }>; summary: string; bullets: string[] }> = {
  overview: {
    title: 'Executive Overview',
    icon: LayoutGrid,
    summary: 'High-level management snapshot scoped to the selected Class, Common Subjects, and Zone.',
    bullets: [
      'KPI cards summarize active campuses, total students, scoped Academic Avg, <40% Need Improvement pool, and Bloom’s HOTS Ratio.',
      'Click any row in the Zone-Wise Matrix to jump straight to that zone on the India Map.',
      'School Table lists all 160 campuses—search, sort, pin up to 4 for comparison, or export CSV.',
    ],
  },
  marks: {
    title: 'Marks-Wise Analysis',
    icon: BookOpen,
    summary: 'Compare common subjects across 5 learning stages with full drill-down to problem schools.',
    bullets: [
      'Subjects Overview shows Group Avg (160) (or Zone vs. Group Avg), Gender, Location, and Board breakdowns.',
      'Click any Subject card to drill down: Stage → Subject → Class → Ranked Problem Schools.',
      '4-Band Ranking displays the diverging Butterfly Scale (#1–#80 left, #81–#160 right) ordered by least 0–40% risk.',
      '0% Growth Ratio tracks year-over-year improvement across all 160 schools around the 0% origin.',
    ],
  },
  competency: {
    title: 'Competency-Wise',
    icon: Award,
    summary: 'Inspect mastery across specific curriculum competency codes (C-1.1, C-1.2, ...) by Stage, Class, and Subject.',
    bullets: [
      'Click any bar in the At-a-Glance chart or use the Select Competency dropdown to switch the active code.',
      '4-Band Scale ranks all 160 schools on that exact competency code with Best First / Worst First toggles.',
      'By Zone compares North, East, South, and West; Problem Schools lists all campuses ranked lowest first.',
    ],
  },
  blooms: {
    title: 'Bloom’s Levels',
    icon: Brain,
    summary: 'Evaluate cognitive progression from Recall (Remember) to Original Synthesis (Create).',
    bullets: [
      'LOTS (Lower-Order Thinking Skills) groups Remember & Understand; HOTS groups Apply, Analyze, Evaluate & Create.',
      'Click any level bar to inspect its plain-English descriptor and compare all 160 schools using the 4-Band Scale.',
      'Filter by Stage, Class, Subject, and Zone to pinpoint where higher-order reasoning drops sharpest.',
    ],
  },
  map: {
    title: 'India Map Explorer',
    icon: MapIcon,
    summary: 'Geospatial view of all 160 campuses synchronized to Stage, Class, and Subject.',
    bullets: [
      'Click any State or Zone hub to filter the school directory on the right.',
      'Picking any Metric (Marks Avg, At-Risk <40%, Excellent 81–100%, YoY Growth) auto-switches the map to Heatmap mode.',
      'Click any 4-band split bar inside a school card to toggle exact percentage pills.',
    ],
  },
  compare: {
    title: 'Compare Schools',
    icon: GitCompareArrows,
    summary: 'Side-by-side head-to-head comparison for up to 4 pinned campuses across all 3 frameworks.',
    bullets: [
      'Switch between Marks-Wise, Competency-Wise, and Bloom’s Levels modes with unified Stage, Class, and Subject filters.',
      'Use quick presets (Zone Toppers, Top 2 vs Lowest, Highest <40% Risk) or pin any school from other views.',
      'Every scorecard includes clickable 4-band split bars and live comparison insights.',
    ],
  },
};

const BAND_DESCRIPTORS = [
  { label: '0–40% · Need Improvement', color: '#ef4444', bg: '#fef2f2', border: '#fecaca', desc: 'Priority students requiring targeted foundational remediation and close campus follow-up.' },
  { label: '41–60% · Adequate', color: '#f59e0b', bg: '#fffbeb', border: '#fde68a', desc: 'Basic grasp achieved; structured practice and concept reinforcement lift students into Good.' },
  { label: '61–80% · Good', color: '#3b82f6', bg: '#eff6ff', border: '#bfdbfe', desc: 'Solid proficiency across core ideas; ready for deeper application and reasoning tasks.' },
  { label: '81–100% · Excellent', color: '#10b981', bg: '#ecfdf5', border: '#a7f3d0', desc: 'Strong mastery demonstrating confident understanding and higher-order problem solving.' },
];

export const DescriptorsDrawer: React.FC<DescriptorsDrawerProps> = ({ open, onClose, activeView }) => {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const guide = VIEW_GUIDES[activeView];
  const GuideIcon = guide.icon;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Dashboard Descriptors and Guide">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/35 backdrop-blur-[2px] animate-fade-in"
        onClick={onClose}
      />

      {/* Slide-over Panel */}
      <aside className="relative z-10 w-full max-w-[440px] h-full bg-white shadow-2xl border-l border-slate-200 flex flex-col animate-slide-in-right">
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-[#0c3b80] to-[#114b9e] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center">
              <Info className="w-4 h-4 text-white" />
            </div>
            <div>
              <h2 className="text-sm font-extrabold tracking-tight">Descriptors &amp; Report Guide</h2>
              <p className="text-[11px] text-blue-100">Plain-English reference for all aLIGN indicators</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/15 text-blue-100 hover:text-white transition-colors"
            aria-label="Close descriptors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
          {/* Active View Guide */}
          <section className="rounded-xl border border-blue-200 bg-blue-50/50 p-4">
            <div className="flex items-center gap-2 text-[#114b9e] font-extrabold text-[13px]">
              <GuideIcon className="w-4 h-4 shrink-0" />
              <span>Current View: {guide.title}</span>
            </div>
            <p className="text-slate-600 mt-1.5 leading-relaxed">{guide.summary}</p>
            <ul className="mt-2.5 space-y-1.5 text-slate-700 list-disc pl-4 leading-relaxed">
              {guide.bullets.map((b, i) => (
                <li key={i}>{b}</li>
              ))}
            </ul>
          </section>

          {/* 4-Band Performance Descriptors */}
          <section>
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-2.5">
              <BarChart3 className="w-3.5 h-3.5 text-[#114b9e]" />
              4-Band Performance Scale Descriptors
            </div>
            <div className="space-y-2">
              {BAND_DESCRIPTORS.map((b) => (
                <div
                  key={b.label}
                  className="rounded-xl border p-3"
                  style={{ backgroundColor: b.bg, borderColor: b.border }}
                >
                  <div className="flex items-center gap-2 font-extrabold text-slate-900">
                    <span className="w-3 h-3 rounded-[3px] border border-slate-700 shrink-0" style={{ backgroundColor: b.color }} />
                    <span>{b.label}</span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">{b.desc}</p>
                </div>
              ))}
            </div>
          </section>

          {/* 5-Stage Framework */}
          <section>
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-2.5">
              <Layers className="w-3.5 h-3.5 text-[#f97316]" />
              5-Stage Curriculum Structure
            </div>
            <div className="rounded-xl border border-slate-200 overflow-hidden">
              <table className="w-full text-left border-collapse text-[11px]">
                <thead className="bg-slate-100 text-slate-700">
                  <tr>
                    <th className="py-2 px-3 font-bold">Stage</th>
                    <th className="py-2 px-2 font-bold">Classes</th>
                    <th className="py-2 px-3 font-bold">Common Subjects</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {LEARNING_STAGES.map((st) => (
                    <tr key={st.id}>
                      <td className="py-2 px-3 font-bold text-slate-800 whitespace-nowrap">{st.shortLabel}</td>
                      <td className="py-2 px-2 text-slate-600 whitespace-nowrap">{st.gradeRange}</td>
                      <td className="py-2 px-3 text-slate-600">{st.subjects.map((s) => s.label).join(', ')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Bloom's Taxonomy Descriptors */}
          <section>
            <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-2.5">
              <Brain className="w-3.5 h-3.5 text-violet-600" />
              Bloom’s Taxonomy Levels (LOTS → HOTS)
            </div>
            <div className="grid grid-cols-1 gap-2">
              {BLOOM_LEVEL_DEFS.map((b) => (
                <div key={b.key} className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 font-bold text-slate-900">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: b.color }} />
                      {b.label}
                    </div>
                    <p className="text-[11px] text-slate-600 mt-0.5">{b.desc}</p>
                  </div>
                  <span
                    className={`px-1.5 py-0.5 rounded text-[9.5px] font-extrabold shrink-0 ${
                      b.tier === 'HOTS' ? 'bg-violet-100 text-violet-700' : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {b.tier}
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Quick Tips */}
          <section className="rounded-xl border border-amber-200 bg-amber-50/60 p-3.5">
            <div className="flex items-center gap-1.5 text-amber-800 font-extrabold text-[11.5px] mb-1.5">
              <Lightbulb className="w-3.5 h-3.5" />
              Quick Navigation Tips
            </div>
            <ul className="space-y-1 text-[11px] text-slate-700 list-disc pl-4 leading-relaxed">
              <li><b>Group Avg (160)</b> is the student-weighted baseline across all 160 schools; select any Zone to compare it side-by-side.</li>
              <li><b>Click any 4-Band split bar</b> inside tables or map cards to toggle exact percentage pills.</li>
              <li><b>Click a school row</b> anywhere to pin it (up to 4) into the floating Compare Tray.</li>
            </ul>
          </section>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-[11px] text-slate-500 shrink-0">
          <span>Press <kbd className="px-1.5 py-0.5 rounded bg-white border border-slate-300 text-slate-700 font-semibold">Esc</kbd> to close</span>
          <button
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg bg-[#114b9e] hover:bg-[#0c3b80] text-white font-bold transition-colors"
          >
            Got it
          </button>
        </div>
      </aside>
    </div>
  );
};
