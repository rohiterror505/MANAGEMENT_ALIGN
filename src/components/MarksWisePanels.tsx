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
  ArrowUpNarrowWide,
  ArrowDownWideNarrow,
  Columns2,
  List,
  Search,
  Download,
  TrendingUp,
  TrendingDown,
  Minus,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { School } from '../types/school';
import { ZONE_COLORS } from '../data/benchmarks';
import { LearningStage, StageSubjectMeta } from '../data/stages';
import { avg, formatNumberIN, round1 } from '../utils/analytics';
import { getSchoolStageSubjectResult } from '../utils/stageAnalytics';

const BAND_COLORS = {
  needImp: '#ef4444', // 0-40%
  adequate: '#f59e0b', // 41-60%
  good: '#3b82f6', // 61-80%
  excellent: '#10b981', // 81-100%
};

export interface ButterflyRow {
  school: School;
  assessed: number;
  below40Count: number;
  below40Pct: number;
  adequatePct: number;
  goodPct: number;
  excellentPct: number;
  avgScore: number;
}

const PAGE_SIZE = 15;

export const FourBandButterflySection: React.FC<{
  schools: School[];
  stage: LearningStage;
  selectedGrade: string | 'All';
  pinnedIds: string[];
  onTogglePin: (id: string) => void;
}> = ({ schools, stage, selectedGrade, pinnedIds, onTogglePin }) => {
  const [checkedSubjectIds, setCheckedSubjectIds] = useState<string[]>([]);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [displayMode, setDisplayMode] = useState<'butterfly' | 'list'>('butterfly');
  const [searchQuery, setSearchQuery] = useState('');
  const [hoveredRowId, setHoveredRowId] = useState<string | null>(null);
  const [page, setPage] = useState(0);

  // Valid checked subjects (defaults to ALL common subjects in the active stage)
  const activeSubjects: StageSubjectMeta[] = useMemo(() => {
    const valid = stage.subjects.filter((s) => checkedSubjectIds.includes(s.id));
    return valid.length ? valid : stage.subjects;
  }, [stage, checkedSubjectIds]);

  const toggleSubj = (id: string) => {
    setCheckedSubjectIds((prev) => {
      const currentValid = prev.filter((x) => stage.subjects.some((s) => s.id === x));
      if (currentValid.length === 0) {
        // First toggle from "all implied" -> keep only clicked? Or deselect clicked from all
        const allIds = stage.subjects.map((s) => s.id);
        return allIds.filter((x) => x !== id);
      }
      if (currentValid.includes(id)) {
        if (currentValid.length === 1) return currentValid; // keep at least 1
        return currentValid.filter((x) => x !== id);
      }
      return [...currentValid, id];
    });
    setPage(0);
  };

  const rows: ButterflyRow[] = useMemo(() => {
    return schools.map((school) => {
      let assessed = 0;
      let below40Count = 0;
      let adeqW = 0;
      let goodW = 0;
      let excW = 0;
      let avgW = 0;

      for (const subj of activeSubjects) {
        const res = getSchoolStageSubjectResult(school, stage, subj, selectedGrade);
        assessed += res.assessed;
        below40Count += res.below40Count;
        adeqW += res.band41_60Pct * res.assessed;
        goodW += res.band61_80Pct * res.assessed;
        excW += res.band81_100Pct * res.assessed;
        avgW += res.avgScore * res.assessed;
      }

      const safe = Math.max(1, assessed);
      const below40Pct = round1((below40Count / safe) * 100);
      const adequatePct = round1(adeqW / safe);
      const goodPct = round1(goodW / safe);
      const excellentPct = round1(Math.max(0, 100 - below40Pct - adequatePct - goodPct));

      return {
        school,
        assessed,
        below40Count,
        below40Pct,
        adequatePct,
        goodPct,
        excellentPct,
        avgScore: round1(avgW / safe),
      };
    });
  }, [schools, activeSubjects, stage, selectedGrade]);

  const ranked = useMemo(() => {
    return [...rows].sort((a, b) => {
      if (a.below40Pct !== b.below40Pct) {
        return sortOrder === 'asc' ? a.below40Pct - b.below40Pct : b.below40Pct - a.below40Pct;
      }
      return sortOrder === 'asc' ? b.excellentPct - a.excellentPct : a.excellentPct - b.excellentPct;
    });
  }, [rows, sortOrder]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return ranked;
    return ranked.filter(
      (r) =>
        r.school.city.toLowerCase().includes(q) ||
        r.school.stateName.toLowerCase().includes(q) ||
        r.school.name.toLowerCase().includes(q)
    );
  }, [ranked, searchQuery]);

  const splitIndex = Math.ceil(filtered.length / 2);
  const leftHalf = filtered.slice(0, splitIndex);
  const rightHalf = filtered.slice(splitIndex);

  const handleExportCsv = () => {
    const headers = ['Rank', 'Code', 'School', 'City', 'Zone', 'Stage', 'Class', 'Subjects', '0-40% %', '41-60% %', '61-80% %', '81-100% %', 'Avg %'];
    const lines = ranked.map((r, i) => [
      i + 1,
      r.school.code,
      `"${r.school.name}"`,
      r.school.city,
      r.school.zone,
      stage.shortLabel,
      selectedGrade === 'All' ? stage.gradeRange : selectedGrade,
      `"${activeSubjects.map((s) => s.label).join(' | ')}"`,
      r.below40Pct,
      r.adequatePct,
      r.goodPct,
      r.excellentPct,
      r.avgScore,
    ]);
    const csv = [headers.join(','), ...lines.map((l) => l.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `align-4band-ranking-${stage.id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const allSelected = activeSubjects.length === stage.subjects.length;

  return (
    <div className="space-y-3.5">
      {/* Compact Subject Checkboxes */}
      <div className="card-surface px-4 py-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mr-1">
            Common Subjects:
          </span>
          {stage.subjects.map((subj) => {
            const checked = activeSubjects.some((s) => s.id === subj.id);
            return (
              <button
                key={subj.id}
                onClick={() => toggleSubj(subj.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all ${
                  checked
                    ? 'bg-[#114b9e] text-white border-[#114b9e]'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-blue-50'
                }`}
              >
                {checked ? <CheckSquare className="w-3 h-3 shrink-0" /> : <Square className="w-3 h-3 shrink-0 opacity-60" />}
                {subj.label}
              </button>
            );
          })}
          {!allSelected && (
            <button
              onClick={() => setCheckedSubjectIds([])}
              className="text-[11px] font-bold text-[#114b9e] hover:underline px-1.5"
            >
              Select All
            </button>
          )}
        </div>

        <button
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700"
        >
          <Download className="w-3.5 h-3.5" /> CSV
        </button>
      </div>

      {/* Butterfly Container */}
      <div className="card-surface p-4 space-y-3">
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2.5">
          <div className="flex items-center gap-x-4 gap-y-1.5 flex-wrap text-[11px] font-bold text-slate-700">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-2.5 rounded-[2px] border border-slate-700" style={{ backgroundColor: BAND_COLORS.needImp }} />
              0–40% Need Improvement
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-2.5 rounded-[2px] border border-slate-700" style={{ backgroundColor: BAND_COLORS.adequate }} />
              41–60% Adequate
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-2.5 rounded-[2px] border border-slate-700" style={{ backgroundColor: BAND_COLORS.good }} />
              61–80% Good
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-2.5 rounded-[2px] border border-slate-700" style={{ backgroundColor: BAND_COLORS.excellent }} />
              81–100% Excellent
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(0);
                }}
                placeholder="Find campus..."
                className="w-[140px] pl-8 pr-2.5 py-1 text-xs rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#114b9e] focus:outline-none"
              />
            </div>

            <div className="inline-flex bg-slate-100 border border-slate-200 rounded-lg p-0.5">
              <button
                onClick={() => setSortOrder('asc')}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold ${
                  sortOrder === 'asc' ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-600'
                }`}
              >
                <ArrowUpNarrowWide className="w-3 h-3" /> Best First
              </button>
              <button
                onClick={() => setSortOrder('desc')}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold ${
                  sortOrder === 'desc' ? 'bg-white text-rose-600 shadow-xs' : 'text-slate-600'
                }`}
              >
                <ArrowDownWideNarrow className="w-3 h-3" /> Worst First
              </button>
            </div>

            <div className="inline-flex bg-slate-100 border border-slate-200 rounded-lg p-0.5">
              <button
                onClick={() => setDisplayMode('butterfly')}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold ${
                  displayMode === 'butterfly' ? 'bg-white text-[#114b9e] shadow-xs' : 'text-slate-600'
                }`}
              >
                <Columns2 className="w-3 h-3" /> Butterfly
              </button>
              <button
                onClick={() => setDisplayMode('list')}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold ${
                  displayMode === 'list' ? 'bg-white text-[#114b9e] shadow-xs' : 'text-slate-600'
                }`}
              >
                <List className="w-3 h-3" /> List
              </button>
            </div>
          </div>
        </div>

        {displayMode === 'butterfly' ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <ButterflyHalf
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
              <ButterflyHalf
                title={
                  sortOrder === 'asc'
                    ? `Ranks #${splitIndex + 1} – #${filtered.length} (Higher <40% → Watch)`
                    : `Ranks #${splitIndex + 1} – #${filtered.length} (Lower <40% → Strongest)`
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
          <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
            {filtered.map((row) => {
              const rank = ranked.findIndex((x) => x.school.id === row.school.id) + 1;
              const pinned = pinnedIds.includes(row.school.id);
              return (
                <div
                  key={row.school.id}
                  onClick={() => onTogglePin(row.school.id)}
                  className={`grid grid-cols-1 lg:grid-cols-12 items-center gap-2.5 px-3 py-2 rounded-xl border cursor-pointer transition-all ${
                    pinned ? 'bg-orange-50/50 border-[#f97316]' : 'bg-white border-slate-100 hover:border-blue-200'
                  }`}
                >
                  <div className="lg:col-span-4 flex items-center gap-2 min-w-0">
                    {pinned ? <CheckSquare className="w-4 h-4 text-[#f97316] shrink-0" /> : <Square className="w-4 h-4 text-slate-300 shrink-0" />}
                    <span className="text-xs font-extrabold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 min-w-[38px] text-center">#{rank}</span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 truncate">{row.school.city}</div>
                      <div className="text-[10px] text-slate-500">{row.school.zone} · {formatNumberIN(row.assessed)} entries</div>
                    </div>
                  </div>
                  <div className="lg:col-span-5">
                    <DivergingTrack row={row} height={15} />
                  </div>
                  <div className="lg:col-span-3 flex items-center justify-end gap-2.5 text-[11px] font-bold">
                    <span className="text-rose-600">{row.below40Pct}%</span>
                    <span className="text-amber-600">{row.adequatePct}%</span>
                    <span className="text-blue-600">{row.goodPct}%</span>
                    <span className="text-emerald-600">{row.excellentPct}%</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export const ButterflyHalf: React.FC<{
  title: string;
  rows: ButterflyRow[];
  startRank: number;
  hoveredRowId: string | null;
  onHover: (id: string | null) => void;
  pinnedIds: string[];
  onTogglePin: (id: string) => void;
}> = ({ title, rows, startRank, hoveredRowId, onHover, pinnedIds, onTogglePin }) => {
  const ticks = [-100, -80, -60, -40, -20, 0, 20, 40, 60, 80, 100];
  const hoveredRow = rows.find((r) => r.school.id === hoveredRowId);
  const hoveredIdx = hoveredRow ? rows.indexOf(hoveredRow) : -1;

  return (
    <div className="flex flex-col">
      <div className="mb-1 px-1 flex items-center justify-between text-[11px] font-bold text-slate-700">
        <span>{title}</span>
        <span className="text-[10px] font-semibold text-slate-400">{rows.length} schools</span>
      </div>

      <div className="relative border border-slate-800 bg-white overflow-visible">
        <div className="pointer-events-none absolute inset-0 left-[72px] sm:left-[88px] right-0">
          {ticks.map((t) => {
            const pct = ((t + 100) / 200) * 100;
            return (
              <div
                key={t}
                className="absolute top-0 bottom-0"
                style={{
                  left: `${pct}%`,
                  borderLeft: t === 0 ? '1.5px solid #0f172a' : '1px dotted rgba(100,116,139,0.45)',
                  zIndex: t === 0 ? 15 : 0,
                }}
              />
            );
          })}
        </div>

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
                className={`relative flex items-center cursor-pointer transition-colors py-[2px] border-b border-dotted border-slate-200/80 last:border-b-0 ${
                  isHovered ? 'bg-[#c9dce9]/80' : isPinned ? 'bg-amber-100/75' : ''
                }`}
              >
                <div className="w-[72px] sm:w-[88px] shrink-0 px-1.5 flex items-center gap-1 text-[8.5px] leading-none overflow-hidden select-none">
                  <span className="font-bold text-slate-500 w-[20px] shrink-0 text-right">{rankNum}</span>
                  <span className={`truncate ${isHovered ? 'font-extrabold text-slate-900' : 'font-medium text-slate-700'}`}>
                    {row.school.city}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <DivergingTrack row={row} height={8.5} />
                </div>
              </div>
            );
          })}
        </div>

        {hoveredRow && (
          <div
            className="pointer-events-none absolute z-30 left-1/2 -translate-x-1/2 bg-slate-900/95 text-white rounded-xl px-3.5 py-2.5 shadow-2xl border border-white/15 text-[11px] min-w-[235px]"
            style={{
              top: hoveredIdx > rows.length * 0.65 ? Math.max(8, hoveredIdx * 13.5 - 122) : hoveredIdx * 13.5 + 22,
            }}
          >
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-white/15">
              <span className="font-bold text-xs truncate">
                #{startRank + hoveredIdx} {hoveredRow.school.city} ({hoveredRow.school.zone})
              </span>
              <span className="text-[10px] text-slate-300 shrink-0">{formatNumberIN(hoveredRow.assessed)}</span>
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-1 mt-1.5">
              <div className="flex justify-between gap-2"><span className="text-rose-300 font-semibold">0–40%:</span><b>{hoveredRow.below40Pct}%</b></div>
              <div className="flex justify-between gap-2"><span className="text-amber-300 font-semibold">41–60%:</span><b>{hoveredRow.adequatePct}%</b></div>
              <div className="flex justify-between gap-2"><span className="text-blue-300 font-semibold">61–80%:</span><b>{hoveredRow.goodPct}%</b></div>
              <div className="flex justify-between gap-2"><span className="text-emerald-300 font-semibold">81–100%:</span><b>{hoveredRow.excellentPct}%</b></div>
            </div>
          </div>
        )}
      </div>

      <div className="flex pt-1">
        <div className="w-[72px] sm:w-[88px] shrink-0" />
        <div className="flex-1 relative h-4 text-[9.5px] font-semibold text-slate-700">
          {ticks.map((t) => (
            <span
              key={t}
              className={`absolute -translate-x-1/2 ${t === 0 ? 'font-extrabold text-slate-900' : ''}`}
              style={{ left: `${((t + 100) / 200) * 100}%` }}
            >
              {Math.abs(t)}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
};

const DivergingTrack: React.FC<{ row: ButterflyRow; height: number }> = ({ row, height }) => {
  const leftWidth = Math.min(50, (row.below40Pct / 100) * 50);
  const adeqWidth = (row.adequatePct / 100) * 50;
  const goodWidth = (row.goodPct / 100) * 50;
  const excWidth = (row.excellentPct / 100) * 50;
  const rightTotal = adeqWidth + goodWidth + excWidth;

  return (
    <div className="relative w-full" style={{ height }}>
      {leftWidth > 0 && (
        <div
          className="absolute top-0 bottom-0 border border-slate-800/85"
          style={{ right: '50%', width: `${leftWidth}%`, backgroundColor: BAND_COLORS.needImp }}
        />
      )}
      {rightTotal > 0 && (
        <div className="absolute top-0 bottom-0 flex border-y border-r border-slate-800/85" style={{ left: '50%', width: `${rightTotal}%` }}>
          {adeqWidth > 0 && <div className="h-full border-r border-slate-800/70" style={{ width: `${(adeqWidth / rightTotal) * 100}%`, backgroundColor: BAND_COLORS.adequate }} />}
          {goodWidth > 0 && <div className="h-full border-r border-slate-800/70" style={{ width: `${(goodWidth / rightTotal) * 100}%`, backgroundColor: BAND_COLORS.good }} />}
          {excWidth > 0 && <div className="h-full" style={{ width: `${(excWidth / rightTotal) * 100}%`, backgroundColor: BAND_COLORS.excellent }} />}
        </div>
      )}
    </div>
  );
};

export const GrowthRatioSection: React.FC<{
  schools: School[];
  pinnedIds: string[];
  onTogglePin: (id: string) => void;
}> = ({ schools, pinnedIds, onTogglePin }) => {
  const [focus, setFocus] = useState<'all' | 'declining' | 'growing' | 'flat'>('all');

  const ranked = useMemo(() => [...schools].sort((a, b) => b.yoyGrowth - a.yoyGrowth), [schools]);
  const growing = schools.filter((s) => s.yoyGrowth > 0).length;
  const flat = schools.filter((s) => s.yoyGrowth >= -1 && s.yoyGrowth <= 1).length;
  const declining = schools.filter((s) => s.yoyGrowth < 0).length;
  const mean = round1(avg(schools.map((s) => s.yoyGrowth)));

  const histogram = useMemo(() => {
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
      count: ranked.filter((s) => s.yoyGrowth >= b.min && s.yoyGrowth < b.max).length,
    }));
  }, [ranked]);

  const rows = useMemo(() => {
    if (focus === 'all') return ranked;
    if (focus === 'declining') return ranked.filter((s) => s.yoyGrowth < 0).reverse();
    if (focus === 'growing') return ranked.filter((s) => s.yoyGrowth > 0);
    return ranked.filter((s) => s.yoyGrowth >= -1 && s.yoyGrowth <= 1);
  }, [ranked, focus]);

  const originPct = ((0 - -6) / (12 - -6)) * 100;

  return (
    <div className="space-y-4">
      <div className="card-surface p-4 space-y-3">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 flex items-center justify-between">
            <div><div className="text-[10.5px] font-extrabold uppercase text-emerald-700 flex items-center gap-1"><TrendingUp className="w-3.5 h-3.5" /> Growing</div><div className="text-[10px] text-slate-600">Growth &gt; 0%</div></div>
            <div className="text-[20px] font-extrabold text-slate-900">{growing}</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 flex items-center justify-between">
            <div><div className="text-[10.5px] font-extrabold uppercase text-slate-600 flex items-center gap-1"><Minus className="w-3.5 h-3.5" /> Flat</div><div className="text-[10px] text-slate-500">−1% to +1%</div></div>
            <div className="text-[20px] font-extrabold text-slate-900">{flat}</div>
          </div>
          <div className="rounded-xl border border-rose-200 bg-rose-50/70 px-3.5 py-2.5 flex items-center justify-between">
            <div><div className="text-[10.5px] font-extrabold uppercase text-rose-700 flex items-center gap-1"><TrendingDown className="w-3.5 h-3.5" /> Declining</div><div className="text-[10px] text-slate-600">Growth &lt; 0%</div></div>
            <div className="text-[20px] font-extrabold text-slate-900">{declining}</div>
          </div>
          <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-3.5 py-2.5 flex items-center justify-between">
            <div><div className="text-[10.5px] font-extrabold uppercase text-[#114b9e]">Mean Growth</div><div className="text-[10px] text-slate-600">Active avg</div></div>
            <div className={`text-[20px] font-extrabold ${mean >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>{mean >= 0 ? '+' : ''}{mean}%</div>
          </div>
        </div>

        <div className="h-[200px] min-h-[200px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={histogram} margin={{ top: 18, right: 16, left: -12, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 10.5, fontWeight: 600, fill: '#334155' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
              <Tooltip formatter={(val: number, name: string) => [`${val} schools`, name]} />
              <ReferenceLine x="0 to +2%" stroke="#0f172a" strokeWidth={2} strokeDasharray="5 3" position="start" label={{ value: '0% ORIGIN', position: 'top', fill: '#0f172a', fontSize: 10, fontWeight: 800 }} />
              <Bar dataKey="count" name="Schools" radius={[6, 6, 0, 0]} barSize={42}>
                {histogram.map((bin) => <Cell key={bin.label} fill={bin.color} fillOpacity={0.92} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card-surface p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm font-bold text-[#114b9e]">Ranked Schools vs. 0% Growth Origin</div>
          <div className="inline-flex bg-slate-100 border border-slate-200 rounded-lg p-0.5">
            {([
              { id: 'all', label: `All (${schools.length})` },
              { id: 'declining', label: `Declining (${declining})` },
              { id: 'growing', label: `Growing (${growing})` },
              { id: 'flat', label: `Flat (${flat})` },
            ] as const).map((f) => (
              <button
                key={f.id}
                onClick={() => setFocus(f.id)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold ${focus === f.id ? 'bg-white text-[#114b9e] shadow-xs' : 'text-slate-600'}`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5 max-h-[520px] overflow-y-auto pr-1">
          {rows.map((school) => {
            const rank = ranked.findIndex((x) => x.id === school.id) + 1;
            const val = school.yoyGrowth;
            const flatRow = val >= -1 && val <= 1;
            const color = flatRow ? '#64748b' : val >= 0 ? '#10b981' : '#ef4444';
            const valPct = ((Math.max(-6, Math.min(12, val)) + 6) / 18) * 100;
            const pinned = pinnedIds.includes(school.id);
            return (
              <div
                key={school.id}
                onClick={() => onTogglePin(school.id)}
                className={`grid grid-cols-1 md:grid-cols-12 items-center gap-2 px-3 py-2 rounded-xl border cursor-pointer ${
                  pinned ? 'bg-orange-50/60 border-[#f97316]' : 'bg-white border-slate-100 hover:border-blue-200'
                }`}
              >
                <div className="md:col-span-4 flex items-center gap-2 min-w-0">
                  {pinned ? <CheckSquare className="w-4 h-4 text-[#f97316] shrink-0" /> : <Square className="w-4 h-4 text-slate-300 shrink-0" />}
                  <span className="text-xs font-bold text-slate-500 w-8">#{rank}</span>
                  <div className="min-w-0 truncate text-xs font-bold text-slate-900">
                    {school.city} <span className="font-normal text-slate-500">· {school.zone}</span>
                  </div>
                </div>
                <div className="md:col-span-6 relative h-5 flex items-center">
                  <div className="w-full h-2 rounded-full bg-slate-100 relative overflow-hidden">
                    <div className="absolute top-0 bottom-0 left-0 bg-rose-50" style={{ width: `${originPct}%` }} />
                    <div className="absolute top-0 bottom-0 rounded-full" style={{ left: `${Math.min(originPct, valPct)}%`, width: `${Math.max(0.8, Math.abs(valPct - originPct))}%`, backgroundColor: color }} />
                  </div>
                  <div className="absolute top-0 bottom-0 w-[2px] bg-slate-900/80" style={{ left: `${originPct}%` }} />
                  <div className="absolute w-3 h-3 rounded-full border-2 border-white -translate-x-1/2" style={{ left: `${valPct}%`, backgroundColor: color }} />
                </div>
                <div className="md:col-span-2 text-right text-xs font-extrabold" style={{ color }}>
                  {val > 0 ? `+${val}%` : `${val}%`}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
