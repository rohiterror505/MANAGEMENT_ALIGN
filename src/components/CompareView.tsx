import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import { GitCompareArrows, X, Sparkles, Plus, TrendingUp, AlertTriangle, Users, BookOpen } from 'lucide-react';
import { School } from '../types/school';
import { COMPARE_COLORS, ZONE_COLORS } from '../data/benchmarks';
import { getStageById, LEARNING_STAGES, StageId } from '../data/stages';
import { avg, round1, ZONES } from '../utils/analytics';
import { getSchoolStageSubjectResult } from '../utils/stageAnalytics';
import { ViewTabs } from './ViewTabs';

type CompareTab = 'subjects' | 'scorecard' | 'insights';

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
  pinnedIds,
  onSetPinnedIds,
  onRemovePin,
  onAddPin,
}) => {
  const [activeTab, setActiveTab] = useState<CompareTab>('subjects');
  const [stageId, setStageId] = useState<StageId>('secondary');

  const stage = useMemo(() => getStageById(stageId), [stageId]);

  const selectedSchools = useMemo(
    () => pinnedIds.map((id) => schools.find((s) => s.id === id)).filter(Boolean) as School[],
    [pinnedIds, schools]
  );

  // Per-school aggregated Marks-Wise metrics across ALL common subjects in the active Stage
  const schoolMetricsMap = useMemo(() => {
    const map = new Map<
      string,
      {
        avgScore: number;
        boysAvg: number;
        girlsAvg: number;
        below40Pct: number;
        band41_60Pct: number;
        band61_80Pct: number;
        band81_100Pct: number;
        assessed: number;
        bySubject: Record<string, { avgScore: number; below40Pct: number }>;
      }
    >();
    for (const s of schools) {
      let assessed = 0;
      let wAvg = 0;
      let wBoys = 0;
      let wGirls = 0;
      let wB40 = 0;
      let wAdeq = 0;
      let wGood = 0;
      let wExc = 0;
      const bySubject: Record<string, { avgScore: number; below40Pct: number }> = {};

      for (const subj of stage.subjects) {
        const res = getSchoolStageSubjectResult(s, stage, subj, 'All');
        assessed += res.assessed;
        wAvg += res.avgScore * res.assessed;
        wBoys += res.boysAvg * res.assessed;
        wGirls += res.girlsAvg * res.assessed;
        wB40 += res.below40Pct * res.assessed;
        wAdeq += res.band41_60Pct * res.assessed;
        wGood += res.band61_80Pct * res.assessed;
        wExc += res.band81_100Pct * res.assessed;
        bySubject[subj.id] = { avgScore: res.avgScore, below40Pct: res.below40Pct };
      }

      const safe = Math.max(1, assessed);
      map.set(s.id, {
        avgScore: round1(wAvg / safe),
        boysAvg: round1(wBoys / safe),
        girlsAvg: round1(wGirls / safe),
        below40Pct: round1(wB40 / safe),
        band41_60Pct: round1(wAdeq / safe),
        band61_80Pct: round1(wGood / safe),
        band81_100Pct: round1(wExc / safe),
        assessed,
        bySubject,
      });
    }
    return map;
  }, [schools, stage]);

  const loadZoneToppers = () => {
    const ids = ZONES.map((z) => {
      const top = [...schools]
        .filter((s) => s.zone === z)
        .sort((a, b) => (schoolMetricsMap.get(b.id)?.avgScore ?? 0) - (schoolMetricsMap.get(a.id)?.avgScore ?? 0))[0];
      return top?.id;
    }).filter(Boolean) as string[];
    onSetPinnedIds(ids);
  };

  const loadBestVsLowest = () => {
    const sorted = [...schools].sort(
      (a, b) => (schoolMetricsMap.get(b.id)?.avgScore ?? 0) - (schoolMetricsMap.get(a.id)?.avgScore ?? 0)
    );
    onSetPinnedIds([sorted[0].id, sorted[1].id, sorted[sorted.length - 1].id]);
  };

  const loadHighestRisk = () => {
    const sorted = [...schools].sort(
      (a, b) => (schoolMetricsMap.get(b.id)?.below40Pct ?? 0) - (schoolMetricsMap.get(a.id)?.below40Pct ?? 0)
    );
    onSetPinnedIds(sorted.slice(0, 4).map((s) => s.id));
  };

  // Subject-wise grouped bar chart data
  const subjectBarData = useMemo(() => {
    return stage.subjects.map((subj) => {
      const row: Record<string, string | number> = { subject: subj.label };
      selectedSchools.forEach((s) => {
        row[s.id] = schoolMetricsMap.get(s.id)?.bySubject[subj.id]?.avgScore ?? 0;
      });
      return row;
    });
  }, [stage, selectedSchools, schoolMetricsMap]);

  // 4-Band marks range stacked bar data
  const marksBandData = useMemo(() => {
    return selectedSchools.map((s) => {
      const m = schoolMetricsMap.get(s.id)!;
      return {
        name: s.city,
        'Need Imp (0-40%)': m.below40Pct,
        'Adequate (41-60%)': m.band41_60Pct,
        'Good (61-80%)': m.band61_80Pct,
        'Excellent (81-100%)': m.band81_100Pct,
      };
    });
  }, [selectedSchools, schoolMetricsMap]);

  // Boys vs Girls bar data
  const genderData = useMemo(() => {
    return selectedSchools.map((s) => {
      const m = schoolMetricsMap.get(s.id)!;
      return {
        name: s.city,
        Boys: m.boysAvg,
        Girls: m.girlsAvg,
      };
    });
  }, [selectedSchools, schoolMetricsMap]);

  // Live Marks-Wise Insights
  const insights = useMemo(() => {
    if (selectedSchools.length < 2) {
      return [
        {
          icon: <Users className="w-4 h-4 text-[#114b9e]" />,
          title: 'Pin at least 2 schools to compare',
          detail: 'Click “Zone Toppers (4)” or add campuses above to generate Marks-Wise comparison insights.',
        },
      ];
    }
    const stats = selectedSchools.map((s) => ({ school: s, m: schoolMetricsMap.get(s.id)! }));
    const sorted = [...stats].sort((a, b) => b.m.avgScore - a.m.avgScore);
    const leader = sorted[0];
    const lowest = sorted[sorted.length - 1];
    const avgGap = round1(leader.m.avgScore - lowest.m.avgScore);

    let widestSubj = { label: stage.subjects[0].label, gap: 0, highCity: '', highVal: 0, lowCity: '', lowVal: 0 };
    for (const subj of stage.subjects) {
      const bySubj = [...stats].sort(
        (a, b) => (b.m.bySubject[subj.id]?.avgScore ?? 0) - (a.m.bySubject[subj.id]?.avgScore ?? 0)
      );
      const hi = bySubj[0].m.bySubject[subj.id]?.avgScore ?? 0;
      const lo = bySubj[bySubj.length - 1].m.bySubject[subj.id]?.avgScore ?? 0;
      const g = round1(hi - lo);
      if (g > widestSubj.gap) {
        widestSubj = { label: subj.label, gap: g, highCity: bySubj[0].school.city, highVal: hi, lowCity: bySubj[bySubj.length - 1].school.city, lowVal: lo };
      }
    }

    const riskiest = [...stats].sort((a, b) => b.m.below40Pct - a.m.below40Pct)[0];
    const safest = [...stats].sort((a, b) => a.m.below40Pct - b.m.below40Pct)[0];

    return [
      {
        icon: <TrendingUp className="w-4 h-4 text-emerald-700" />,
        title: `Highest Stage Average: ${leader.school.city} (${leader.m.avgScore}%)`,
        detail: `On ${stage.label} (${stage.gradeRange}), ${leader.school.city} leads ${lowest.school.city} (${lowest.m.avgScore}%) by ${avgGap} percentage points.`,
      },
      {
        icon: <BookOpen className="w-4 h-4 text-[#114b9e]" />,
        title: `Widest Subject Gap: ${widestSubj.label} (${widestSubj.gap}%)`,
        detail: `${widestSubj.highCity} (${widestSubj.highVal}%) outperforms ${widestSubj.lowCity} (${widestSubj.lowVal}%) most strongly in ${widestSubj.label}.`,
      },
      {
        icon: <AlertTriangle className="w-4 h-4 text-rose-600" />,
        title: `Highest <40% Risk: ${riskiest.school.city} (${riskiest.m.below40Pct}%)`,
        detail: `${riskiest.school.city} has the largest Need Improvement pool — compared to ${safest.school.city} (${safest.m.below40Pct}%).`,
      },
      {
        icon: <Sparkles className="w-4 h-4 text-amber-600" />,
        title: `Mean Compared Score: ${round1(avg(stats.map((x) => x.m.avgScore)))}%`,
        detail: `Average across the ${stats.length} selected campuses for all ${stage.subjects.length} common subjects in ${stage.label}.`,
      },
    ];
  }, [selectedSchools, schoolMetricsMap, stage]);

  const addableSchools = useMemo(
    () =>
      schools
        .filter((s) => !pinnedIds.includes(s.id))
        .sort((a, b) => (schoolMetricsMap.get(b.id)?.avgScore ?? 0) - (schoolMetricsMap.get(a.id)?.avgScore ?? 0)),
    [schools, pinnedIds, schoolMetricsMap]
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold text-[#114b9e] tracking-tight flex items-center gap-2">
            <GitCompareArrows className="w-6 h-6 text-[#f97316]" />
            Compare Schools — Marks-Wise
          </h1>
          <p className="text-[13px] text-slate-500 mt-0.5">
            Side-by-side comparison across common subjects, 4-band marks split &amp; gender averages for <b className="text-slate-800">{stage.label} ({stage.gradeRange})</b>
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <select
            value={stageId}
            onChange={(e) => setStageId(e.target.value as StageId)}
            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-800 focus:outline-none focus:border-[#114b9e]"
          >
            {LEARNING_STAGES.map((st) => (
              <option key={st.id} value={st.id}>
                {st.shortLabel} ({st.gradeRange})
              </option>
            ))}
          </select>

          <button
            onClick={loadZoneToppers}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#114b9e] text-xs font-semibold"
          >
            <Sparkles className="w-3.5 h-3.5" /> Zone Toppers (4)
          </button>
          <button
            onClick={loadBestVsLowest}
            className="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-semibold"
          >
            Top 2 vs Lowest
          </button>
          <button
            onClick={loadHighestRisk}
            className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold"
          >
            Highest &lt;40% Risk
          </button>
        </div>
      </div>

      {/* Selected Chips */}
      <div className="card-surface p-3.5 flex flex-wrap items-center gap-2.5">
        {selectedSchools.map((s, idx) => {
          const m = schoolMetricsMap.get(s.id);
          return (
            <div key={s.id} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 pl-3 pr-2 py-1.5">
              <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: COMPARE_COLORS[idx % COMPARE_COLORS.length] }} />
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-900 truncate max-w-[160px]">{s.city} ({s.zone})</div>
                <div className="text-[10px] text-slate-500">Avg {m?.avgScore ?? 0}% · &lt;40%: {m?.below40Pct ?? 0}%</div>
              </div>
              <button onClick={() => onRemovePin(s.id)} className="p-0.5 rounded hover:bg-slate-200 text-slate-400 hover:text-slate-700">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}

        {selectedSchools.length < 4 && (
          <div className="flex items-center gap-1.5 ml-auto">
            <Plus className="w-4 h-4 text-[#114b9e]" />
            <select
              value=""
              onChange={(e) => { if (e.target.value) onAddPin(e.target.value); }}
              className="px-3 py-1.5 rounded-lg border border-dashed border-[#114b9e] bg-blue-50/40 text-xs font-semibold text-[#114b9e] focus:outline-none max-w-[230px]"
            >
              <option value="">Add school ({selectedSchools.length}/4)...</option>
              {addableSchools.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.city} · {s.zone} ({schoolMetricsMap.get(s.id)?.avgScore ?? 0}%)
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
            Pin schools from Marks-Wise Analysis or India Map Explorer, or click a preset above.
          </p>
          <button onClick={loadZoneToppers} className="px-4 py-2 rounded-lg bg-[#114b9e] text-white text-xs font-bold hover:bg-[#0c3b80]">
            Load 4 Zone Toppers
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <ViewTabs<CompareTab>
            activeTab={activeTab}
            onChange={setActiveTab}
            tabs={[
              { id: 'subjects', label: 'Subjects & 4-Band Split' },
              { id: 'scorecard', label: 'Scorecard & Gender' },
              { id: 'insights', label: 'Insights' },
            ]}
          />

          {activeTab === 'subjects' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
              <div className="card-surface p-5 xl:col-span-6">
                <h2 className="text-[15px] font-bold text-[#114b9e]">
                  Common Subject-Wise Comparison ({stage.shortLabel})
                </h2>
                <p className="text-xs text-slate-500 mb-2">Average marks (%) across every common subject in {stage.gradeRange}</p>
                <div className="h-[310px] min-h-[310px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={subjectBarData} margin={{ top: 10, right: 16, left: -10, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="subject" tick={{ fontSize: 11, fontWeight: 600, fill: '#334155' }} />
                      <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(val: number, name: string) => [`${val}%`, name]} />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      {selectedSchools.map((s, idx) => (
                        <Bar key={s.id} dataKey={s.id} name={`${s.city} (${s.zone})`} fill={COMPARE_COLORS[idx % COMPARE_COLORS.length]} radius={[4, 4, 0, 0]} />
                      ))}
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="card-surface p-5 xl:col-span-6">
                <h2 className="text-[15px] font-bold text-[#114b9e]">
                  4-Band Marks Range Distribution (100%)
                </h2>
                <p className="text-xs text-slate-500 mb-2">Exact student distribution across {stage.shortLabel} ({stage.gradeRange})</p>
                <div className="h-[310px] min-h-[310px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={marksBandData} layout="vertical" margin={{ top: 10, right: 18, left: 16, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                      <XAxis type="number" domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
                      <YAxis type="category" dataKey="name" width={100} tick={{ fontSize: 11.5, fontWeight: 600, fill: '#334155' }} />
                      <Tooltip formatter={(val: number, name: string) => [`${val}%`, name]} />
                      <Legend wrapperStyle={{ fontSize: 11 }} />
                      <Bar dataKey="Need Imp (0-40%)" stackId="a" fill="#ef4444" barSize={28} />
                      <Bar dataKey="Adequate (41-60%)" stackId="a" fill="#f59e0b" />
                      <Bar dataKey="Good (61-80%)" stackId="a" fill="#3b82f6" />
                      <Bar dataKey="Excellent (81-100%)" stackId="a" fill="#10b981" radius={[0, 5, 5, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'scorecard' && (
            <div className="space-y-4">
              <div className="card-surface p-5">
                <h2 className="text-[15px] font-bold text-[#114b9e]">By Gender — Boys vs. Girls Average ({stage.shortLabel})</h2>
                <p className="text-xs text-slate-500 mb-2">Average marks (%) split across selected campuses</p>
                <div className="h-[220px] min-h-[220px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={genderData} margin={{ top: 8, right: 20, left: -10, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="name" tick={{ fontSize: 11.5, fontWeight: 600, fill: '#334155' }} />
                      <YAxis domain={[0, 100]} unit="%" tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(val: number, name: string) => [`${val}%`, name]} />
                      <Legend wrapperStyle={{ fontSize: 11.5 }} />
                      <Bar dataKey="Boys" fill="#2563eb" radius={[4, 4, 0, 0]} barSize={32} />
                      <Bar dataKey="Girls" fill="#ec4899" radius={[4, 4, 0, 0]} barSize={32} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="card-surface p-5 overflow-x-auto">
                <h2 className="text-[15px] font-bold text-[#114b9e] mb-3">Marks-Wise Comparison Scorecard ({stage.shortLabel})</h2>
                <table className="w-full text-xs border-collapse min-w-[600px]">
                  <thead>
                    <tr className="bg-[#dce8fb] text-[#114b9e]">
                      <th className="py-2.5 px-3 text-left font-bold">Indicator</th>
                      {selectedSchools.map((s, idx) => (
                        <th key={s.id} className="py-2.5 px-3 text-center font-bold">
                          <span className="inline-block w-2 h-2 rounded-full mr-1.5" style={{ backgroundColor: COMPARE_COLORS[idx % COMPARE_COLORS.length] }} />
                          {s.city}
                          <div className="text-[10px] font-medium text-slate-600">{s.stateName}</div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    <MatrixRow label="Zone · Board · Location" values={selectedSchools.map((s) => (
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: ZONE_COLORS[s.zone] }} />
                        {s.zone} · {s.board} · {s.setting}
                      </span>
                    ))} />
                    <MatrixRow label="Stage Overall Average" values={selectedSchools.map((s) => `${schoolMetricsMap.get(s.id)?.avgScore ?? 0}%`)} bold />
                    <MatrixRow label="Need Improvement (<40%)" values={selectedSchools.map((s) => <span className="text-rose-600 font-bold">{schoolMetricsMap.get(s.id)?.below40Pct ?? 0}%</span>)} />
                    <MatrixRow label="Excellent (81–100%)" values={selectedSchools.map((s) => <span className="text-emerald-700 font-bold">{schoolMetricsMap.get(s.id)?.band81_100Pct ?? 0}%</span>)} />
                    {stage.subjects.map((subj) => (
                      <MatrixRow
                        key={subj.id}
                        label={`${subj.label} Avg %`}
                        values={selectedSchools.map((s) => `${schoolMetricsMap.get(s.id)?.bySubject[subj.id]?.avgScore ?? 0}%`)}
                      />
                    ))}
                    <MatrixRow label="Boys Average" values={selectedSchools.map((s) => `${schoolMetricsMap.get(s.id)?.boysAvg ?? 0}%`)} />
                    <MatrixRow label="Girls Average" values={selectedSchools.map((s) => `${schoolMetricsMap.get(s.id)?.girlsAvg ?? 0}%`)} />
                    <MatrixRow label="YoY Growth" values={selectedSchools.map((s) => `${s.yoyGrowth >= 0 ? '+' : ''}${s.yoyGrowth}%`)} />
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'insights' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {insights.map((ins, i) => (
                <div key={i} className="card-surface p-4 flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center shrink-0">{ins.icon}</div>
                  <div>
                    <div className="text-sm font-bold text-slate-900">{ins.title}</div>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{ins.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

const MatrixRow: React.FC<{ label: string; values: React.ReactNode[]; bold?: boolean }> = ({ label, values, bold }) => (
  <tr className="hover:bg-slate-50/70">
    <td className="py-2.5 px-3 font-semibold text-slate-700">{label}</td>
    {values.map((v, i) => (
      <td key={i} className={`py-2.5 px-3 text-center ${bold ? 'font-extrabold text-[#114b9e]' : 'font-medium text-slate-800'}`}>{v}</td>
    ))}
  </tr>
);
