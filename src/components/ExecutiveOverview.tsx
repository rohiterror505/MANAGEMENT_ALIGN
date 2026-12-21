import React, { useMemo, useState } from 'react';
import {
  Building2,
  Users,
  TrendingUp,
  Sparkles,
  AlertTriangle,
  Brain,
  ArrowRight,
  Download,
  Search,
  CheckSquare,
  Square,
  Award,
} from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  ReferenceLine,
  CartesianGrid,
} from 'recharts';
import { ActiveView, School, Zone } from '../types/school';
import {
  SKILL_DEPTH_COLORS,
  QUADRANT_META,
  ZONE_COLORS,
} from '../data/benchmarks';
import {
  computeGroupSummary,
  exportSchoolsToCsv,
  formatNumberIN,
  ZONES,
} from '../utils/analytics';
import { buildOverviewInsights } from '../utils/insights';
import { InsightsPanel } from './InsightsPanel';
import { ViewTabs } from './ViewTabs';

type OverviewTab = 'summary' | 'insights' | 'leaders' | 'table';

interface ExecutiveOverviewProps {
  schools: School[]; // All 160 scoped to (grade, subjects)
  scopedSchools: School[]; // Filtered by zone too
  scopeLabel: string;
  groupAvgAcademic: number;
  groupAvgCoCurricular: number;
  selectedZone: Zone | 'All';
  pinnedIds: string[];
  onTogglePin: (id: string) => void;
  onNavigate: (view: ActiveView, zone?: Zone | 'All') => void;
}

export const ExecutiveOverview: React.FC<ExecutiveOverviewProps> = ({
  schools,
  scopedSchools,
  scopeLabel,
  groupAvgAcademic,
  groupAvgCoCurricular,
  selectedZone,
  pinnedIds,
  onTogglePin,
  onNavigate,
}) => {
  const [activeTab, setActiveTab] = useState<OverviewTab>('summary');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'compositeRank' | 'academicScore' | 'coCurricularScore' | 'needImprovementPct'>('compositeRank');
  const [sortAsc, setSortAsc] = useState(true);

  const summary = useMemo(() => computeGroupSummary(scopedSchools), [scopedSchools]);

  const overviewInsights = useMemo(
    () => buildOverviewInsights(scopedSchools, scopeLabel, groupAvgAcademic, groupAvgCoCurricular),
    [scopedSchools, scopeLabel, groupAvgAcademic, groupAvgCoCurricular]
  );

  const zoneSummaries = useMemo(() => {
    return ZONES.map((z) => {
      const zSchools = schools.filter((s) => s.zone === z);
      return { zone: z, ...computeGroupSummary(zSchools) };
    });
  }, [schools]);

  const skillDepthData = useMemo(() => {
    const b = summary.depthTotals;
    return [
      { name: 'Create', value: b.create, color: SKILL_DEPTH_COLORS.create },
      { name: 'Evaluate', value: b.evaluate, color: SKILL_DEPTH_COLORS.evaluate },
      { name: 'Analyze', value: b.analyze, color: SKILL_DEPTH_COLORS.analyze },
      { name: 'Apply', value: b.apply, color: SKILL_DEPTH_COLORS.apply },
      { name: 'Understand', value: b.understand, color: SKILL_DEPTH_COLORS.understand },
      { name: 'Remember', value: b.remember, color: SKILL_DEPTH_COLORS.remember },
    ];
  }, [summary]);

  const totalQuestions = useMemo(
    () => skillDepthData.reduce((acc, d) => acc + d.value, 0),
    [skillDepthData]
  );

  const topLeaders = useMemo(
    () => [...scopedSchools].sort((a, b) => a.compositeRank - b.compositeRank).slice(0, 5),
    [scopedSchools]
  );

  const bottomPriority = useMemo(
    () => [...scopedSchools].sort((a, b) => b.needImprovementPct - a.needImprovementPct).slice(0, 5),
    [scopedSchools]
  );

  const tableSchools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = scopedSchools.filter(
      (s) =>
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.city.toLowerCase().includes(q) ||
        s.stateName.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q) ||
        s.campusHead.toLowerCase().includes(q)
    );
    return filtered.sort((a, b) => {
      const va = a[sortBy];
      const vb = b[sortBy];
      return sortAsc ? va - vb : vb - va;
    });
  }, [scopedSchools, searchQuery, sortBy, sortAsc]);

  const handleSort = (col: typeof sortBy) => {
    if (sortBy === col) setSortAsc(!sortAsc);
    else {
      setSortBy(col);
      setSortAsc(col === 'compositeRank');
    }
  };

  return (
    <div className="space-y-5">
      {/* Header row + Switch Tabs */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold text-[#114b9e] tracking-tight">
            Management Executive Overview
          </h1>
          <p className="text-[13px] text-slate-500 mt-0.5">
            Scientifically scoped to <b className="text-slate-800">{scopeLabel}</b> across {summary.count} campuses ({selectedZone === 'All' ? 'All India' : `${selectedZone} Zone`})
          </p>
        </div>

        <button
          onClick={() => onNavigate('map', selectedZone)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#f97316] hover:bg-orange-500 text-white text-xs font-semibold shadow-sm transition-colors self-start lg:self-auto"
        >
          Open India Map <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <ViewTabs<OverviewTab>
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: 'summary', label: 'Summary' },
          { id: 'insights', label: 'Insights', badge: overviewInsights.length },
          { id: 'leaders', label: 'Leaders & Bank' },
          { id: 'table', label: 'League Table', badge: tableSchools.length },
        ]}
      />

      {activeTab === 'summary' && (
        <div className="space-y-4">
          {/* KPI Strip */}
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
            <KpiCard
              icon={<Building2 className="w-4 h-4 text-[#114b9e]" />}
              iconBg="bg-blue-50"
              label="Active Schools"
              value={String(summary.count)}
              sub={selectedZone === 'All' ? '4 Zones · 25 States' : `${selectedZone} Zone`}
            />
            <KpiCard
              icon={<Users className="w-4 h-4 text-indigo-600" />}
              iconBg="bg-indigo-50"
              label="Total Students"
              value={formatNumberIN(summary.totalStudents)}
              sub={`${formatNumberIN(summary.totalTeachers)} educators`}
            />
            <KpiCard
              icon={<TrendingUp className="w-4 h-4 text-emerald-600" />}
              iconBg="bg-emerald-50"
              label="Scoped Academic Avg"
              value={`${summary.avgAcademicScore}%`}
              sub={scopeLabel}
              delta={`+${summary.avgYoyGrowth}% YoY`}
              deltaPositive={summary.avgYoyGrowth >= 0}
            />
            <KpiCard
              icon={<Sparkles className="w-4 h-4 text-amber-600" />}
              iconBg="bg-amber-50"
              label="Co-Curricular Avg"
              value={`${summary.avgCoCurricularScore}%`}
              sub={`${summary.quadrantCounts.Leaders} Leader schools`}
            />
            <KpiCard
              icon={<AlertTriangle className="w-4 h-4 text-rose-600" />}
              iconBg="bg-rose-50"
              label="Need Improvement"
              value={`${summary.avgNeedImprovement}%`}
              sub="Students scoring <40%"
            />
            <KpiCard
              icon={<Brain className="w-4 h-4 text-violet-600" />}
              iconBg="bg-violet-50"
              label="Bloom’s HOTS Ratio"
              value={`${summary.avgHigherOrderPct}%`}
              sub="Apply · Analyze · Evaluate · Create"
            />
          </div>

          {/* Main executive row: Balance Matrix Preview + Zone Matrix */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
            <div className="card-surface p-5 xl:col-span-5 flex flex-col">
              <div className="flex items-start justify-between gap-2 mb-3">
                <div>
                  <h2 className="text-[15px] font-bold text-[#114b9e]">
                    aLIGN Balance Matrix
                  </h2>
                  <p className="text-xs text-slate-500">
                    X: Academic Avg (%) · Y: Co-Curricular Avg (%)
                  </p>
                </div>
                <button
                  onClick={() => onNavigate('matrix')}
                  className="text-xs font-semibold text-[#114b9e] hover:underline flex items-center gap-1 shrink-0"
                >
                  Expand <ArrowRight className="w-3 h-3" />
                </button>
              </div>

              <div className="h-[260px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart margin={{ top: 14, right: 26, bottom: 22, left: -12 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                      type="number"
                      dataKey="academicScore"
                      domain={[35, 100]}
                      tick={{ fontSize: 10, fill: '#64748b' }}
                      label={{
                        value: 'Academic Ability (Avg %)',
                        position: 'bottom',
                        offset: 4,
                        style: { fontSize: 11, fill: '#475569', fontWeight: 600 },
                      }}
                    />
                    <YAxis
                      type="number"
                      dataKey="coCurricularScore"
                      domain={[35, 100]}
                      tick={{ fontSize: 10, fill: '#64748b' }}
                    />
                    <ReferenceLine x={groupAvgAcademic} stroke="#114b9e" strokeDasharray="4 4" strokeWidth={1.2} />
                    <ReferenceLine y={groupAvgCoCurricular} stroke="#114b9e" strokeDasharray="4 4" strokeWidth={1.2} />
                    <Tooltip
                      cursor={{ strokeDasharray: '3 3' }}
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const s = payload[0].payload as School;
                        return (
                          <div className="bg-slate-900 text-white px-3 py-2 rounded-lg shadow-lg text-xs">
                            <div className="font-bold">{s.name}</div>
                            <div className="text-slate-300 text-[11px]">{s.zone} · {s.stateName}</div>
                            <div className="mt-1 space-y-0.5">
                              <div>Academic Avg: <b>{s.academicScore}%</b></div>
                              <div>Co-Curricular Avg: <b>{s.coCurricularScore}%</b></div>
                              <div>Quadrant: <b>{s.quadrant}</b></div>
                            </div>
                          </div>
                        );
                      }}
                    />
                    {ZONES.map((z) => (
                      <Scatter
                        key={z}
                        name={z}
                        data={scopedSchools.filter((s) => s.zone === z)}
                        fill={ZONE_COLORS[z]}
                        fillOpacity={0.78}
                        onClick={(data) => {
                          if (data && data.id) onTogglePin(data.id);
                        }}
                        className="cursor-pointer"
                      />
                    ))}
                  </ScatterChart>
                </ResponsiveContainer>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2">
                {(Object.keys(QUADRANT_META) as (keyof typeof QUADRANT_META)[]).map((q) => {
                  const meta = QUADRANT_META[q];
                  const count = summary.quadrantCounts[q];
                  return (
                    <button
                      key={q}
                      onClick={() => onNavigate('matrix')}
                      className="rounded-lg px-2.5 py-2 text-left border transition-transform hover:-translate-y-0.5"
                      style={{ backgroundColor: meta.bg, borderColor: meta.border }}
                    >
                      <div className="text-[10px] font-bold uppercase tracking-wide" style={{ color: meta.text }}>
                        {meta.short}
                      </div>
                      <div className="text-[16px] font-extrabold text-slate-900 leading-tight">
                        {count}
                        <span className="text-[10px] font-medium text-slate-500 ml-1">
                          ({summary.count ? Math.round((count / summary.count) * 100) : 0}%)
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Zone Performance Matrix */}
            <div className="card-surface p-5 xl:col-span-7 flex flex-col">
              <div className="flex items-start justify-between gap-2 mb-3">
                <div>
                  <h2 className="text-[15px] font-bold text-[#114b9e]">
                    Zone-Wise Performance Matrix
                  </h2>
                  <p className="text-xs text-slate-500">
                    Click any zone row to explore its schools directly on the India Map
                  </p>
                </div>
                <button
                  onClick={() => onNavigate('competency')}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-50 text-[#114b9e] hover:bg-blue-100 text-[11px] font-semibold transition-colors shrink-0"
                >
                  <Award className="w-3.5 h-3.5" /> Core Competency
                </button>
              </div>

              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#dce8fb] text-[#114b9e]">
                      <th className="py-2.5 px-3 font-bold">Zone</th>
                      <th className="py-2.5 px-2.5 font-bold text-center">Schools</th>
                      <th className="py-2.5 px-2.5 font-bold text-center">Acad. Avg</th>
                      <th className="py-2.5 px-2.5 font-bold text-center">Co-Curr Avg</th>
                      <th className="py-2.5 px-2.5 font-bold text-center">Leaders</th>
                      <th className="py-2.5 px-2.5 font-bold text-center">&lt;40% Risk</th>
                      <th className="py-2.5 px-2.5 font-bold text-center">Growth Index</th>
                      <th className="py-2.5 px-2.5 font-bold text-center">Bloom’s HOTS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {zoneSummaries.map((zs) => (
                      <tr
                        key={zs.zone}
                        onClick={() => onNavigate('map', zs.zone)}
                        className={`cursor-pointer hover:bg-blue-50/60 transition-colors ${
                          selectedZone === zs.zone ? 'bg-blue-50/80' : ''
                        }`}
                      >
                        <td className="py-3.5 px-3 font-bold text-slate-800 whitespace-nowrap">
                          <span className="inline-flex items-center gap-2">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: ZONE_COLORS[zs.zone] }}
                            />
                            {zs.zone} Zone
                          </span>
                        </td>
                        <td className="py-3.5 px-2.5 text-center font-semibold text-slate-700">{zs.count}</td>
                        <td className="py-3.5 px-2.5 text-center whitespace-nowrap">
                          <span className="font-bold text-slate-900">{zs.avgAcademicScore}%</span>
                        </td>
                        <td className="py-3.5 px-2.5 text-center whitespace-nowrap">
                          <span className="font-bold text-slate-900">{zs.avgCoCurricularScore}%</span>
                        </td>
                        <td className="py-3.5 px-2.5 text-center">
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold">
                            {zs.quadrantCounts.Leaders}
                          </span>
                        </td>
                        <td className="py-3.5 px-2.5 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full font-semibold ${
                              zs.avgNeedImprovement > 16
                                ? 'bg-rose-50 text-rose-700'
                                : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {zs.avgNeedImprovement}%
                          </span>
                        </td>
                        <td className="py-3.5 px-2.5 text-center font-semibold text-[#114b9e]">
                          {zs.avgGrowthIndex}%
                        </td>
                        <td className="py-3.5 px-2.5 text-center font-semibold text-violet-700">
                          {zs.avgHigherOrderPct}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <button
                  onClick={() => setActiveTab('insights')}
                  className="rounded-xl border border-blue-200 bg-blue-50/50 hover:bg-blue-50 p-3 text-left transition-colors"
                >
                  <div className="text-[11px] font-bold text-[#114b9e]">Executive Insights →</div>
                  <div className="text-[10.5px] text-slate-500 mt-0.5">{overviewInsights.length} live takeaways</div>
                </button>
                <button
                  onClick={() => setActiveTab('leaders')}
                  className="rounded-xl border border-emerald-200 bg-emerald-50/50 hover:bg-emerald-50 p-3 text-left transition-colors"
                >
                  <div className="text-[11px] font-bold text-emerald-800">Leaders &amp; Bank →</div>
                  <div className="text-[10.5px] text-slate-500 mt-0.5">Top 5, Priority 5 &amp; Bloom’s</div>
                </button>
                <button
                  onClick={() => setActiveTab('table')}
                  className="col-span-2 sm:col-span-1 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 p-3 text-left transition-colors"
                >
                  <div className="text-[11px] font-bold text-slate-800">League Table →</div>
                  <div className="text-[10.5px] text-slate-500 mt-0.5">Search &amp; export {tableSchools.length} schools</div>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'insights' && (
        <InsightsPanel
          title={`Executive Insights — ${scopeLabel}`}
          subtitle={`Live intelligence computed from ${scopedSchools.length} campuses (${selectedZone === 'All' ? 'All India' : `${selectedZone} Zone`})`}
          insights={overviewInsights}
        />
      )}

      {activeTab === 'leaders' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          <div className="xl:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="card-surface p-5 border-emerald-200 bg-emerald-50/35">
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-700 mb-3">
                Top 5 Flagship Leaders (click to pin)
              </div>
              <div className="space-y-2">
                {topLeaders.map((s) => {
                  const pinned = pinnedIds.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      onClick={() => onTogglePin(s.id)}
                      className={`w-full flex items-center justify-between text-left px-3 py-2.5 rounded-xl border transition-colors ${
                        pinned ? 'bg-orange-50 border-[#f97316]' : 'bg-white hover:bg-emerald-50 border-emerald-100'
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <div className="text-xs font-bold text-slate-800 truncate">
                          #{s.compositeRank} {s.city}
                        </div>
                        <div className="text-[10.5px] text-slate-500 truncate">{s.zone} · {s.board}</div>
                      </div>
                      <span className="text-xs font-extrabold text-emerald-700 shrink-0">
                        {s.compositeScore}%
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="card-surface p-5 border-rose-200 bg-rose-50/35">
              <div className="text-xs font-bold uppercase tracking-wider text-rose-700 mb-3">
                Priority Intervention (Highest &lt;40%)
              </div>
              <div className="space-y-2">
                {bottomPriority.map((s) => {
                  const pinned = pinnedIds.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      onClick={() => onTogglePin(s.id)}
                      className={`w-full flex items-center justify-between text-left px-3 py-2.5 rounded-xl border transition-colors ${
                        pinned ? 'bg-orange-50 border-[#f97316]' : 'bg-white hover:bg-rose-50 border-rose-100'
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <div className="text-xs font-bold text-slate-800 truncate">
                          #{s.compositeRank} {s.city}
                        </div>
                        <div className="text-[10.5px] text-slate-500 truncate">{s.zone} · {s.stateName}</div>
                      </div>
                      <span className="text-xs font-extrabold text-rose-600 shrink-0">
                        {s.needImprovementPct}% risk
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="card-surface p-5 xl:col-span-5">
            <h2 className="text-[15px] font-bold text-[#114b9e]">
              Network Question Bank Analytics
            </h2>
            <p className="text-xs text-slate-500 mb-3">
              Distribution by Bloom’s Taxonomy skill level (aLIGN Competency) across {summary.count} schools
            </p>
            <div className="h-[220px] min-h-[220px] relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={skillDepthData}
                    cx="50%"
                    cy="50%"
                    innerRadius={62}
                    outerRadius={92}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {skillDepthData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number, name: string) => [formatNumberIN(value), name]}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <div className="text-xl font-extrabold text-slate-900">
                  {formatNumberIN(totalQuestions)}
                </div>
                <div className="text-[11px] font-medium text-slate-500">Total Items</div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 mt-2">
              {skillDepthData.map((b) => (
                <div key={b.name} className="flex items-center justify-between text-xs px-2.5 py-1.5 rounded bg-slate-50">
                  <span className="flex items-center gap-1.5 text-slate-700 font-medium">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: b.color }} />
                    {b.name}
                  </span>
                  <span className="font-bold text-slate-900">{formatNumberIN(b.value)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'table' && (
        <div className="card-surface p-5 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
            <div>
              <h2 className="text-[15px] font-bold text-[#114b9e]">
                160-School Comparative League Table
              </h2>
              <p className="text-xs text-slate-500">
                Pin up to 4 schools to launch side-by-side management comparison
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search city, state, code..."
                  className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#114b9e] focus:outline-none w-full sm:w-[210px]"
                />
              </div>
              <button
                onClick={() => exportSchoolsToCsv(tableSchools)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700"
              >
                <Download className="w-3.5 h-3.5" /> CSV
              </button>
            </div>
          </div>

          <div className="overflow-auto max-h-[500px] rounded-lg border border-slate-200">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 bg-[#dce8fb] text-[#114b9e] z-10">
                <tr>
                  <th className="py-2 px-2 w-8 text-center">Pin</th>
                  <th
                    className="py-2 px-2 font-bold cursor-pointer hover:underline"
                    onClick={() => handleSort('compositeRank')}
                  >
                    Rank {sortBy === 'compositeRank' ? (sortAsc ? '↑' : '↓') : ''}
                  </th>
                  <th className="py-2 px-2 font-bold">School</th>
                  <th className="py-2 px-2 font-bold">Zone</th>
                  <th
                    className="py-2 px-2 font-bold text-center cursor-pointer hover:underline"
                    onClick={() => handleSort('academicScore')}
                  >
                    Acad Avg {sortBy === 'academicScore' ? (sortAsc ? '↑' : '↓') : ''}
                  </th>
                  <th
                    className="py-2 px-2 font-bold text-center cursor-pointer hover:underline"
                    onClick={() => handleSort('coCurricularScore')}
                  >
                    Co-Curr Avg {sortBy === 'coCurricularScore' ? (sortAsc ? '↑' : '↓') : ''}
                  </th>
                  <th className="py-2 px-2 font-bold">Quadrant</th>
                  <th
                    className="py-2 px-2 font-bold text-center cursor-pointer hover:underline"
                    onClick={() => handleSort('needImprovementPct')}
                  >
                    &lt;40% {sortBy === 'needImprovementPct' ? (sortAsc ? '↑' : '↓') : ''}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tableSchools.slice(0, 60).map((s) => {
                  const pinned = pinnedIds.includes(s.id);
                  const qMeta = QUADRANT_META[s.quadrant];
                  return (
                    <tr key={s.id} className="hover:bg-blue-50/40 transition-colors">
                      <td className="py-2 px-2 text-center">
                        <button
                          onClick={() => onTogglePin(s.id)}
                          className="text-slate-400 hover:text-[#114b9e]"
                          title={pinned ? 'Unpin' : 'Pin for comparison'}
                        >
                          {pinned ? (
                            <CheckSquare className="w-4 h-4 text-[#f97316]" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                        </button>
                      </td>
                      <td className="py-2 px-2 font-bold text-slate-700">#{s.compositeRank}</td>
                      <td className="py-2 px-2">
                        <div className="font-semibold text-slate-800 truncate max-w-[260px]">
                          {s.name}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {s.stateName} · {s.board} · {s.studentsCount} students
                        </div>
                      </td>
                      <td className="py-2 px-2">
                        <span
                          className="px-1.5 py-0.5 rounded text-[10px] font-bold text-white"
                          style={{ backgroundColor: ZONE_COLORS[s.zone] }}
                        >
                          {s.zone}
                        </span>
                      </td>
                      <td className="py-2 px-2 text-center font-bold text-slate-800">
                        {s.academicScore}%
                      </td>
                      <td className="py-2 px-2 text-center font-bold text-slate-800">
                        {s.coCurricularScore}%
                      </td>
                      <td className="py-2 px-2">
                        <span
                          className="px-2 py-0.5 rounded-full text-[10px] font-semibold whitespace-nowrap border"
                          style={{
                            backgroundColor: qMeta.bg,
                            color: qMeta.text,
                            borderColor: qMeta.border,
                          }}
                        >
                          {qMeta.short}
                        </span>
                      </td>
                      <td className="py-2 px-2 text-center font-semibold text-rose-600">
                        {s.needImprovementPct}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {tableSchools.length > 60 && (
            <div className="text-[11px] text-slate-500 mt-2">
              Showing top 60 of {tableSchools.length} schools (use search or zone filter, or export CSV for all 160).
            </div>
          )}
        </div>
      )}
    </div>
  );
};

interface KpiCardProps {
  icon: React.ReactNode;
  iconBg: string;
  label: string;
  value: string;
  sub: string;
  delta?: string;
  deltaPositive?: boolean;
}

const KpiCard: React.FC<KpiCardProps> = ({
  icon,
  iconBg,
  label,
  value,
  sub,
  delta,
  deltaPositive,
}) => (
  <div className="card-surface p-3.5 flex flex-col justify-between">
    <div className="flex items-center justify-between">
      <div className={`w-8 h-8 rounded-lg ${iconBg} flex items-center justify-center`}>
        {icon}
      </div>
      {delta && (
        <span
          className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
            deltaPositive
              ? 'bg-emerald-50 text-emerald-700'
              : 'bg-rose-50 text-rose-700'
          }`}
        >
          {delta}
        </span>
      )}
    </div>
    <div className="mt-2.5">
      <div className="text-[20px] font-extrabold text-slate-900 leading-tight">{value}</div>
      <div className="text-[11px] font-semibold text-slate-600 mt-0.5">{label}</div>
      <div className="text-[10px] text-slate-400 mt-0.5 truncate">{sub}</div>
    </div>
  </div>
);
