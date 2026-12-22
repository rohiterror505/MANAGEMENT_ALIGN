import React, { useMemo, useState } from 'react';
import {
  Building2,
  Users,
  TrendingUp,
  AlertTriangle,
  Brain,
  ArrowRight,
  Download,
  Search,
  CheckSquare,
  Square,
  Award,
  BookOpen,
} from 'lucide-react';
import { ActiveView, School, Zone } from '../types/school';
import { ZONE_COLORS } from '../data/benchmarks';
import {
  computeGroupSummary,
  exportSchoolsToCsv,
  formatNumberIN,
  ZONES,
} from '../utils/analytics';
import { ViewTabs } from './ViewTabs';

type OverviewTab = 'summary' | 'leaders' | 'table';

interface ExecutiveOverviewProps {
  schools: School[];
  scopedSchools: School[];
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
  selectedZone,
  pinnedIds,
  onTogglePin,
  onNavigate,
}) => {
  const [activeTab, setActiveTab] = useState<OverviewTab>('summary');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'academicScore' | 'needImprovementPct' | 'yoyGrowth' | 'higherOrderPct'>('academicScore');
  const [sortAsc, setSortAsc] = useState(false);

  const summary = useMemo(() => computeGroupSummary(scopedSchools), [scopedSchools]);

  const zoneSummaries = useMemo(() => {
    return ZONES.map((z) => {
      const zSchools = schools.filter((s) => s.zone === z);
      return { zone: z, ...computeGroupSummary(zSchools) };
    });
  }, [schools]);

  const topAcademic = useMemo(
    () => [...scopedSchools].sort((a, b) => b.academicScore - a.academicScore).slice(0, 5),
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
        s.code.toLowerCase().includes(q)
    );
    return filtered.sort((a, b) => (sortAsc ? a[sortBy] - b[sortBy] : b[sortBy] - a[sortBy]));
  }, [scopedSchools, searchQuery, sortBy, sortAsc]);

  const handleSort = (col: typeof sortBy) => {
    if (sortBy === col) setSortAsc(!sortAsc);
    else {
      setSortBy(col);
      setSortAsc(col === 'needImprovementPct');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold text-[#114b9e] tracking-tight">
            Management Executive Overview
          </h1>
          <p className="text-[13px] text-slate-500 mt-0.5">
            Marks &amp; Competency snapshot scoped to <b className="text-slate-800">{scopeLabel}</b> ({summary.count} campuses · {selectedZone === 'All' ? 'All Zones' : `${selectedZone} Zone`})
          </p>
        </div>

        <div className="flex items-center gap-2 self-start lg:self-auto">
          <button
            onClick={() => onNavigate('marks', selectedZone)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#114b9e] hover:bg-[#0c3b80] text-white text-xs font-semibold shadow-sm transition-colors"
          >
            <BookOpen className="w-3.5 h-3.5" /> Marks-Wise
          </button>
          <button
            onClick={() => onNavigate('competency', selectedZone)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#f97316] hover:bg-orange-500 text-white text-xs font-semibold shadow-sm transition-colors"
          >
            <Award className="w-3.5 h-3.5" /> Competency-Wise
          </button>
        </div>
      </div>

      <ViewTabs<OverviewTab>
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: 'summary', label: 'Summary' },
          { id: 'leaders', label: 'Top & Priority 5' },
          { id: 'table', label: 'School Table', badge: tableSchools.length },
        ]}
      />

      {activeTab === 'summary' && (
        <div className="space-y-4">
          {/* Pure Academic & Competency KPI Strip (Zero Co-Curricular!) */}
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3.5">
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
              delta={`${summary.avgYoyGrowth >= 0 ? '+' : ''}${summary.avgYoyGrowth}% YoY`}
              deltaPositive={summary.avgYoyGrowth >= 0}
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
              label="Higher-Order Ratio"
              value={`${summary.avgHigherOrderPct}%`}
              sub="Apply · Analyze · Evaluate · Create"
            />
          </div>

          {/* Zone-Wise Marks & Competency Matrix */}
          <div className="card-surface p-5">
            <div className="flex items-start justify-between gap-2 mb-3">
              <div>
                <h2 className="text-[15px] font-bold text-[#114b9e]">
                  Zone-Wise Marks &amp; Competency Matrix
                </h2>
                <p className="text-xs text-slate-500">
                  Click any zone row to explore its campuses on the India Map
                </p>
              </div>
              <button
                onClick={() => onNavigate('map', selectedZone)}
                className="text-xs font-semibold text-[#114b9e] hover:underline flex items-center gap-1 shrink-0"
              >
                Open Map <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#dce8fb] text-[#114b9e]">
                    <th className="py-2.5 px-3 font-bold">Zone</th>
                    <th className="py-2.5 px-2.5 font-bold text-center">Schools</th>
                    <th className="py-2.5 px-2.5 font-bold text-center">Academic Avg</th>
                    <th className="py-2.5 px-2.5 font-bold text-center">&lt;40% Risk</th>
                    <th className="py-2.5 px-2.5 font-bold text-center">YoY Growth</th>
                    <th className="py-2.5 px-2.5 font-bold text-center">HOTS Ratio</th>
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
                          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: ZONE_COLORS[zs.zone] }} />
                          {zs.zone} Zone
                        </span>
                      </td>
                      <td className="py-3.5 px-2.5 text-center font-semibold text-slate-700">{zs.count}</td>
                      <td className="py-3.5 px-2.5 text-center font-bold text-slate-900">{zs.avgAcademicScore}%</td>
                      <td className="py-3.5 px-2.5 text-center">
                        <span className={`px-2 py-0.5 rounded-full font-semibold ${zs.avgNeedImprovement > 16 ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'}`}>
                          {zs.avgNeedImprovement}%
                        </span>
                      </td>
                      <td className="py-3.5 px-2.5 text-center font-semibold text-emerald-700">
                        {zs.avgYoyGrowth >= 0 ? '+' : ''}{zs.avgYoyGrowth}%
                      </td>
                      <td className="py-3.5 px-2.5 text-center font-semibold text-violet-700">{zs.avgHigherOrderPct}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'leaders' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="card-surface p-5 border-emerald-200 bg-emerald-50/35">
            <div className="text-xs font-bold uppercase tracking-wider text-emerald-700 mb-3">
              Top 5 Academic Performers (click to pin)
            </div>
            <div className="space-y-2">
              {topAcademic.map((s, i) => {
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
                      <div className="text-xs font-bold text-slate-800 truncate">#{i + 1} {s.city}</div>
                      <div className="text-[10.5px] text-slate-500 truncate">{s.zone} · {s.board}</div>
                    </div>
                    <span className="text-xs font-extrabold text-emerald-700 shrink-0">{s.academicScore}%</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="card-surface p-5 border-rose-200 bg-rose-50/35">
            <div className="text-xs font-bold uppercase tracking-wider text-rose-700 mb-3">
              Priority Watch (Highest &lt;40% Risk)
            </div>
            <div className="space-y-2">
              {bottomPriority.map((s, i) => {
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
                      <div className="text-xs font-bold text-slate-800 truncate">#{i + 1} {s.city}</div>
                      <div className="text-[10.5px] text-slate-500 truncate">{s.zone} · {s.stateName}</div>
                    </div>
                    <span className="text-xs font-extrabold text-rose-600 shrink-0">{s.needImprovementPct}% risk</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'table' && (
        <div className="card-surface p-5 flex flex-col">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
            <div>
              <h2 className="text-[15px] font-bold text-[#114b9e]">
                160-School Academic &amp; Competency Table
              </h2>
              <p className="text-xs text-slate-500">
                Pin up to 4 schools to compare side-by-side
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

          <div className="overflow-auto max-h-[480px] rounded-lg border border-slate-200">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 bg-[#dce8fb] text-[#114b9e] z-10">
                <tr>
                  <th className="py-2 px-2 w-8 text-center">Pin</th>
                  <th className="py-2 px-2 font-bold">School</th>
                  <th className="py-2 px-2 font-bold">Zone</th>
                  <th className="py-2 px-2 font-bold text-center cursor-pointer hover:underline" onClick={() => handleSort('academicScore')}>
                    Academic Avg {sortBy === 'academicScore' ? (sortAsc ? '↑' : '↓') : ''}
                  </th>
                  <th className="py-2 px-2 font-bold text-center cursor-pointer hover:underline" onClick={() => handleSort('needImprovementPct')}>
                    &lt;40% Risk {sortBy === 'needImprovementPct' ? (sortAsc ? '↑' : '↓') : ''}
                  </th>
                  <th className="py-2 px-2 font-bold text-center cursor-pointer hover:underline" onClick={() => handleSort('yoyGrowth')}>
                    YoY Growth {sortBy === 'yoyGrowth' ? (sortAsc ? '↑' : '↓') : ''}
                  </th>
                  <th className="py-2 px-2 font-bold text-center cursor-pointer hover:underline" onClick={() => handleSort('higherOrderPct')}>
                    HOTS Ratio {sortBy === 'higherOrderPct' ? (sortAsc ? '↑' : '↓') : ''}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tableSchools.map((s) => {
                  const pinned = pinnedIds.includes(s.id);
                  return (
                    <tr key={s.id} className="hover:bg-blue-50/40 transition-colors">
                      <td className="py-2 px-2 text-center">
                        <button onClick={() => onTogglePin(s.id)} className="text-slate-400 hover:text-[#114b9e]">
                          {pinned ? <CheckSquare className="w-4 h-4 text-[#f97316]" /> : <Square className="w-4 h-4" />}
                        </button>
                      </td>
                      <td className="py-2 px-2">
                        <div className="font-semibold text-slate-800 truncate max-w-[260px]">{s.name}</div>
                        <div className="text-[10px] text-slate-500">{s.stateName} · {s.board} · {s.studentsCount} students</div>
                      </td>
                      <td className="py-2 px-2">
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold text-white" style={{ backgroundColor: ZONE_COLORS[s.zone] }}>
                          {s.zone}
                        </span>
                      </td>
                      <td className="py-2 px-2 text-center font-bold text-slate-800">{s.academicScore}%</td>
                      <td className="py-2 px-2 text-center font-semibold text-rose-600">{s.needImprovementPct}%</td>
                      <td className="py-2 px-2 text-center font-semibold text-emerald-700">{s.yoyGrowth >= 0 ? '+' : ''}{s.yoyGrowth}%</td>
                      <td className="py-2 px-2 text-center font-semibold text-violet-700">{s.higherOrderPct}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="text-[11px] text-slate-500 mt-2">
            Showing all <b>{tableSchools.length}</b> schools
          </div>
        </div>
      )}
    </div>
  );
};

const KpiCard: React.FC<{
  icon: React.ReactNode;
  iconBg: string;
  label: string;
  value: string;
  sub: string;
  delta?: string;
  deltaPositive?: boolean;
}> = ({ icon, iconBg, label, value, sub, delta, deltaPositive }) => (
  <div className="card-surface p-3.5 flex flex-col justify-between">
    <div className="flex items-center justify-between">
      <div className={`w-8 h-8 rounded-lg ${iconBg} flex items-center justify-center`}>{icon}</div>
      {delta && (
        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${deltaPositive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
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
