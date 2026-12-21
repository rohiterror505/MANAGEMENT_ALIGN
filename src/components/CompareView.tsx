import React, { useMemo, useState } from 'react';
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import { GitCompareArrows, X, Sparkles, Plus } from 'lucide-react';
import { School } from '../types/school';
import { COMPARE_COLORS, QUADRANT_META, ZONE_COLORS } from '../data/benchmarks';
import { ZONES } from '../utils/analytics';
import { buildCompareInsights } from '../utils/insights';
import { InsightsPanel } from './InsightsPanel';
import { ViewTabs } from './ViewTabs';

type CompareTab = 'radar' | 'scorecard' | 'insights';

interface CompareViewProps {
  schools: School[];
  scopeLabel: string;
  pinnedIds: string[];
  onSetPinnedIds: (ids: string[]) => void;
  onRemovePin: (id: string) => void;
  onAddPin: (id: string) => void;
}

export const CompareView: React.FC<CompareViewProps> = ({
  schools,
  scopeLabel,
  pinnedIds,
  onSetPinnedIds,
  onRemovePin,
  onAddPin,
}) => {
  const [activeTab, setActiveTab] = useState<CompareTab>('radar');
  const selectedSchools = useMemo(
    () => pinnedIds.map((id) => schools.find((s) => s.id === id)).filter(Boolean) as School[],
    [pinnedIds, schools]
  );

  const loadZoneToppers = () => {
    const ids = ZONES.map((z) => {
      const top = [...schools]
        .filter((s) => s.zone === z)
        .sort((a, b) => a.compositeRank - b.compositeRank)[0];
      return top.id;
    });
    onSetPinnedIds(ids);
  };

  const loadLeaderVsTurnaround = () => {
    const sorted = [...schools].sort((a, b) => a.compositeRank - b.compositeRank);
    onSetPinnedIds([sorted[0].id, sorted[1].id, sorted[sorted.length - 1].id]);
  };

  const loadSpecialistVsVisionary = () => {
    const spec = schools.find((s) => s.quadrant === 'Academic Specialists');
    const vis = schools.find((s) => s.quadrant === 'Co-Curricular Visionaries');
    const lead = schools.find((s) => s.quadrant === 'Leaders');
    const ids = [lead?.id, spec?.id, vis?.id].filter(Boolean) as string[];
    onSetPinnedIds(ids);
  };

  const radarData = useMemo(() => {
    const metrics = [
      { label: 'Academic Avg', getter: (s: School) => s.academicScore },
      { label: 'Co-Curr Avg', getter: (s: School) => s.coCurricularScore },
      { label: 'Growth Index', getter: (s: School) => s.coreCompetency.growthIndex },
      { label: 'Bloom’s HOTS', getter: (s: School) => s.higherOrderPct },
      { label: 'Attendance', getter: (s: School) => s.attendancePct },
    ];
    return metrics.map((m) => {
      const row: Record<string, string | number> = { metric: m.label };
      selectedSchools.forEach((s) => {
        row[s.id] = m.getter(s);
      });
      return row;
    });
  }, [selectedSchools]);

  const coCurrBarData = useMemo(() => {
    const cats = [
      { key: 'sports', label: 'Sports' },
      { key: 'performingArts', label: 'Arts' },
      { key: 'stemRobotics', label: 'STEM/Robotics' },
      { key: 'debateLiterary', label: 'Debate/Lit' },
      { key: 'leadershipCommunity', label: 'Leadership' },
      { key: 'wellnessNCC', label: 'Wellness' },
    ] as const;
    return cats.map((c) => {
      const row: Record<string, string | number> = { category: c.label };
      selectedSchools.forEach((s) => {
        row[s.id] = s.coCurricular[c.key];
      });
      return row;
    });
  }, [selectedSchools]);

  const marksBandData = useMemo(() => {
    return selectedSchools.map((s) => ({
      name: `${s.city} (#${s.compositeRank})`,
      'Need Imp (0-40%)': s.marksBands.needImprovement,
      'Average (41-60%)': s.marksBands.average,
      'Good (61-80%)': s.marksBands.good,
      'Excellent (81-100%)': s.marksBands.excellent,
    }));
  }, [selectedSchools]);

  const addableSchools = useMemo(
    () => schools.filter((s) => !pinnedIds.includes(s.id)).sort((a, b) => a.compositeRank - b.compositeRank),
    [schools, pinnedIds]
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold text-[#114b9e] tracking-tight flex items-center gap-2">
            <GitCompareArrows className="w-6 h-6 text-[#f97316]" />
            Head-to-Head School Comparison
          </h1>
          <p className="text-[13px] text-slate-500 mt-0.5">
            Compare up to 4 campuses side-by-side on <b className="text-slate-800">{scopeLabel}</b> (apples-to-apples base)
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={loadZoneToppers}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#114b9e] text-xs font-semibold transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" /> Zone Toppers (4)
          </button>
          <button
            onClick={loadLeaderVsTurnaround}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold transition-colors"
          >
            Leader vs. Turnaround
          </button>
          <button
            onClick={loadSpecialistVsVisionary}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-800 text-xs font-semibold transition-colors"
          >
            Specialist vs. Visionary
          </button>
        </div>
      </div>

      {/* Selected School Chips + Add dropdown */}
      <div className="card-surface p-4 flex flex-wrap items-center gap-3">
        {selectedSchools.map((s, idx) => (
          <div
            key={s.id}
            className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 pl-3 pr-2 py-2"
          >
            <span
              className="w-3 h-3 rounded-full shrink-0"
              style={{ backgroundColor: COMPARE_COLORS[idx % COMPARE_COLORS.length] }}
            />
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-900 truncate max-w-[180px]">
                #{s.compositeRank} {s.city} ({s.zone})
              </div>
              <div className="text-[10px] text-slate-500">
                {s.board} · {s.quadrant}
              </div>
            </div>
            <button
              onClick={() => onRemovePin(s.id)}
              className="p-1 rounded hover:bg-slate-200 text-slate-400 hover:text-slate-700"
              title="Remove"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}

        {selectedSchools.length < 4 && (
          <div className="flex items-center gap-1.5 ml-auto">
            <Plus className="w-4 h-4 text-[#114b9e]" />
            <select
              value=""
              onChange={(e) => {
                if (e.target.value) onAddPin(e.target.value);
              }}
              className="px-3 py-2 rounded-lg border border-dashed border-[#114b9e] bg-blue-50/40 text-xs font-semibold text-[#114b9e] focus:outline-none max-w-[230px]"
            >
              <option value="">Add school to compare ({selectedSchools.length}/4)...</option>
              {addableSchools.map((s) => (
                <option key={s.id} value={s.id}>
                  #{s.compositeRank} {s.city} · {s.zone} ({s.compositeScore}%)
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {selectedSchools.length === 0 ? (
        <div className="card-surface p-12 text-center">
          <GitCompareArrows className="w-10 h-10 text-slate-300 mx-auto mb-3" />
          <div className="text-[15px] font-bold text-slate-700">No schools pinned yet</div>
          <p className="text-xs text-slate-500 mt-1 mb-4">
            Pin schools from the India Map Explorer or Balance Matrix, or load a preset comparison below.
          </p>
          <button
            onClick={loadZoneToppers}
            className="px-4 py-2 rounded-lg bg-[#114b9e] text-white text-xs font-bold hover:bg-[#0c3b80]"
          >
            Load 4 Zone Toppers
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <ViewTabs<CompareTab>
            activeTab={activeTab}
            onChange={setActiveTab}
            tabs={[
              { id: 'radar', label: 'Radar & Bands' },
              { id: 'scorecard', label: 'Scorecard & Clubs' },
              { id: 'insights', label: 'Insights' },
            ]}
          />

          {activeTab === 'radar' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
              <div className="card-surface p-5 xl:col-span-6">
                <h2 className="text-[15px] font-bold text-[#114b9e]">
                  5-Pillar Strategic Radar
                </h2>
                <p className="text-xs text-slate-500 mb-2">
                  Holistic comparison across Academic, Co-Curricular, Growth Index, Bloom’s HOTS &amp; Attendance
                </p>
                <div className="h-[340px] min-h-[340px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart data={radarData} cx="50%" cy="50%" outerRadius="72%">
                      <PolarGrid stroke="#e2e8f0" />
                      <PolarAngleAxis dataKey="metric" tick={{ fontSize: 11, fontWeight: 600, fill: '#334155' }} />
                      <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 9.5 }} />
                      {selectedSchools.map((s, idx) => (
                        <Radar
                          key={s.id}
                          name={`${s.city} (#${s.compositeRank})`}
                          dataKey={s.id}
                          stroke={COMPARE_COLORS[idx % COMPARE_COLORS.length]}
                          fill={COMPARE_COLORS[idx % COMPARE_COLORS.length]}
                          fillOpacity={0.14}
                          strokeWidth={2.2}
                        />
                      ))}
                      <Legend wrapperStyle={{ fontSize: 11.5 }} />
                      <Tooltip />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="card-surface p-5 xl:col-span-6">
                <h2 className="text-[15px] font-bold text-[#114b9e]">
                  Student Marks Range Distribution (100%)
                </h2>
                <p className="text-xs text-slate-500 mb-2">
                  Exact 4-band split for <b className="text-slate-700">{scopeLabel}</b> — risk vs. excellence pools
                </p>
                <div className="h-[340px] min-h-[340px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={marksBandData}
                      layout="vertical"
                      margin={{ top: 10, right: 18, left: 20, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                      <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
                      <YAxis
                        type="category"
                        dataKey="name"
                        width={120}
                        tick={{ fontSize: 11, fontWeight: 600, fill: '#334155' }}
                      />
                      <Tooltip formatter={(val: number, name: string) => [`${val}%`, name]} />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      <Bar dataKey="Need Imp (0-40%)" stackId="a" fill="#ef4444" barSize={28} />
                      <Bar dataKey="Average (41-60%)" stackId="a" fill="#facc15" />
                      <Bar dataKey="Good (61-80%)" stackId="a" fill="#3b82f6" />
                      <Bar dataKey="Excellent (81-100%)" stackId="a" fill="#22c55e" radius={[0, 5, 5, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'scorecard' && (
            <div className="space-y-4">
              <div className="card-surface p-5">
                <h2 className="text-[15px] font-bold text-[#114b9e]">
                  Co-Curricular Activities Ability Comparison
                </h2>
                <p className="text-xs text-slate-500 mb-3">
                  Sports, Arts, STEM/Robotics, Debate, Leadership &amp; Wellness across selected schools
                </p>
                <div className="h-[260px] min-h-[260px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={coCurrBarData} margin={{ top: 8, right: 20, left: -8, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="category" tick={{ fontSize: 11.5, fontWeight: 600, fill: '#334155' }} />
                      <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(val: number, name: string) => [`${val}%`, name]} />
                      <Legend wrapperStyle={{ fontSize: 11.5 }} />
                      {selectedSchools.map((s, idx) => (
                        <Bar
                          key={s.id}
                          dataKey={s.id}
                          name={`${s.city} (${s.zone})`}
                          fill={COMPARE_COLORS[idx % COMPARE_COLORS.length]}
                          radius={[4, 4, 0, 0]}
                        />
                      ))}
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="card-surface p-5 overflow-x-auto">
                <h2 className="text-[15px] font-bold text-[#114b9e] mb-3">
                  Executive Comparison Scorecard
                </h2>
                <table className="w-full text-xs border-collapse min-w-[600px]">
                  <thead>
                    <tr className="bg-[#dce8fb] text-[#114b9e]">
                      <th className="py-2.5 px-3 text-left font-bold">Indicator</th>
                      {selectedSchools.map((s, idx) => (
                        <th key={s.id} className="py-2.5 px-3 text-center font-bold">
                          <span
                            className="inline-block w-2 h-2 rounded-full mr-1.5"
                            style={{ backgroundColor: COMPARE_COLORS[idx % COMPARE_COLORS.length] }}
                          />
                          {s.city}
                          <div className="text-[10px] font-medium text-slate-600">{s.stateName}</div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    <MatrixRow label="Network Rank (out of 160)" values={selectedSchools.map((s) => `#${s.compositeRank}`)} />
                    <MatrixRow
                      label="Zone & Board"
                      values={selectedSchools.map((s) => (
                        <span className="inline-flex items-center gap-1">
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: ZONE_COLORS[s.zone] }} />
                          {s.zone} · {s.board}
                        </span>
                      ))}
                    />
                    <MatrixRow label="Campus Head" values={selectedSchools.map((s) => s.campusHead)} />
                    <MatrixRow label="Enrollment / Educators" values={selectedSchools.map((s) => `${s.studentsCount} / ${s.teachersCount}`)} />
                    <MatrixRow label="Matrix Quadrant" values={selectedSchools.map((s) => {
                      const m = QUADRANT_META[s.quadrant];
                      return (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold border" style={{ backgroundColor: m.bg, color: m.text, borderColor: m.border }}>
                          {m.short}
                        </span>
                      );
                    })} />
                    <MatrixRow label="Academic Average" values={selectedSchools.map((s) => `${s.academicScore}%`)} bold />
                    <MatrixRow label="Co-Curricular Average" values={selectedSchools.map((s) => `${s.coCurricularScore}%`)} bold />
                    <MatrixRow label="Need Improvement (<40%)" values={selectedSchools.map((s) => <span className="text-rose-600 font-bold">{s.needImprovementPct}%</span>)} />
                    <MatrixRow label="Gender Gap (Female − Male)" values={selectedSchools.map((s) => `${s.genderGapPct >= 0 ? '+' : ''}${s.genderGapPct}%`)} />
                    <MatrixRow label="Holistic Growth Index" values={selectedSchools.map((s) => `${s.coreCompetency.growthIndex}%`)} />
                    <MatrixRow label="Bloom’s HOTS Ratio" values={selectedSchools.map((s) => `${s.higherOrderPct}%`)} />
                    <MatrixRow
                      label="Management Action"
                      values={selectedSchools.map((s) => (
                        <span className="text-[10.5px] text-slate-600 leading-snug block text-left">
                          {QUADRANT_META[s.quadrant].action}
                        </span>
                      ))}
                    />
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'insights' && (
            <InsightsPanel
              title="Head-to-Head Executive Insights"
              subtitle="Identifies the winner, biggest pillar differentiator, and peer mentoring pairing"
              insights={buildCompareInsights(selectedSchools)}
            />
          )}
        </div>
      )}
    </div>
  );
};

const MatrixRow: React.FC<{
  label: string;
  values: React.ReactNode[];
  bold?: boolean;
}> = ({ label, values, bold }) => (
  <tr className="hover:bg-slate-50/70">
    <td className="py-2.5 px-3 font-semibold text-slate-700">{label}</td>
    {values.map((v, i) => (
      <td key={i} className={`py-2.5 px-3 text-center ${bold ? 'font-extrabold text-[#114b9e]' : 'font-medium text-slate-800'}`}>
        {v}
      </td>
    ))}
  </tr>
);
