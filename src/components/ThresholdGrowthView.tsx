import React, { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
  Cell,
} from 'recharts';
import {
  AlertTriangle,
  CheckSquare,
  Square,
  SlidersHorizontal,
  TrendingUp,
  TrendingDown,
  Minus,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { School, Zone } from '../types/school';
import { ZONE_COLORS } from '../data/benchmarks';
import { avg, round1, ZONES } from '../utils/analytics';
import { buildThresholdInsights } from '../utils/insights';
import { InsightsPanel } from './InsightsPanel';

interface ThresholdGrowthViewProps {
  schools: School[];
  pinnedIds: string[];
  onTogglePin: (id: string) => void;
}

type ActiveScaleTab = 'performance' | 'growth';
type ScoreMetric = 'academicScore' | 'compositeScore' | 'coCurricularScore';
type PerformanceBand = 'critical' | 'adequate' | 'good' | 'excellent';
type ScoreFocus = 'atrisk' | 'bottom15' | 'top15' | 'all';
type GrowthFocus = 'extremes' | 'declining' | 'growing' | 'flat' | 'all';

const BAND_META: Record<
  PerformanceBand,
  { label: string; short: string; range: string; color: string; bg: string; border: string; text: string }
> = {
  critical: {
    label: 'Below 40% (Critical)',
    short: 'Critical',
    range: '< 40%',
    color: '#ef4444',
    bg: '#fef2f2',
    border: '#fecaca',
    text: '#b91c1c',
  },
  adequate: {
    label: 'Adequate',
    short: 'Adequate',
    range: '40–60%',
    color: '#f59e0b',
    bg: '#fffbeb',
    border: '#fde68a',
    text: '#b45309',
  },
  good: {
    label: 'Good',
    short: 'Good',
    range: '61–80%',
    color: '#2563eb',
    bg: '#eff6ff',
    border: '#bfdbfe',
    text: '#1d4ed8',
  },
  excellent: {
    label: 'Excellent',
    short: 'Excellent',
    range: '81–100%',
    color: '#10b981',
    bg: '#ecfdf5',
    border: '#a7f3d0',
    text: '#047857',
  },
};

function getBand(score: number): PerformanceBand {
  if (score < 40) return 'critical';
  if (score <= 60) return 'adequate';
  if (score <= 80) return 'good';
  return 'excellent';
}

const PAGE_SIZE = 15;

export const ThresholdGrowthView: React.FC<ThresholdGrowthViewProps> = ({
  schools,
  pinnedIds,
  onTogglePin,
}) => {
  const [activeTab, setActiveTab] = useState<ActiveScaleTab>('performance');
  const [zoneFilter, setZoneFilter] = useState<Zone | 'All'>('All');
  const [scoreMetric, setScoreMetric] = useState<ScoreMetric>('academicScore');
  const [bandFilter, setBandFilter] = useState<PerformanceBand | 'all'>('all');
  const [scoreFocus, setScoreFocus] = useState<ScoreFocus>('atrisk');
  const [scorePage, setScorePage] = useState(0);

  const [growthFocus, setGrowthFocus] = useState<GrowthFocus>('extremes');
  const [growthPage, setGrowthPage] = useState(0);

  const scopedSchools = useMemo(
    () => (zoneFilter === 'All' ? schools : schools.filter((s) => s.zone === zoneFilter)),
    [schools, zoneFilter]
  );

  // ================= PERFORMANCE (40% ORIGIN) =================
  const rankedByScore = useMemo(
    () => [...scopedSchools].sort((a, b) => b[scoreMetric] - a[scoreMetric]),
    [scopedSchools, scoreMetric]
  );

  const bandCounts = useMemo(() => {
    const c: Record<PerformanceBand, number> = { critical: 0, adequate: 0, good: 0, excellent: 0 };
    rankedByScore.forEach((s) => {
      c[getBand(s[scoreMetric])] += 1;
    });
    return c;
  }, [rankedByScore, scoreMetric]);

  // Clean 10%-bucket histogram around the 40% origin (only 8 spacious columns!)
  const scoreHistogram = useMemo(() => {
    const bins = [
      { label: '25–30%', min: 0, max: 30, color: '#dc2626', band: 'critical' as PerformanceBand },
      { label: '30–35%', min: 30, max: 35, color: '#ef4444', band: 'critical' as PerformanceBand },
      { label: '35–40%', min: 35, max: 40, color: '#f87171', band: 'critical' as PerformanceBand },
      { label: '40–50%', min: 40, max: 50, color: '#f59e0b', band: 'adequate' as PerformanceBand },
      { label: '50–60%', min: 50, max: 60, color: '#fbbf24', band: 'adequate' as PerformanceBand },
      { label: '60–70%', min: 60, max: 70, color: '#3b82f6', band: 'good' as PerformanceBand },
      { label: '70–80%', min: 70, max: 80, color: '#2563eb', band: 'good' as PerformanceBand },
      { label: '80–90%', min: 80, max: 90, color: '#10b981', band: 'excellent' as PerformanceBand },
      { label: '90–100%', min: 90, max: 101, color: '#059669', band: 'excellent' as PerformanceBand },
    ];
    return bins.map((b) => ({
      ...b,
      count: rankedByScore.filter((s) => {
        const v = s[scoreMetric];
        return v >= b.min && v < b.max;
      }).length,
    }));
  }, [rankedByScore, scoreMetric]);

  // Clean focused subset for the diverging lollipop chart (NEVER 160 crammed bars!)
  const scoreLollipopRows = useMemo(() => {
    const base =
      bandFilter !== 'all'
        ? rankedByScore.filter((s) => getBand(s[scoreMetric]) === bandFilter)
        : rankedByScore;

    if (bandFilter !== 'all') {
      return base.slice(0, PAGE_SIZE);
    }
    if (scoreFocus === 'atrisk') {
      // Every school <40% PLUS the closest borderline schools up to 15 rows total
      const below = rankedByScore.filter((s) => s[scoreMetric] < 40);
      const borderline = [...rankedByScore]
        .filter((s) => s[scoreMetric] >= 40)
        .sort((a, b) => a[scoreMetric] - b[scoreMetric])
        .slice(0, Math.max(6, PAGE_SIZE - below.length));
      return [...borderline.reverse(), ...below].sort((a, b) => b[scoreMetric] - a[scoreMetric]);
    }
    if (scoreFocus === 'bottom15') {
      return rankedByScore.slice(-PAGE_SIZE);
    }
    if (scoreFocus === 'top15') {
      return rankedByScore.slice(0, PAGE_SIZE);
    }
    const start = scorePage * PAGE_SIZE;
    return rankedByScore.slice(start, start + PAGE_SIZE);
  }, [rankedByScore, bandFilter, scoreFocus, scorePage, scoreMetric]);

  const totalScorePages = Math.max(1, Math.ceil(rankedByScore.length / PAGE_SIZE));

  // ================= GROWTH (0% ORIGIN) =================
  const rankedByGrowth = useMemo(
    () => [...scopedSchools].sort((a, b) => b.yoyGrowth - a.yoyGrowth),
    [scopedSchools]
  );

  const growthStats = useMemo(() => {
    const growing = scopedSchools.filter((s) => s.yoyGrowth > 0).length;
    const flat = scopedSchools.filter((s) => s.yoyGrowth >= -1 && s.yoyGrowth <= 1).length;
    const declining = scopedSchools.filter((s) => s.yoyGrowth < 0).length;
    return {
      growing,
      flat,
      declining,
      mean: round1(avg(scopedSchools.map((s) => s.yoyGrowth))),
    };
  }, [scopedSchools]);

  // Clean 2%-bucket histogram around the 0% origin (only 9 spacious columns!)
  const growthHistogram = useMemo(() => {
    const bins = [
      { label: '−6 to −4%', min: -10, max: -4, color: '#dc2626' },
      { label: '−4 to −2%', min: -4, max: -2, color: '#ef4444' },
      { label: '−2 to 0%', min: -2, max: 0, color: '#f87171' },
      { label: '0 to +2%', min: 0, max: 2, color: '#6ee7b7' },
      { label: '+2 to +4%', min: 2, max: 4, color: '#34d399' },
      { label: '+4 to +6%', min: 4, max: 6, color: '#10b981' },
      { label: '+6 to +8%', min: 6, max: 8, color: '#059669' },
      { label: '+8 to +10%', min: 8, max: 10, color: '#047857' },
      { label: '+10 to +12%', min: 10, max: 20, color: '#065f46' },
    ];
    return bins.map((b) => ({
      ...b,
      count: rankedByGrowth.filter((s) => s.yoyGrowth >= b.min && s.yoyGrowth < b.max).length,
    }));
  }, [rankedByGrowth]);

  const growthLollipopRows = useMemo(() => {
    if (growthFocus === 'extremes') {
      const top = rankedByGrowth.slice(0, 8);
      const bottom = rankedByGrowth.slice(-8);
      return [...top, ...bottom].sort((a, b) => b.yoyGrowth - a.yoyGrowth);
    }
    if (growthFocus === 'declining') {
      return rankedByGrowth.filter((s) => s.yoyGrowth < 0).slice(-PAGE_SIZE).reverse();
    }
    if (growthFocus === 'growing') {
      return rankedByGrowth.filter((s) => s.yoyGrowth > 0).slice(0, PAGE_SIZE);
    }
    if (growthFocus === 'flat') {
      return rankedByGrowth.filter((s) => s.yoyGrowth >= -1 && s.yoyGrowth <= 1).slice(0, PAGE_SIZE);
    }
    const start = growthPage * PAGE_SIZE;
    return rankedByGrowth.slice(start, start + PAGE_SIZE);
  }, [rankedByGrowth, growthFocus, growthPage]);

  const totalGrowthPages = Math.max(1, Math.ceil(rankedByGrowth.length / PAGE_SIZE));

  const metricLabel =
    scoreMetric === 'academicScore'
      ? 'Academic Avg'
      : scoreMetric === 'compositeScore'
      ? 'Composite Avg'
      : 'Co-Curricular Avg';

  return (
    <div className="space-y-5">
      {/* Clean Header + Primary Tab Switch */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold text-[#114b9e] tracking-tight flex items-center gap-2">
            <SlidersHorizontal className="w-6 h-6 text-[#f97316]" />
            Threshold &amp; Growth View
          </h1>
          <p className="text-[13px] text-slate-500 mt-0.5">
            Clean two-step executive view: distribution at a glance, then readable ranked diverging bars
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex bg-white border border-slate-200 rounded-lg p-1 shadow-xs">
            <button
              onClick={() => setActiveTab('performance')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-bold transition-all ${
                activeTab === 'performance'
                  ? 'bg-[#114b9e] text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              40% Threshold Scale
            </button>
            <button
              onClick={() => setActiveTab('growth')}
              className={`px-3.5 py-1.5 rounded-md text-xs font-bold transition-all ${
                activeTab === 'growth'
                  ? 'bg-[#114b9e] text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              0% Growth Ratio
            </button>
          </div>

          <select
            value={zoneFilter}
            onChange={(e) => {
              setZoneFilter(e.target.value as Zone | 'All');
              setScorePage(0);
              setGrowthPage(0);
            }}
            className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 shadow-xs focus:outline-none"
          >
            <option value="All">Zone: All India ({schools.length})</option>
            {ZONES.map((z) => (
              <option key={z} value={z}>
                Zone: {z} ({schools.filter((s) => s.zone === z).length})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* ========================================================
          TAB 1: 40% PERFORMANCE SCALE (AIRY, UNCLUTTERED)
          ======================================================== */}
      {activeTab === 'performance' && (
        <div className="space-y-5">
          {/* Metric Selector + 100% Proportional Segmented Strip */}
          <div className="card-surface p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-[15.5px] font-bold text-[#114b9e]">
                  Portfolio Distribution Around 40% Origin — {metricLabel}
                </h2>
                <p className="text-xs text-slate-500">
                  Click any band below to filter the ranked chart
                </p>
              </div>
              <div className="inline-flex flex-wrap bg-slate-100 border border-slate-200 rounded-lg p-1 shrink-0">
                {(
                  [
                    { id: 'academicScore', label: 'Academic Avg' },
                    { id: 'compositeScore', label: 'Composite Avg' },
                    { id: 'coCurricularScore', label: 'Co-Curricular Avg' },
                  ] as { id: ScoreMetric; label: string }[]
                ).map((opt) => (
                  <button
                    key={opt.id}
                    onClick={() => {
                      setScoreMetric(opt.id);
                      setBandFilter('all');
                      setScorePage(0);
                    }}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                      scoreMetric === opt.id ? 'bg-white text-[#114b9e] shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Single Clean Proportional 100% Bar */}
            <div className="w-full h-11 rounded-xl overflow-hidden flex border border-slate-200 shadow-inner">
              {(['critical', 'adequate', 'good', 'excellent'] as PerformanceBand[]).map((b) => {
                const count = bandCounts[b];
                if (!count) return null;
                const pct = (count / scopedSchools.length) * 100;
                const meta = BAND_META[b];
                const active = bandFilter === b;
                return (
                  <button
                    key={b}
                    onClick={() => setBandFilter(active ? 'all' : b)}
                    style={{
                      width: `${pct}%`,
                      backgroundColor: meta.color,
                      opacity: bandFilter === 'all' || active ? 1 : 0.35,
                    }}
                    className="h-full flex items-center justify-center text-white font-bold text-xs transition-all hover:brightness-105 relative border-r border-white/40 last:border-r-0"
                    title={`${meta.label}: ${count} schools (${Math.round(pct)}%)`}
                  >
                    {pct >= 9 && (
                      <span className="truncate px-1.5">
                        {count} ({Math.round(pct)}%)
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* 4 Spacious Clickable Band Legends */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {(['critical', 'adequate', 'good', 'excellent'] as PerformanceBand[]).map((b) => {
                const meta = BAND_META[b];
                const count = bandCounts[b];
                const pct = scopedSchools.length ? Math.round((count / scopedSchools.length) * 100) : 0;
                const active = bandFilter === b;
                return (
                  <button
                    key={b}
                    onClick={() => setBandFilter(active ? 'all' : b)}
                    className={`rounded-xl border px-3.5 py-2.5 text-left transition-all flex items-center justify-between gap-2 ${
                      active ? 'ring-2 ring-offset-1 shadow-sm' : 'hover:shadow-xs'
                    }`}
                    style={{
                      backgroundColor: meta.bg,
                      borderColor: active ? meta.color : meta.border,
                    }}
                  >
                    <div>
                      <div className="text-[11px] font-extrabold uppercase tracking-wide" style={{ color: meta.text }}>
                        {meta.short}
                      </div>
                      <div className="text-[10.5px] text-slate-600">{meta.range}</div>
                    </div>
                    <div className="text-right">
                      <div className="text-[18px] font-extrabold text-slate-900 leading-none">{count}</div>
                      <div className="text-[10px] font-medium text-slate-500 mt-0.5">{pct}%</div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Clean 9-Column Histogram with Crisp 40% Origin Line */}
            <div className="pt-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                Score Distribution Histogram (Schools per Bucket)
              </div>
              <div className="h-[220px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={scoreHistogram} margin={{ top: 18, right: 16, left: -12, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fontWeight: 600, fill: '#334155' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                    <Tooltip formatter={(val: number) => [`${val} schools`, 'Count']} />
                    <ReferenceLine
                      x="40–50%"
                      stroke="#0f172a"
                      strokeWidth={2}
                      strokeDasharray="5 3"
                      position="start"
                      label={{
                        value: '40% ORIGIN →',
                        position: 'top',
                        fill: '#0f172a',
                        fontSize: 10.5,
                        fontWeight: 800,
                      }}
                    />
                    <Bar
                      dataKey="count"
                      radius={[6, 6, 0, 0]}
                      barSize={44}
                      className="cursor-pointer"
                      onClick={(d) => {
                        if (d && d.band) {
                          const b = d.band as PerformanceBand;
                          setBandFilter(bandFilter === b ? 'all' : b);
                        }
                      }}
                    >
                      {scoreHistogram.map((bin) => (
                        <Cell
                          key={bin.label}
                          fill={bin.color}
                          fillOpacity={bandFilter === 'all' || bandFilter === bin.band ? 0.92 : 0.25}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Spacious Ranked Diverging Lollipop Chart (Readable Names, Max 15 Rows) */}
          <div className="card-surface p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
              <div>
                <h2 className="text-[15.5px] font-bold text-[#114b9e] flex items-center gap-2">
                  {bandCounts.critical > 0 && scoreFocus === 'atrisk' && bandFilter === 'all' && (
                    <AlertTriangle className="w-4 h-4 text-rose-600" />
                  )}
                  Ranked Schools vs. 40% Origin Line
                </h2>
                <p className="text-xs text-slate-500">
                  {bandFilter !== 'all'
                    ? `Filtered to ${BAND_META[bandFilter].label} band (top ${scoreLollipopRows.length} shown)`
                    : scoreFocus === 'atrisk'
                    ? `All ${bandCounts.critical} schools below 40% plus nearest borderline campuses`
                    : scoreFocus === 'bottom15'
                    ? 'Lowest 15 campuses by rank'
                    : scoreFocus === 'top15'
                    ? 'Highest 15 campuses by rank'
                    : `Showing page ${scorePage + 1} of ${totalScorePages} (${PAGE_SIZE} schools per page)`}
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {bandFilter !== 'all' && (
                  <button
                    onClick={() => setBandFilter('all')}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
                  >
                    Clear Band Filter
                  </button>
                )}
                <div className="inline-flex flex-wrap bg-slate-100 border border-slate-200 rounded-lg p-1">
                  {(
                    [
                      { id: 'atrisk', label: 'Below 40% + Borderline' },
                      { id: 'bottom15', label: 'Bottom 15' },
                      { id: 'top15', label: 'Top 15' },
                      { id: 'all', label: 'All (Paged)' },
                    ] as { id: ScoreFocus; label: string }[]
                  ).map((f) => (
                    <button
                      key={f.id}
                      onClick={() => {
                        setScoreFocus(f.id);
                        setBandFilter('all');
                        setScorePage(0);
                      }}
                      className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all whitespace-nowrap ${
                        scoreFocus === f.id && bandFilter === 'all'
                          ? 'bg-white text-[#114b9e] shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <DivergingLollipopList
              rows={scoreLollipopRows.map((s) => ({
                school: s,
                rank: rankedByScore.findIndex((x) => x.id === s.id) + 1,
                value: s[scoreMetric],
                origin: 40,
                min: 20,
                max: 100,
                unit: '%',
                color: BAND_META[getBand(s[scoreMetric])].color,
                tag: BAND_META[getBand(s[scoreMetric])].short,
                tagBg: BAND_META[getBand(s[scoreMetric])].bg,
                tagText: BAND_META[getBand(s[scoreMetric])].text,
                tagBorder: BAND_META[getBand(s[scoreMetric])].border,
              }))}
              originLabel="40% Origin"
              pinnedIds={pinnedIds}
              onTogglePin={onTogglePin}
            />

            {scoreFocus === 'all' && bandFilter === 'all' && totalScorePages > 1 && (
              <PaginationBar
                page={scorePage}
                totalPages={totalScorePages}
                onPrev={() => setScorePage((p) => Math.max(0, p - 1))}
                onNext={() => setScorePage((p) => Math.min(totalScorePages - 1, p + 1))}
              />
            )}
          </div>
        </div>
      )}

      {/* ========================================================
          TAB 2: 0% GROWTH RATIO SCALE (AIRY, UNCLUTTERED)
          ======================================================== */}
      {activeTab === 'growth' && (
        <div className="space-y-5">
          <div className="card-surface p-5 space-y-4">
            <div>
              <h2 className="text-[15.5px] font-bold text-[#114b9e]">
                Growth Ratio Distribution Around 0% Origin
              </h2>
              <p className="text-xs text-slate-500">
                Year-over-year performance change across {scopedSchools.length} schools
              </p>
            </div>

            {/* Clean KPI Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-extrabold uppercase text-emerald-700 flex items-center gap-1">
                    <TrendingUp className="w-3.5 h-3.5" /> Growing
                  </div>
                  <div className="text-[10.5px] text-slate-600">Growth &gt; 0%</div>
                </div>
                <div className="text-[22px] font-extrabold text-slate-900">{growthStats.growing}</div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-extrabold uppercase text-slate-600 flex items-center gap-1">
                    <Minus className="w-3.5 h-3.5" /> Flat
                  </div>
                  <div className="text-[10.5px] text-slate-500">−1% to +1%</div>
                </div>
                <div className="text-[22px] font-extrabold text-slate-900">{growthStats.flat}</div>
              </div>

              <div className="rounded-xl border border-rose-200 bg-rose-50/70 px-4 py-3 flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-extrabold uppercase text-rose-700 flex items-center gap-1">
                    <TrendingDown className="w-3.5 h-3.5" /> Declining
                  </div>
                  <div className="text-[10.5px] text-slate-600">Growth &lt; 0%</div>
                </div>
                <div className="text-[22px] font-extrabold text-slate-900">{growthStats.declining}</div>
              </div>

              <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-extrabold uppercase text-[#114b9e]">Mean Growth</div>
                  <div className="text-[10.5px] text-slate-600">Network avg</div>
                </div>
                <div className={`text-[22px] font-extrabold ${growthStats.mean >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                  {growthStats.mean >= 0 ? '+' : ''}{growthStats.mean}%
                </div>
              </div>
            </div>

            {/* Clean 9-Column Growth Histogram */}
            <div className="h-[220px] pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={growthHistogram} margin={{ top: 18, right: 16, left: -12, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 10.5, fontWeight: 600, fill: '#334155' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip formatter={(val: number) => [`${val} schools`, 'Count']} />
                  <ReferenceLine
                    x="0 to +2%"
                    stroke="#0f172a"
                    strokeWidth={2}
                    strokeDasharray="5 3"
                    position="start"
                    label={{
                      value: '0% ORIGIN →',
                      position: 'top',
                      fill: '#0f172a',
                      fontSize: 10.5,
                      fontWeight: 800,
                    }}
                  />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]} barSize={44}>
                    {growthHistogram.map((bin) => (
                      <Cell key={bin.label} fill={bin.color} fillOpacity={0.92} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Spacious Ranked Growth Diverging Lollipop Chart */}
          <div className="card-surface p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
              <div>
                <h2 className="text-[15.5px] font-bold text-[#114b9e]">
                  Ranked Schools vs. 0% Growth Origin
                </h2>
                <p className="text-xs text-slate-500">
                  {growthFocus === 'extremes'
                    ? 'Side-by-side spotlight: 8 Fastest Growers vs. 8 Steepest Decliners'
                    : growthFocus === 'declining'
                    ? 'Steepest declining schools (<0%)'
                    : growthFocus === 'growing'
                    ? 'Fastest growing schools (>0%)'
                    : growthFocus === 'flat'
                    ? 'Flat / stagnant schools (−1% to +1%)'
                    : `Showing page ${growthPage + 1} of ${totalGrowthPages} (${PAGE_SIZE} schools per page)`}
                </p>
              </div>

              <div className="inline-flex bg-slate-100 border border-slate-200 rounded-lg p-1 flex-wrap">
                {(
                  [
                    { id: 'extremes', label: 'Top 8 vs Bottom 8' },
                    { id: 'declining', label: 'Declining (<0%)' },
                    { id: 'growing', label: 'Fastest Growers' },
                    { id: 'flat', label: 'Flat (±1%)' },
                    { id: 'all', label: 'All (Paged)' },
                  ] as { id: GrowthFocus; label: string }[]
                ).map((f) => (
                  <button
                    key={f.id}
                    onClick={() => {
                      setGrowthFocus(f.id);
                      setGrowthPage(0);
                    }}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all whitespace-nowrap ${
                      growthFocus === f.id ? 'bg-white text-[#114b9e] shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <DivergingLollipopList
              rows={growthLollipopRows.map((s) => {
                const pos = s.yoyGrowth >= 0;
                const flat = s.yoyGrowth >= -1 && s.yoyGrowth <= 1;
                return {
                  school: s,
                  rank: rankedByGrowth.findIndex((x) => x.id === s.id) + 1,
                  value: s.yoyGrowth,
                  origin: 0,
                  min: -6,
                  max: 12,
                  unit: '%',
                  showSign: true,
                  color: flat ? '#64748b' : pos ? '#10b981' : '#ef4444',
                  tag: flat ? 'Flat' : pos ? 'Growing' : 'Declining',
                  tagBg: flat ? '#f1f5f9' : pos ? '#ecfdf5' : '#fef2f2',
                  tagText: flat ? '#475569' : pos ? '#047857' : '#b91c1c',
                  tagBorder: flat ? '#cbd5e1' : pos ? '#a7f3d0' : '#fecaca',
                };
              })}
              originLabel="0% Origin"
              pinnedIds={pinnedIds}
              onTogglePin={onTogglePin}
            />

            {growthFocus === 'all' && totalGrowthPages > 1 && (
              <PaginationBar
                page={growthPage}
                totalPages={totalGrowthPages}
                onPrev={() => setGrowthPage((p) => Math.max(0, p - 1))}
                onNext={() => setGrowthPage((p) => Math.min(totalGrowthPages - 1, p + 1))}
              />
            )}
          </div>
        </div>
      )}

      {/* Dynamic Threshold & Growth Insights */}
      <InsightsPanel
        title="Threshold & Growth Insights"
        subtitle="Flags sub-40% critical schools, borderline risks, complacency drops, and turnaround stars"
        insights={buildThresholdInsights(scopedSchools)}
      />
    </div>
  );
};

interface LollipopRow {
  school: School;
  rank: number;
  value: number;
  origin: number;
  min: number;
  max: number;
  unit: string;
  showSign?: boolean;
  color: string;
  tag: string;
  tagBg: string;
  tagText: string;
  tagBorder: string;
}

const DivergingLollipopList: React.FC<{
  rows: LollipopRow[];
  originLabel: string;
  pinnedIds: string[];
  onTogglePin: (id: string) => void;
}> = ({ rows, originLabel, pinnedIds, onTogglePin }) => {
  if (rows.length === 0) {
    return (
      <div className="py-10 text-center text-xs text-slate-500">
        No schools match this filter.
      </div>
    );
  }
  const { min, max, origin } = rows[0];
  const originPct = ((origin - min) / (max - min)) * 100;

  return (
    <div className="space-y-1.5">
      {/* Header alignment row */}
      <div className="hidden md:grid grid-cols-12 items-center gap-3 px-3 pb-1.5 text-[10.5px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100">
        <div className="col-span-4">Rank &amp; Campus</div>
        <div className="col-span-5 relative h-4">
          <span
            className="absolute -translate-x-1/2 text-[#0f172a] font-extrabold whitespace-nowrap"
            style={{ left: `${originPct}%` }}
          >
            {originLabel}
          </span>
        </div>
        <div className="col-span-1 text-right">Value</div>
        <div className="col-span-2 text-center">Status</div>
      </div>

      {rows.map((row) => {
        const clamped = Math.max(min, Math.min(max, row.value));
        const valPct = ((clamped - min) / (max - min)) * 100;
        const leftPct = Math.min(originPct, valPct);
        const widthPct = Math.max(0.8, Math.abs(valPct - originPct));
        const pinned = pinnedIds.includes(row.school.id);
        const delta = round1(row.value - origin);

        return (
          <div
            key={row.school.id}
            onClick={() => onTogglePin(row.school.id)}
            className={`grid grid-cols-1 md:grid-cols-12 items-center gap-2 md:gap-3 px-3 py-2.5 rounded-xl border transition-all cursor-pointer ${
              pinned
                ? 'bg-orange-50/60 border-[#f97316]'
                : 'bg-white border-slate-100 hover:border-blue-200 hover:bg-slate-50/70'
            }`}
          >
            {/* Campus */}
            <div className="md:col-span-4 flex items-center gap-2.5 min-w-0">
              <div className="shrink-0 text-slate-400">
                {pinned ? (
                  <CheckSquare className="w-4 h-4 text-[#f97316]" />
                ) : (
                  <Square className="w-4 h-4" />
                )}
              </div>
              <span className="text-xs font-extrabold text-slate-500 w-9 shrink-0">
                #{row.rank}
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-[12.5px] font-bold text-slate-900 truncate">
                  {row.school.city}
                  <span className="font-normal text-slate-500"> · {row.school.stateName}</span>
                </div>
                <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: ZONE_COLORS[row.school.zone] }}
                  />
                  <span>{row.school.zone} Zone · {row.school.board}</span>
                </div>
              </div>
            </div>

            {/* Clean Diverging Lollipop Track */}
            <div className="md:col-span-5 relative h-6 flex items-center">
              <div className="w-full h-2.5 rounded-full bg-slate-100 relative overflow-hidden">
                {/* Left danger backdrop */}
                <div
                  className="absolute top-0 bottom-0 left-0 bg-rose-50"
                  style={{ width: `${originPct}%` }}
                />
                {/* Bar stem from origin */}
                <div
                  className="absolute top-0 bottom-0 rounded-full transition-all"
                  style={{
                    left: `${leftPct}%`,
                    width: `${widthPct}%`,
                    backgroundColor: row.color,
                  }}
                />
              </div>
              {/* Origin Divider Tick */}
              <div
                className="absolute top-0 bottom-0 w-[2px] bg-slate-900/80 z-10"
                style={{ left: `${originPct}%` }}
              />
              {/* Lollipop Head Dot */}
              <div
                className="absolute w-3.5 h-3.5 rounded-full border-2 border-white shadow-sm -translate-x-1/2 z-20"
                style={{ left: `${valPct}%`, backgroundColor: row.color }}
                title={`${delta >= 0 ? '+' : ''}${delta}${row.unit} vs ${originLabel}`}
              />
            </div>

            {/* Exact Value */}
            <div className="md:col-span-1 text-left md:text-right">
              <div className="text-[13px] font-extrabold text-slate-900">
                {row.showSign && row.value > 0 ? `+${row.value}` : row.value}
                {row.unit}
              </div>
              {!row.showSign && (
                <div className={`text-[10px] font-bold ${delta < 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                  {delta >= 0 ? '+' : ''}{delta}
                </div>
              )}
            </div>

            {/* Status Pill */}
            <div className="md:col-span-2 flex md:justify-center">
              <span
                className="px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border whitespace-nowrap"
                style={{
                  backgroundColor: row.tagBg,
                  color: row.tagText,
                  borderColor: row.tagBorder,
                }}
              >
                {row.tag}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
};

const PaginationBar: React.FC<{
  page: number;
  totalPages: number;
  onPrev: () => void;
  onNext: () => void;
}> = ({ page, totalPages, onPrev, onNext }) => (
  <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
    <span className="text-slate-500 font-medium">
      Page <b className="text-slate-800">{page + 1}</b> of <b className="text-slate-800">{totalPages}</b>
    </span>
    <div className="flex items-center gap-2">
      <button
        onClick={onPrev}
        disabled={page === 0}
        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
      >
        <ChevronLeft className="w-3.5 h-3.5" /> Prev
      </button>
      <button
        onClick={onNext}
        disabled={page >= totalPages - 1}
        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
      >
        Next <ChevronRight className="w-3.5 h-3.5" />
      </button>
    </div>
  </div>
);
