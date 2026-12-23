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
  Brain,
  Download,
  Search,
  CheckSquare,
  Square,
  AlertTriangle,
  ArrowUpNarrowWide,
  ArrowDownWideNarrow,
} from 'lucide-react';
import { School, Zone } from '../types/school';
import { ZONE_COLORS } from '../data/benchmarks';
import { getStageById, LEARNING_STAGES, StageId } from '../data/stages';
import { avg, round1, ZONES } from '../utils/analytics';
import {
  BLOOM_LEVEL_DEFS,
  BloomLevelKey,
  getSchoolBloomBands,
  getSchoolBloomScore,
  getZoneBloomBreakdown,
} from '../utils/stageAnalytics';
import { ButterflyHalf, ButterflyRow } from './MarksWisePanels';
import { FourBandBar } from './FourBandBar';

interface BloomsLevelsViewProps {
  allSchools: School[];
  zoneFilter: Zone | 'All';
  onChangeZone: (z: Zone | 'All') => void;
  pinnedIds: string[];
  onTogglePin: (id: string) => void;
}

type DrillMode = 'butterfly' | 'zones' | 'schools';

export const BloomsLevelsView: React.FC<BloomsLevelsViewProps> = ({
  allSchools,
  zoneFilter,
  onChangeZone,
  pinnedIds,
  onTogglePin,
}) => {
  const [stageId, setStageId] = useState<StageId>('preparatory');
  const [selectedGrade, setSelectedGrade] = useState<string | 'All'>('All');
  const [subjectId, setSubjectId] = useState<string>('science');
  const [selectedLevel, setSelectedLevel] = useState<BloomLevelKey>('apply');
  const [drillMode, setDrillMode] = useState<DrillMode>('butterfly');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [hoveredRowId, setHoveredRowId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const stage = useMemo(() => getStageById(stageId), [stageId]);
  const activeSubject = useMemo(
    () => stage.subjects.find((s) => s.id === subjectId) ?? stage.subjects[0],
    [stage, subjectId]
  );

  const scopedSchools = useMemo(
    () => (zoneFilter === 'All' ? allSchools : allSchools.filter((s) => s.zone === zoneFilter)),
    [allSchools, zoneFilter]
  );

  const activeLevelDef = useMemo(
    () => BLOOM_LEVEL_DEFS.find((b) => b.key === selectedLevel) ?? BLOOM_LEVEL_DEFS[0],
    [selectedLevel]
  );

  const handleStageChange = (id: StageId) => {
    setStageId(id);
    setSelectedGrade('All');
    const nextStage = getStageById(id);
    if (!nextStage.subjects.some((s) => s.id === subjectId)) {
      setSubjectId(nextStage.subjects[0].id);
    }
    setSearchQuery('');
  };

  // Left chart: All 6 Bloom's levels for the active Subject at a glance
  const atAGlanceData = useMemo(() => {
    return BLOOM_LEVEL_DEFS.map((b) => {
      const score = scopedSchools.length
        ? round1(avg(scopedSchools.map((s) => getSchoolBloomScore(s, stage, activeSubject, b.key, selectedGrade))))
        : 0;
      return { key: b.key, label: b.label, tier: b.tier, color: b.color, score };
    });
  }, [scopedSchools, stage, activeSubject, selectedGrade]);

  // Right chart: Selected Bloom's level (clean Group Avg only when all 160 selected, or Zone vs Group Avg)
  const compareAvgData = useMemo(() => {
    const scopeScore = scopedSchools.length
      ? round1(avg(scopedSchools.map((s) => getSchoolBloomScore(s, stage, activeSubject, selectedLevel, selectedGrade))))
      : 0;
    const netScore = round1(
      avg(allSchools.map((s) => getSchoolBloomScore(s, stage, activeSubject, selectedLevel, selectedGrade)))
    );
    if (zoneFilter === 'All') {
      return [{ name: 'Group Avg (160)', score: netScore, fill: activeLevelDef.color }];
    }
    return [
      { name: 'Group Avg (160)', score: netScore, fill: '#94a3b8' },
      { name: `${zoneFilter} Zone`, score: scopeScore, fill: activeLevelDef.color },
    ];
  }, [scopedSchools, allSchools, stage, activeSubject, selectedLevel, activeLevelDef.color, zoneFilter, selectedGrade]);

  // Bottom zone breakdown
  const zoneBars = useMemo(
    () => getZoneBloomBreakdown(allSchools, stage, activeSubject, selectedLevel, selectedGrade),
    [allSchools, stage, activeSubject, selectedLevel, selectedGrade]
  );

  // Full 160-school table & 4-Band Butterfly rows
  const schoolRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedSchools
      .filter((s) => {
        if (!q) return true;
        return (
          s.name.toLowerCase().includes(q) ||
          s.city.toLowerCase().includes(q) ||
          s.stateName.toLowerCase().includes(q) ||
          s.code.toLowerCase().includes(q)
        );
      })
      .map((s) => {
        const b = getSchoolBloomBands(s, stage, activeSubject, selectedLevel, selectedGrade);
        return {
          school: s,
          score: b.score,
          assessed: b.assessed,
          below40Count: b.below40Count,
          below40Pct: b.below40Pct,
          adequatePct: b.adequatePct,
          goodPct: b.goodPct,
          excellentPct: b.excellentPct,
          avgScore: b.score,
        } as ButterflyRow & { score: number };
      })
      .sort((a, b) => a.score - b.score);
  }, [scopedSchools, stage, activeSubject, selectedLevel, selectedGrade, searchQuery]);

  const butterflyRanked = useMemo(() => {
    return [...schoolRows].sort((a, b) => {
      if (a.below40Pct !== b.below40Pct) {
        return sortOrder === 'asc' ? a.below40Pct - b.below40Pct : b.below40Pct - a.below40Pct;
      }
      return sortOrder === 'asc' ? b.excellentPct - a.excellentPct : a.excellentPct - b.excellentPct;
    });
  }, [schoolRows, sortOrder]);

  const butterflySplit = Math.ceil(butterflyRanked.length / 2);
  const butterflyLeft = butterflyRanked.slice(0, butterflySplit);
  const butterflyRight = butterflyRanked.slice(butterflySplit);

  // Summary LOTS vs HOTS averages for the active scope & subject
  const lotsAvg = round1(avg(atAGlanceData.filter((d) => d.tier === 'LOTS').map((d) => d.score)));
  const hotsAvg = round1(avg(atAGlanceData.filter((d) => d.tier === 'HOTS').map((d) => d.score)));

  const handleExportCsv = () => {
    const headers = ['Code', 'School', 'City', 'State', 'Zone', 'Board', 'Stage', 'Subject', 'Bloom Level', 'Tier', 'Mastery %', '0-40% %', '41-60% %', '61-80% %', '81-100% %'];
    const rows = schoolRows.map((r) => [
      r.school.code,
      `"${r.school.name}"`,
      r.school.city,
      r.school.stateName,
      r.school.zone,
      r.school.board,
      stage.shortLabel,
      activeSubject.label,
      activeLevelDef.label,
      activeLevelDef.tier,
      r.score,
      r.below40Pct,
      r.adequatePct,
      r.goodPct,
      r.excellentPct,
    ]);
    const csv = [headers.join(','), ...rows.map((x) => x.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `align-blooms-${stage.id}-${activeSubject.id}-${selectedLevel}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold text-[#114b9e] tracking-tight flex items-center gap-2">
            <Brain className="w-6 h-6 text-[#f97316]" />
            Bloom’s Taxonomy Levels — Reporting &amp; Comparison
          </h1>
          <p className="text-[13px] text-slate-500 mt-0.5">
            Compare all 160 schools across <b>Remember · Understand (LOTS)</b> and <b>Apply · Analyze · Evaluate · Create (HOTS)</b>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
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
        </div>
      </div>

      {/* 5-Stage Tabs */}
      <div className="max-w-full overflow-x-auto">
        <div className="inline-flex flex-nowrap items-center gap-1 bg-white border border-slate-200 rounded-xl p-1 shadow-xs">
          {LEARNING_STAGES.map((st) => {
            const active = st.id === stageId;
            return (
              <button
                key={st.id}
                onClick={() => handleStageChange(st.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                  active
                    ? 'bg-[#114b9e] text-white shadow-xs'
                    : 'text-slate-600 hover:bg-blue-50 hover:text-[#114b9e]'
                }`}
              >
                {st.shortLabel}{' '}
                <span className={`font-semibold ${active ? 'text-blue-200' : 'text-slate-400'}`}>
                  ({st.gradeRange})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Subject Filter Pills + Compact LOTS/HOTS Summary */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mr-1">
            Subject:
          </span>
          {stage.subjects.map((s) => {
            const active = s.id === activeSubject.id;
            return (
              <button
                key={s.id}
                onClick={() => setSubjectId(s.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all ${
                  active ? 'text-white border-transparent shadow-sm' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
                style={active ? { backgroundColor: s.color } : undefined}
              >
                {!active && (
                  <span
                    className="inline-block w-2 h-2 rounded-full mr-1.5"
                    style={{ backgroundColor: s.color }}
                  />
                )}
                {s.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 text-xs font-bold">
          <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200">
            LOTS Avg: {lotsAvg}%
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-violet-50 text-violet-800 border border-violet-200">
            HOTS Avg: {hotsAvg}%
          </span>
        </div>
      </div>

      {/* Main Colored Subject Band (exact same layout as Competency-Wise!) */}
      <div className="card-surface overflow-hidden">
        <div
          className="px-4 py-2.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-white"
          style={{ backgroundColor: activeSubject.color }}
        >
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[15px] font-extrabold">{activeSubject.label}</span>
            <span className="text-[11px] font-semibold bg-white/20 px-2 py-0.5 rounded-full">
              {selectedGrade === 'All' ? `${stage.label} (${stage.gradeRange})` : `${selectedGrade} · ${stage.shortLabel}`}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-xs font-bold text-white/95 whitespace-nowrap">
              Select Bloom’s Level
            </label>
            <select
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value as BloomLevelKey)}
              className="px-3 py-1.5 rounded-lg bg-white text-slate-900 text-xs font-bold focus:outline-none shadow-xs"
            >
              {BLOOM_LEVEL_DEFS.map((b) => (
                <option key={b.key} value={b.key}>
                  {b.label} ({b.tier})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="p-4 space-y-4">
          {/* Top Row: Left = All 6 Bloom's levels at a glance · Right = Selected Level Descriptor Bar */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            <div className="xl:col-span-6 border border-slate-200 rounded-xl p-4 bg-white">
              <div className="text-xs font-bold text-slate-800 mb-2">
                All Bloom’s levels for {activeSubject.label} at a glance
                <span className="font-normal text-slate-400 ml-1.5">(click bar to select)</span>
              </div>
              <div className="h-[230px] min-h-[230px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={atAGlanceData} margin={{ top: 20, right: 12, left: -18, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fontWeight: 700, fill: '#334155' }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 10, fill: '#64748b' }} unit="%" />
                    <Tooltip formatter={(val: number, name: string) => [`${val}%`, name]} />
                    <Bar
                      dataKey="score"
                      name="Avg Mastery %"
                      radius={[5, 5, 0, 0]}
                      barSize={34}
                      className="cursor-pointer"
                      onClick={(d) => {
                        if (d && d.key) setSelectedLevel(d.key as BloomLevelKey);
                      }}
                    >
                      {atAGlanceData.map((entry) => (
                        <Cell
                          key={entry.key}
                          fill={entry.color}
                          fillOpacity={entry.key === selectedLevel ? 1 : 0.42}
                        />
                      ))}
                      <LabelList dataKey="score" position="top" formatter={(v: number) => `${v}%`} style={{ fontSize: 10.5, fontWeight: 700, fill: '#334155' }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="xl:col-span-6 border border-slate-200 rounded-xl p-4 bg-white flex flex-col">
              <div className="text-xs font-bold text-slate-800 leading-snug mb-2 flex items-center gap-1.5 flex-wrap">
                <span className="px-2 py-0.5 rounded text-white" style={{ backgroundColor: activeLevelDef.color }}>
                  {activeLevelDef.label}
                </span>
                <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${activeLevelDef.tier === 'HOTS' ? 'bg-violet-100 text-violet-700' : 'bg-amber-100 text-amber-800'}`}>
                  {activeLevelDef.tier}
                </span>
                <span className="text-slate-600 font-medium">{activeLevelDef.desc}</span>
              </div>
              <div className="h-[210px] min-h-[210px] w-full flex-1">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={compareAvgData} layout="vertical" margin={{ top: 18, right: 44, left: 10, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                    <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fontSize: 10.5, fill: '#64748b' }} />
                    <YAxis type="category" dataKey="name" width={110} tick={{ fontSize: 11.5, fontWeight: 700, fill: '#334155' }} />
                    <Tooltip formatter={(val: number, name: string) => [`${val}%`, name]} />
                    <Bar dataKey="score" name="Mastery %" radius={[0, 6, 6, 0]} barSize={30}>
                      {compareAvgData.map((d) => (
                        <Cell key={d.name} fill={d.fill} />
                      ))}
                      <LabelList dataKey="score" position="right" formatter={(v: number) => `${v}%`} style={{ fontSize: 12, fontWeight: 800, fill: '#0f172a' }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Bottom Full-Width Drill-Down Card: 4-Band Scale | By Zone | Problem Schools */}
          <div className="border border-slate-200 rounded-xl p-4 bg-white space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div className="text-xs font-bold text-slate-800">
                {activeLevelDef.label} ({activeLevelDef.tier}) —{' '}
                {drillMode === 'butterfly'
                  ? `4-Band School Scale (${butterflyRanked.length} schools)`
                  : drillMode === 'zones'
                  ? 'Zone-Wise Comparison'
                  : `Schools Ranked Lowest First (${schoolRows.length})`}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex bg-slate-100 border border-slate-200 rounded-lg p-0.5">
                  <button
                    onClick={() => setDrillMode('butterfly')}
                    className={`px-3 py-1 rounded-md text-xs font-bold ${drillMode === 'butterfly' ? 'bg-white text-[#114b9e] shadow-xs' : 'text-slate-600'}`}
                  >
                    4-Band Scale
                  </button>
                  <button
                    onClick={() => setDrillMode('zones')}
                    className={`px-3 py-1 rounded-md text-xs font-bold ${drillMode === 'zones' ? 'bg-white text-[#114b9e] shadow-xs' : 'text-slate-600'}`}
                  >
                    By Zone
                  </button>
                  <button
                    onClick={() => setDrillMode('schools')}
                    className={`px-3 py-1 rounded-md text-xs font-bold ${drillMode === 'schools' ? 'bg-white text-[#114b9e] shadow-xs' : 'text-slate-600'}`}
                  >
                    Problem Schools
                  </button>
                </div>

                {drillMode === 'butterfly' && (
                  <div className="inline-flex bg-slate-100 border border-slate-200 rounded-lg p-0.5">
                    <button
                      onClick={() => setSortOrder('asc')}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold ${sortOrder === 'asc' ? 'bg-white text-emerald-700 shadow-xs' : 'text-slate-600'}`}
                    >
                      <ArrowUpNarrowWide className="w-3 h-3" /> Best First
                    </button>
                    <button
                      onClick={() => setSortOrder('desc')}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-bold ${sortOrder === 'desc' ? 'bg-white text-rose-600 shadow-xs' : 'text-slate-600'}`}
                    >
                      <ArrowDownWideNarrow className="w-3 h-3" /> Worst First
                    </button>
                  </div>
                )}

                {drillMode !== 'zones' && (
                  <>
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search city..."
                        className="pl-8 pr-3 py-1 text-xs rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#114b9e] focus:outline-none w-[145px]"
                      />
                    </div>
                    <button
                      onClick={handleExportCsv}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700"
                    >
                      <Download className="w-3.5 h-3.5" /> CSV
                    </button>
                  </>
                )}
              </div>
            </div>

            {drillMode === 'butterfly' ? (
              <div className="space-y-3">
                <div className="flex items-center gap-x-4 gap-y-1.5 flex-wrap text-[11px] font-bold text-slate-700">
                  <span className="inline-flex items-center gap-1.5"><span className="w-3 h-2.5 rounded-[2px] border border-slate-700 bg-[#ef4444]" /> 0–40% Need Improvement</span>
                  <span className="inline-flex items-center gap-1.5"><span className="w-3 h-2.5 rounded-[2px] border border-slate-700 bg-[#f59e0b]" /> 41–60% Adequate</span>
                  <span className="inline-flex items-center gap-1.5"><span className="w-3 h-2.5 rounded-[2px] border border-slate-700 bg-[#3b82f6]" /> 61–80% Good</span>
                  <span className="inline-flex items-center gap-1.5"><span className="w-3 h-2.5 rounded-[2px] border border-slate-700 bg-[#10b981]" /> 81–100% Excellent</span>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <ButterflyHalf
                    title={sortOrder === 'asc' ? `Ranks #1 – #${butterflyLeft.length} (Lowest <40% → Best)` : `Ranks #1 – #${butterflyLeft.length} (Highest <40% → Priority)`}
                    rows={butterflyLeft}
                    startRank={1}
                    hoveredRowId={hoveredRowId}
                    onHover={setHoveredRowId}
                    pinnedIds={pinnedIds}
                    onTogglePin={onTogglePin}
                  />
                  {butterflyRight.length > 0 && (
                    <ButterflyHalf
                      title={sortOrder === 'asc' ? `Ranks #${butterflySplit + 1} – #${butterflyRanked.length} (Higher <40% → Watch)` : `Ranks #${butterflySplit + 1} – #${butterflyRanked.length} (Lower <40% → Strongest)`}
                      rows={butterflyRight}
                      startRank={butterflySplit + 1}
                      hoveredRowId={hoveredRowId}
                      onHover={setHoveredRowId}
                      pinnedIds={pinnedIds}
                      onTogglePin={onTogglePin}
                    />
                  )}
                </div>
              </div>
            ) : drillMode === 'zones' ? (
              <div className="h-[220px] min-h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={zoneBars} margin={{ top: 20, right: 20, left: -12, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="zone" tickFormatter={(v) => `${v} Zone`} tick={{ fontSize: 12, fontWeight: 700, fill: '#334155' }} />
                    <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 10.5, fill: '#64748b' }} />
                    <Tooltip formatter={(val: number, name: string) => [`${val}%`, name]} />
                    <Bar
                      dataKey="score"
                      name={`${activeLevelDef.label} Avg %`}
                      radius={[6, 6, 0, 0]}
                      barSize={58}
                      className="cursor-pointer"
                      onClick={(d) => {
                        if (d && d.zone) {
                          onChangeZone(d.zone as Zone);
                          setDrillMode('schools');
                        }
                      }}
                    >
                      {zoneBars.map((entry) => (
                        <Cell key={entry.zone} fill={activeLevelDef.color} fillOpacity={zoneFilter === 'All' || zoneFilter === entry.zone ? 0.95 : 0.35} />
                      ))}
                      <LabelList dataKey="score" position="top" formatter={(v: number) => `${v}%`} style={{ fontSize: 11.5, fontWeight: 800, fill: '#0f172a' }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="overflow-auto max-h-[420px] rounded-lg border border-slate-200">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="sticky top-0 bg-[#dce8fb] text-[#114b9e] z-10">
                    <tr>
                      <th className="py-2 px-2 w-8 text-center">Pin</th>
                      <th className="py-2 px-2 w-10 font-bold">#</th>
                      <th className="py-2 px-3 font-bold">School</th>
                      <th className="py-2 px-2 font-bold">Zone</th>
                      <th className="py-2 px-3 font-bold text-center">{activeLevelDef.label} %</th>
                      <th className="py-2 px-3 font-bold min-w-[180px]">4-Band Split (Click for %)</th>
                      <th className="py-2 px-3 font-bold min-w-[130px]">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {schoolRows.map((r, i) => {
                      const pinned = pinnedIds.includes(r.school.id);
                      const status =
                        r.score < 40
                          ? { label: 'Critical (<40%)', cls: 'bg-rose-100 text-rose-700' }
                          : r.score < 60
                          ? { label: 'Adequate (41–60%)', cls: 'bg-amber-100 text-amber-800' }
                          : r.score < 80
                          ? { label: 'Good (61–80%)', cls: 'bg-blue-100 text-blue-800' }
                          : { label: 'Strong (81%+)', cls: 'bg-emerald-100 text-emerald-800' };
                      return (
                        <tr key={r.school.id} className="hover:bg-blue-50/40">
                          <td className="py-2 px-2 text-center">
                            <button onClick={() => onTogglePin(r.school.id)} className="text-slate-400 hover:text-[#114b9e]">
                              {pinned ? <CheckSquare className="w-4 h-4 text-[#f97316]" /> : <Square className="w-4 h-4" />}
                            </button>
                          </td>
                          <td className="py-2 px-2 font-bold text-slate-500">{i + 1}</td>
                          <td className="py-2 px-3">
                            <div className="font-bold text-slate-800">{r.school.city}</div>
                            <div className="text-[10px] text-slate-500">{r.school.stateName} · {r.school.board}</div>
                          </td>
                          <td className="py-2 px-2">
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold text-white" style={{ backgroundColor: ZONE_COLORS[r.school.zone] }}>
                              {r.school.zone}
                            </span>
                          </td>
                          <td className="py-2 px-3 text-center font-extrabold text-slate-900">{r.score}%</td>
                          <td className="py-2 px-3">
                            <FourBandBar below40Pct={r.below40Pct} adequatePct={r.adequatePct} goodPct={r.goodPct} excellentPct={r.excellentPct} height={12} />
                          </td>
                          <td className="py-2 px-3">
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold ${status.cls}`}>
                              {r.score < 40 && <AlertTriangle className="w-3 h-3" />}
                              {status.label}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
