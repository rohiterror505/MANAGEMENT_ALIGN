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
import {
  QUADRANT_META,
  STATE_TO_ZONE,
  ZONE_COLORS,
} from '../data/benchmarks';
import {
  avg,
  computeGroupSummary,
  getHeatColor,
  getMetricValue,
  round1,
  ZONES,
} from '../utils/analytics';
import { buildMapInsights } from '../utils/insights';
import { InsightsPanel } from './InsightsPanel';
import { ViewTabs } from './ViewTabs';

type MapTab = 'map' | 'zones' | 'insights';

interface IndiaMapExplorerProps {
  schools: School[];
  initialZone?: Zone | 'All';
  onChangeZone: (zone: Zone | 'All') => void;
  scopeLabel: string;
  pinnedIds: string[];
  onTogglePin: (id: string) => void;
  onOpenCompare: () => void;
}

type MapMetric =
  | 'composite'
  | 'academic'
  | 'coCurricular'
  | 'growthIndex'
  | 'needImprovement';

const METRIC_OPTIONS: { id: MapMetric; label: string; unit: string }[] = [
  { id: 'composite', label: 'Composite Avg', unit: '%' },
  { id: 'academic', label: 'Academic Avg', unit: '%' },
  { id: 'coCurricular', label: 'Co-Curricular Avg', unit: '%' },
  { id: 'growthIndex', label: 'Holistic Growth Index', unit: '%' },
  { id: 'needImprovement', label: 'At-Risk (<40%)', unit: '%' },
];

const ZONE_HUBS: { zone: Zone; x: number; y: number; label: string }[] = [
  { zone: 'North', x: 205, y: 185, label: 'NORTH' },
  { zone: 'West', x: 145, y: 390, label: 'WEST' },
  { zone: 'East', x: 400, y: 315, label: 'EAST' },
  { zone: 'South', x: 225, y: 555, label: 'SOUTH' },
];

export const IndiaMapExplorer: React.FC<IndiaMapExplorerProps> = ({
  schools,
  initialZone = 'All',
  onChangeZone,
  scopeLabel,
  pinnedIds,
  onTogglePin,
  onOpenCompare,
}) => {
  const selectedZone = initialZone;
  const setSelectedZone = (z: Zone | 'All') => onChangeZone(z);
  const [activeTab, setActiveTab] = useState<MapTab>('map');
  const [selectedStateId, setSelectedStateId] = useState<string | null>(null);
  const [colorMode, setColorMode] = useState<'zone' | 'heatmap'>('zone');
  const [metric, setMetric] = useState<MapMetric>('composite');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortKey, setSortKey] = useState<'compositeRank' | 'academicScore' | 'coCurricularScore' | 'needImprovementPct'>('compositeRank');
  const [hoveredState, setHoveredState] = useState<{
    id: string;
    name: string;
    zone: Zone;
    x: number;
    y: number;
  } | null>(null);

  const stateAggMap = useMemo(() => {
    const map = new Map<
      string,
      {
        schools: School[];
        avgMetric: number;
        avgAcad: number;
        avgCoCurr: number;
        avgGrowth: number;
        avgRisk: number;
      }
    >();
    const grouped: Record<string, School[]> = {};
    for (const s of schools) {
      if (!grouped[s.stateId]) grouped[s.stateId] = [];
      grouped[s.stateId].push(s);
    }
    for (const [sid, list] of Object.entries(grouped)) {
      map.set(sid, {
        schools: list,
        avgMetric: round1(avg(list.map((x) => getMetricValue(x, metric)))),
        avgAcad: round1(avg(list.map((x) => x.academicScore))),
        avgCoCurr: round1(avg(list.map((x) => x.coCurricularScore))),
        avgGrowth: round1(avg(list.map((x) => x.coreCompetency.growthIndex))),
        avgRisk: round1(avg(list.map((x) => x.needImprovementPct))),
      });
    }
    return map;
  }, [schools, metric]);

  const allSummary = useMemo(() => computeGroupSummary(schools), [schools]);

  const filteredSchools = useMemo(() => {
    let list = schools;
    if (selectedStateId) {
      list = list.filter((s) => s.stateId === selectedStateId);
    } else if (selectedZone !== 'All') {
      list = list.filter((s) => s.zone === selectedZone);
    }
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.city.toLowerCase().includes(q) ||
          s.stateName.toLowerCase().includes(q) ||
          s.code.toLowerCase().includes(q)
      );
    }
    return [...list].sort((a, b) =>
      sortKey === 'needImprovementPct'
        ? b.needImprovementPct - a.needImprovementPct
        : sortKey === 'compositeRank'
        ? a.compositeRank - b.compositeRank
        : b[sortKey] - a[sortKey]
    );
  }, [schools, selectedZone, selectedStateId, searchQuery, sortKey]);

  const activeSummary = useMemo(
    () => computeGroupSummary(filteredSchools),
    [filteredSchools]
  );

  const zoneCompareChart = useMemo(() => {
    return ZONES.map((z) => {
      const zs = schools.filter((s) => s.zone === z);
      const val = round1(avg(zs.map((s) => getMetricValue(s, metric))));
      return {
        zone: z,
        value: val,
        count: zs.length,
        fill: ZONE_COLORS[z],
      };
    });
  }, [schools, metric]);

  const groupMetricAvg = useMemo(
    () => round1(avg(schools.map((s) => getMetricValue(s, metric)))),
    [schools, metric]
  );

  const selectedStateName = useMemo(() => {
    if (!selectedStateId) return null;
    const loc = IndiaMapData.locations.find((l) => l.id === selectedStateId);
    return loc?.name ?? selectedStateId.toUpperCase();
  }, [selectedStateId]);

  const currentMetricMeta = METRIC_OPTIONS.find((m) => m.id === metric)!;

  const handleStateClick = (stateId: string) => {
    const zone = STATE_TO_ZONE[stateId] ?? 'North';
    const hasSchools = stateAggMap.has(stateId);
    if (selectedStateId === stateId) {
      setSelectedStateId(null);
      return;
    }
    if (hasSchools) {
      setSelectedStateId(stateId);
      setSelectedZone(zone);
    } else {
      setSelectedStateId(null);
      setSelectedZone(zone);
    }
  };

  const handleZoneClick = (zone: Zone | 'All') => {
    setSelectedStateId(null);
    setSelectedZone(zone);
  };

  const getStateFill = (stateId: string) => {
    const zone = STATE_TO_ZONE[stateId] ?? 'North';
    const agg = stateAggMap.get(stateId);
    const isDimmed =
      (selectedStateId && selectedStateId !== stateId) ||
      (!selectedStateId && selectedZone !== 'All' && zone !== selectedZone);

    if (colorMode === 'zone') {
      const base = ZONE_COLORS[zone];
      if (!agg) return isDimmed ? '#edf2f7' : '#e2e8f0';
      return base;
    } else {
      if (!agg) return '#edf2f7';
      return getHeatColor(agg.avgMetric, metric);
    }
  };

  const getStateOpacity = (stateId: string) => {
    const zone = STATE_TO_ZONE[stateId] ?? 'North';
    const agg = stateAggMap.get(stateId);
    if (selectedStateId) {
      return selectedStateId === stateId ? 1 : 0.25;
    }
    if (selectedZone !== 'All') {
      return zone === selectedZone ? (agg ? 0.92 : 0.55) : 0.22;
    }
    return agg ? 0.88 : 0.55;
  };

  const hoveredAgg = hoveredState ? stateAggMap.get(hoveredState.id) : undefined;

  return (
    <div className="space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold text-[#114b9e] tracking-tight">
            India Map Explorer — Regional & School Comparison
          </h1>
          <p className="text-[13px] text-slate-500 mt-0.5">
            Showing <b className="text-slate-800">{scopeLabel}</b> · Click any Zone or State to filter campuses and pin schools for comparison
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex bg-white border border-slate-200 rounded-lg p-1 shadow-xs">
            <button
              onClick={() => setColorMode('zone')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all ${
                colorMode === 'zone' ? 'bg-[#114b9e] text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Layers className="w-3.5 h-3.5" /> Zone View
            </button>
            <button
              onClick={() => setColorMode('heatmap')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-all ${
                colorMode === 'heatmap' ? 'bg-[#114b9e] text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Heatmap
            </button>
          </div>

          <select
            value={metric}
            onChange={(e) => setMetric(e.target.value as MapMetric)}
            className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#114b9e] shadow-xs"
          >
            {METRIC_OPTIONS.map((m) => (
              <option key={m.id} value={m.id}>
                Metric: {m.label}
              </option>
            ))}
          </select>

          {(selectedZone !== 'All' || selectedStateId) && (
            <button
              onClick={() => {
                setSelectedZone('All');
                setSelectedStateId(null);
              }}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset India
            </button>
          )}
        </div>
      </div>

      <ViewTabs<MapTab>
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: 'map', label: 'Map & Campuses', badge: filteredSchools.length },
          { id: 'zones', label: 'Zone Chart' },
          { id: 'insights', label: 'Insights' },
        ]}
      />

      {activeTab === 'map' && (
      /* Main Split: Map + School Panel */
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        <div className="card-surface p-4 xl:col-span-6 flex flex-col relative">
          <div className="flex items-center justify-between gap-2 flex-wrap mb-3">
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                onClick={() => handleZoneClick('All')}
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all border ${
                  selectedZone === 'All' && !selectedStateId
                    ? 'bg-[#114b9e] text-white border-[#114b9e]'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                All India (160)
              </button>
              {ZONES.map((z) => {
                const count = schools.filter((s) => s.zone === z).length;
                const active = selectedZone === z && !selectedStateId;
                return (
                  <button
                    key={z}
                    onClick={() => handleZoneClick(z)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 border ${
                      active
                        ? 'text-white border-transparent shadow-sm'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                    style={active ? { backgroundColor: ZONE_COLORS[z] } : undefined}
                  >
                    {!active && (
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: ZONE_COLORS[z] }}
                      />
                    )}
                    {z} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          <div className="relative flex-1 min-h-[340px] sm:min-h-[470px] flex items-center justify-center bg-gradient-to-b from-slate-50/70 to-blue-50/30 rounded-xl border border-slate-100 overflow-hidden p-2">
            <svg
              viewBox={IndiaMapData.viewBox}
              className="w-full max-w-[490px] h-auto max-h-[520px] select-none drop-shadow-sm"
              onMouseLeave={() => setHoveredState(null)}
            >
              {IndiaMapData.locations.map((loc) => {
                const zone = STATE_TO_ZONE[loc.id] ?? 'North';
                const isSelected = selectedStateId === loc.id;
                const agg = stateAggMap.get(loc.id);
                return (
                  <path
                    key={loc.id}
                    d={loc.path}
                    fill={getStateFill(loc.id)}
                    fillOpacity={getStateOpacity(loc.id)}
                    stroke={isSelected ? '#0f172a' : '#ffffff'}
                    strokeWidth={isSelected ? 2.1 : 0.9}
                    className="india-state-path"
                    onClick={() => handleStateClick(loc.id)}
                    onMouseMove={(e) => {
                      const rect = e.currentTarget.ownerSVGElement?.parentElement?.getBoundingClientRect();
                      if (!rect) return;
                      setHoveredState({
                        id: loc.id,
                        name: loc.name,
                        zone,
                        x: e.clientX - rect.left,
                        y: e.clientY - rect.top,
                      });
                    }}
                    onMouseEnter={(e) => {
                      const rect = e.currentTarget.ownerSVGElement?.parentElement?.getBoundingClientRect();
                      if (!rect) return;
                      setHoveredState({
                        id: loc.id,
                        name: loc.name,
                        zone,
                        x: e.clientX - rect.left,
                        y: e.clientY - rect.top,
                      });
                    }}
                  >
                    <title>
                      {loc.name} ({zone}){agg ? ` · ${agg.schools.length} schools` : ' · No campus yet'}
                    </title>
                  </path>
                );
              })}

              {ZONE_HUBS.map((hub) => {
                const count = schools.filter((s) => s.zone === hub.zone).length;
                const isActive = selectedZone === hub.zone && !selectedStateId;
                return (
                  <g
                    key={hub.zone}
                    transform={`translate(${hub.x}, ${hub.y})`}
                    className="cursor-pointer"
                    onClick={() => handleZoneClick(hub.zone)}
                  >
                    <rect
                      x={-40}
                      y={-14}
                      width={80}
                      height={26}
                      rx={13}
                      fill={isActive ? '#0f172a' : 'rgba(255,255,255,0.92)'}
                      stroke={ZONE_COLORS[hub.zone]}
                      strokeWidth={isActive ? 2 : 1.5}
                      style={{ filter: 'drop-shadow(0 2px 4px rgba(15,23,42,0.18))' }}
                    />
                    <circle cx={-26} cy={-1} r={4.5} fill={ZONE_COLORS[hub.zone]} />
                    <text
                      x={-16}
                      y={3}
                      fontSize="9.5"
                      fontWeight="800"
                      fill={isActive ? '#ffffff' : '#0f172a'}
                    >
                      {hub.label} · {count}
                    </text>
                  </g>
                );
              })}
            </svg>

            {hoveredState && (
              <div
                className="pointer-events-none absolute z-20 bg-slate-900/95 text-white rounded-xl px-3 py-2.5 shadow-xl text-xs min-w-[180px] border border-white/10"
                style={{
                  left: Math.min(hoveredState.x + 14, 340),
                  top: Math.max(hoveredState.y - 10, 10),
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[12.5px]">{hoveredState.name}</span>
                  <span
                    className="px-1.5 py-0.5 rounded text-[9px] font-bold"
                    style={{ backgroundColor: ZONE_COLORS[hoveredState.zone] }}
                  >
                    {hoveredState.zone}
                  </span>
                </div>
                {hoveredAgg ? (
                  <div className="mt-1.5 space-y-0.5 text-[11px] text-slate-200">
                    <div className="flex justify-between">
                      <span>Campuses:</span>
                      <b className="text-white">{hoveredAgg.schools.length}</b>
                    </div>
                    <div className="flex justify-between">
                      <span>Academic Avg:</span>
                      <b className="text-blue-300">{hoveredAgg.avgAcad}%</b>
                    </div>
                    <div className="flex justify-between">
                      <span>Co-Curr Avg:</span>
                      <b className="text-amber-300">{hoveredAgg.avgCoCurr}%</b>
                    </div>
                    <div className="flex justify-between">
                      <span>Growth Index:</span>
                      <b className="text-emerald-300">{hoveredAgg.avgGrowth}%</b>
                    </div>
                    <div className="flex justify-between">
                      <span>At-Risk &lt;40%:</span>
                      <b className="text-rose-300">{hoveredAgg.avgRisk}%</b>
                    </div>
                    <div className="text-[10px] text-blue-200/80 pt-1 border-t border-white/10 mt-1">
                      Click to filter {hoveredState.name} schools
                    </div>
                  </div>
                ) : (
                  <div className="mt-1 text-[11px] text-slate-300">
                    No campuses in this UT/state · Click to view {hoveredState.zone} Zone
                  </div>
                )}
              </div>
            )}

            <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between bg-white/92 backdrop-blur-sm border border-slate-200 rounded-lg px-3 py-1.5 text-[10.5px]">
              {colorMode === 'zone' ? (
                <div className="flex items-center gap-3 flex-wrap">
                  {ZONES.map((z) => (
                    <span key={z} className="flex items-center gap-1 font-semibold text-slate-700">
                      <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: ZONE_COLORS[z] }} />
                      {z}
                    </span>
                  ))}
                  <span className="flex items-center gap-1 text-slate-400">
                    <span className="w-2.5 h-2.5 rounded-sm bg-slate-200" />
                    No campus
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-slate-700">{currentMetricMeta.label}:</span>
                  {metric === 'needImprovement' ? (
                    <>
                      <span className="flex items-center gap-1"><span className="w-3 h-2.5 rounded-xs bg-[#059669]" /> Low Risk</span>
                      <span className="flex items-center gap-1"><span className="w-3 h-2.5 rounded-xs bg-[#f59e0b]" /> Moderate</span>
                      <span className="flex items-center gap-1"><span className="w-3 h-2.5 rounded-xs bg-[#ef4444]" /> High Risk</span>
                    </>
                  ) : (
                    <>
                      <span className="flex items-center gap-1"><span className="w-3 h-2.5 rounded-xs bg-[#bfdbfe]" /> Low</span>
                      <span className="flex items-center gap-1"><span className="w-3 h-2.5 rounded-xs bg-[#3b82f6]" /> Mid</span>
                      <span className="flex items-center gap-1"><span className="w-3 h-2.5 rounded-xs bg-[#0f3f8a]" /> High</span>
                    </>
                  )}
                </div>
              )}
              <span className="text-slate-400 hidden sm:inline">Click state or hub</span>
            </div>
          </div>
        </div>

        {/* Right Side: Selected Region KPIs + Schools List */}
        <div className="card-surface p-4 xl:col-span-6 flex flex-col">
          <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#f97316]" />
                <h2 className="text-[16px] font-bold text-[#114b9e]">
                  {selectedStateName
                    ? `${selectedStateName} (${selectedZone} Zone)`
                    : selectedZone === 'All'
                    ? 'All India Portfolio'
                    : `${selectedZone} Zone Schools`}
                </h2>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {activeSummary.count} campuses · {activeSummary.totalStudents.toLocaleString('en-IN')} students · Compare vs. Group Avg
              </p>
            </div>
            {pinnedIds.length >= 2 && (
              <button
                onClick={onOpenCompare}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#f97316] hover:bg-orange-500 text-white text-xs font-semibold shadow-sm shrink-0"
              >
                <GitCompareArrows className="w-3.5 h-3.5" /> Compare ({pinnedIds.length})
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 my-3">
            <RegionKpi
              label="Academic Avg"
              value={`${activeSummary.avgAcademicScore}%`}
              diff={round1(activeSummary.avgAcademicScore - allSummary.avgAcademicScore)}
              unit="%"
            />
            <RegionKpi
              label="Co-Curr Avg"
              value={`${activeSummary.avgCoCurricularScore}%`}
              diff={round1(activeSummary.avgCoCurricularScore - allSummary.avgCoCurricularScore)}
              unit="%"
            />
            <RegionKpi
              label="Growth Index"
              value={`${activeSummary.avgGrowthIndex}%`}
              diff={round1(activeSummary.avgGrowthIndex - allSummary.avgGrowthIndex)}
              unit="%"
            />
            <RegionKpi
              label="At-Risk <40%"
              value={`${activeSummary.avgNeedImprovement}%`}
              diff={round1(activeSummary.avgNeedImprovement - allSummary.avgNeedImprovement)}
              unit="%"
              invertColor
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-2 mb-2.5">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search schools in selected area..."
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#114b9e] focus:outline-none"
              />
            </div>
            <select
              value={sortKey}
              onChange={(e) => setSortKey(e.target.value as typeof sortKey)}
              className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white font-semibold text-slate-700 focus:outline-none"
            >
              <option value="compositeRank">Sort: National Rank</option>
              <option value="academicScore">Sort: Academic Avg %</option>
              <option value="coCurricularScore">Sort: Co-Curricular Avg %</option>
              <option value="needImprovementPct">Sort: Highest Risk (&lt;40%)</option>
            </select>
          </div>

          <div className="flex-1 overflow-y-auto max-h-[380px] space-y-2 pr-1">
            {filteredSchools.map((s) => {
              const pinned = pinnedIds.includes(s.id);
              const qMeta = QUADRANT_META[s.quadrant];
              return (
                <div
                  key={s.id}
                  onClick={() => onTogglePin(s.id)}
                  className={`rounded-xl border p-3 transition-all hover:shadow-sm cursor-pointer ${
                    pinned ? 'border-[#f97316] bg-orange-50/35' : 'border-slate-200 bg-white hover:border-blue-300'
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <div className="mt-0.5 text-slate-400 shrink-0">
                      {pinned ? (
                        <CheckSquare className="w-4 h-4 text-[#f97316]" />
                      ) : (
                        <Square className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-bold text-[12.5px] text-slate-900 truncate">
                          #{s.compositeRank} {s.name}
                        </div>
                        <span
                          className="px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 border"
                          style={{
                            backgroundColor: qMeta.bg,
                            color: qMeta.text,
                            borderColor: qMeta.border,
                          }}
                        >
                          {qMeta.short}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {s.stateName} · {s.board} · {s.setting} · {s.studentsCount} students
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-2 pt-2 border-t border-slate-100 flex-wrap">
                        <div className="flex items-center gap-3 text-[11px]">
                          <span>Acad: <b className="text-[#114b9e]">{s.academicScore}%</b></span>
                          <span>Co-Curr: <b className="text-amber-600">{s.coCurricularScore}%</b></span>
                          <span>Growth: <b className="text-emerald-700">{s.coreCompetency.growthIndex}%</b></span>
                          <span className="text-rose-600 font-semibold">&lt;40%: {s.needImprovementPct}%</span>
                        </div>
                        <span className={`text-[10.5px] font-bold px-2 py-0.5 rounded ${pinned ? 'bg-[#f97316] text-white' : 'bg-blue-50 text-[#114b9e]'}`}>
                          {pinned ? 'Pinned' : 'Pin to Compare'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
            {filteredSchools.length === 0 && (
              <div className="text-center py-10 text-xs text-slate-500">
                No schools match your search filter.
              </div>
            )}
          </div>
        </div>
      </div>
      )}

      {activeTab === 'insights' && (
        <InsightsPanel
          title={`Regional Insights — ${
            selectedStateName
              ? `${selectedStateName}`
              : selectedZone === 'All'
              ? 'All India Portfolio'
              : `${selectedZone} Zone`
          }`}
          subtitle="Automatically updates when you click any Zone or State on the map"
          insights={buildMapInsights(
            schools,
            filteredSchools,
            selectedStateName ?? (selectedZone === 'All' ? 'All India' : `${selectedZone} Zone`)
          )}
        />
      )}

      {activeTab === 'zones' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {zoneCompareChart.map((z) => {
              const delta = round1(z.value - groupMetricAvg);
              const good = metric === 'needImprovement' ? delta <= 0 : delta >= 0;
              return (
                <button
                  key={z.zone}
                  onClick={() => handleZoneClick(z.zone)}
                  className={`card-surface p-4 text-left transition-all border ${
                    selectedZone === z.zone ? 'border-[#114b9e] ring-1 ring-[#114b9e]/30' : 'border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: z.fill }} />
                      {z.zone} Zone
                    </span>
                    <span className="text-[10.5px] font-semibold text-slate-400">{z.count} schools</span>
                  </div>
                  <div className="flex items-baseline gap-2 mt-1.5">
                    <span className="text-[22px] font-extrabold text-slate-900">
                      {z.value}{currentMetricMeta.unit}
                    </span>
                    <span className={`text-[11px] font-bold ${good ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {delta >= 0 ? '+' : ''}{delta}{currentMetricMeta.unit}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-400">vs. Group avg ({groupMetricAvg}{currentMetricMeta.unit})</div>
                </button>
              );
            })}
          </div>

          <div className="card-surface p-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
              <div>
                <h2 className="text-[15px] font-bold text-[#114b9e]">
                  Zone Benchmark Comparison — {currentMetricMeta.label}
                </h2>
                <p className="text-xs text-slate-500">
                  Comparing North, East, South, and West zones against All-India Portfolio Average ({groupMetricAvg}
                  {currentMetricMeta.unit})
                </p>
              </div>
            </div>
            <div className="h-[340px] min-h-[340px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={zoneCompareChart} margin={{ top: 18, right: 98, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis
                    dataKey="zone"
                    tickFormatter={(v) => `${v} Zone`}
                    tick={{ fontSize: 12, fontWeight: 600, fill: '#334155' }}
                  />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                  <Tooltip
                    formatter={(val: number) => [`${val}${currentMetricMeta.unit}`, currentMetricMeta.label]}
                  />
                  <ReferenceLine
                    y={groupMetricAvg}
                    stroke="#f59e0b"
                    strokeDasharray="5 4"
                    strokeWidth={2}
                    label={{
                      value: `Avg: ${groupMetricAvg}${currentMetricMeta.unit}`,
                      position: 'right',
                      fill: '#b45309',
                      fontSize: 11,
                      fontWeight: 700,
                    }}
                  />
                  <Bar
                    dataKey="value"
                    radius={[8, 8, 0, 0]}
                    barSize={64}
                    className="cursor-pointer"
                    onClick={(d) => {
                      if (d && d.zone) handleZoneClick(d.zone as Zone);
                    }}
                  >
                    {zoneCompareChart.map((entry) => (
                      <Cell
                        key={entry.zone}
                        fill={entry.fill}
                        fillOpacity={selectedZone === 'All' || selectedZone === entry.zone ? 0.92 : 0.3}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const RegionKpi: React.FC<{
  label: string;
  value: string;
  diff: number;
  unit: string;
  invertColor?: boolean;
}> = ({ label, value, diff, unit, invertColor }) => {
  const positive = invertColor ? diff <= 0 : diff >= 0;
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2">
      <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
        {label}
      </div>
      <div className="flex items-baseline gap-1.5 mt-0.5">
        <span className="text-[16px] font-extrabold text-slate-900">{value}</span>
        {Math.abs(diff) > 0.05 && (
          <span
            className={`text-[10px] font-bold ${
              positive ? 'text-emerald-600' : 'text-rose-600'
            }`}
          >
            {positive ? '+' : ''}
            {diff}
            {unit}
          </span>
        )}
      </div>
      <div className="text-[9.5px] text-slate-400">vs. Group avg</div>
    </div>
  );
};
