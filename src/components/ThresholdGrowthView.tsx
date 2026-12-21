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
  CheckSquare,
  Square,
  SlidersHorizontal,
  TrendingUp,
  TrendingDown,
  Minus,
  ChevronLeft,
  ChevronRight,
  ArrowUpNarrowWide,
  ArrowDownWideNarrow,
  Search,
  Download,
  AlertCircle,
  Columns2,
  List,
} from 'lucide-react';
import { GradeKey, School, Zone } from '../types/school';
import {
  getAllSubjectsForGrade,
  getCommonSubjectsForGrade,
  GRADE_KEYS,
  ZONE_COLORS,
} from '../data/benchmarks';
import { avg, formatNumberIN, round1, ZONES } from '../utils/analytics';
import { buildThresholdInsights } from '../utils/insights';
import { InsightsPanel } from './InsightsPanel';
import { ViewTabs } from './ViewTabs';

interface ThresholdGrowthViewProps {
  rawSchools: School[];
  scopedSchools: School[];
  globalGrade: GradeKey;
  globalSubjects: string[];
  zoneFilter: Zone | 'All';
  onChangeGrade: (g: GradeKey) => void;
  onToggleSubject: (name: string) => void;
  onSelectAllCommon: () => void;
  pinnedIds: string[];
  onTogglePin: (id: string) => void;
}

type ActiveScaleTab = 'performance' | 'growth' | 'insights';
type DisplayMode = 'butterfly' | 'list';
type GrowthFocus = 'extremes' | 'declining' | 'growing' | 'flat' | 'all';

interface SubjectScaleRow {
  school: School;
  assessed: number;
  below40Count: number;
  adequateCount: number; // 41-60%
  goodCount: number; // 61-80%
  excellentCount: number; // 81-100%
  above40Count: number; // 41-100%
  below40Pct: number;
  adequatePct: number;
  goodPct: number;
  excellentPct: number;
  above40Pct: number;
  avgScore: number;
  matchedSubjects: number;
}

const BAND_COLORS = {
  needImp: '#ef4444', // 0-40% Need Improvement (left of 0, coral red)
  adequate: '#f59e0b', // 41-60% Adequate (warm amber)
  good: '#3b82f6', // 61-80% Good (royal blue)
  excellent: '#10b981', // 81-100% Excellent (emerald green)
};

const PAGE_SIZE = 15;

export const ThresholdGrowthView: React.FC<ThresholdGrowthViewProps> = ({
  rawSchools: schools,
  scopedSchools,
  globalGrade: selectedGrade,
  globalSubjects,
  zoneFilter,
  onChangeGrade,
  onToggleSubject: onGlobalToggleSubject,
  onSelectAllCommon,
  pinnedIds,
  onTogglePin,
}) => {
  const [activeTab, setActiveTab] = useState<ActiveScaleTab>('performance');
  const [optionalChecked, setOptionalChecked] = useState<string[]>([]);

  const allGradeSubjects = useMemo(
    () => getAllSubjectsForGrade(selectedGrade),
    [selectedGrade]
  );
  const commonSubjectNames = useMemo(
    () => getCommonSubjectsForGrade(selectedGrade),
    [selectedGrade]
  );
  // Effective checked subjects = global common subjects + any optional subject toggled locally
  const checkedSubjects = useMemo(() => {
    const validOpt = optionalChecked.filter((n) =>
      allGradeSubjects.some((m) => m.name === n && !m.isCommon)
    );
    return [...globalSubjects, ...validOpt];
  }, [globalSubjects, optionalChecked, allGradeSubjects]);

  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc'); // asc = least 0-40% first (#1 best)
  const [displayMode, setDisplayMode] = useState<DisplayMode>('butterfly');
  const [searchQuery, setSearchQuery] = useState('');
  const [scorePage, setScorePage] = useState(0);
  const [hoveredRowId, setHoveredRowId] = useState<string | null>(null);

  // Growth tab state
  const [growthFocus, setGrowthFocus] = useState<GrowthFocus>('extremes');
  const [growthPage, setGrowthPage] = useState(0);

  const handleGradeChange = (g: GradeKey) => {
    setOptionalChecked([]);
    onChangeGrade(g);
    setScorePage(0);
  };

  const toggleSubject = (name: string) => {
    const meta = allGradeSubjects.find((m) => m.name === name);
    if (meta?.isCommon) {
      onGlobalToggleSubject(name);
    } else {
      setOptionalChecked((prev) =>
        prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]
      );
    }
    setScorePage(0);
  };

  const hasOptionalChecked = useMemo(
    () =>
      optionalChecked.some((name) =>
        allGradeSubjects.some((s) => s.name === name && !s.isCommon)
      ),
    [optionalChecked, allGradeSubjects]
  );

  // Actual school coverage count per subject in selected grade (out of all 160)
  const actualCoverageMap = useMemo(() => {
    const map: Record<string, number> = {};
    for (const meta of allGradeSubjects) {
      map[meta.name] = schools.filter(
        (s) => Boolean(s.subjectStats[selectedGrade]?.[meta.name])
      ).length;
    }
    return map;
  }, [schools, selectedGrade, allGradeSubjects]);

  // Build aggregated 4-band distribution across selected subjects
  const subjectScaleRows: SubjectScaleRow[] = useMemo(() => {
    const activeNames = checkedSubjects.filter((n) =>
      allGradeSubjects.some((m) => m.name === n)
    );
    const chosen = activeNames.length ? activeNames : commonSubjectNames;

    const list: SubjectScaleRow[] = [];
    for (const school of scopedSchools) {
      const gradeMap = school.subjectStats[selectedGrade] ?? {};
      let assessed = 0;
      let below40Count = 0;
      let adequateCount = 0;
      let goodCount = 0;
      let excellentCount = 0;
      let above40Count = 0;
      let matchedSubjects = 0;
      const avgs: number[] = [];

      for (const subj of chosen) {
        const st = gradeMap[subj];
        if (!st) continue;
        matchedSubjects += 1;
        assessed += st.assessed;
        below40Count += st.below40Count;
        adequateCount += st.band41_60Count;
        goodCount += st.band61_80Count;
        excellentCount += st.band81_100Count;
        above40Count += st.above40Count;
        avgs.push(st.avgScore);
      }

      if (matchedSubjects === 0 || assessed === 0) continue;

      const below40Pct = round1((below40Count / assessed) * 100);
      const above40Pct = round1(100 - below40Pct);
      const adequatePct = round1((adequateCount / assessed) * 100);
      const goodPct = round1((goodCount / assessed) * 100);
      const excellentPct = round1(Math.max(0, above40Pct - adequatePct - goodPct));

      list.push({
        school,
        assessed,
        below40Count,
        adequateCount,
        goodCount,
        excellentCount,
        above40Count,
        below40Pct,
        adequatePct,
        goodPct,
        excellentPct,
        above40Pct,
        avgScore: round1(avg(avgs)),
        matchedSubjects,
      });
    }
    return list;
  }, [scopedSchools, selectedGrade, checkedSubjects, allGradeSubjects, commonSubjectNames]);

  // Rank strictly so Rank #1 has LEAST 0–40% (shortest left) & MAXIMUM 41–100% (longest right)!
  const rankedRows = useMemo(() => {
    return [...subjectScaleRows].sort((a, b) => {
      if (a.below40Pct !== b.below40Pct) {
        return sortOrder === 'asc'
          ? a.below40Pct - b.below40Pct
          : b.below40Pct - a.below40Pct;
      }
      if (b.excellentPct !== a.excellentPct) {
        return sortOrder === 'asc'
          ? b.excellentPct - a.excellentPct
          : a.excellentPct - b.excellentPct;
      }
      return sortOrder === 'asc' ? b.avgScore - a.avgScore : a.avgScore - b.avgScore;
    });
  }, [subjectScaleRows, sortOrder]);

  const filteredRankedRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return rankedRows;
    return rankedRows.filter(
      (r) =>
        r.school.name.toLowerCase().includes(q) ||
        r.school.city.toLowerCase().includes(q) ||
        r.school.stateName.toLowerCase().includes(q) ||
        r.school.code.toLowerCase().includes(q)
    );
  }, [rankedRows, searchQuery]);

  // Portfolio totals
  const scaleTotals = useMemo(() => {
    const assessed = subjectScaleRows.reduce((s, r) => s + r.assessed, 0);
    const b40 = subjectScaleRows.reduce((s, r) => s + r.below40Count, 0);
    const adeq = subjectScaleRows.reduce((s, r) => s + r.adequateCount, 0);
    const good = subjectScaleRows.reduce((s, r) => s + r.goodCount, 0);
    const exc = subjectScaleRows.reduce((s, r) => s + r.excellentCount, 0);
    const safe = Math.max(1, assessed);
    const bestSorted = [...subjectScaleRows].sort((a, b) => a.below40Pct - b.below40Pct);
    return {
      schoolsCount: subjectScaleRows.length,
      assessed,
      b40,
      b40Pct: round1((b40 / safe) * 100),
      adeqPct: round1((adeq / safe) * 100),
      goodPct: round1((good / safe) * 100),
      excPct: round1((exc / safe) * 100),
      above40Pct: round1(((assessed - b40) / safe) * 100),
      rank1: bestSorted[0],
      rankLast: bestSorted[bestSorted.length - 1],
    };
  }, [subjectScaleRows]);

  // 2-column split (just like reference image: left column #1..half, right column half+1..N)
  const splitIndex = Math.ceil(filteredRankedRows.length / 2);
  const leftHalf = filteredRankedRows.slice(0, splitIndex);
  const rightHalf = filteredRankedRows.slice(splitIndex);

  const totalScorePages = Math.max(1, Math.ceil(filteredRankedRows.length / PAGE_SIZE));
  const pagedListRows = filteredRankedRows.slice(
    Math.min(scorePage, totalScorePages - 1) * PAGE_SIZE,
    (Math.min(scorePage, totalScorePages - 1) + 1) * PAGE_SIZE
  );

  // ================= GROWTH TAB DATA (0% ORIGIN) =================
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

  const handleExportCsv = () => {
    const activeSubjects = checkedSubjects.join(' | ');
    const headers = [
      'Rank',
      'Code',
      'School',
      'Zone',
      'State',
      'Class',
      'Selected Subjects',
      'Assessed',
      '0-40% Need Imp %',
      '0-40% Count',
      '41-60% Adequate %',
      '61-80% Good %',
      '81-100% Excellent %',
      '41-100% Total %',
    ];
    const rows = rankedRows.map((r, i) => [
      i + 1,
      r.school.code,
      `"${r.school.name}"`,
      r.school.zone,
      r.school.stateName,
      selectedGrade,
      `"${activeSubjects}"`,
      r.assessed,
      r.below40Pct,
      r.below40Count,
      r.adequatePct,
      r.goodPct,
      r.excellentPct,
      r.above40Pct,
    ]);
    const csv = [headers.join(','), ...rows.map((x) => x.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `align-threshold-4band-${selectedGrade.toLowerCase().replace(/\s+/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-[20px] sm:text-[22px] font-bold text-[#114b9e] tracking-tight flex items-center gap-2">
          <SlidersHorizontal className="w-5 h-5 sm:w-6 sm:h-6 text-[#f97316] shrink-0" />
          Threshold &amp; Growth Scale
        </h1>
        <p className="text-[12.5px] sm:text-[13px] text-slate-500 mt-0.5">
          Compare all schools across selected <b>common subjects</b> using a diverging <b>4-band butterfly scale</b> (0–40% left vs. 41–100% right) and <b>0% growth scale</b>
        </p>
      </div>

      <ViewTabs<ActiveScaleTab>
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: 'performance', label: '4-Band Scale' },
          { id: 'growth', label: '0% Growth Ratio' },
          { id: 'insights', label: 'Insights' },
        ]}
      />

      {/* ========================================================
          TAB 1: 4-BAND COMMON SUBJECT BUTTERFLY SCALE (MATCHING IMAGE)
          ======================================================== */}
      {activeTab === 'performance' && (
        <div className="space-y-4 sm:space-y-5">
          {/* Class + Full Subject Catalog with COMMON / OPTIONAL indicators */}
          <div className="card-surface p-4 sm:p-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  1. Class:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {GRADE_KEYS.map((g) => (
                    <button
                      key={g}
                      onClick={() => handleGradeChange(g)}
                      className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                        selectedGrade === g
                          ? 'bg-[#114b9e] text-white border-[#114b9e] shadow-xs'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-blue-50 hover:text-[#114b9e]'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={handleExportCsv}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 self-start md:self-auto"
              >
                <Download className="w-3.5 h-3.5" /> CSV
              </button>
            </div>

            {/* All Subjects in Class with Common Indicator */}
            <div className="pt-3 border-t border-slate-100 space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  2. All Subjects in {selectedGrade} — Tick 1, 2, or All Common Subjects ({checkedSubjects.length} selected)
                </div>
                <div className="flex items-center gap-2.5 text-[11px] font-bold">
                  <button
                    onClick={() => {
                      setOptionalChecked([]);
                      onSelectAllCommon();
                      setScorePage(0);
                    }}
                    className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200"
                  >
                    Select All Common ({commonSubjectNames.length})
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {allGradeSubjects.map((meta) => {
                  const checked = checkedSubjects.includes(meta.name);
                  const offeringCount = actualCoverageMap[meta.name] ?? 0;
                  return (
                    <button
                      key={meta.name}
                      onClick={() => toggleSubject(meta.name)}
                      className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold border transition-all ${
                        checked
                          ? meta.isCommon
                            ? 'bg-blue-50 border-[#114b9e] text-[#114b9e] shadow-xs'
                            : 'bg-amber-50 border-amber-500 text-amber-800 shadow-xs'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {checked ? (
                        <CheckSquare
                          className={`w-4 h-4 shrink-0 ${meta.isCommon ? 'text-[#114b9e]' : 'text-amber-600'}`}
                        />
                      ) : (
                        <Square className="w-4 h-4 text-slate-300 shrink-0" />
                      )}
                      <span>{meta.name}</span>
                      {meta.isCommon ? (
                        <span className="px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[9px] font-extrabold uppercase tracking-wide">
                          Common · 160
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[9px] font-bold">
                          Opt · {offeringCount}/160
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {hasOptionalChecked && (
                <div className="flex items-center gap-2 text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    Optional subject selected — only schools offering at least one checked subject ({scaleTotals.schoolsCount}/{scopedSchools.length}) appear on the scale. Click <b>Select All Common</b> for a strict 160/160 apples-to-apples comparison.
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* 4-Band Portfolio Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="card-surface p-3.5 border-rose-200 bg-rose-50/45">
              <div className="text-[10.5px] font-extrabold uppercase text-rose-700">
                0–40% · Need Imp. (Left)
              </div>
              <div className="text-[22px] font-extrabold text-rose-600 mt-0.5">
                {scaleTotals.b40Pct}%
              </div>
              <div className="text-[10.5px] text-slate-600">
                {formatNumberIN(scaleTotals.b40)} student entries
              </div>
            </div>
            <div className="card-surface p-3.5 border-amber-200 bg-amber-50/45">
              <div className="text-[10.5px] font-extrabold uppercase text-amber-700">
                41–60% · Adequate
              </div>
              <div className="text-[22px] font-extrabold text-amber-600 mt-0.5">
                {scaleTotals.adeqPct}%
              </div>
              <div className="text-[10.5px] text-slate-600">Right of 0 (amber)</div>
            </div>
            <div className="card-surface p-3.5 border-blue-200 bg-blue-50/45">
              <div className="text-[10.5px] font-extrabold uppercase text-blue-700">
                61–80% · Good
              </div>
              <div className="text-[22px] font-extrabold text-blue-600 mt-0.5">
                {scaleTotals.goodPct}%
              </div>
              <div className="text-[10.5px] text-slate-600">Right of 0 (blue)</div>
            </div>
            <div className="card-surface p-3.5 border-emerald-200 bg-emerald-50/45">
              <div className="text-[10.5px] font-extrabold uppercase text-emerald-700">
                81–100% · Excellent
              </div>
              <div className="text-[22px] font-extrabold text-emerald-600 mt-0.5">
                {scaleTotals.excPct}%
              </div>
              <div className="text-[10.5px] text-slate-600">
                #1: {scaleTotals.rank1?.school.city ?? '—'} ({scaleTotals.rank1?.below40Pct ?? 0}% &lt;40%)
              </div>
            </div>
          </div>

          {/* ==========================================================
              THE 2-COLUMN DIVERGING 4-BAND BUTTERFLY CHART
              (Matches uploaded reference image: Left #1..80, Right #81..160)
              ========================================================== */}
          <div className="card-surface p-4 sm:p-5 space-y-4">
            {/* Toolbar */}
            <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
              <div>
                <h2 className="text-[15.5px] font-bold text-[#114b9e]">
                  Diverging 4-Band School Scale — {selectedGrade} ({filteredRankedRows.length} schools)
                </h2>
                <p className="text-xs text-slate-500">
                  Origin at <b>0%</b>: Left extends <b>0–40% Need Improvement</b> · Right stacks <b>41–60%</b> + <b>61–80%</b> + <b>81–100%</b> · Hover any row for exact breakdown, click to pin
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 sm:flex-initial min-w-[140px]">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setScorePage(0);
                    }}
                    placeholder="Find campus..."
                    className="w-full sm:w-[150px] pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#114b9e] focus:outline-none"
                  />
                </div>

                <div className="inline-flex bg-slate-100 border border-slate-200 rounded-lg p-1">
                  <button
                    onClick={() => setSortOrder('asc')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold ${
                      sortOrder === 'asc' ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-600'
                    }`}
                    title="Least 0–40% first (Best at top)"
                  >
                    <ArrowUpNarrowWide className="w-3.5 h-3.5" /> Best First
                  </button>
                  <button
                    onClick={() => setSortOrder('desc')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold ${
                      sortOrder === 'desc' ? 'bg-white text-rose-600 shadow-xs' : 'text-slate-600'
                    }`}
                    title="Most 0–40% first (Priority at top)"
                  >
                    <ArrowDownWideNarrow className="w-3.5 h-3.5" /> Worst First
                  </button>
                </div>

                <div className="inline-flex bg-slate-100 border border-slate-200 rounded-lg p-1">
                  <button
                    onClick={() => setDisplayMode('butterfly')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold ${
                      displayMode === 'butterfly' ? 'bg-white text-[#114b9e] shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    <Columns2 className="w-3.5 h-3.5" /> Butterfly
                  </button>
                  <button
                    onClick={() => setDisplayMode('list')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold ${
                      displayMode === 'list' ? 'bg-white text-[#114b9e] shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    <List className="w-3.5 h-3.5" /> List
                  </button>
                </div>
              </div>
            </div>

            {/* 4-Band Color Legend (Grey Left vs Graduated Blues Right) */}
            <div className="flex items-center justify-center sm:justify-start gap-x-5 gap-y-2 flex-wrap text-[11px] font-bold text-slate-700 pb-2 border-b border-slate-100">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-3.5 h-3 rounded-[2px] border border-slate-700"
                  style={{ backgroundColor: BAND_COLORS.needImp }}
                />
                0–40% Need Improvement <span className="font-normal text-slate-400">(← left of 0)</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-3.5 h-3 rounded-[2px] border border-slate-700"
                  style={{ backgroundColor: BAND_COLORS.adequate }}
                />
                41–60% Adequate
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-3.5 h-3 rounded-[2px] border border-slate-700"
                  style={{ backgroundColor: BAND_COLORS.good }}
                />
                61–80% Good
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="w-3.5 h-3 rounded-[2px] border border-slate-700"
                  style={{ backgroundColor: BAND_COLORS.excellent }}
                />
                81–100% Excellent <span className="font-normal text-slate-400">(right of 0 →)</span>
              </span>
            </div>

            {displayMode === 'butterfly' ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <ButterflyPanel
                  title={
                    sortOrder === 'asc'
                      ? `Ranks #1 – #${leftHalf.length} (Lowest <40% → Best)`
                      : `Ranks #1 – #${leftHalf.length} (Highest <40% → Priority)`
                  }
                  rows={leftHalf}
                  startRank={1}
                  hoveredRowId={hoveredRowId}
                  onHover={setHoveredRowId}
                  pinnedIds={pinnedIds}
                  onTogglePin={onTogglePin}
                />
                {rightHalf.length > 0 && (
                  <ButterflyPanel
                    title={
                      sortOrder === 'asc'
                        ? `Ranks #${splitIndex + 1} – #${filteredRankedRows.length} (Higher <40% → Watch)`
                        : `Ranks #${splitIndex + 1} – #${filteredRankedRows.length} (Lower <40% → Strongest)`
                    }
                    rows={rightHalf}
                    startRank={splitIndex + 1}
                    hoveredRowId={hoveredRowId}
                    onHover={setHoveredRowId}
                    pinnedIds={pinnedIds}
                    onTogglePin={onTogglePin}
                  />
                )}
              </div>
            ) : (
              /* Detailed Paged List View */
              <div className="space-y-2">
                {pagedListRows.map((row) => {
                  const rank = rankedRows.findIndex((x) => x.school.id === row.school.id) + 1;
                  const pinned = pinnedIds.includes(row.school.id);
                  return (
                    <div
                      key={row.school.id}
                      onClick={() => onTogglePin(row.school.id)}
                      className={`grid grid-cols-1 lg:grid-cols-12 items-center gap-2.5 px-3 py-2.5 rounded-xl border cursor-pointer transition-all ${
                        pinned ? 'bg-orange-50/50 border-[#f97316]' : 'bg-white border-slate-100 hover:border-blue-200'
                      }`}
                    >
                      <div className="lg:col-span-4 flex items-center gap-2.5 min-w-0">
                        <div className="shrink-0 text-slate-400">
                          {pinned ? <CheckSquare className="w-4 h-4 text-[#f97316]" /> : <Square className="w-4 h-4" />}
                        </div>
                        <span className="text-xs font-extrabold px-2 py-0.5 rounded bg-slate-100 text-slate-700 min-w-[40px] text-center">
                          #{rank}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 truncate">
                            {row.school.city} <span className="font-normal text-slate-500">· {row.school.stateName}</span>
                          </div>
                          <div className="text-[10px] text-slate-500">
                            {row.school.zone} · {formatNumberIN(row.assessed)} entries
                          </div>
                        </div>
                      </div>

                      <div className="lg:col-span-5">
                        <DivergingBarTrack row={row} height={16} />
                      </div>

                      <div className="lg:col-span-3 flex items-center justify-between lg:justify-end gap-3 text-[11px]">
                        <span className="font-extrabold text-rose-600">{row.below40Pct}% &lt;40</span>
                        <span className="font-bold text-amber-600">{row.adequatePct}%</span>
                        <span className="font-bold text-blue-600">{row.goodPct}%</span>
                        <span className="font-bold text-emerald-600">{row.excellentPct}%</span>
                      </div>
                    </div>
                  );
                })}
                {totalScorePages > 1 && (
                  <PaginationBar
                    page={scorePage}
                    totalPages={totalScorePages}
                    onPrev={() => setScorePage((p) => Math.max(0, p - 1))}
                    onNext={() => setScorePage((p) => Math.min(totalScorePages - 1, p + 1))}
                  />
                )}
              </div>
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

          <div className="card-surface p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
              <div>
                <h2 className="text-[15.5px] font-bold text-[#114b9e]">
                  Ranked Schools vs. 0% Growth Origin
                </h2>
                <p className="text-xs text-slate-500">
                  Side-by-side diverging view around 0% year-over-year change
                </p>
              </div>
              <div className="inline-flex flex-wrap bg-slate-100 border border-slate-200 rounded-lg p-1">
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

            <GrowthLollipopList
              rows={growthLollipopRows.map((s) => ({
                school: s,
                rank: rankedByGrowth.findIndex((x) => x.id === s.id) + 1,
              }))}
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

      {activeTab === 'insights' && (
        <InsightsPanel
          title={`Threshold & Growth Insights — ${selectedGrade}`}
          subtitle={`Flags sub-40% critical schools, borderline risks, complacency drops, and turnaround stars for ${selectedGrade} (${checkedSubjects.length} ${checkedSubjects.length === 1 ? 'subject' : 'subjects'})`}
          insights={buildThresholdInsights(subjectScaleRows.map((r) => ({ ...r.school, academicScore: r.avgScore, needImprovementPct: r.below40Pct })))}
        />
      )}
    </div>
  );
};

// =========================================================================
// 2-Column Diverging Stacked 4-Band Butterfly Panel (exact publication format)
// Grey (0–40% left of 0) vs. Graduated Blues (41–60 / 61–80 / 81–100 right of 0)
// Crisp dark outlines, horizontal+vertical dotted grid, full-row blue highlight
// =========================================================================
const ButterflyPanel: React.FC<{
  title: string;
  rows: SubjectScaleRow[];
  startRank: number;
  hoveredRowId: string | null;
  onHover: (id: string | null) => void;
  pinnedIds: string[];
  onTogglePin: (id: string) => void;
}> = ({ title, rows, startRank, hoveredRowId, onHover, pinnedIds, onTogglePin }) => {
  // Symmetric axis scale: 100 80 60 40 20 0 20 40 60 80 100
  const ticks = [-100, -80, -60, -40, -20, 0, 20, 40, 60, 80, 100];
  const hoveredRow = rows.find((r) => r.school.id === hoveredRowId);
  const hoveredIdx = hoveredRow ? rows.indexOf(hoveredRow) : -1;

  return (
    <div className="flex flex-col">
      <div className="mb-1.5 px-1 flex items-center justify-between text-[11px] font-bold text-slate-700">
        <span>{title}</span>
        <span className="text-[10px] font-semibold text-slate-400">
          {rows.length} schools
        </span>
      </div>

      {/* Crisp black-framed plot box matching reference image */}
      <div className="relative border border-slate-800 bg-white overflow-visible">
        {/* Background vertical gridlines */}
        <div className="pointer-events-none absolute inset-0 left-[68px] sm:left-[88px] right-0">
          {ticks.map((t) => {
            const pct = ((t + 100) / 200) * 100;
            return (
              <div
                key={t}
                className="absolute top-0 bottom-0"
                style={{
                  left: `${pct}%`,
                  borderLeft:
                    t === 0
                      ? '1.5px solid #0f172a'
                      : '1px dotted rgba(100,116,139,0.45)',
                  zIndex: t === 0 ? 15 : 0,
                }}
              />
            );
          })}
        </div>

        {/* School rows with generous spacing & subtle horizontal dotted guide */}
        <div className="relative z-10 py-1">
          {rows.map((row, idx) => {
            const isHovered = hoveredRowId === row.school.id;
            const isPinned = pinnedIds.includes(row.school.id);
            const rankNum = startRank + idx;
            return (
              <div
                key={row.school.id}
                onMouseEnter={() => onHover(row.school.id)}
                onMouseLeave={() => onHover(null)}
                onClick={() => onTogglePin(row.school.id)}
                className={`relative flex items-center cursor-pointer transition-colors px-0 py-[2px] border-b border-dotted border-slate-200/80 last:border-b-0 ${
                  isHovered
                    ? 'bg-[#c9dce9]/80'
                    : isPinned
                    ? 'bg-amber-100/75'
                    : ''
                }`}
              >
                {/* Compact Rank + City Label Column */}
                <div className="w-[68px] sm:w-[88px] shrink-0 px-1.5 flex items-center gap-1 text-[8.5px] leading-none overflow-hidden select-none">
                  <span className="font-bold text-slate-500 w-[20px] shrink-0 text-right">
                    {rankNum}
                  </span>
                  <span className={`truncate ${isHovered ? 'font-extrabold text-slate-900' : 'font-medium text-slate-700'}`}>
                    {row.school.city}
                  </span>
                </div>

                {/* Diverging Bar Track */}
                <div className="flex-1 min-w-0">
                  <DivergingBarTrack row={row} height={8.5} />
                </div>
              </div>
            );
          })}
        </div>

        {/* Floating Tooltip positioned cleanly */}
        {hoveredRow && (
          <div
            className="pointer-events-none absolute z-30 left-1/2 -translate-x-1/2 bg-slate-900/95 text-white rounded-xl px-3.5 py-2.5 shadow-2xl border border-white/15 text-[11px] min-w-[245px]"
            style={{
              top:
                hoveredIdx > rows.length * 0.65
                  ? Math.max(8, hoveredIdx * 13.5 - 122)
                  : hoveredIdx * 13.5 + 22,
            }}
          >
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-white/15">
              <span className="font-bold text-xs truncate">
                #{startRank + hoveredIdx} {hoveredRow.school.city} ({hoveredRow.school.zone})
              </span>
              <span className="text-[10px] text-slate-300 shrink-0">
                {formatNumberIN(hoveredRow.assessed)} entries
              </span>
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 mt-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-rose-300 font-semibold">0–40% Need Imp:</span>
                <b>{hoveredRow.below40Pct}% ({hoveredRow.below40Count})</b>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-amber-300 font-semibold">41–60% Adeq.:</span>
                <b>{hoveredRow.adequatePct}%</b>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-blue-300 font-semibold">61–80% Good:</span>
                <b>{hoveredRow.goodPct}%</b>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-emerald-300 font-semibold">81–100% Exc.:</span>
                <b>{hoveredRow.excellentPct}%</b>
              </div>
            </div>
            <div className="text-[9.5px] text-slate-400 mt-1.5 pt-1 border-t border-white/10">
              {pinnedIds.includes(hoveredRow.school.id) ? '★ Pinned — click to unpin' : 'Click row to pin for comparison'}
            </div>
          </div>
        )}
      </div>

      {/* Bottom symmetric numeric axis (100 80 60 40 20 0 20 40 60 80 100) aligned with bars */}
      <div className="flex pt-1">
        <div className="w-[68px] sm:w-[88px] shrink-0" />
        <div className="flex-1 relative h-4 text-[9.5px] font-semibold text-slate-700">
          {ticks.map((t) => {
            const pct = ((t + 100) / 200) * 100;
            return (
              <span
                key={t}
                className={`absolute -translate-x-1/2 ${t === 0 ? 'font-extrabold text-slate-900' : ''}`}
                style={{ left: `${pct}%` }}
              >
                {Math.abs(t)}
              </span>
            );
          })}
        </div>
      </div>
      <div className="flex text-[9px] font-bold uppercase tracking-wider mt-0.5">
        <div className="w-[68px] sm:w-[88px] shrink-0" />
        <div className="flex-1 flex justify-between px-0.5">
          <span className="text-rose-600">← 0–40% Need Improvement</span>
          <span className="text-emerald-700">41–100% (Adequate · Good · Excellent) →</span>
        </div>
      </div>
    </div>
  );
};

// Reusable crisp black-bordered diverging 4-band bar centered at 50% (0% origin)
const DivergingBarTrack: React.FC<{ row: SubjectScaleRow; height: number }> = ({
  row,
  height,
}) => {
  const leftWidth = Math.min(50, (row.below40Pct / 100) * 50);
  const adeqWidth = (row.adequatePct / 100) * 50;
  const goodWidth = (row.goodPct / 100) * 50;
  const excWidth = (row.excellentPct / 100) * 50;
  const rightTotal = adeqWidth + goodWidth + excWidth;

  return (
    <div className="relative w-full" style={{ height }}>
      {/* Left of 0: 0–40% Need Improvement (cool neutral grey + crisp dark border) */}
      {leftWidth > 0 && (
        <div
          className="absolute top-0 bottom-0 border border-slate-800/85"
          style={{
            right: '50%',
            width: `${leftWidth}%`,
            backgroundColor: BAND_COLORS.needImp,
          }}
        />
      )}
      {/* Right of 0: Graduated Blues stacked (41–60 Light -> 61–80 Medium -> 81–100 Deep Royal) */}
      {rightTotal > 0 && (
        <div
          className="absolute top-0 bottom-0 flex border-y border-r border-slate-800/85"
          style={{ left: '50%', width: `${rightTotal}%` }}
        >
          {adeqWidth > 0 && (
            <div
              className="h-full border-r border-slate-800/70"
              style={{
                width: `${(adeqWidth / rightTotal) * 100}%`,
                backgroundColor: BAND_COLORS.adequate,
              }}
            />
          )}
          {goodWidth > 0 && (
            <div
              className="h-full border-r border-slate-800/70"
              style={{
                width: `${(goodWidth / rightTotal) * 100}%`,
                backgroundColor: BAND_COLORS.good,
              }}
            />
          )}
          {excWidth > 0 && (
            <div
              className="h-full"
              style={{
                width: `${(excWidth / rightTotal) * 100}%`,
                backgroundColor: BAND_COLORS.excellent,
              }}
            />
          )}
        </div>
      )}
    </div>
  );
};

// Reusable clean Growth Lollipop rows (0% origin)
const GrowthLollipopList: React.FC<{
  rows: { school: School; rank: number }[];
  pinnedIds: string[];
  onTogglePin: (id: string) => void;
}> = ({ rows, pinnedIds, onTogglePin }) => {
  const min = -6;
  const max = 12;
  const originPct = ((0 - min) / (max - min)) * 100;

  return (
    <div className="space-y-1.5">
      <div className="hidden md:grid grid-cols-12 items-center gap-3 px-3 pb-1.5 text-[10.5px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100">
        <div className="col-span-4">Rank &amp; Campus</div>
        <div className="col-span-5 relative h-4">
          <span className="absolute -translate-x-1/2 text-[#0f172a] font-extrabold whitespace-nowrap" style={{ left: `${originPct}%` }}>
            0% Origin
          </span>
        </div>
        <div className="col-span-1 text-right">Growth</div>
        <div className="col-span-2 text-center">Status</div>
      </div>

      {rows.map(({ school, rank }) => {
        const val = school.yoyGrowth;
        const pos = val >= 0;
        const flat = val >= -1 && val <= 1;
        const color = flat ? '#64748b' : pos ? '#10b981' : '#ef4444';
        const clamped = Math.max(min, Math.min(max, val));
        const valPct = ((clamped - min) / (max - min)) * 100;
        const leftPct = Math.min(originPct, valPct);
        const widthPct = Math.max(0.8, Math.abs(valPct - originPct));
        const pinned = pinnedIds.includes(school.id);

        return (
          <div
            key={school.id}
            onClick={() => onTogglePin(school.id)}
            className={`grid grid-cols-1 md:grid-cols-12 items-center gap-2 md:gap-3 px-3 py-2.5 rounded-xl border transition-all cursor-pointer ${
              pinned ? 'bg-orange-50/60 border-[#f97316]' : 'bg-white border-slate-100 hover:border-blue-200 hover:bg-slate-50/70'
            }`}
          >
            <div className="md:col-span-4 flex items-center gap-2.5 min-w-0">
              <div className="shrink-0 text-slate-400">
                {pinned ? <CheckSquare className="w-4 h-4 text-[#f97316]" /> : <Square className="w-4 h-4" />}
              </div>
              <span className="text-xs font-extrabold text-slate-500 w-9 shrink-0">#{rank}</span>
              <div className="min-w-0 flex-1">
                <div className="text-[12.5px] font-bold text-slate-900 truncate">
                  {school.city} <span className="font-normal text-slate-500">· {school.stateName}</span>
                </div>
                <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: ZONE_COLORS[school.zone] }} />
                  <span>{school.zone} Zone · {school.board}</span>
                </div>
              </div>
            </div>

            <div className="md:col-span-5 relative h-6 flex items-center">
              <div className="w-full h-2.5 rounded-full bg-slate-100 relative overflow-hidden">
                <div className="absolute top-0 bottom-0 left-0 bg-rose-50" style={{ width: `${originPct}%` }} />
                <div className="absolute top-0 bottom-0 rounded-full" style={{ left: `${leftPct}%`, width: `${widthPct}%`, backgroundColor: color }} />
              </div>
              <div className="absolute top-0 bottom-0 w-[2px] bg-slate-900/80 z-10" style={{ left: `${originPct}%` }} />
              <div className="absolute w-3.5 h-3.5 rounded-full border-2 border-white shadow-sm -translate-x-1/2 z-20" style={{ left: `${valPct}%`, backgroundColor: color }} />
            </div>

            <div className="md:col-span-1 text-left md:text-right text-[13px] font-extrabold text-slate-900">
              {val > 0 ? `+${val}%` : `${val}%`}
            </div>

            <div className="md:col-span-2 flex md:justify-center">
              <span
                className="px-2.5 py-0.5 rounded-full text-[10.5px] font-bold border"
                style={{
                  backgroundColor: flat ? '#f1f5f9' : pos ? '#ecfdf5' : '#fef2f2',
                  color: flat ? '#475569' : pos ? '#047857' : '#b91c1c',
                  borderColor: flat ? '#cbd5e1' : pos ? '#a7f3d0' : '#fecaca',
                }}
              >
                {flat ? 'Flat' : pos ? 'Growing' : 'Declining'}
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
