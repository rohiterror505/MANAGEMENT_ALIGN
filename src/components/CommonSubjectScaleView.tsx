import React, { useMemo, useState } from 'react';
import {
  CheckSquare,
  Square,
  ArrowUpNarrowWide,
  ArrowDownWideNarrow,
  Search,
  Download,
  ChevronLeft,
  ChevronRight,
  ListChecks,
  AlertCircle,
} from 'lucide-react';
import { GradeKey, School, Zone } from '../types/school';
import {
  getCommonSubjectsForGrade,
  GRADE_KEYS,
  ZONE_COLORS,
} from '../data/benchmarks';
import { avg, formatNumberIN, round1, ZONES } from '../utils/analytics';
import { InsightsPanel } from './InsightsPanel';
import { InsightItem } from '../utils/insights';

interface CommonSubjectScaleViewProps {
  schools: School[];
  pinnedIds: string[];
  onTogglePin: (id: string) => void;
}

interface AggregatedRow {
  school: School;
  assessed: number;
  below40Count: number;
  above40Count: number;
  band41_60Count: number;
  band61_80Count: number;
  band81_100Count: number;
  below40Pct: number;
  above40Pct: number;
  band41_60Pct: number;
  band61_80Pct: number;
  band81_100Pct: number;
  avgScore: number;
}

const PAGE_SIZE = 15;

export const CommonSubjectScaleView: React.FC<CommonSubjectScaleViewProps> = ({
  schools,
  pinnedIds,
  onTogglePin,
}) => {
  const [selectedGrade, setSelectedGrade] = useState<GradeKey>('Class 10');
  const availableSubjects = useMemo(
    () => getCommonSubjectsForGrade(selectedGrade),
    [selectedGrade]
  );
  const [checkedSubjects, setCheckedSubjects] = useState<string[]>(() =>
    getCommonSubjectsForGrade('Class 10')
  );
  const [zoneFilter, setZoneFilter] = useState<Zone | 'All'>('All');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc'); // asc = least <40% first (Rank #1 best)
  const [rankBy, setRankBy] = useState<'pct' | 'count'>('pct');
  const [barMode, setBarMode] = useState<'2band' | '4band'>('2band');
  const [viewSlice, setViewSlice] = useState<'top15' | 'bottom15' | 'all'>('all');
  const [page, setPage] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');

  const handleGradeChange = (grade: GradeKey) => {
    setSelectedGrade(grade);
    setCheckedSubjects(getCommonSubjectsForGrade(grade));
    setPage(0);
  };

  const toggleSubject = (subj: string) => {
    setCheckedSubjects((prev) => {
      if (prev.includes(subj)) {
        if (prev.length === 1) return prev; // Keep at least 1 common subject checked
        return prev.filter((s) => s !== subj);
      }
      return [...prev, subj];
    });
    setPage(0);
  };

  const scopedSchools = useMemo(
    () => (zoneFilter === 'All' ? schools : schools.filter((s) => s.zone === zoneFilter)),
    [schools, zoneFilter]
  );

  // Aggregate selected common subjects for each school (apples-to-apples!)
  const aggregatedRows: AggregatedRow[] = useMemo(() => {
    const activeSubjects = checkedSubjects.filter((s) => availableSubjects.includes(s));
    const subjectsToUse = activeSubjects.length ? activeSubjects : availableSubjects;

    return scopedSchools.map((school) => {
      const gradeMap = school.subjectStats[selectedGrade] ?? {};
      let assessed = 0;
      let below40Count = 0;
      let above40Count = 0;
      let band41_60Count = 0;
      let band61_80Count = 0;
      let band81_100Count = 0;
      const subjectAvgs: number[] = [];

      for (const subj of subjectsToUse) {
        const st = gradeMap[subj];
        if (!st) continue;
        assessed += st.assessed;
        below40Count += st.below40Count;
        above40Count += st.above40Count;
        band41_60Count += st.band41_60Count;
        band61_80Count += st.band61_80Count;
        band81_100Count += st.band81_100Count;
        subjectAvgs.push(st.avgScore);
      }

      const safeAssessed = Math.max(1, assessed);
      const below40Pct = round1((below40Count / safeAssessed) * 100);
      const above40Pct = round1(100 - below40Pct);
      const band41_60Pct = round1((band41_60Count / safeAssessed) * 100);
      const band61_80Pct = round1((band61_80Count / safeAssessed) * 100);
      const band81_100Pct = round1(Math.max(0, above40Pct - band41_60Pct - band61_80Pct));

      return {
        school,
        assessed,
        below40Count,
        above40Count,
        band41_60Count,
        band61_80Count,
        band81_100Count,
        below40Pct,
        above40Pct,
        band41_60Pct,
        band61_80Pct,
        band81_100Pct,
        avgScore: round1(avg(subjectAvgs)),
      };
    });
  }, [scopedSchools, selectedGrade, checkedSubjects, availableSubjects]);

  // Sort strictly by <40% (ascending = fewest <40% first -> most 41-100% automatically!)
  const rankedRows = useMemo(() => {
    const sorted = [...aggregatedRows].sort((a, b) => {
      const va = rankBy === 'pct' ? a.below40Pct : a.below40Count;
      const vb = rankBy === 'pct' ? b.below40Pct : b.below40Count;
      if (va !== vb) return sortOrder === 'asc' ? va - vb : vb - va;
      // Clean deterministic tie-breaker: higher 41-100% share, then higher avg score
      if (b.above40Pct !== a.above40Pct) return b.above40Pct - a.above40Pct;
      return b.avgScore - a.avgScore;
    });
    return sorted;
  }, [aggregatedRows, sortOrder, rankBy]);

  // Best-order reference (always least <40% first) for consistent KPIs & insights
  const bestFirstRows = useMemo(() => {
    return [...aggregatedRows].sort((a, b) => {
      const va = rankBy === 'pct' ? a.below40Pct : a.below40Count;
      const vb = rankBy === 'pct' ? b.below40Pct : b.below40Count;
      if (va !== vb) return va - vb;
      return b.avgScore - a.avgScore;
    });
  }, [aggregatedRows, rankBy]);

  const searchedRows = useMemo(() => {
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

  const totalPages = Math.max(1, Math.ceil(searchedRows.length / PAGE_SIZE));
  const visibleRows = useMemo(() => {
    if (viewSlice === 'top15') return searchedRows.slice(0, 15);
    if (viewSlice === 'bottom15') return searchedRows.slice(-15);
    const start = Math.min(page, totalPages - 1) * PAGE_SIZE;
    return searchedRows.slice(start, start + PAGE_SIZE);
  }, [searchedRows, viewSlice, page, totalPages]);

  // Summary totals across scoped schools
  const totals = useMemo(() => {
    const assessed = aggregatedRows.reduce((s, r) => s + r.assessed, 0);
    const below40 = aggregatedRows.reduce((s, r) => s + r.below40Count, 0);
    const above40 = aggregatedRows.reduce((s, r) => s + r.above40Count, 0);
    const below40Pct = assessed ? round1((below40 / assessed) * 100) : 0;
    const above40Pct = round1(100 - below40Pct);
    return {
      assessed,
      below40,
      above40,
      below40Pct,
      above40Pct,
      rank1: bestFirstRows[0],
      rankLast: bestFirstRows[bestFirstRows.length - 1],
    };
  }, [aggregatedRows, bestFirstRows]);

  // Subject-level failure breakdown for dynamic insights
  const insights: InsightItem[] = useMemo(() => {
    if (!bestFirstRows.length) return [];
    const activeSubjects = checkedSubjects.filter((s) => availableSubjects.includes(s));
    const subjectsToUse = activeSubjects.length ? activeSubjects : availableSubjects;

    const subjectBreakdowns = subjectsToUse
      .map((subj) => {
        let total = 0;
        let b40 = 0;
        for (const s of scopedSchools) {
          const st = s.subjectStats[selectedGrade]?.[subj];
          if (!st) continue;
          total += st.assessed;
          b40 += st.below40Count;
        }
        return { subj, total, b40, pct: total ? round1((b40 / total) * 100) : 0 };
      })
      .sort((a, b) => b.pct - a.pct);

    const weakestSubj = subjectBreakdowns[0];
    const strongestSubj = subjectBreakdowns[subjectBreakdowns.length - 1];

    const top20 = bestFirstRows.slice(0, Math.min(20, bestFirstRows.length));
    const zoneTopCounts = ZONES.map((z) => ({
      zone: z,
      count: top20.filter((r) => r.school.zone === z).length,
    })).sort((a, b) => b.count - a.count);

    const spread = round1(totals.rankLast.below40Pct - totals.rank1.below40Pct);

    return [
      {
        id: 'cs-spread',
        tone: 'positive',
        tag: 'Apples-to-Apples Rank',
        title: `#1 ${totals.rank1.school.city} has just ${totals.rank1.below40Pct}% below 40% (${totals.rank1.above40Pct}% in 41–100%)`,
        detail: `Compared across the exact same ${subjectsToUse.length} common subjects in ${selectedGrade}, the gap between #1 and #${bestFirstRows.length} (${totals.rankLast.school.city}, ${totals.rankLast.below40Pct}% <40%) is ${spread} percentage points.`,
        metric: `${totals.rank1.above40Pct}%`,
        action: `Use ${totals.rank1.school.city}'s ${selectedGrade} teaching plan as the template for bottom-quartile campuses.`,
      },
      {
        id: 'cs-weakest',
        tone: weakestSubj.pct > 20 ? 'critical' : 'warning',
        tag: 'Weakest Common Subject',
        title: `${weakestSubj.subj} drives the highest <40% share (${weakestSubj.pct}%)`,
        detail: `${formatNumberIN(weakestSubj.b40)} student entries in ${weakestSubj.subj} fall below 40%—versus ${strongestSubj.pct}% in ${strongestSubj.subj}.`,
        metric: `${weakestSubj.pct}%`,
        action: `Prioritize shared remedial worksheets and concept checks for ${selectedGrade} ${weakestSubj.subj} across lagging schools.`,
      },
      {
        id: 'cs-top20-zone',
        tone: 'info',
        tag: 'Top 20 Leaders',
        title: `${zoneTopCounts[0].zone} Zone holds ${zoneTopCounts[0].count} of the Top 20 lowest-<40% schools`,
        detail: `Across ${subjectsToUse.length} checked subjects, ${totals.above40Pct}% of total student entries score in the 41–100% band (${formatNumberIN(totals.below40)} entries below 40%).`,
        metric: `${zoneTopCounts[0].count}/20`,
        action: 'Toggle Descending order (Most <40% first) to isolate the exact bottom campuses for term intervention.',
      },
    ];
  }, [bestFirstRows, checkedSubjects, availableSubjects, scopedSchools, selectedGrade, totals]);

  const handleExportCsv = () => {
    const activeSubjects = checkedSubjects.filter((s) => availableSubjects.includes(s)).join(' | ');
    const headers = [
      'Rank',
      'Code',
      'School Name',
      'Zone',
      'State',
      'Grade',
      'Common Subjects',
      'Assessed Entries',
      'Below 40% Count',
      'Below 40% Pct',
      '41-100% Count',
      '41-100% Pct',
      '41-60% Count',
      '61-80% Count',
      '81-100% Count',
      'Avg Score %',
    ];
    const csvRows = rankedRows.map((r, i) => [
      i + 1,
      r.school.code,
      `"${r.school.name}"`,
      r.school.zone,
      r.school.stateName,
      selectedGrade,
      `"${activeSubjects}"`,
      r.assessed,
      r.below40Count,
      r.below40Pct,
      r.above40Count,
      r.above40Pct,
      r.band41_60Count,
      r.band61_80Count,
      r.band81_100Count,
      r.avgScore,
    ]);
    const csv = [headers.join(','), ...csvRows.map((x) => x.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `align-common-subject-scale-${selectedGrade.toLowerCase().replace(/\s+/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h1 className="text-[20px] sm:text-[22px] font-bold text-[#114b9e] tracking-tight flex items-center gap-2">
            <ListChecks className="w-5 h-5 sm:w-6 sm:h-6 text-[#f97316] shrink-0" />
            Common Subject Scale — &lt;40% vs. 41–100%
          </h1>
          <p className="text-[12.5px] sm:text-[13px] text-slate-500 mt-0.5">
            Fair apples-to-apples ranking across <b>common subjects</b> shared by all 160 schools: fewest students below 40% ranks <b>#1</b>
          </p>
        </div>

        <button
          onClick={handleExportCsv}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 shadow-xs self-start lg:self-auto"
        >
          <Download className="w-3.5 h-3.5" /> Export Ranked CSV
        </button>
      </div>

      {/* Step 1: Class + Pre-Checked Common Subjects Selector Card */}
      <div className="card-surface p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mr-1">
              1. Select Class:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {GRADE_KEYS.map((g) => (
                <button
                  key={g}
                  onClick={() => handleGradeChange(g)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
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

          <select
            value={zoneFilter}
            onChange={(e) => {
              setZoneFilter(e.target.value as Zone | 'All');
              setPage(0);
            }}
            className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#114b9e] self-start md:self-auto"
          >
            <option value="All">Zone: All India ({schools.length})</option>
            {ZONES.map((z) => (
              <option key={z} value={z}>
                Zone: {z} ({schools.filter((s) => s.zone === z).length})
              </option>
            ))}
          </select>
        </div>

        {/* Common Subjects Checkboxes (Pre-Checked!) */}
        <div className="pt-3 border-t border-slate-100 space-y-2.5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              2. Common Subjects Across All 160 Schools ({checkedSubjects.length}/{availableSubjects.length} selected):
            </div>
            <div className="flex items-center gap-2 text-[11px] font-bold">
              <button
                onClick={() => {
                  setCheckedSubjects([...availableSubjects]);
                  setPage(0);
                }}
                className="text-[#114b9e] hover:underline"
              >
                Select All
              </button>
              <span className="text-slate-300">|</span>
              <button
                onClick={() => {
                  setCheckedSubjects([availableSubjects[0]]);
                  setPage(0);
                }}
                className="text-slate-500 hover:text-slate-800 hover:underline"
              >
                Only {availableSubjects[0]}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {availableSubjects.map((subj) => {
              const checked = checkedSubjects.includes(subj);
              return (
                <button
                  key={subj}
                  onClick={() => toggleSubject(subj)}
                  className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold border transition-all ${
                    checked
                      ? 'bg-blue-50 border-[#114b9e] text-[#114b9e] shadow-xs'
                      : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  {checked ? (
                    <CheckSquare className="w-4 h-4 text-[#114b9e] shrink-0" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-300 shrink-0" />
                  )}
                  {subj}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <AlertCircle className="w-3.5 h-3.5 text-[#f97316] shrink-0" />
            <span>
              Valid scale guarantee: Only checked common subjects are summed, so every school is ranked on the exact same subject base.
            </span>
          </div>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        <div className="card-surface p-3.5 sm:p-4">
          <div className="text-[10.5px] font-bold uppercase tracking-wide text-slate-500">
            Common Base
          </div>
          <div className="text-[20px] sm:text-[22px] font-extrabold text-[#114b9e] mt-1">
            {checkedSubjects.length} / {availableSubjects.length} Subjects
          </div>
          <div className="text-[10.5px] text-slate-500 mt-0.5 truncate">
            {selectedGrade} · {formatNumberIN(totals.assessed)} entries
          </div>
        </div>

        <div className="card-surface p-3.5 sm:p-4 border-rose-200 bg-rose-50/40">
          <div className="text-[10.5px] font-bold uppercase tracking-wide text-rose-700">
            Below 40% Pool
          </div>
          <div className="text-[20px] sm:text-[22px] font-extrabold text-rose-600 mt-1">
            {totals.below40Pct}%
          </div>
          <div className="text-[10.5px] text-slate-600 mt-0.5 truncate">
            {formatNumberIN(totals.below40)} student entries
          </div>
        </div>

        <div className="card-surface p-3.5 sm:p-4 border-emerald-200 bg-emerald-50/40">
          <div className="text-[10.5px] font-bold uppercase tracking-wide text-emerald-700">
            41–100% Pass+ Pool
          </div>
          <div className="text-[20px] sm:text-[22px] font-extrabold text-emerald-700 mt-1">
            {totals.above40Pct}%
          </div>
          <div className="text-[10.5px] text-slate-600 mt-0.5 truncate">
            {formatNumberIN(totals.above40)} student entries
          </div>
        </div>

        <div className="card-surface p-3.5 sm:p-4">
          <div className="text-[10.5px] font-bold uppercase tracking-wide text-slate-500">
            Rank #1 (Least &lt;40%)
          </div>
          <div className="text-[16px] sm:text-[18px] font-extrabold text-slate-900 mt-1 truncate">
            {totals.rank1 ? totals.rank1.school.city : '—'}
          </div>
          <div className="text-[10.5px] text-emerald-700 font-bold mt-0.5 truncate">
            {totals.rank1
              ? `${totals.rank1.below40Pct}% <40% · ${totals.rank1.above40Pct}% in 41–100%`
              : ''}
          </div>
        </div>
      </div>

      {/* Main Ranked List Card */}
      <div className="card-surface p-4 sm:p-5 space-y-4">
        {/* Toolbar: Sort Order, Rank By, Bar Mode, Search */}
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {/* Ascending vs Descending */}
            <div className="inline-flex bg-slate-100 border border-slate-200 rounded-lg p-1">
              <button
                onClick={() => {
                  setSortOrder('asc');
                  setPage(0);
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-md text-xs font-bold transition-all ${
                  sortOrder === 'asc'
                    ? 'bg-white text-emerald-700 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                <ArrowUpNarrowWide className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Least &lt;40% First</span>
                <span className="sm:hidden">Best First</span>
              </button>
              <button
                onClick={() => {
                  setSortOrder('desc');
                  setPage(0);
                }}
                className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-md text-xs font-bold transition-all ${
                  sortOrder === 'desc'
                    ? 'bg-white text-rose-600 shadow-xs'
                    : 'text-slate-600'
                }`}
              >
                <ArrowDownWideNarrow className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Most &lt;40% First</span>
                <span className="sm:hidden">Desc</span>
              </button>
            </div>

            {/* % vs Raw Count */}
            <div className="inline-flex bg-slate-100 border border-slate-200 rounded-lg p-1">
              <button
                onClick={() => setRankBy('pct')}
                className={`px-2.5 py-1.5 rounded-md text-xs font-semibold ${
                  rankBy === 'pct' ? 'bg-white text-[#114b9e] shadow-xs' : 'text-slate-600'
                }`}
              >
                % Share
              </button>
              <button
                onClick={() => setRankBy('count')}
                className={`px-2.5 py-1.5 rounded-md text-xs font-semibold ${
                  rankBy === 'count' ? 'bg-white text-[#114b9e] shadow-xs' : 'text-slate-600'
                }`}
              >
                Student #
              </button>
            </div>

            {/* 2-Band vs 4-Band */}
            <div className="inline-flex bg-slate-100 border border-slate-200 rounded-lg p-1">
              <button
                onClick={() => setBarMode('2band')}
                className={`px-2.5 py-1.5 rounded-md text-xs font-semibold ${
                  barMode === '2band' ? 'bg-white text-[#114b9e] shadow-xs' : 'text-slate-600'
                }`}
              >
                &lt;40 vs 41–100
              </button>
              <button
                onClick={() => setBarMode('4band')}
                className={`px-2.5 py-1.5 rounded-md text-xs font-semibold ${
                  barMode === '4band' ? 'bg-white text-[#114b9e] shadow-xs' : 'text-slate-600'
                }`}
              >
                4-Band Split
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:flex-initial min-w-[160px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(0);
                }}
                placeholder="Search school..."
                className="w-full sm:w-[175px] pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#114b9e] focus:outline-none"
              />
            </div>

            <div className="inline-flex bg-slate-100 border border-slate-200 rounded-lg p-1">
              {(
                [
                  { id: 'all', label: 'All (Paged)' },
                  { id: 'top15', label: 'First 15' },
                  { id: 'bottom15', label: 'Last 15' },
                ] as const
              ).map((sl) => (
                <button
                  key={sl.id}
                  onClick={() => {
                    setViewSlice(sl.id);
                    setPage(0);
                  }}
                  className={`px-2.5 py-1 rounded-md text-[11.5px] font-semibold whitespace-nowrap ${
                    viewSlice === sl.id ? 'bg-white text-[#114b9e] shadow-xs' : 'text-slate-600'
                  }`}
                >
                  {sl.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Clean Color Legend */}
        <div className="flex items-center gap-4 flex-wrap text-[11px] font-semibold text-slate-600 pb-2 border-b border-slate-100">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-xs bg-rose-500" /> Below 40% (Need Improvement)
          </span>
          {barMode === '2band' ? (
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-xs bg-emerald-500" /> 41–100% (Adequate to Excellent)
            </span>
          ) : (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-amber-400" /> 41–60% (Adequate)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-blue-500" /> 61–80% (Good)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-xs bg-emerald-500" /> 81–100% (Excellent)
              </span>
            </>
          )}
          <span className="ml-auto text-slate-400 font-medium">
            {sortOrder === 'asc'
              ? 'Ranked: Fewest <40% (#1) → Most <40%'
              : 'Ranked: Most <40% (#1) → Fewest <40%'}
          </span>
        </div>

        {/* Desktop Column Labels */}
        <div className="hidden lg:grid grid-cols-12 items-center gap-3 px-3 text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
          <div className="col-span-4">Rank &amp; Campus</div>
          <div className="col-span-5">&lt;40% vs. 41–100% Distribution</div>
          <div className="col-span-1 text-right text-rose-600">&lt;40%</div>
          <div className="col-span-2 text-right text-emerald-700">41–100%</div>
        </div>

        {/* Spacious, Fully Responsive Stacked Bar Rows */}
        <div className="space-y-2">
          {visibleRows.map((row) => {
            const globalRank = rankedRows.findIndex((x) => x.school.id === row.school.id) + 1;
            const pinned = pinnedIds.includes(row.school.id);
            return (
              <div
                key={row.school.id}
                onClick={() => onTogglePin(row.school.id)}
                className={`grid grid-cols-1 lg:grid-cols-12 items-center gap-2.5 lg:gap-3 px-3 py-2.5 rounded-xl border transition-all cursor-pointer ${
                  pinned
                    ? 'bg-orange-50/50 border-[#f97316]'
                    : 'bg-white border-slate-100 hover:border-blue-200 hover:bg-slate-50/60'
                }`}
              >
                {/* Rank & Campus */}
                <div className="lg:col-span-4 flex items-center gap-2.5 min-w-0">
                  <div className="shrink-0 text-slate-400">
                    {pinned ? (
                      <CheckSquare className="w-4 h-4 text-[#f97316]" />
                    ) : (
                      <Square className="w-4 h-4" />
                    )}
                  </div>
                  <span
                    className={`text-xs font-extrabold px-2 py-0.5 rounded-md shrink-0 min-w-[40px] text-center ${
                      globalRank <= 3 && sortOrder === 'asc'
                        ? 'bg-emerald-100 text-emerald-800'
                        : globalRank <= 3 && sortOrder === 'desc'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    #{globalRank}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[12.5px] font-bold text-slate-900 truncate">
                      {row.school.city}
                      <span className="font-normal text-slate-500"> · {row.school.stateName}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-[10px] text-slate-500 truncate">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: ZONE_COLORS[row.school.zone] }}
                      />
                      <span>
                        {row.school.zone} · {row.school.board} · {formatNumberIN(row.assessed)} entries
                      </span>
                    </div>
                  </div>
                </div>

                {/* Proportional Split Bar */}
                <div className="lg:col-span-5">
                  <div className="w-full h-6 rounded-lg overflow-hidden flex bg-slate-100 border border-slate-200/80">
                    <div
                      className="h-full bg-rose-500 flex items-center justify-center text-white text-[10px] font-bold transition-all"
                      style={{ width: `${row.below40Pct}%` }}
                      title={`Below 40%: ${row.below40Count} (${row.below40Pct}%)`}
                    >
                      {row.below40Pct >= 11 ? `${row.below40Pct}%` : ''}
                    </div>
                    {barMode === '2band' ? (
                      <div
                        className="h-full bg-emerald-500 flex items-center justify-center text-white text-[10px] font-bold transition-all border-l border-white/60"
                        style={{ width: `${row.above40Pct}%` }}
                        title={`41–100%: ${row.above40Count} (${row.above40Pct}%)`}
                      >
                        {row.above40Pct >= 18 ? `${row.above40Pct}%` : ''}
                      </div>
                    ) : (
                      <>
                        <div
                          className="h-full bg-amber-400 border-l border-white/60"
                          style={{ width: `${row.band41_60Pct}%` }}
                          title={`41–60% Adequate: ${row.band41_60Count} (${row.band41_60Pct}%)`}
                        />
                        <div
                          className="h-full bg-blue-500 border-l border-white/60"
                          style={{ width: `${row.band61_80Pct}%` }}
                          title={`61–80% Good: ${row.band61_80Count} (${row.band61_80Pct}%)`}
                        />
                        <div
                          className="h-full bg-emerald-500 border-l border-white/60"
                          style={{ width: `${row.band81_100Pct}%` }}
                          title={`81–100% Excellent: ${row.band81_100Count} (${row.band81_100Pct}%)`}
                        />
                      </>
                    )}
                  </div>
                </div>

                {/* Mobile + Desktop numeric readouts */}
                <div className="lg:col-span-3 flex items-center justify-between lg:justify-end gap-4 text-xs">
                  <div className="lg:text-right">
                    <span className="lg:hidden text-[10px] font-bold uppercase text-rose-500 mr-1.5">&lt;40%:</span>
                    <span className="font-extrabold text-rose-600">{row.below40Pct}%</span>
                    <span className="text-[10.5px] text-slate-500 ml-1">
                      ({formatNumberIN(row.below40Count)})
                    </span>
                  </div>
                  <div className="lg:text-right lg:min-w-[108px]">
                    <span className="lg:hidden text-[10px] font-bold uppercase text-emerald-600 mr-1.5">41–100%:</span>
                    <span className="font-extrabold text-emerald-700">{row.above40Pct}%</span>
                    <span className="text-[10.5px] text-slate-500 ml-1">
                      ({formatNumberIN(row.above40Count)})
                    </span>
                  </div>
                </div>
              </div>
            );
          })}

          {visibleRows.length === 0 && (
            <div className="py-10 text-center text-xs text-slate-500">
              No schools match your search filter.
            </div>
          )}
        </div>

        {/* Pagination */}
        {viewSlice === 'all' && totalPages > 1 && (
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pt-3 border-t border-slate-100 text-xs">
            <span className="text-slate-500 font-medium">
              Showing <b className="text-slate-800">{Math.min(page, totalPages - 1) * PAGE_SIZE + 1}</b>–
              <b className="text-slate-800">
                {Math.min(searchedRows.length, (Math.min(page, totalPages - 1) + 1) * PAGE_SIZE)}
              </b>{' '}
              of <b className="text-slate-800">{searchedRows.length}</b> schools
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={page === 0}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> Prev
              </button>
              <span className="text-slate-500 font-semibold px-1">
                {page + 1} / {totalPages}
              </span>
              <button
                onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                disabled={page >= totalPages - 1}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Next <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Dynamic Common Subject Insights */}
      <InsightsPanel
        title={`Common Subject Scale Insights (${selectedGrade})`}
        subtitle={`Computed across ${checkedSubjects.length} selected common subjects`}
        insights={insights}
      />
    </div>
  );
};
