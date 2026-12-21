import React, { useMemo, useState } from 'react';
import {
  Search,
  TrendingUp,
  CheckSquare,
  Square,
  ArrowUpRight,
  Info,
  X,
} from 'lucide-react';
import { Board, QuadrantKey, School } from '../types/school';
import { QUADRANT_META, ZONE_COLORS } from '../data/benchmarks';
import { ZONES } from '../utils/analytics';
import { buildMatrixInsights } from '../utils/insights';
import { InsightsPanel } from './InsightsPanel';
import { ViewTabs } from './ViewTabs';

type MatrixTab = 'matrix' | 'insights';

interface BalanceMatrixViewProps {
  schools: School[];
  scopeLabel: string;
  groupAvgAcademic: number;
  groupAvgCoCurricular: number;
  pinnedIds: string[];
  onTogglePin: (id: string) => void;
}

type BubbleSizeMetric = 'studentsCount' | 'higherOrderPct' | 'attendancePct';
type ColorByMode = 'zone' | 'quadrant' | 'board';

const BOARD_COLORS: Record<Board, string> = {
  CBSE: '#1d4ed8',
  ICSE: '#8b5cf6',
  State: '#f97316',
};

export const BalanceMatrixView: React.FC<BalanceMatrixViewProps> = ({
  schools,
  scopeLabel,
  groupAvgAcademic,
  groupAvgCoCurricular,
  pinnedIds,
  onTogglePin,
}) => {
  const [activeTab, setActiveTab] = useState<MatrixTab>('matrix');
  const [boardFilter, setBoardFilter] = useState<Board | 'All'>('All');
  const [quadrantFilter, setQuadrantFilter] = useState<QuadrantKey | 'All'>('All');
  const [bubbleMetric, setBubbleMetric] = useState<BubbleSizeMetric>('studentsCount');
  const [colorBy, setColorBy] = useState<ColorByMode>('zone');
  const [showMigration, setShowMigration] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [hoveredSchool, setHoveredSchool] = useState<School | null>(null);
  const [selectedSchoolId, setSelectedSchoolId] = useState<string | null>(schools[0]?.id ?? null);

  // Resolve fresh scoped school object so Grade/Subject/Zone changes update live
  const selectedSchool = useMemo(() => {
    if (!selectedSchoolId) return null;
    return schools.find((s) => s.id === selectedSchoolId) ?? schools[0] ?? null;
  }, [schools, selectedSchoolId]);

  const filtered = useMemo(() => {
    return schools.filter((s) => {
      if (boardFilter !== 'All' && s.board !== boardFilter) return false;
      if (quadrantFilter !== 'All' && s.quadrant !== quadrantFilter) return false;
      return true;
    });
  }, [schools, boardFilter, quadrantFilter]);

  const countsByQuad = useMemo(() => {
    const map: Record<QuadrantKey, number> = {
      Leaders: 0,
      'Academic Specialists': 0,
      'Co-Curricular Visionaries': 0,
      'Priority Intervention': 0,
    };
    const base = schools.filter((s) => boardFilter === 'All' || s.board === boardFilter);
    base.forEach((s) => {
      map[s.quadrant] += 1;
    });
    return { map, total: base.length };
  }, [schools, boardFilter]);

  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return new Set<string>();
    return new Set(
      filtered
        .filter(
          (s) =>
            s.name.toLowerCase().includes(q) ||
            s.city.toLowerCase().includes(q) ||
            s.code.toLowerCase().includes(q)
        )
        .map((s) => s.id)
    );
  }, [filtered, searchQuery]);

  const W = 760;
  const H = 485;
  const padL = 56;
  const padR = 26;
  const padT = 26;
  const padB = 48;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;
  const minD = 30;
  const maxD = 100;

  const xScale = (val: number) => padL + ((val - minD) / (maxD - minD)) * plotW;
  const yScale = (val: number) => padT + ((maxD - val) / (maxD - minD)) * plotH;
  const midX = xScale(groupAvgAcademic);
  const midY = yScale(groupAvgCoCurricular);

  const getDotRadius = (s: School) => {
    if (bubbleMetric === 'studentsCount') {
      return 4.5 + ((s.studentsCount - 400) / 1800) * 7.5;
    }
    if (bubbleMetric === 'higherOrderPct') {
      return 4 + ((s.higherOrderPct - 20) / 45) * 8;
    }
    return 4 + ((s.attendancePct - 74) / 24) * 7.5;
  };

  const getDotColor = (s: School) => {
    if (colorBy === 'zone') return ZONE_COLORS[s.zone];
    if (colorBy === 'quadrant') return QUADRANT_META[s.quadrant].color;
    return BOARD_COLORS[s.board];
  };

  const ticks = [30, 45, 60, 75, 90, 100];

  return (
    <div className="space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold text-[#114b9e] tracking-tight">
            aLIGN Balance Matrix — Academic vs. Co-Curricular Average
          </h1>
          <p className="text-[13px] text-slate-500 mt-0.5">
            Scoped to <b className="text-slate-800">{scopeLabel}</b> (split at Group Avg: <b>{groupAvgAcademic}%</b> Academic, <b>{groupAvgCoCurricular}%</b> Co-Curricular)
          </p>
        </div>

        {activeTab === 'matrix' && (
          <button
            onClick={() => setShowMigration(!showMigration)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold border transition-all self-start lg:self-auto ${
              showMigration
                ? 'bg-[#114b9e] text-white border-[#114b9e] shadow-sm'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" />
            {showMigration ? 'Migration Arrows: ON' : 'Show YoY Cycle Shift'}
          </button>
        )}
      </div>

      <ViewTabs<MatrixTab>
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: 'matrix', label: 'Balance Matrix', badge: filtered.length },
          { id: 'insights', label: 'Insights' },
        ]}
      />

      {activeTab === 'matrix' && (
        <div className="space-y-4">
          {/* Quadrant Distribution Summary Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {(Object.keys(QUADRANT_META) as QuadrantKey[]).map((q) => {
              const meta = QUADRANT_META[q];
              const count = countsByQuad.map[q];
              const active = quadrantFilter === q;
              return (
                <button
                  key={q}
                  onClick={() => setQuadrantFilter(active ? 'All' : q)}
                  className={`rounded-xl border p-3.5 text-left transition-all ${
                    active ? 'ring-2 ring-offset-1 shadow-md' : 'hover:shadow-sm'
                  }`}
                  style={{
                    backgroundColor: meta.bg,
                    borderColor: active ? meta.color : meta.border,
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold uppercase tracking-wide" style={{ color: meta.text }}>
                      {meta.label}
                    </span>
                    <span className="text-[18px] font-extrabold text-slate-900">
                      {count}
                      <span className="text-[11px] font-medium text-slate-500 ml-1">
                        ({countsByQuad.total ? Math.round((count / countsByQuad.total) * 100) : 0}%)
                      </span>
                    </span>
                  </div>
                  <div className="text-[10.5px] text-slate-600 mt-1 line-clamp-2">
                    {meta.description}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Filters Toolbar */}
          <div className="card-surface p-3.5 flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[180px] max-w-[260px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Highlight school by city/code..."
                className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#114b9e] focus:outline-none"
              />
            </div>

            <select
              value={boardFilter}
              onChange={(e) => setBoardFilter(e.target.value as Board | 'All')}
              className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white font-semibold text-slate-700"
            >
              <option value="All">Board: All</option>
              <option value="CBSE">Board: CBSE</option>
              <option value="ICSE">Board: ICSE</option>
              <option value="State">Board: State</option>
            </select>

            <select
              value={bubbleMetric}
              onChange={(e) => setBubbleMetric(e.target.value as BubbleSizeMetric)}
              className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white font-semibold text-slate-700"
            >
              <option value="studentsCount">Bubble Size: Enrollment</option>
              <option value="higherOrderPct">Bubble Size: Bloom’s HOTS</option>
              <option value="attendancePct">Bubble Size: Attendance %</option>
            </select>

            <select
              value={colorBy}
              onChange={(e) => setColorBy(e.target.value as ColorByMode)}
              className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white font-semibold text-slate-700"
            >
              <option value="zone">Color By: Zone</option>
              <option value="quadrant">Color By: Quadrant</option>
              <option value="board">Color By: Board</option>
            </select>

            {quadrantFilter !== 'All' && (
              <button
                onClick={() => setQuadrantFilter('All')}
                className="text-xs font-semibold text-[#114b9e] hover:underline ml-auto"
              >
                Clear Quadrant Filter
              </button>
            )}
          </div>

          {/* Main Chart + Clean School Inspector */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
            <div className="card-surface p-4 xl:col-span-8">
              <div className="w-full overflow-x-auto">
                <svg viewBox={`0 0 ${W} ${H}`} className="w-full min-w-[600px] h-auto select-none">
                  <defs>
                    <marker id="arrow-mig" markerWidth="6" markerHeight="6" refX="4" refY="3" orient="auto">
                      <path d="M0,0 L6,3 L0,6 Z" fill="#475569" opacity="0.7" />
                    </marker>
                  </defs>

                  <rect x={padL} y={padT} width={midX - padL} height={midY - padT} fill="#fffbeb" opacity={0.75} />
                  <rect x={midX} y={padT} width={padL + plotW - midX} height={midY - padT} fill="#ecfdf5" opacity={0.8} />
                  <rect x={padL} y={midY} width={midX - padL} height={padT + plotH - midY} fill="#fef2f2" opacity={0.75} />
                  <rect x={midX} y={midY} width={padL + plotW - midX} height={padT + plotH - midY} fill="#eff6ff" opacity={0.8} />

                  {ticks.map((t) => (
                    <g key={t}>
                      <line x1={xScale(t)} y1={padT} x2={xScale(t)} y2={padT + plotH} stroke="#cbd5e1" strokeWidth={0.7} strokeDasharray="2 4" />
                      <line x1={padL} y1={yScale(t)} x2={padL + plotW} y2={yScale(t)} stroke="#cbd5e1" strokeWidth={0.7} strokeDasharray="2 4" />
                      <text x={xScale(t)} y={padT + plotH + 18} textAnchor="middle" fontSize="10.5" fontWeight="500" fill="#64748b">{t}%</text>
                      <text x={padL - 10} y={yScale(t) + 3.5} textAnchor="end" fontSize="10.5" fontWeight="500" fill="#64748b">{t}%</text>
                    </g>
                  ))}

                  <line x1={midX} y1={padT} x2={midX} y2={padT + plotH} stroke="#114b9e" strokeWidth={1.8} strokeDasharray="6 4" />
                  <line x1={padL} y1={midY} x2={padL + plotW} y2={midY} stroke="#114b9e" strokeWidth={1.8} strokeDasharray="6 4" />
                  <rect x={midX - 36} y={padT - 18} width={72} height={15} rx={4} fill="#114b9e" />
                  <text x={midX} y={padT - 7.5} textAnchor="middle" fontSize="9" fontWeight="700" fill="#ffffff">
                    Avg {groupAvgAcademic}%
                  </text>
                  <rect x={padL + plotW - 60} y={midY - 17} width={58} height={14} rx={4} fill="#114b9e" />
                  <text x={padL + plotW - 31} y={midY - 7} textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#ffffff">
                    Avg {groupAvgCoCurricular}%
                  </text>

                  <rect x={padL} y={padT} width={plotW} height={plotH} fill="none" stroke="#94a3b8" strokeWidth={1} />

                  {showMigration &&
                    filtered.map((s) => {
                      const x1 = xScale(s.prevAcademicScore);
                      const y1 = yScale(s.prevCoCurricularScore);
                      const x2 = xScale(s.academicScore);
                      const y2 = yScale(s.coCurricularScore);
                      const isHighlighted =
                        !searchQuery.trim() || searchMatches.has(s.id) || selectedSchool?.id === s.id;
                      return (
                        <line
                          key={`mig-${s.id}`}
                          x1={x1}
                          y1={y1}
                          x2={x2}
                          y2={y2}
                          stroke="#475569"
                          strokeWidth={isHighlighted ? 1.1 : 0.4}
                          strokeOpacity={isHighlighted ? 0.55 : 0.12}
                          markerEnd="url(#arrow-mig)"
                        />
                      );
                    })}

                  {filtered.map((s) => {
                    const cx = xScale(s.academicScore);
                    const cy = yScale(s.coCurricularScore);
                    const r = getDotRadius(s);
                    const isSelected = selectedSchool?.id === s.id;
                    const isPinned = pinnedIds.includes(s.id);
                    const hasSearch = searchQuery.trim().length > 0;
                    const isMatch = searchMatches.has(s.id);
                    const dimmed = hasSearch && !isMatch && !isSelected;

                    return (
                      <g
                        key={s.id}
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredSchool(s)}
                        onMouseLeave={() => setHoveredSchool(null)}
                        onClick={() => setSelectedSchoolId(s.id)}
                      >
                        {(isSelected || (hasSearch && isMatch)) && (
                          <circle
                            cx={cx}
                            cy={cy}
                            r={r + 5}
                            fill="none"
                            stroke={isSelected ? '#0f172a' : '#f97316'}
                            strokeWidth={2}
                            strokeDasharray={isSelected ? undefined : '3 2'}
                          />
                        )}
                        <circle
                          cx={cx}
                          cy={cy}
                          r={isSelected ? r + 1.5 : r}
                          fill={getDotColor(s)}
                          fillOpacity={dimmed ? 0.15 : isSelected ? 1 : 0.8}
                          stroke={isPinned ? '#f97316' : '#ffffff'}
                          strokeWidth={isPinned ? 2.2 : 1.1}
                        />
                      </g>
                    );
                  })}

                  <g pointerEvents="none">
                    <rect x={padL + 8} y={padT + 8} width={212} height={24} rx={6} fill="rgba(255,251,235,0.92)" stroke="#fde68a" strokeWidth={1} />
                    <text x={padL + 16} y={padT + 24} fontSize="10.5" fontWeight="800" fill="#b45309">
                      CO-CURRICULAR VISIONARIES
                    </text>

                    <rect x={padL + plotW - 178} y={padT + 8} width={170} height={24} rx={6} fill="rgba(236,253,245,0.92)" stroke="#a7f3d0" strokeWidth={1} />
                    <text x={padL + plotW - 16} y={padT + 24} textAnchor="end" fontSize="10.5" fontWeight="800" fill="#047857">
                      LEADERS (FLAGSHIP)
                    </text>

                    <rect x={padL + 8} y={padT + plotH - 32} width={182} height={24} rx={6} fill="rgba(254,242,242,0.92)" stroke="#fecaca" strokeWidth={1} />
                    <text x={padL + 16} y={padT + plotH - 16} fontSize="10.5" fontWeight="800" fill="#b91c1c">
                      PRIORITY INTERVENTION
                    </text>

                    <rect x={padL + plotW - 184} y={padT + plotH - 32} width={176} height={24} rx={6} fill="rgba(239,246,255,0.92)" stroke="#bfdbfe" strokeWidth={1} />
                    <text x={padL + plotW - 16} y={padT + plotH - 16} textAnchor="end" fontSize="10.5" fontWeight="800" fill="#1d4ed8">
                      ACADEMIC SPECIALISTS
                    </text>
                  </g>

                  <text x={padL + plotW / 2} y={H - 10} textAnchor="middle" fontSize="12" fontWeight="700" fill="#0f172a">
                    Ability of Study — Academic Average Score (%) →
                  </text>
                  <text
                    transform={`translate(17, ${padT + plotH / 2}) rotate(-90)`}
                    textAnchor="middle"
                    fontSize="12"
                    fontWeight="700"
                    fill="#0f172a"
                  >
                    Co-Curricular Activities Average Score (%) →
                  </text>

                  {hoveredSchool && (() => {
                    const cx = xScale(hoveredSchool.academicScore);
                    const cy = yScale(hoveredSchool.coCurricularScore);
                    const tx = cx > padL + plotW * 0.65 ? cx - 208 : cx + 14;
                    const ty = cy < padT + 70 ? cy + 12 : cy - 68;
                    return (
                      <g pointerEvents="none">
                        <rect x={tx} y={ty} width={196} height={58} rx={8} fill="#0f172a" fillOpacity={0.95} />
                        <text x={tx + 10} y={ty + 17} fontSize="10.5" fontWeight="700" fill="#ffffff">
                          #{hoveredSchool.compositeRank} {hoveredSchool.city} ({hoveredSchool.zone})
                        </text>
                        <text x={tx + 10} y={ty + 33} fontSize="9.5" fill="#cbd5e1">
                          Acad: {hoveredSchool.academicScore}% · Co-Curr: {hoveredSchool.coCurricularScore}%
                        </text>
                        <text x={tx + 10} y={ty + 47} fontSize="9.5" fill="#93c5fd">
                          {hoveredSchool.quadrant} · YoY {hoveredSchool.yoyGrowth >= 0 ? '+' : ''}{hoveredSchool.yoyGrowth}%
                        </text>
                      </g>
                    );
                  })()}
                </svg>
              </div>

              <div className="flex items-center justify-between gap-2 flex-wrap mt-2 pt-2 border-t border-slate-100 text-[11px]">
                <div className="flex items-center gap-3 flex-wrap">
                  {colorBy === 'zone' &&
                    ZONES.map((z) => (
                      <span key={z} className="flex items-center gap-1.5 font-semibold text-slate-700">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: ZONE_COLORS[z] }} />
                        {z}
                      </span>
                    ))}
                  {colorBy === 'board' &&
                    (Object.keys(BOARD_COLORS) as Board[]).map((b) => (
                      <span key={b} className="flex items-center gap-1.5 font-semibold text-slate-700">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: BOARD_COLORS[b] }} />
                        {b}
                      </span>
                    ))}
                  {colorBy === 'quadrant' &&
                    (Object.keys(QUADRANT_META) as QuadrantKey[]).map((q) => (
                      <span key={q} className="flex items-center gap-1.5 font-semibold text-slate-700">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: QUADRANT_META[q].color }} />
                        {QUADRANT_META[q].short}
                      </span>
                    ))}
                </div>
                <span className="text-slate-400 flex items-center gap-1">
                  <Info className="w-3 h-3" /> Showing {filtered.length} of {schools.length} schools
                </span>
              </div>
            </div>

            {/* Clean School Inspector Side Panel */}
            <div className="card-surface p-5 xl:col-span-4">
              {selectedSchool ? (() => {
                const meta = QUADRANT_META[selectedSchool.quadrant];
                const pinned = pinnedIds.includes(selectedSchool.id);
                const acadDelta = (selectedSchool.academicScore - selectedSchool.prevAcademicScore).toFixed(1);
                const coDelta = (selectedSchool.coCurricularScore - selectedSchool.prevCoCurricularScore).toFixed(1);
                return (
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span
                            className="px-2 py-0.5 rounded-full text-[10px] font-bold border"
                            style={{ backgroundColor: meta.bg, color: meta.text, borderColor: meta.border }}
                          >
                            {meta.label}
                          </span>
                          <span className="text-[11px] font-bold text-slate-400">
                            Rank #{selectedSchool.compositeRank}/{schools.length}
                          </span>
                        </div>
                        <h3 className="text-[16px] font-bold text-slate-900 mt-1.5 leading-snug">
                          {selectedSchool.name}
                        </h3>
                        <p className="text-xs text-slate-500">
                          {selectedSchool.stateName} ({selectedSchool.zone}) · {selectedSchool.board} · {selectedSchool.setting}
                        </p>
                      </div>
                      <button
                        onClick={() => setSelectedSchoolId(null)}
                        className="p-1 rounded hover:bg-slate-100 text-slate-400"
                        aria-label="Clear selection"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="rounded-xl bg-blue-50/70 border border-blue-100 p-3">
                        <div className="text-[10px] font-bold uppercase text-[#114b9e]">Academic Avg</div>
                        <div className="text-[22px] font-extrabold text-slate-900 leading-tight mt-0.5">
                          {selectedSchool.academicScore}%
                        </div>
                        <div className={`text-[10.5px] font-bold mt-0.5 ${Number(acadDelta) >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {Number(acadDelta) >= 0 ? '+' : ''}{acadDelta}% vs prev cycle
                        </div>
                      </div>
                      <div className="rounded-xl bg-amber-50/70 border border-amber-100 p-3">
                        <div className="text-[10px] font-bold uppercase text-amber-700">Co-Curr Avg</div>
                        <div className="text-[22px] font-extrabold text-slate-900 leading-tight mt-0.5">
                          {selectedSchool.coCurricularScore}%
                        </div>
                        <div className={`text-[10.5px] font-bold mt-0.5 ${Number(coDelta) >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                          {Number(coDelta) >= 0 ? '+' : ''}{coDelta}% vs prev cycle
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2">
                        <div className="text-[10px] font-semibold text-slate-500">Growth Index</div>
                        <div className="font-extrabold text-[#114b9e]">{selectedSchool.coreCompetency.growthIndex}%</div>
                      </div>
                      <div className="rounded-lg bg-rose-50/70 border border-rose-100 px-3 py-2">
                        <div className="text-[10px] font-semibold text-rose-600">Need Imp (&lt;40%)</div>
                        <div className="font-extrabold text-rose-700">{selectedSchool.needImprovementPct}%</div>
                      </div>
                      <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2">
                        <div className="text-[10px] font-semibold text-slate-500">Bloom’s HOTS</div>
                        <div className="font-extrabold text-violet-700">{selectedSchool.higherOrderPct}%</div>
                      </div>
                      <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2">
                        <div className="text-[10px] font-semibold text-slate-500">Attendance</div>
                        <div className="font-extrabold text-slate-800">{selectedSchool.attendancePct}%</div>
                      </div>
                    </div>

                    <div className="rounded-xl p-3 border text-xs" style={{ backgroundColor: meta.bg, borderColor: meta.border }}>
                      <div className="font-bold flex items-center gap-1" style={{ color: meta.text }}>
                        <ArrowUpRight className="w-3.5 h-3.5" /> Recommended Management Action
                      </div>
                      <p className="text-slate-700 mt-1 leading-relaxed">{meta.action}</p>
                    </div>

                    <button
                      onClick={() => onTogglePin(selectedSchool.id)}
                      className={`w-full flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-xs font-bold border transition-colors ${
                        pinned
                          ? 'bg-orange-50 border-[#f97316] text-[#c2410c]'
                          : 'bg-[#114b9e] border-[#114b9e] text-white hover:bg-[#0c3b80]'
                      }`}
                    >
                      {pinned ? <CheckSquare className="w-3.5 h-3.5" /> : <Square className="w-3.5 h-3.5" />}
                      {pinned ? 'Pinned in Compare Tray' : 'Pin for Side-by-Side Comparison'}
                    </button>
                  </div>
                );
              })() : (
                <div className="text-center py-12 text-slate-500 text-xs">
                  Click any school bubble on the Balance Matrix to inspect its Academic &amp; Co-Curricular summary.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'insights' && (
        <InsightsPanel
          title={`Balance Matrix Insights — ${scopeLabel}`}
          subtitle="Highlights near-Leader quick wins, activity pillar gaps, and dual-improvement momentum"
          insights={buildMatrixInsights(filtered, scopeLabel, groupAvgAcademic, groupAvgCoCurricular)}
        />
      )}
    </div>
  );
};
