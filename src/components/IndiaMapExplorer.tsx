import React, { useMemo, useState } from 'react';
import IndiaMapData from '@svg-maps/india';
import {
  MapPin,
  Search,
  CheckSquare,
  Square,
  RotateCcw,
  Layers,
  GitCompareArrows,
} from 'lucide-react';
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
import { School, Zone } from '../types/school';
import { STATE_TO_ZONE, ZONE_COLORS } from '../data/benchmarks';
import { getStageById, LEARNING_STAGES, StageId } from '../data/stages';
import { avg, round1, ZONES } from '../utils/analytics';
import {
  BLOOM_LEVEL_DEFS,
  BloomLevelKey,
  getSchoolBloomBands,
  getSchoolCompetencyBands,
  getSchoolStageSubjectResult,
} from '../utils/stageAnalytics';
import { ReportMode } from './Sidebar';
import { FourBandBar } from './FourBandBar';
import { ViewTabs } from './ViewTabs';

type MapTab = 'map' | 'zones';
type MapMetric = 'avgScore' | 'below40Pct' | 'excellentPct' | 'yoyGrowth';

interface IndiaMapExplorerProps {
  schools: School[];
  initialZone?: Zone | 'All';
  onChangeZone: (zone: Zone | 'All') => void;
  scopeLabel: string;
  pinnedIds: string[];
  onTogglePin: (id: string) => void;
  onOpenCompare: () => void;
  mode?: ReportMode;
  onChangeMode?: (mode: ReportMode) => void;
  stageId?: StageId;
  onChangeStage?: (id: StageId) => void;
}

const METRIC_OPTIONS: { id: MapMetric; label: string; unit: string }[] = [
  { id: 'avgScore', label: 'Marks Avg', unit: '%' },
  { id: 'below40Pct', label: 'At-Risk (<40%)', unit: '%' },
  { id: 'excellentPct', label: 'Excellent (81–100%)', unit: '%' },
  { id: 'yoyGrowth', label: 'YoY Growth', unit: '%' },
];

const ZONE_HUBS: { zone: Zone; x: number; y: number; label: string }[] = [
  { zone: 'North', x: 205, y: 185, label: 'NORTH' },
  { zone: 'West', x: 145, y: 390, label: 'WEST' },
  { zone: 'East', x: 400, y: 315, label: 'EAST' },
  { zone: 'South', x: 225, y: 555, label: 'SOUTH' },
];

function getHeatColor(val: number, metric: MapMetric): string {
  if (metric === 'below40Pct') {
    if (val <= 10) return '#059669';
    if (val <= 16) return '#10b981';
    if (val <= 22) return '#f59e0b';
    return '#ef4444';
  }
  if (metric === 'yoyGrowth') {
    if (val >= 5) return '#0f3f8a';
    if (val >= 2) return '#3b82f6';
    if (val >= 0) return '#93c5fd';
    return '#ef4444';
  }
  if (val >= 78) return '#0f3f8a';
  if (val >= 66) return '#2563eb';
  if (val >= 55) return '#60a5fa';
  return '#bfdbfe';
}

export const IndiaMapExplorer: React.FC<IndiaMapExplorerProps> = ({
  schools,
  initialZone = 'All',
  onChangeZone,
  pinnedIds,
  onTogglePin,
  onOpenCompare,
  mode: controlledMode,
  onChangeMode,
  stageId: controlledStageId,
  onChangeStage,
}) => {
  const selectedZone = initialZone;
  const setSelectedZone = (z: Zone | 'All') => onChangeZone(z);
  const [activeTab, setActiveTab] = useState<MapTab>('map');
  const [localMode, setLocalMode] = useState<ReportMode>('marks');
  const mode = controlledMode ?? localMode;
  const setMode = (m: ReportMode) => {
    if (onChangeMode) onChangeMode(m);
    else setLocalMode(m);
  };
  const [localStageId, setLocalStageId] = useState<StageId>('secondary');
  const stageId = controlledStageId ?? localStageId;
  const [selectedGrade, setSelectedGrade] = useState<string | 'All'>('All');
  const [subjectFilter, setSubjectFilter] = useState<string>('All');
  const [competencyCode, setCompetencyCode] = useState<string>('');
  const [bloomLevel, setBloomLevel] = useState<BloomLevelKey>('apply');
  const [selectedStateId, setSelectedStateId] = useState<string | null>(null);
  const [colorMode, setColorMode] = useState<'zone' | 'heatmap'>('zone');
  const [metric, setMetric] = useState<MapMetric>('avgScore');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortKey, setSortKey] = useState<'avgScore' | 'below40Pct' | 'excellentPct'>('avgScore');
  const [hoveredState, setHoveredState] = useState<{ id: string; name: string; zone: Zone; x: number; y: number } | null>(null);

  const stage = useMemo(() => getStageById(stageId), [stageId]);

  React.useEffect(() => {
    setSelectedGrade('All');
    setSubjectFilter('All');
    setCompetencyCode('');
  }, [stageId]);

  const activeSubject = useMemo(
    () => (subjectFilter === 'All' ? stage.subjects[0] : stage.subjects.find((s) => s.id === subjectFilter) ?? stage.subjects[0]),
    [stage, subjectFilter]
  );

  const activeCompCode = useMemo(() => {
    if (competencyCode && activeSubject.competencies.some((c) => c.code === competencyCode)) {
      return competencyCode;
    }
    return activeSubject.competencies[0]?.code ?? '';
  }, [activeSubject, competencyCode]);

  const handleStageChange = (id: StageId) => {
    if (onChangeStage) onChangeStage(id);
    else setLocalStageId(id);
    setSelectedGrade('All');
    setSubjectFilter('All');
    setCompetencyCode('');
  };

  // Compute exact metrics per school for Marks-Wise, Competency-Wise, or Bloom's Levels
  const schoolStatsMap = useMemo(() => {
    const activeSubjects = subjectFilter === 'All' ? stage.subjects : stage.subjects.filter((s) => s.id === subjectFilter);
    const map = new Map<
      string,
      { avgScore: number; below40Pct: number; band41_60Pct: number; band61_80Pct: number; excellentPct: number; boysAvg: number; girlsAvg: number; yoyGrowth: number }
    >();
    for (const s of schools) {
      if (mode === 'competency') {
        const compBands = getSchoolCompetencyBands(s, stage, activeSubject, activeCompCode, selectedGrade);
        map.set(s.id, {
          avgScore: compBands.score,
          below40Pct: compBands.below40Pct,
          band41_60Pct: compBands.adequatePct,
          band61_80Pct: compBands.goodPct,
          excellentPct: compBands.excellentPct,
          boysAvg: compBands.score,
          girlsAvg: compBands.score,
          yoyGrowth: s.yoyGrowth,
        });
        continue;
      }
      if (mode === 'blooms') {
        const bloomBands = getSchoolBloomBands(s, stage, activeSubject, bloomLevel, selectedGrade);
        map.set(s.id, {
          avgScore: bloomBands.score,
          below40Pct: bloomBands.below40Pct,
          band41_60Pct: bloomBands.adequatePct,
          band61_80Pct: bloomBands.goodPct,
          excellentPct: bloomBands.excellentPct,
          boysAvg: bloomBands.score,
          girlsAvg: bloomBands.score,
          yoyGrowth: s.yoyGrowth,
        });
        continue;
      }
      let assessed = 0;
      let wAvg = 0;
      let wB40 = 0;
      let wAdeq = 0;
      let wGood = 0;
      let wExc = 0;
      let wBoys = 0;
      let wGirls = 0;
      for (const subj of activeSubjects) {
        const r = getSchoolStageSubjectResult(s, stage, subj, selectedGrade);
        assessed += r.assessed;
        wAvg += r.avgScore * r.assessed;
        wB40 += r.below40Pct * r.assessed;
        wAdeq += r.band41_60Pct * r.assessed;
        wGood += r.band61_80Pct * r.assessed;
        wExc += r.band81_100Pct * r.assessed;
        wBoys += r.boysAvg * r.assessed;
        wGirls += r.girlsAvg * r.assessed;
      }
      const safe = Math.max(1, assessed);
      map.set(s.id, {
        avgScore: round1(wAvg / safe),
        below40Pct: round1(wB40 / safe),
        band41_60Pct: round1(wAdeq / safe),
        band61_80Pct: round1(wGood / safe),
        excellentPct: round1(wExc / safe),
        boysAvg: round1(wBoys / safe),
        girlsAvg: round1(wGirls / safe),
        yoyGrowth: s.yoyGrowth,
      });
    }
    return map;
  }, [schools, stage, selectedGrade, subjectFilter, mode, activeSubject, activeCompCode, bloomLevel]);

  const getMetricVal = (s: School) => schoolStatsMap.get(s.id)?.[metric] ?? 0;

  const stateAggMap = useMemo(() => {
    const map = new Map<string, { schools: School[]; avgMetric: number; avgScore: number; below40Pct: number; excellentPct: number; yoyGrowth: number }>();
    const grouped: Record<string, School[]> = {};
    for (const s of schools) {
      if (!grouped[s.stateId]) grouped[s.stateId] = [];
      grouped[s.stateId].push(s);
    }
    for (const [sid, list] of Object.entries(grouped)) {
      map.set(sid, {
        schools: list,
        avgMetric: round1(avg(list.map((x) => getMetricVal(x)))),
        avgScore: round1(avg(list.map((x) => schoolStatsMap.get(x.id)?.avgScore ?? 0))),
        below40Pct: round1(avg(list.map((x) => schoolStatsMap.get(x.id)?.below40Pct ?? 0))),
        excellentPct: round1(avg(list.map((x) => schoolStatsMap.get(x.id)?.excellentPct ?? 0))),
        yoyGrowth: round1(avg(list.map((x) => x.yoyGrowth))),
      });
    }
    return map;
  }, [schools, schoolStatsMap, metric]);

  const filteredSchools = useMemo(() => {
    let list = schools;
    if (selectedStateId) list = list.filter((s) => s.stateId === selectedStateId);
    else if (selectedZone !== 'All') list = list.filter((s) => s.zone === selectedZone);
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (s) => s.name.toLowerCase().includes(q) || s.city.toLowerCase().includes(q) || s.stateName.toLowerCase().includes(q)
      );
    }
    return [...list].sort((a, b) => {
      const sa = schoolStatsMap.get(a.id)!;
      const sb = schoolStatsMap.get(b.id)!;
      if (sortKey === 'below40Pct') return sb.below40Pct - sa.below40Pct;
      if (sortKey === 'excellentPct') return sb.excellentPct - sa.excellentPct;
      return sb.avgScore - sa.avgScore;
    });
  }, [schools, selectedZone, selectedStateId, searchQuery, sortKey, schoolStatsMap]);

  const allAvg = useMemo(() => ({
    avgScore: round1(avg(schools.map((s) => schoolStatsMap.get(s.id)?.avgScore ?? 0))),
    below40Pct: round1(avg(schools.map((s) => schoolStatsMap.get(s.id)?.below40Pct ?? 0))),
    excellentPct: round1(avg(schools.map((s) => schoolStatsMap.get(s.id)?.excellentPct ?? 0))),
    yoyGrowth: round1(avg(schools.map((s) => s.yoyGrowth))),
  }), [schools, schoolStatsMap]);

  const activeAvg = useMemo(() => ({
    avgScore: filteredSchools.length ? round1(avg(filteredSchools.map((s) => schoolStatsMap.get(s.id)?.avgScore ?? 0))) : 0,
    below40Pct: filteredSchools.length ? round1(avg(filteredSchools.map((s) => schoolStatsMap.get(s.id)?.below40Pct ?? 0))) : 0,
    excellentPct: filteredSchools.length ? round1(avg(filteredSchools.map((s) => schoolStatsMap.get(s.id)?.excellentPct ?? 0))) : 0,
    yoyGrowth: filteredSchools.length ? round1(avg(filteredSchools.map((s) => s.yoyGrowth))) : 0,
  }), [filteredSchools, schoolStatsMap]);

  const zoneCompareChart = useMemo(
    () =>
      ZONES.map((z) => {
        const zs = schools.filter((s) => s.zone === z);
        return { zone: z, value: round1(avg(zs.map((s) => getMetricVal(s)))), count: zs.length, fill: ZONE_COLORS[z] };
      }),
    [schools, schoolStatsMap, metric]
  );

  const groupMetricAvg = round1(avg(schools.map((s) => getMetricVal(s))));
  const currentMetricMeta = METRIC_OPTIONS.find((m) => m.id === metric)!;
  const selectedStateName = useMemo(() => {
    if (!selectedStateId) return null;
    return IndiaMapData.locations.find((l) => l.id === selectedStateId)?.name ?? selectedStateId.toUpperCase();
  }, [selectedStateId]);

  const handleStateClick = (stateId: string) => {
    const zone = STATE_TO_ZONE[stateId] ?? 'North';
    if (selectedStateId === stateId) { setSelectedStateId(null); return; }
    setSelectedStateId(stateAggMap.has(stateId) ? stateId : null);
    setSelectedZone(zone);
  };

  const handleZoneClick = (zone: Zone | 'All') => {
    setSelectedStateId(null);
    setSelectedZone(zone);
  };

  const activeSubjectLabel = subjectFilter === 'All' ? `All ${stage.subjects.length} Subjects` : stage.subjects.find((s) => s.id === subjectFilter)?.label ?? '';
  const hoveredAgg = hoveredState ? stateAggMap.get(hoveredState.id) : undefined;

  return (
    <div className="space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold text-[#114b9e] tracking-tight">
            India Map Explorer —{' '}
            {mode === 'marks'
              ? 'Marks-Wise'
              : mode === 'competency'
              ? 'Competency-Wise'
              : 'Bloom’s Levels'}
          </h1>
          <p className="text-[13px] text-slate-500 mt-0.5">
            <b className="text-slate-800">
              {selectedGrade === 'All' ? `${stage.shortLabel} (${stage.gradeRange})` : `${selectedGrade} · ${stage.shortLabel}`}
              {' · '}
              {mode === 'marks' ? activeSubjectLabel : activeSubject.label}
              {mode === 'competency' && activeCompCode ? ` · ${activeCompCode}` : ''}
              {mode === 'blooms' ? ` · ${BLOOM_LEVEL_DEFS.find((b) => b.key === bloomLevel)?.label ?? bloomLevel}` : ''}
            </b>{' '}
            — Click any Zone or State to filter all 160 schools
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex bg-white border border-slate-200 rounded-lg p-0.5 shadow-xs">
            {(
              [
                { id: 'marks', label: 'Marks' },
                { id: 'competency', label: 'Competency' },
                { id: 'blooms', label: 'Bloom’s' },
              ] as { id: ReportMode; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                onClick={() => setMode(opt.id)}
                className={`px-2.5 py-1 rounded-md text-[11.5px] font-bold transition-colors ${
                  mode === opt.id
                    ? 'bg-[#114b9e] text-white'
                    : 'text-slate-600 hover:bg-blue-50 hover:text-[#114b9e]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <select value={stageId} onChange={(e) => handleStageChange(e.target.value as StageId)} className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-800">
            {LEARNING_STAGES.map((st) => <option key={st.id} value={st.id}>{st.shortLabel} ({st.gradeRange})</option>)}
          </select>

          <select value={selectedGrade} onChange={(e) => setSelectedGrade(e.target.value)} className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-800">
            <option value="All">All Classes ({stage.gradeRange})</option>
            {stage.grades.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>

          <select value={mode === 'marks' ? subjectFilter : activeSubject.id} onChange={(e) => setSubjectFilter(e.target.value)} className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-800">
            {mode === 'marks' && <option value="All">All Common Subjects</option>}
            {stage.subjects.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>

          {mode === 'competency' && (
            <select value={activeCompCode} onChange={(e) => setCompetencyCode(e.target.value)} className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-800">
              {activeSubject.competencies.map((c) => (
                <option key={c.code} value={c.code}>{c.code}</option>
              ))}
            </select>
          )}

          {mode === 'blooms' && (
            <select value={bloomLevel} onChange={(e) => setBloomLevel(e.target.value as BloomLevelKey)} className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-800">
              {BLOOM_LEVEL_DEFS.map((b) => (
                <option key={b.key} value={b.key}>{b.label} ({b.tier})</option>
              ))}
            </select>
          )}

          <div className="inline-flex bg-white border border-slate-200 rounded-lg p-1 shadow-xs">
            <button onClick={() => setColorMode('zone')} className={`px-2.5 py-1 rounded-md text-xs font-semibold flex items-center gap-1 ${colorMode === 'zone' ? 'bg-[#114b9e] text-white' : 'text-slate-600'}`}>
              <Layers className="w-3.5 h-3.5" /> Zone
            </button>
            <button onClick={() => setColorMode('heatmap')} className={`px-2.5 py-1 rounded-md text-xs font-semibold ${colorMode === 'heatmap' ? 'bg-[#114b9e] text-white' : 'text-slate-600'}`}>
              Heatmap
            </button>
          </div>

          <select
            value={metric}
            onChange={(e) => {
              setMetric(e.target.value as MapMetric);
              if (activeTab === 'map' && colorMode === 'zone') setColorMode('heatmap');
            }}
            className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700"
          >
            {METRIC_OPTIONS.map((m) => <option key={m.id} value={m.id}>Metric: {m.label}</option>)}
          </select>

          {(selectedZone !== 'All' || selectedStateId) && (
            <button onClick={() => { setSelectedZone('All'); setSelectedStateId(null); }} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700">
              <RotateCcw className="w-3.5 h-3.5" /> Reset
            </button>
          )}
        </div>
      </div>

      <ViewTabs<MapTab>
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: 'map', label: 'Map & Schools', badge: filteredSchools.length },
          { id: 'zones', label: 'Zone Chart' },
        ]}
      />

      {activeTab === 'map' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
          <div className="card-surface p-4 xl:col-span-6 flex flex-col relative">
            <div className="flex items-center gap-1.5 flex-wrap mb-3">
              <button onClick={() => handleZoneClick('All')} className={`px-3 py-1 rounded-full text-xs font-bold border ${selectedZone === 'All' && !selectedStateId ? 'bg-[#114b9e] text-white border-[#114b9e]' : 'bg-slate-50 text-slate-600 border-slate-200'}`}>
                All (160)
              </button>
              {ZONES.map((z) => {
                const count = schools.filter((s) => s.zone === z).length;
                const active = selectedZone === z && !selectedStateId;
                return (
                  <button
                    key={z}
                    onClick={() => handleZoneClick(z)}
                    className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 border ${active ? 'text-white border-transparent' : 'bg-white text-slate-700 border-slate-200'}`}
                    style={active ? { backgroundColor: ZONE_COLORS[z] } : undefined}
                  >
                    {!active && <span className="w-2 h-2 rounded-full" style={{ backgroundColor: ZONE_COLORS[z] }} />}
                    {z} ({count})
                  </button>
                );
              })}
            </div>

            <div className="relative flex-1 min-h-[340px] sm:min-h-[450px] flex items-center justify-center bg-gradient-to-b from-slate-50/70 to-blue-50/30 rounded-xl border border-slate-100 overflow-hidden p-2">
              <svg viewBox={IndiaMapData.viewBox} className="w-full max-w-[470px] h-auto max-h-[500px] select-none drop-shadow-sm" onMouseLeave={() => setHoveredState(null)}>
                {IndiaMapData.locations.map((loc) => {
                  const zone = STATE_TO_ZONE[loc.id] ?? 'North';
                  const agg = stateAggMap.get(loc.id);
                  const isSelected = selectedStateId === loc.id;
                  const fill = colorMode === 'zone' ? (agg ? ZONE_COLORS[zone] : '#e2e8f0') : agg ? getHeatColor(agg.avgMetric, metric) : '#edf2f7';
                  const opacity = selectedStateId ? (isSelected ? 1 : 0.25) : selectedZone !== 'All' ? (zone === selectedZone ? (agg ? 0.92 : 0.55) : 0.22) : agg ? 0.88 : 0.55;
                  return (
                    <path
                      key={loc.id}
                      d={loc.path}
                      fill={fill}
                      fillOpacity={opacity}
                      stroke={isSelected ? '#0f172a' : '#ffffff'}
                      strokeWidth={isSelected ? 2.1 : 0.9}
                      className="india-state-path"
                      onClick={() => handleStateClick(loc.id)}
                      onMouseMove={(e) => {
                        const rect = e.currentTarget.ownerSVGElement?.parentElement?.getBoundingClientRect();
                        if (!rect) return;
                        setHoveredState({ id: loc.id, name: loc.name, zone, x: e.clientX - rect.left, y: e.clientY - rect.top });
                      }}
                    />
                  );
                })}
                {ZONE_HUBS.map((hub) => {
                  const count = schools.filter((s) => s.zone === hub.zone).length;
                  const isActive = selectedZone === hub.zone && !selectedStateId;
                  return (
                    <g key={hub.zone} transform={`translate(${hub.x}, ${hub.y})`} className="cursor-pointer" onClick={() => handleZoneClick(hub.zone)}>
                      <rect x={-40} y={-14} width={80} height={26} rx={13} fill={isActive ? '#0f172a' : 'rgba(255,255,255,0.92)'} stroke={ZONE_COLORS[hub.zone]} strokeWidth={isActive ? 2 : 1.5} />
                      <circle cx={-26} cy={-1} r={4.5} fill={ZONE_COLORS[hub.zone]} />
                      <text x={-16} y={3} fontSize="9.5" fontWeight="800" fill={isActive ? '#ffffff' : '#0f172a'}>{hub.label} · {count}</text>
                    </g>
                  );
                })}
              </svg>

              {hoveredState && (
                <div className="pointer-events-none absolute z-20 bg-slate-900/95 text-white rounded-xl px-3 py-2 shadow-xl text-xs min-w-[175px]" style={{ left: Math.min(hoveredState.x + 14, 340), top: Math.max(hoveredState.y - 10, 10) }}>
                  <div className="font-bold flex items-center justify-between gap-2">
                    <span>{hoveredState.name}</span>
                    <span className="px-1.5 py-0.5 rounded text-[9px]" style={{ backgroundColor: ZONE_COLORS[hoveredState.zone] }}>{hoveredState.zone}</span>
                  </div>
                  {hoveredAgg ? (
                    <div className="mt-1 space-y-0.5 text-[11px] text-slate-200">
                      <div className="flex justify-between"><span>Schools:</span><b>{hoveredAgg.schools.length}</b></div>
                      <div className="flex justify-between"><span>Marks Avg:</span><b className="text-blue-300">{hoveredAgg.avgScore}%</b></div>
                      <div className="flex justify-between"><span>&lt;40% Risk:</span><b className="text-rose-300">{hoveredAgg.below40Pct}%</b></div>
                      <div className="flex justify-between"><span>81–100% Exc:</span><b className="text-emerald-300">{hoveredAgg.excellentPct}%</b></div>
                    </div>
                  ) : (
                    <div className="text-[11px] text-slate-300 mt-1">No campus here</div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="card-surface p-4 xl:col-span-6 flex flex-col">
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-[#f97316]" />
                  <h2 className="text-[16px] font-bold text-[#114b9e]">
                    {selectedStateName ? `${selectedStateName} (${selectedZone})` : selectedZone === 'All' ? 'All 160 Schools' : `${selectedZone} Zone Schools`}
                  </h2>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">{filteredSchools.length} schools · {stage.shortLabel} · {activeSubjectLabel}</p>
              </div>
              {pinnedIds.length >= 2 && (
                <button onClick={onOpenCompare} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#f97316] text-white text-xs font-semibold shrink-0">
                  <GitCompareArrows className="w-3.5 h-3.5" /> Compare ({pinnedIds.length})
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 my-3">
              <RegionKpi label="Marks Avg" value={`${activeAvg.avgScore}%`} diff={round1(activeAvg.avgScore - allAvg.avgScore)} />
              <RegionKpi label="At-Risk <40%" value={`${activeAvg.below40Pct}%`} diff={round1(activeAvg.below40Pct - allAvg.below40Pct)} invertColor />
              <RegionKpi label="Exc (81–100%)" value={`${activeAvg.excellentPct}%`} diff={round1(activeAvg.excellentPct - allAvg.excellentPct)} />
              <RegionKpi label="YoY Growth" value={`${activeAvg.yoyGrowth >= 0 ? '+' : ''}${activeAvg.yoyGrowth}%`} diff={round1(activeAvg.yoyGrowth - allAvg.yoyGrowth)} />
            </div>

            <div className="flex flex-col sm:flex-row gap-2 mb-2.5">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search schools..." className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#114b9e] focus:outline-none" />
              </div>
              <select value={sortKey} onChange={(e) => setSortKey(e.target.value as typeof sortKey)} className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white font-semibold text-slate-700">
                <option value="avgScore">Sort: Highest Avg %</option>
                <option value="below40Pct">Sort: Highest Risk (&lt;40%)</option>
                <option value="excellentPct">Sort: Most Excellent (81–100%)</option>
              </select>
            </div>

            <div className="flex-1 overflow-y-auto max-h-[390px] space-y-2 pr-1">
              {filteredSchools.map((s) => {
                const st = schoolStatsMap.get(s.id)!;
                const pinned = pinnedIds.includes(s.id);
                const riskCls = st.below40Pct >= 22 ? 'bg-rose-100 text-rose-700' : st.below40Pct >= 14 ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800';
                return (
                  <div key={s.id} onClick={() => onTogglePin(s.id)} className={`rounded-xl border p-3 cursor-pointer transition-all ${pinned ? 'border-[#f97316] bg-orange-50/35' : 'border-slate-200 bg-white hover:border-blue-300'}`}>
                    <div className="flex items-start gap-2.5">
                      <div className="mt-0.5 text-slate-400 shrink-0">
                        {pinned ? <CheckSquare className="w-4 h-4 text-[#f97316]" /> : <Square className="w-4 h-4" />}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <div className="font-bold text-[12.5px] text-slate-900 truncate">{s.city} <span className="font-normal text-slate-500">· {s.stateName}</span></div>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${riskCls}`}>&lt;40%: {st.below40Pct}%</span>
                        </div>
                        <div className="my-1.5">
                          <FourBandBar
                            below40Pct={st.below40Pct}
                            adequatePct={st.band41_60Pct}
                            goodPct={st.band61_80Pct}
                            excellentPct={st.excellentPct}
                            height={10}
                          />
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-slate-600 flex-wrap gap-2">
                          <span>Avg: <b className="text-[#114b9e]">{st.avgScore}%</b> · Boys {st.boysAvg}% · Girls {st.girlsAvg}%</span>
                          <span className="text-[10px] text-slate-400">{s.zone} · {s.board}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'zones' && (
        <div className="card-surface p-5 space-y-4">
          <div>
            <h2 className="text-[15px] font-bold text-[#114b9e]">Zone Benchmark — {currentMetricMeta.label} ({stage.shortLabel} · {activeSubjectLabel})</h2>
            <p className="text-xs text-slate-500">Comparing all 4 zones against Group Avg ({groupMetricAvg}{currentMetricMeta.unit})</p>
          </div>
          <div className="h-[340px] min-h-[340px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={zoneCompareChart} margin={{ top: 18, right: 98, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="zone" tickFormatter={(v) => `${v} Zone`} tick={{ fontSize: 12, fontWeight: 600, fill: '#334155' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip formatter={(val: number, name: string) => [`${val}${currentMetricMeta.unit}`, name]} />
                <ReferenceLine y={groupMetricAvg} stroke="#f59e0b" strokeDasharray="5 4" strokeWidth={2} label={{ value: `Avg: ${groupMetricAvg}%`, position: 'right', fill: '#b45309', fontSize: 11, fontWeight: 700 }} />
                <Bar dataKey="value" name={currentMetricMeta.label} radius={[8, 8, 0, 0]} barSize={64} className="cursor-pointer" onClick={(d) => { if (d && d.zone) { handleZoneClick(d.zone as Zone); setActiveTab('map'); } }}>
                  {zoneCompareChart.map((entry) => <Cell key={entry.zone} fill={entry.fill} fillOpacity={selectedZone === 'All' || selectedZone === entry.zone ? 0.92 : 0.3} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
};

const RegionKpi: React.FC<{ label: string; value: string; diff: number; invertColor?: boolean }> = ({ label, value, diff, invertColor }) => {
  const positive = invertColor ? diff <= 0 : diff >= 0;
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2">
      <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">{label}</div>
      <div className="flex items-baseline gap-1.5 mt-0.5">
        <span className="text-[15.5px] font-extrabold text-slate-900">{value}</span>
        {Math.abs(diff) > 0.05 && <span className={`text-[10px] font-bold ${positive ? 'text-emerald-600' : 'text-rose-600'}`}>{diff > 0 ? '+' : ''}{diff}%</span>}
      </div>
      <div className="text-[9.5px] text-slate-400">vs. Group avg</div>
    </div>
  );
};
