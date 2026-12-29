import React, { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  LabelList,
} from 'recharts';
import {
  ArrowLeft,
  ChevronRight,
  Download,
  Search,
  CheckSquare,
  Square,
  AlertTriangle,
  BookOpen,
  ArrowUpNarrowWide,
  ArrowDownWideNarrow,
  MapPin,
} from 'lucide-react';
import { Board, School, Zone } from '../types/school';
import { ZONE_COLORS } from '../data/benchmarks';
import { getStageById, StageId, StageSubjectMeta } from '../data/stages';
import { avg, round1, ZONES } from '../utils/analytics';
import {
  getSchoolStageSubjectResult,
  getSubjectBreakdownStats,
} from '../utils/stageAnalytics';
import { FourBandButterflySection, GrowthRatioSection } from './MarksWisePanels';
import { FourBandBar } from './FourBandBar';
import { ViewTabs } from './ViewTabs';

type MarksSubTab = 'subjects' | 'butterfly' | 'growth';

interface MarksWiseViewProps {
  allSchools: School[];
  zoneFilter: Zone | 'All';
  onChangeZone: (z: Zone | 'All') => void;
  pinnedIds: string[];
  onTogglePin: (id: string) => void;
  stageId?: StageId;
  onChangeStage?: (id: StageId) => void;
  onOpenMap?: () => void;
}

export const MarksWiseView: React.FC<MarksWiseViewProps> = ({
  allSchools,
  zoneFilter,
  onChangeZone,
  pinnedIds,
  onTogglePin,
  stageId: controlledStageId,
  onChangeStage,
  onOpenMap,
}) => {
  const [subTab, setSubTab] = useState<MarksSubTab>('subjects');
  const [localStageId, setLocalStageId] = useState<StageId>('secondary');
  const stageId = controlledStageId ?? localStageId;
  const [selectedGrade, setSelectedGrade] = useState<string | 'All'>('All');
  const [drillSubjectId, setDrillSubjectId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [boardFilter, setBoardFilter] = useState<Board | 'All'>('All');
  const [sortBy, setSortBy] = useState<'risk' | 'lowAvg' | 'highAvg'>('risk');

  React.useEffect(() => {
    setSelectedGrade('All');
    setDrillSubjectId(null);
    setSearchQuery('');
  }, [stageId]);

  const stage = useMemo(() => getStageById(stageId), [stageId]);

  const scopedSchools = useMemo(
    () => (zoneFilter === 'All' ? allSchools : allSchools.filter((s) => s.zone === zoneFilter)),
    [allSchools, zoneFilter]
  );

  const drillSubject: StageSubjectMeta | null = useMemo(() => {
    if (!drillSubjectId) return null;
    return stage.subjects.find((s) => s.id === drillSubjectId) ?? null;
  }, [stage, drillSubjectId]);

  // Keep sub-tab switch bar clean now that 5 stages live in the sidebar
  const stageBadge = (
    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#114b9e] bg-blue-50 border border-blue-200 px-3 py-1.5 rounded-lg">
      {stage.label} ({stage.gradeRange})
    </span>
  );

  // Summary cards for ALL common subjects in the active Stage & Class
  const subjectCards = useMemo(() => {
    return stage.subjects.map((subj) => {
      const scopedResults = scopedSchools.map((s) =>
        getSchoolStageSubjectResult(s, stage, subj, selectedGrade)
      );
      const netResults = allSchools.map((s) =>
        getSchoolStageSubjectResult(s, stage, subj, selectedGrade)
      );
      const stats = getSubjectBreakdownStats(scopedResults);
      const netAvg = round1(
        netResults.reduce((sum, r) => sum + r.avgScore * r.assessed, 0) /
          Math.max(1, netResults.reduce((sum, r) => sum + r.assessed, 0))
      );
      return { subj, stats, netAvg, results: scopedResults };
    });
  }, [stage, scopedSchools, allSchools, selectedGrade]);

  // Active Drill-Down data: Class comparison + Ranked Problem Schools
  const drillData = useMemo(() => {
    if (!drillSubject) return null;
    const gradeBreakdown = stage.grades.map((g) => {
      const res = scopedSchools.map((s) =>
        getSchoolStageSubjectResult(s, stage, drillSubject, g)
      );
      const st = getSubjectBreakdownStats(res);
      return { grade: g, avgScore: st.overallAvg, below40Pct: st.below40Pct };
    });

    const activeResults = scopedSchools
      .map((s) => getSchoolStageSubjectResult(s, stage, drillSubject, selectedGrade))
      .filter((r) => boardFilter === 'All' || r.school.board === boardFilter)
      .filter((r) => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return true;
        return (
          r.school.name.toLowerCase().includes(q) ||
          r.school.city.toLowerCase().includes(q) ||
          r.school.stateName.toLowerCase().includes(q) ||
          r.school.code.toLowerCase().includes(q)
        );
      });

    activeResults.sort((a, b) => {
      if (sortBy === 'risk') return b.below40Pct - a.below40Pct;
      if (sortBy === 'lowAvg') return a.avgScore - b.avgScore;
      return b.avgScore - a.avgScore;
    });

    const summaryStats = getSubjectBreakdownStats(activeResults);

    return { gradeBreakdown, activeResults, summaryStats };
  }, [drillSubject, stage, scopedSchools, selectedGrade, boardFilter, searchQuery, sortBy]);

  const handleExportDrillCsv = () => {
    if (!drillSubject || !drillData) return;
    const headers = [
      'Code',
      'School',
      'City',
      'State',
      'Zone',
      'Board',
      'Stage',
      'Class',
      'Subject',
      'Assessed',
      'Avg %',
      '<40% Need Imp %',
      '41-60% Adequate %',
      '61-80% Good %',
      '81-100% Excellent %',
    ];
    const rows = drillData.activeResults.map((r) => [
      r.school.code,
      `"${r.school.name}"`,
      r.school.city,
      r.school.stateName,
      r.school.zone,
      r.school.board,
      stage.shortLabel,
      selectedGrade === 'All' ? stage.gradeRange : selectedGrade,
      drillSubject.label,
      r.assessed,
      r.avgScore,
      r.below40Pct,
      r.band41_60Pct,
      r.band61_80Pct,
      r.band81_100Pct,
    ]);
    const csv = [headers.join(','), ...rows.map((x) => x.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `align-marks-${stage.id}-${drillSubject.id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const scopeTitle = zoneFilter === 'All' ? 'All India (160 Schools)' : `${zoneFilter} Zone (${scopedSchools.length})`;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold text-[#114b9e] tracking-tight flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-[#f97316]" />
            Marks-Wise Performance — Common Subjects
          </h1>
          <p className="text-[13px] text-slate-500 mt-0.5">
            Select a learning stage, inspect common subjects (Gender · Location · Board), and drill down directly into problem schools
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedGrade}
            onChange={(e) => setSelectedGrade(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-800 focus:outline-none focus:border-[#114b9e]"
          >
            <option value="All">All Classes ({stage.gradeRange})</option>
            {stage.grades.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>

          <select
            value={zoneFilter}
            onChange={(e) => onChangeZone(e.target.value as Zone | 'All')}
            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-800 focus:outline-none focus:border-[#114b9e]"
          >
            <option value="All">All India Zones (160)</option>
            {ZONES.map((z) => (
              <option key={z} value={z}>{z} Zone</option>
            ))}
          </select>

          {onOpenMap && (
            <button
              onClick={onOpenMap}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 hover:bg-[#114b9e] text-[#114b9e] hover:text-white text-xs font-bold transition-colors"
            >
              <MapPin className="w-3.5 h-3.5" /> India Map
            </button>
          )}
        </div>
      </div>

      {/* Active Stage Badge + Marks-Wise Mode Switch (stages are in sidebar) */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
        {stageBadge}

        <ViewTabs<MarksSubTab>
          activeTab={subTab}
          onChange={(t) => {
            setSubTab(t);
            if (t !== 'subjects') setDrillSubjectId(null);
          }}
          tabs={[
            { id: 'subjects', label: 'Subjects Overview' },
            { id: 'butterfly', label: '4-Band Ranking' },
            { id: 'growth', label: '0% Growth Ratio' },
          ]}
        />
      </div>

      {/* ================================================================
          VIEW A: ALL COMMON SUBJECTS OVERVIEW (Gender / Location / Board)
          ================================================================ */}
      {subTab === 'subjects' && !drillSubject && (
        <div className="space-y-4">
          {/* Quick Stage At-a-Glance Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
            {subjectCards.map(({ subj, stats }) => (
              <button
                key={subj.id}
                onClick={() => setDrillSubjectId(subj.id)}
                className="card-surface p-3.5 text-left transition-all hover:shadow-md border-l-4"
                style={{ borderLeftColor: subj.color }}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-extrabold uppercase tracking-wide" style={{ color: subj.textColor }}>
                    {subj.label}
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
                </div>
                <div className="flex items-baseline justify-between mt-1.5">
                  <span className="text-[21px] font-extrabold text-slate-900">{stats.overallAvg}%</span>
                  <span className={`text-[10.5px] font-bold ${stats.below40Pct > 16 ? 'text-rose-600' : 'text-amber-700'}`}>
                    {stats.below40Pct}% &lt;40%
                  </span>
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5">Click to drill into schools</div>
              </button>
            ))}
          </div>

          {/* Subject-by-Subject Color Band Cards (matches screenshot format, NO social group!) */}
          <div className="space-y-4">
            {subjectCards.map(({ subj, stats, netAvg }) => {
              const overallData =
                zoneFilter === 'All'
                  ? [{ name: 'Group Avg (160)', score: netAvg, fill: subj.color }]
                  : [
                      { name: `${zoneFilter} Zone`, score: stats.overallAvg, fill: subj.color },
                      { name: 'Group Avg (160)', score: netAvg, fill: '#94a3b8' },
                    ];
              const genderData = [
                { name: 'Boys', score: stats.boysAvg },
                { name: 'Girls', score: stats.girlsAvg },
              ];
              const categoryData = stats.byCategory.map((c) => ({ name: c.label, score: c.score }));
              const boardData = stats.byBoard.map((b) => ({ name: b.label, score: b.score }));

              return (
                <div key={subj.id} className="card-surface overflow-hidden">
                  {/* Crisp Luminous Subject Header */}
                  <div
                    className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 border-l-4"
                    style={{
                      background: `linear-gradient(90deg, ${subj.softBg} 0%, #ffffff 100%)`,
                      borderLeftColor: subj.color,
                    }}
                  >
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: subj.color }}
                      />
                      <span className="text-sm font-extrabold" style={{ color: subj.textColor }}>
                        {subj.label}
                      </span>
                      <span className="text-[11px] font-semibold bg-white/85 border border-slate-200/80 text-slate-600 px-2 py-0.5 rounded-full">
                        {selectedGrade === 'All' ? `${stage.shortLabel} (${stage.gradeRange})` : selectedGrade}
                      </span>
                      <span
                        className={`text-[11px] font-semibold bg-white/85 border px-2 py-0.5 rounded-full ${
                          stats.below40Pct > 16
                            ? 'border-rose-200 text-rose-700'
                            : 'border-slate-200/80 text-slate-600'
                        }`}
                      >
                        &lt;40% Risk: {stats.below40Pct}%
                      </span>
                    </div>

                    <button
                      onClick={() => setDrillSubjectId(subj.id)}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 hover:border-slate-300 hover:text-slate-900 text-[11px] font-bold shadow-xs transition-colors"
                    >
                      Drill Down Schools <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Clean 4-panel Grid: Overall · By Gender · By Category · By Board */}
                  <div className="p-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-3.5">
                    <div className="xl:col-span-4 border border-slate-100 rounded-xl p-3 bg-slate-50/40">
                      <div className="text-xs font-bold text-slate-700 mb-1">Overall Performance</div>
                      <div className="h-[135px] min-h-[135px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={overallData} layout="vertical" margin={{ top: 6, right: 42, left: 6, bottom: 2 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                            <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fontSize: 10 }} />
                            <YAxis type="category" dataKey="name" width={96} tick={{ fontSize: 11, fontWeight: 600, fill: '#334155' }} />
                            <Tooltip formatter={(v: number, name: string) => [`${v}%`, name]} />
                            <Bar dataKey="score" name="Avg %" radius={[0, 5, 5, 0]} barSize={24}>
                              {overallData.map((d) => (
                                <Cell key={d.name} fill={d.fill} />
                              ))}
                              <LabelList dataKey="score" position="right" formatter={(v: number) => `${v}%`} style={{ fontSize: 11, fontWeight: 800, fill: '#0f172a' }} />
                            </Bar>
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="xl:col-span-2 border border-slate-100 rounded-xl p-3 bg-slate-50/40">
                      <div className="text-xs font-bold text-slate-700 mb-1">By Gender</div>
                      <div className="h-[135px] min-h-[135px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={genderData} margin={{ top: 8, right: 6, left: -24, bottom: 2 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                            <XAxis dataKey="name" tick={{ fontSize: 10.5, fontWeight: 600 }} />
                            <YAxis domain={[0, 100]} tick={{ fontSize: 9.5 }} />
                            <Tooltip formatter={(v: number, name: string) => [`${v}%`, name]} />
                            <Bar dataKey="score" name="Avg %" fill={subj.color} radius={[4, 4, 0, 0]} barSize={28} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="xl:col-span-3 border border-slate-100 rounded-xl p-3 bg-slate-50/40">
                      <div className="text-xs font-bold text-slate-700 mb-1">By Category</div>
                      <div className="h-[135px] min-h-[135px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={categoryData} margin={{ top: 8, right: 6, left: -24, bottom: 2 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                            <XAxis dataKey="name" tick={{ fontSize: 10, fontWeight: 600 }} />
                            <YAxis domain={[0, 100]} tick={{ fontSize: 9.5 }} />
                            <Tooltip formatter={(v: number, name: string) => [`${v}%`, name]} />
                            <Bar dataKey="score" name="Avg %" fill={subj.color} radius={[4, 4, 0, 0]} barSize={24} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="xl:col-span-3 border border-slate-100 rounded-xl p-3 bg-slate-50/40">
                      <div className="text-xs font-bold text-slate-700 mb-1">By Board</div>
                      <div className="h-[135px] min-h-[135px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={boardData} layout="vertical" margin={{ top: 6, right: 20, left: -8, bottom: 2 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                            <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 9.5 }} />
                            <YAxis type="category" dataKey="name" width={48} tick={{ fontSize: 10.5, fontWeight: 600 }} />
                            <Tooltip formatter={(v: number, name: string) => [`${v}%`, name]} />
                            <Bar dataKey="score" name="Avg %" fill={subj.color} radius={[0, 4, 4, 0]} barSize={16} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {subTab === 'butterfly' && (
        <FourBandButterflySection
          schools={scopedSchools}
          stage={stage}
          selectedGrade={selectedGrade}
          pinnedIds={pinnedIds}
          onTogglePin={onTogglePin}
        />
      )}

      {subTab === 'growth' && (
        <GrowthRatioSection
          schools={scopedSchools}
          pinnedIds={pinnedIds}
          onTogglePin={onTogglePin}
        />
      )}

      {/* ================================================================
          VIEW B: DRILL-DOWN (Stage → Subject → Class → Problem Schools)
          ================================================================ */}
      {subTab === 'subjects' && drillSubject && drillData && (
        <div className="space-y-4">
          {/* Breadcrumb Bar */}
          <div className="card-surface px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-bold flex-wrap">
              <button
                onClick={() => setDrillSubjectId(null)}
                className="inline-flex items-center gap-1 text-[#114b9e] hover:underline"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> All Subjects
              </button>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              <span style={{ color: drillSubject.textColor }}>
                {stage.shortLabel} · {drillSubject.label}
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-slate-800">
                {selectedGrade === 'All' ? `All Classes (${stage.gradeRange})` : selectedGrade}
              </span>
              <span className="text-slate-400 font-normal ml-1">· {scopeTitle}</span>
            </div>

            <button
              onClick={handleExportDrillCsv}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          </div>

          {/* Class-by-Class Drill Pills inside the selected Subject */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <button
              onClick={() => setSelectedGrade('All')}
              className={`card-surface p-3 text-left border transition-all ${
                selectedGrade === 'All' ? 'border-[#114b9e] ring-1 ring-[#114b9e]/30 bg-blue-50/40' : ''
              }`}
            >
              <div className="text-[10.5px] font-bold uppercase text-slate-500">All Classes ({stage.gradeRange})</div>
              <div className="text-[19px] font-extrabold text-slate-900 mt-0.5">{drillData.summaryStats.overallAvg}%</div>
              <div className="text-[10px] font-semibold text-rose-600">{drillData.summaryStats.below40Pct}% below 40%</div>
            </button>
            {drillData.gradeBreakdown.map((gb) => (
              <button
                key={gb.grade}
                onClick={() => setSelectedGrade(gb.grade)}
                className={`card-surface p-3 text-left border transition-all ${
                  selectedGrade === gb.grade ? 'border-[#114b9e] ring-1 ring-[#114b9e]/30 bg-blue-50/40' : ''
                }`}
              >
                <div className="text-[10.5px] font-bold uppercase text-slate-500">{gb.grade} · {drillSubject.label}</div>
                <div className="text-[19px] font-extrabold text-slate-900 mt-0.5">{gb.avgScore}%</div>
                <div className={`text-[10px] font-semibold ${gb.below40Pct > 16 ? 'text-rose-600' : 'text-amber-700'}`}>
                  {gb.below40Pct}% below 40%
                </div>
              </button>
            ))}
          </div>

          {/* Problem Schools Ranked Table */}
          <div className="card-surface p-4 sm:p-5 space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
              <div>
                <h2 className="text-[15.5px] font-bold text-[#114b9e] flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-500" />
                  {drillSubject.label} School Drill-Down ({drillData.activeResults.length} schools)
                </h2>
                <p className="text-xs text-slate-500">
                  Spot exact campuses needing intervention in <b>{selectedGrade === 'All' ? stage.gradeRange : selectedGrade} {drillSubject.label}</b>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search city or school..."
                    className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#114b9e] focus:outline-none w-[170px]"
                  />
                </div>

                <select
                  value={boardFilter}
                  onChange={(e) => setBoardFilter(e.target.value as Board | 'All')}
                  className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white font-semibold text-slate-700"
                >
                  <option value="All">Board: All</option>
                  <option value="CBSE">CBSE</option>
                  <option value="ICSE">ICSE</option>
                  <option value="State">State</option>
                </select>

                <div className="inline-flex bg-slate-100 border border-slate-200 rounded-lg p-0.5">
                  <button
                    onClick={() => setSortBy('risk')}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold ${
                      sortBy === 'risk' ? 'bg-white text-rose-600 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    <ArrowDownWideNarrow className="w-3 h-3" /> Highest &lt;40%
                  </button>
                  <button
                    onClick={() => setSortBy('lowAvg')}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold ${
                      sortBy === 'lowAvg' ? 'bg-white text-amber-700 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    Lowest Avg
                  </button>
                  <button
                    onClick={() => setSortBy('highAvg')}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold ${
                      sortBy === 'highAvg' ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    <ArrowUpNarrowWide className="w-3 h-3" /> Best
                  </button>
                </div>
              </div>
            </div>

            <div className="overflow-auto max-h-[460px] rounded-lg border border-slate-200">
              <table className="w-full text-left border-collapse text-xs min-w-[740px]">
                <thead className="sticky top-0 bg-[#dce8fb] text-[#114b9e] z-10">
                  <tr>
                    <th className="py-2.5 px-2 w-8 text-center">Pin</th>
                    <th className="py-2.5 px-2 w-10 font-bold">#</th>
                    <th className="py-2.5 px-3 font-bold">School</th>
                    <th className="py-2.5 px-2 font-bold">Zone</th>
                    <th className="py-2.5 px-2 font-bold text-center">Avg %</th>
                    <th className="py-2.5 px-2 font-bold text-center">&lt;40% Risk</th>
                    <th className="py-2.5 px-3 font-bold min-w-[200px]">4-Band Split (0–40 · 41–60 · 61–80 · 81–100)</th>
                    <th className="py-2.5 px-2 font-bold text-center">Students</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {drillData.activeResults.map((r, i) => {
                    const pinned = pinnedIds.includes(r.school.id);
                    return (
                      <tr key={r.school.id} className="hover:bg-blue-50/40 transition-colors">
                        <td className="py-2 px-2 text-center">
                          <button onClick={() => onTogglePin(r.school.id)} className="text-slate-400 hover:text-[#114b9e]">
                            {pinned ? <CheckSquare className="w-4 h-4 text-[#f97316]" /> : <Square className="w-4 h-4" />}
                          </button>
                        </td>
                        <td className="py-2 px-2 font-bold text-slate-500">{i + 1}</td>
                        <td className="py-2 px-3">
                          <div className="font-bold text-slate-800">{r.school.city}</div>
                          <div className="text-[10px] text-slate-500">
                            {r.school.stateName} · {r.school.board} · {r.school.setting}
                          </div>
                        </td>
                        <td className="py-2 px-2">
                          <span
                            className="px-1.5 py-0.5 rounded text-[10px] font-bold text-white"
                            style={{ backgroundColor: ZONE_COLORS[r.school.zone] }}
                          >
                            {r.school.zone}
                          </span>
                        </td>
                        <td className="py-2 px-2 text-center font-extrabold text-slate-900">{r.avgScore}%</td>
                        <td className="py-2 px-2 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full font-bold text-[11px] ${
                              r.below40Pct >= 25
                                ? 'bg-rose-100 text-rose-700'
                                : r.below40Pct >= 14
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            {r.below40Pct}%
                          </span>
                        </td>
                        <td className="py-2 px-3">
                          <FourBandBar
                            below40Pct={r.below40Pct}
                            adequatePct={r.band41_60Pct}
                            goodPct={r.band61_80Pct}
                            excellentPct={r.band81_100Pct}
                            height={12}
                          />
                        </td>
                        <td className="py-2 px-2 text-center text-slate-600 font-medium">{r.assessed}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="text-[11px] text-slate-500">
              Showing all <b>{drillData.activeResults.length}</b> schools
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
