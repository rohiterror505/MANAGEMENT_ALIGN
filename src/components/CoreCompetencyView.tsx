import React, { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { Award, Brain, BookOpen, Info } from 'lucide-react';
import { BloomStageScores, School, Zone } from '../types/school';
import { ALIGN_CORE_BENCHMARKS, SKILL_DEPTH_COLORS, ZONE_COLORS } from '../data/benchmarks';
import { avg, round1, ZONES } from '../utils/analytics';
import { buildCompetencyInsights } from '../utils/insights';
import { InsightsPanel } from './InsightsPanel';

interface CoreCompetencyViewProps {
  schools: School[];
}

type StageKey = 'grade3' | 'grade6' | 'grade9';

const STAGE_META: Record<StageKey, { label: string; subtitle: string }> = {
  grade3: {
    label: 'Foundational (Grade 3)',
    subtitle: 'Early Bloom’s mastery from Recall to Creation',
  },
  grade6: {
    label: 'Preparatory (Grade 6)',
    subtitle: 'Mid-primary application & analysis',
  },
  grade9: {
    label: 'Middle (Grade 9)',
    subtitle: 'Higher-order reasoning & synthesis',
  },
};

export const CoreCompetencyView: React.FC<CoreCompetencyViewProps> = ({ schools }) => {
  const [stage, setStage] = useState<StageKey>('grade6');
  const [scope, setScope] = useState<string>('All');

  const scopedSchools = useMemo(() => {
    if (scope === 'All') return schools;
    if (ZONES.includes(scope as Zone)) return schools.filter((s) => s.zone === scope);
    return schools.filter((s) => s.id === scope);
  }, [schools, scope]);

  const scopeLabel = useMemo(() => {
    if (scope === 'All') return 'All 160 Schools';
    if (ZONES.includes(scope as Zone)) return `${scope} Zone`;
    const found = schools.find((s) => s.id === scope);
    return found ? found.city : 'Selected';
  }, [schools, scope]);

  const bloomData = useMemo(() => {
    const items = ALIGN_CORE_BENCHMARKS[stage];
    return items.map((item) => {
      const k = item.key as keyof BloomStageScores;
      const groupVal = round1(avg(scopedSchools.map((s) => s.coreCompetency[stage][k])));
      return {
        key: item.key,
        label: item.label,
        tier: item.tier,
        desc: item.desc,
        ourGroup: groupVal,
        nationalRef: item.nationalRef,
        modelCohort: item.modelCohort,
        peerPrivate: item.peerPrivate,
        delta: round1(groupVal - item.nationalRef),
        color: SKILL_DEPTH_COLORS[item.key] ?? '#114b9e',
      };
    });
  }, [scopedSchools, stage]);

  const lotsAvg = useMemo(() => {
    const rem = bloomData.find((d) => d.key === 'remember')?.ourGroup ?? 0;
    const und = bloomData.find((d) => d.key === 'understand')?.ourGroup ?? 0;
    return round1((rem + und) / 2);
  }, [bloomData]);

  const hotsAvg = useMemo(() => {
    const hots = bloomData.filter((d) => d.tier === 'HOTS').map((d) => d.ourGroup);
    return round1(avg(hots));
  }, [bloomData]);

  const avgVsRefDelta = useMemo(
    () => round1(avg(bloomData.map((d) => d.delta))),
    [bloomData]
  );

  // Urban / Semi-Urban / Rural HOTS progression (Apply + Analyze + Evaluate + Create avg)
  const urbanRuralHotsData = useMemo(() => {
    const urban = schools.filter((s) => s.setting === 'Urban');
    const semi = schools.filter((s) => s.setting === 'Semi-Urban');
    const rural = schools.filter((s) => s.setting === 'Rural');
    const hotsMean = (list: School[], st: StageKey) =>
      round1(
        avg(
          list.map((s) => {
            const g = s.coreCompetency[st];
            return (g.apply + g.analyze + g.evaluate + g.create) / 4;
          })
        )
      );
    return (['grade3', 'grade6', 'grade9'] as StageKey[]).map((st) => ({
      stage: st === 'grade3' ? 'Grade 3' : st === 'grade6' ? 'Grade 6' : 'Grade 9',
      Urban: hotsMean(urban, st),
      'Semi-Urban': hotsMean(semi, st),
      Rural: hotsMean(rural, st),
    }));
  }, [schools]);

  const zoneHeatmap = useMemo(() => {
    const items = ALIGN_CORE_BENCHMARKS[stage];
    return ZONES.map((z) => {
      const zSchools = schools.filter((s) => s.zone === z);
      const row: Record<string, number> = {};
      items.forEach((item) => {
        const k = item.key as keyof BloomStageScores;
        row[item.key] = Math.round(avg(zSchools.map((s) => s.coreCompetency[stage][k])));
      });
      return { zone: z, values: row };
    });
  }, [schools, stage]);

  const getHeatBg = (val: number, ref: number) => {
    const diff = val - ref;
    if (diff >= 14) return '#047857';
    if (diff >= 7) return '#10b981';
    if (diff >= 0) return '#6ee7b7';
    if (diff >= -6) return '#fde68a';
    return '#fca5a5';
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h1 className="text-[22px] font-bold text-[#114b9e] tracking-tight flex items-center gap-2">
            <Award className="w-6 h-6 text-[#f97316]" />
            aLIGN Core Competency — Bloom’s Taxonomy
          </h1>
          <p className="text-[13px] text-slate-500 mt-0.5">
            Mastery across all 6 Bloom’s levels: <b>Remember → Understand</b> (LOTS) and <b>Apply → Analyze → Evaluate → Create</b> (HOTS)
          </p>
        </div>

        <select
          value={scope}
          onChange={(e) => setScope(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 focus:outline-none focus:border-[#114b9e] shadow-xs max-w-[260px]"
        >
          <option value="All">Scope: All 160 Schools</option>
          <optgroup label="Zones">
            {ZONES.map((z) => (
              <option key={z} value={z}>{z} Zone</option>
            ))}
          </optgroup>
          <optgroup label="Top 25 Schools">
            {[...schools]
              .sort((a, b) => a.compositeRank - b.compositeRank)
              .slice(0, 25)
              .map((s) => (
                <option key={s.id} value={s.id}>
                  #{s.compositeRank} {s.city} ({s.zone})
                </option>
              ))}
          </optgroup>
        </select>
      </div>

      {/* Stage Switcher + LOTS vs HOTS KPI Strip */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="card-surface p-4 lg:col-span-6 flex flex-col justify-center">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
            aLIGN Learning Stage
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {(['grade3', 'grade6', 'grade9'] as StageKey[]).map((st) => (
              <button
                key={st}
                onClick={() => setStage(st)}
                className={`rounded-xl px-3 py-2.5 text-left border transition-all ${
                  stage === st
                    ? 'bg-[#114b9e] text-white border-[#114b9e] shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <div className="text-xs font-bold">{STAGE_META[st].label}</div>
                <div className={`text-[10px] mt-0.5 line-clamp-1 ${stage === st ? 'text-blue-200' : 'text-slate-500'}`}>
                  Remember → Create
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="card-surface p-4 lg:col-span-2 flex flex-col justify-center">
          <div className="text-[10.5px] font-bold uppercase text-slate-500">vs. Ref. Avg</div>
          <div className={`text-[24px] font-extrabold mt-0.5 ${avgVsRefDelta >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
            {avgVsRefDelta >= 0 ? '+' : ''}
            {avgVsRefDelta}%
          </div>
          <div className="text-[10.5px] text-slate-400">Mean Bloom’s gap</div>
        </div>

        <div className="card-surface p-4 lg:col-span-2 flex flex-col justify-center">
          <div className="flex items-center gap-1 text-[10.5px] font-bold uppercase text-amber-700">
            <BookOpen className="w-3.5 h-3.5" /> LOTS Avg
          </div>
          <div className="text-[24px] font-extrabold text-slate-900 mt-0.5">{lotsAvg}%</div>
          <div className="text-[10px] text-slate-500">Remember · Understand</div>
        </div>

        <div className="card-surface p-4 lg:col-span-2 flex flex-col justify-center">
          <div className="flex items-center gap-1 text-[10.5px] font-bold uppercase text-violet-700">
            <Brain className="w-3.5 h-3.5" /> HOTS Avg
          </div>
          <div className="text-[24px] font-extrabold text-slate-900 mt-0.5">{hotsAvg}%</div>
          <div className="text-[10px] text-slate-500">Apply → Create</div>
        </div>
      </div>

      {/* Main Bloom's Benchmark Chart */}
      <div className="card-surface p-5">
        <div className="mb-3">
          <h2 className="text-[15.5px] font-bold text-[#114b9e]">
            {STAGE_META[stage].label} — Bloom’s Taxonomy Mastery Ladder
          </h2>
          <p className="text-xs text-slate-500">
            {scopeLabel} vs. Model Cohort Ref., Peer Private Avg &amp; National Ref. Avg across all 6 Bloom’s competency levels
          </p>
        </div>
        <div className="h-[310px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={bloomData} margin={{ top: 10, right: 20, left: 0, bottom: 16 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 12, fill: '#1e293b', fontWeight: 700 }}
              />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748b' }} unit="%" />
              <Tooltip formatter={(val: number, name: string) => [`${val}%`, name]} />
              <Legend wrapperStyle={{ fontSize: 12, paddingTop: 10 }} />
              <Bar dataKey="ourGroup" name={scopeLabel} fill="#114b9e" radius={[5, 5, 0, 0]} />
              <Bar dataKey="modelCohort" name="Model Cohort Ref." fill="#10b981" radius={[5, 5, 0, 0]} />
              <Bar dataKey="peerPrivate" name="Peer Private Avg" fill="#6366f1" radius={[5, 5, 0, 0]} />
              <Bar dataKey="nationalRef" name="National Ref. Avg" fill="#f97316" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Clean 6-level descriptor legend */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2 mt-3 pt-3 border-t border-slate-100">
          {bloomData.map((b) => (
            <div key={b.key} className="rounded-lg bg-slate-50 border border-slate-100 px-2.5 py-2">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-bold text-slate-800 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: b.color }} />
                  {b.label}
                </span>
                <span className={`text-[9px] font-bold px-1 py-0.5 rounded ${b.tier === 'HOTS' ? 'bg-violet-100 text-violet-700' : 'bg-amber-100 text-amber-700'}`}>
                  {b.tier}
                </span>
              </div>
              <div className="text-[10px] text-slate-500 mt-0.5">{b.desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom row: Zone × Bloom's Heatmap + Location Tier HOTS Trend */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="card-surface p-5 xl:col-span-7">
          <h2 className="text-[15px] font-bold text-[#114b9e]">
            Zone × Bloom’s Level Heatmap ({STAGE_META[stage].label})
          </h2>
          <p className="text-xs text-slate-500 mb-3">
            Mastery % and delta relative to National Ref. Avg across all 6 Bloom’s levels
          </p>
          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="bg-[#dce8fb] text-[#114b9e]">
                  <th className="py-2.5 px-3 text-left font-bold">Zone</th>
                  {ALIGN_CORE_BENCHMARKS[stage].map((c) => (
                    <th key={c.key} className="py-2 px-2 text-center font-bold leading-tight">
                      {c.label}
                      <div className="text-[9px] font-semibold text-blue-800/75 mt-0.5">
                        {c.tier} · Ref {c.nationalRef}%
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {zoneHeatmap.map((row) => (
                  <tr key={row.zone}>
                    <td className="py-2.5 px-3 font-bold text-slate-800 whitespace-nowrap">
                      <span
                        className="inline-block w-2.5 h-2.5 rounded-full mr-2"
                        style={{ backgroundColor: ZONE_COLORS[row.zone] }}
                      />
                      {row.zone}
                    </td>
                    {ALIGN_CORE_BENCHMARKS[stage].map((c) => {
                      const val = row.values[c.key];
                      const bg = getHeatBg(val, c.nationalRef);
                      const darkText = val - c.nationalRef < 7;
                      return (
                        <td
                          key={c.key}
                          className="py-2.5 px-2 text-center font-extrabold border-l border-white/60"
                          style={{
                            backgroundColor: bg,
                            color: darkText ? '#0f172a' : '#ffffff',
                          }}
                        >
                          {val}%
                          <div className={`text-[9px] font-semibold ${darkText ? 'text-slate-700' : 'text-emerald-50'}`}>
                            {val - c.nationalRef >= 0 ? '+' : ''}
                            {val - c.nationalRef}
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center gap-3 mt-3 text-[10.5px] text-slate-500 flex-wrap">
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-xs bg-[#047857]" /> +14% or higher</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-xs bg-[#10b981]" /> +7% to +13%</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-xs bg-[#6ee7b7]" /> 0% to +6%</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-xs bg-[#fde68a]" /> −6% to −1%</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-xs bg-[#fca5a5]" /> Below −6%</span>
          </div>
        </div>

        <div className="card-surface p-5 xl:col-span-5 flex flex-col">
          <h2 className="text-[15px] font-bold text-[#114b9e]">
            Bloom’s HOTS Progression by Location Tier
          </h2>
          <p className="text-xs text-slate-500 mb-3">
            Average <b>Apply–Create (HOTS)</b> mastery across Grades 3 → 6 → 9
          </p>
          <div className="h-[240px] min-h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={urbanRuralHotsData} margin={{ top: 8, right: 12, left: -12, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="stage" tick={{ fontSize: 11, fill: '#334155', fontWeight: 600 }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 10.5, fill: '#64748b' }} unit="%" />
                <Tooltip formatter={(val: number, name: string) => [`${val}%`, name]} />
                <Legend wrapperStyle={{ fontSize: 11.5 }} />
                <Bar dataKey="Urban" fill="#1d4ed8" radius={[5, 5, 0, 0]} />
                <Bar dataKey="Semi-Urban" fill="#8b5cf6" radius={[5, 5, 0, 0]} />
                <Bar dataKey="Rural" fill="#f97316" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 p-2.5 rounded-lg bg-blue-50/70 border border-blue-100 text-[11px] text-slate-700 flex items-start gap-2">
            <Info className="w-4 h-4 text-[#114b9e] shrink-0 mt-0.5" />
            <span>
              Notice the typical ladder drop from <b>Remember/Understand (LOTS)</b> down to <b>Evaluate/Create (HOTS)</b> — prioritizing higher-order question practice closes this gap fastest.
            </span>
          </div>
        </div>
      </div>

      {/* Dynamic Bloom's Taxonomy Insights */}
      <InsightsPanel
        title={`Bloom’s Competency Insights (${STAGE_META[stage].label})`}
        subtitle="Pinpoints the steepest LOTS→HOTS cliff, leading zone, location equity gap, and reference check"
        insights={buildCompetencyInsights(scopedSchools, stage)}
      />
    </div>
  );
};
