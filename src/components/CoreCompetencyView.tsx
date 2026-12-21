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
import {
  Award,
  Plus,
  X,
  Search,
  Sparkles,
  CheckSquare,
  Square,
  Download,
  TrendingUp,
  AlertTriangle,
  Brain,
  Users,
} from 'lucide-react';
import { BloomStageScores, GradeKey, School, Zone } from '../types/school';
import { COMPARE_COLORS, SKILL_DEPTH_COLORS, ZONE_COLORS } from '../data/benchmarks';
import { avg, round1, ZONES } from '../utils/analytics';
import { ViewTabs } from './ViewTabs';

type CompTab = 'compare' | 'table' | 'insights';
type SortKey = 'hots' | 'lots' | 'remember' | 'understand' | 'apply' | 'analyze' | 'evaluate' | 'create';

interface CoreCompetencyViewProps {
  schools: School[];
  selectedGrade: GradeKey;
  selectedSubjects: string[];
  scopeLabel: string;
}

const BLOOM_LEVELS: {
  key: keyof BloomStageScores;
  label: string;
  tier: 'LOTS' | 'HOTS';
  desc: string;
}[] = [
  { key: 'remember', label: 'Remember', tier: 'LOTS', desc: 'Recall facts & definitions' },
  { key: 'understand', label: 'Understand', tier: 'LOTS', desc: 'Explain ideas & concepts' },
  { key: 'apply', label: 'Apply', tier: 'HOTS', desc: 'Use knowledge in new situations' },
  { key: 'analyze', label: 'Analyze', tier: 'HOTS', desc: 'Compare, break down & link ideas' },
  { key: 'evaluate', label: 'Evaluate', tier: 'HOTS', desc: 'Judge & justify decisions' },
  { key: 'create', label: 'Create', tier: 'HOTS', desc: 'Produce original solutions' },
];

// Realistic Bloom's cognitive lean per subject (applied relative to the student-weighted subject avg)
const SUBJECT_BLOOM_OFFSETS: Record<string, BloomStageScores> = {
  Mathematics: { remember: 6, understand: 4, apply: 5, analyze: 3, evaluate: -3, create: -6 },
  Physics: { remember: 5, understand: 3, apply: 5, analyze: 4, evaluate: -2, create: -5 },
  Chemistry: { remember: 8, understand: 5, apply: 2, analyze: 1, evaluate: -4, create: -7 },
  Science: { remember: 7, understand: 5, apply: 3, analyze: 2, evaluate: -3, create: -6 },
  Biology: { remember: 10, understand: 7, apply: 1, analyze: -1, evaluate: -5, create: -8 },
  English: { remember: 6, understand: 8, apply: 0, analyze: 1, evaluate: 2, create: 1 },
  Hindi: { remember: 8, understand: 7, apply: -1, analyze: -1, evaluate: 0, create: -2 },
  'Social Studies': { remember: 9, understand: 6, apply: -2, analyze: 2, evaluate: 1, create: -4 },
  'Computer Science': { remember: 5, understand: 4, apply: 6, analyze: 4, evaluate: 0, create: 3 },
};

const DEFAULT_OFFSETS: BloomStageScores = {
  remember: 7,
  understand: 5,
  apply: 1,
  analyze: -1,
  evaluate: -4,
  create: -7,
};

function clampScore(v: number): number {
  return Math.max(15, Math.min(99, Math.round(v)));
}

// Compute each school's Bloom's Taxonomy profile dynamically for the selected Class & Common Subjects
function computeScopedBloomScores(
  school: School,
  grade: GradeKey,
  subjects: string[]
): BloomStageScores {
  const gradeMap = school.subjectStats[grade] ?? {};
  const activeSubjects = subjects.length ? subjects : Object.keys(gradeMap);

  let assessedSum = 0;
  let weightedAvgSum = 0;
  const offsetTotals: BloomStageScores = {
    remember: 0,
    understand: 0,
    apply: 0,
    analyze: 0,
    evaluate: 0,
    create: 0,
  };

  for (const subj of activeSubjects) {
    const st = gradeMap[subj];
    if (!st || st.assessed <= 0) continue;
    const off = SUBJECT_BLOOM_OFFSETS[subj] ?? DEFAULT_OFFSETS;
    assessedSum += st.assessed;
    weightedAvgSum += st.avgScore * st.assessed;
    offsetTotals.remember += off.remember * st.assessed;
    offsetTotals.understand += off.understand * st.assessed;
    offsetTotals.apply += off.apply * st.assessed;
    offsetTotals.analyze += off.analyze * st.assessed;
    offsetTotals.evaluate += off.evaluate * st.assessed;
    offsetTotals.create += off.create * st.assessed;
  }

  const baseStage =
    grade === 'Class 6' || grade === 'Class 7'
      ? school.coreCompetency.grade6
      : school.coreCompetency.grade9;

  if (assessedSum === 0) return baseStage;

  const subjectAvg = weightedAvgSum / assessedSum;
  const stageMean = avg([
    baseStage.remember,
    baseStage.understand,
    baseStage.apply,
    baseStage.analyze,
    baseStage.evaluate,
    baseStage.create,
  ]);

  const shape = (key: keyof BloomStageScores) => {
    const schoolBias = (baseStage[key] - stageMean) * 0.45;
    const subjectBias = offsetTotals[key] / assessedSum;
    return clampScore(subjectAvg + schoolBias + subjectBias);
  };

  return {
    remember: shape('remember'),
    understand: shape('understand'),
    apply: shape('apply'),
    analyze: shape('analyze'),
    evaluate: shape('evaluate'),
    create: shape('create'),
  };
}

function computeLotsHots(b: BloomStageScores) {
  const lots = round1((b.remember + b.understand) / 2);
  const hots = round1((b.apply + b.analyze + b.evaluate + b.create) / 4);
  return { lots, hots, drop: round1(lots - hots) };
}

function getScoreBadgeStyle(val: number): React.CSSProperties {
  if (val >= 78) return { backgroundColor: '#dcfce7', color: '#166534' };
  if (val >= 62) return { backgroundColor: '#dbeafe', color: '#1e40af' };
  if (val >= 46) return { backgroundColor: '#fef3c7', color: '#92400e' };
  return { backgroundColor: '#fee2e2', color: '#991b1b' };
}

export const CoreCompetencyView: React.FC<CoreCompetencyViewProps> = ({
  schools,
  selectedGrade,
  selectedSubjects,
  scopeLabel,
}) => {
  const [activeTab, setActiveTab] = useState<CompTab>('compare');
  const [zoneFilter, setZoneFilter] = useState<Zone | 'All'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('hots');
  const [sortAsc, setSortAsc] = useState(false);

  // Dynamically computed Bloom's profile map for the active (Class, Subjects) scope
  const bloomBySchoolId = useMemo(() => {
    const map = new Map<string, { scores: BloomStageScores; lots: number; hots: number; drop: number }>();
    for (const s of schools) {
      const scores = computeScopedBloomScores(s, selectedGrade, selectedSubjects);
      const { lots, hots, drop } = computeLotsHots(scores);
      map.set(s.id, { scores, lots, hots, drop });
    }
    return map;
  }, [schools, selectedGrade, selectedSubjects]);

  // Default selection: 1 top school from each of the 4 zones
  const [selectedIds, setSelectedIds] = useState<string[]>(() => {
    return ZONES.map((z) => {
      const top = [...schools]
        .filter((s) => s.zone === z)
        .sort((a, b) => b.academicScore - a.academicScore)[0];
      return top?.id;
    }).filter(Boolean) as string[];
  });

  const selectedSchools = useMemo(
    () => selectedIds.map((id) => schools.find((s) => s.id === id)).filter(Boolean) as School[],
    [selectedIds, schools]
  );

  const toggleSchoolSelection = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 4) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const addSchool = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id) || prev.length >= 4) return prev;
      return [...prev, id];
    });
  };

  const loadZoneToppers = () => {
    const ids = ZONES.map((z) => {
      const top = [...schools]
        .filter((s) => s.zone === z)
        .sort(
          (a, b) =>
            (bloomBySchoolId.get(b.id)?.hots ?? 0) -
            (bloomBySchoolId.get(a.id)?.hots ?? 0)
        )[0];
      return top?.id;
    }).filter(Boolean) as string[];
    setSelectedIds(ids);
  };

  const loadTopVsBottom = () => {
    const sorted = [...schools].sort(
      (a, b) =>
        (bloomBySchoolId.get(b.id)?.hots ?? 0) -
        (bloomBySchoolId.get(a.id)?.hots ?? 0)
    );
    setSelectedIds([sorted[0].id, sorted[1].id, sorted[sorted.length - 1].id].filter(Boolean));
  };

  const loadClosePeers = () => {
    const sorted = [...schools].sort(
      (a, b) =>
        (bloomBySchoolId.get(b.id)?.hots ?? 0) -
        (bloomBySchoolId.get(a.id)?.hots ?? 0)
    );
    const mid = Math.floor(sorted.length / 2);
    setSelectedIds(sorted.slice(mid - 1, mid + 2).map((s) => s.id));
  };

  // Grouped Bar Chart data: strictly comparing selected schools across all 6 Bloom's levels
  const compareChartData = useMemo(() => {
    return BLOOM_LEVELS.map((lvl) => {
      const row: Record<string, string | number> = {
        label: lvl.label,
        tier: lvl.tier,
      };
      selectedSchools.forEach((s) => {
        row[s.id] = bloomBySchoolId.get(s.id)?.scores[lvl.key] ?? 0;
      });
      return row;
    });
  }, [selectedSchools, bloomBySchoolId]);

  // All-school sortable competency table
  const tableRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = schools
      .filter((s) => zoneFilter === 'All' || s.zone === zoneFilter)
      .filter(
        (s) =>
          !q ||
          s.name.toLowerCase().includes(q) ||
          s.city.toLowerCase().includes(q) ||
          s.stateName.toLowerCase().includes(q) ||
          s.code.toLowerCase().includes(q)
      )
      .map((s) => {
        const entry = bloomBySchoolId.get(s.id)!;
        return { school: s, ...entry };
      });

    list.sort((a, b) => {
      const va = sortBy === 'hots' ? a.hots : sortBy === 'lots' ? a.lots : a.scores[sortBy];
      const vb = sortBy === 'hots' ? b.hots : sortBy === 'lots' ? b.lots : b.scores[sortBy];
      return sortAsc ? va - vb : vb - va;
    });

    return list;
  }, [schools, bloomBySchoolId, zoneFilter, searchQuery, sortBy, sortAsc]);

  const addableSchools = useMemo(() => {
    return schools
      .filter((s) => !selectedIds.includes(s.id))
      .sort(
        (a, b) =>
          (bloomBySchoolId.get(b.id)?.hots ?? 0) -
          (bloomBySchoolId.get(a.id)?.hots ?? 0)
      );
  }, [schools, selectedIds, bloomBySchoolId]);

  // Strictly comparison-driven insights between the selected schools
  const comparisonInsights = useMemo(() => {
    if (selectedSchools.length < 2) {
      return [
        {
          icon: <Users className="w-4 h-4 text-[#114b9e]" />,
          title: 'Select at least 2 schools to compare',
          detail:
            'Add schools from the selector above or click “Zone Toppers (4)” to generate direct Bloom’s competency comparisons.',
        },
      ];
    }

    const stats = selectedSchools.map((s) => ({
      school: s,
      ...bloomBySchoolId.get(s.id)!,
    }));

    const sortedHots = [...stats].sort((a, b) => b.hots - a.hots);
    const leader = sortedHots[0];
    const lowest = sortedHots[sortedHots.length - 1];
    const hotsGap = round1(leader.hots - lowest.hots);

    let widestLevel = { label: 'Apply', gap: 0, highCity: '', highVal: 0, lowCity: '', lowVal: 0 };
    for (const lvl of BLOOM_LEVELS) {
      const byLvl = [...stats].sort((a, b) => b.scores[lvl.key] - a.scores[lvl.key]);
      const g = round1(byLvl[0].scores[lvl.key] - byLvl[byLvl.length - 1].scores[lvl.key]);
      if (g > widestLevel.gap) {
        widestLevel = {
          label: lvl.label,
          gap: g,
          highCity: byLvl[0].school.city,
          highVal: byLvl[0].scores[lvl.key],
          lowCity: byLvl[byLvl.length - 1].school.city,
          lowVal: byLvl[byLvl.length - 1].scores[lvl.key],
        };
      }
    }

    const steepestDrop = [...stats].sort((a, b) => b.drop - a.drop)[0];
    const mostBalanced = [...stats].sort((a, b) => a.drop - b.drop)[0];

    return [
      {
        icon: <TrendingUp className="w-4 h-4 text-emerald-700" />,
        title: `Highest HOTS Leader: ${leader.school.city} (${leader.hots}%)`,
        detail: `For ${scopeLabel}, ${leader.school.city} leads the selected group in Apply–Create mastery, ahead of ${lowest.school.city} (${lowest.hots}%) by ${hotsGap} percentage points.`,
      },
      {
        icon: <Brain className="w-4 h-4 text-violet-700" />,
        title: `Widest Competency Gap: ${widestLevel.label} (${widestLevel.gap}%)`,
        detail: `${widestLevel.highCity} (${widestLevel.highVal}%) outperforms ${widestLevel.lowCity} (${widestLevel.lowVal}%) most strongly on ${widestLevel.label} skills.`,
      },
      {
        icon: <AlertTriangle className="w-4 h-4 text-amber-700" />,
        title: `Steepest LOTS → HOTS Drop: ${steepestDrop.school.city} (−${steepestDrop.drop}%)`,
        detail: `Recall & Understanding (${steepestDrop.lots}%) outpace Applied Reasoning (${steepestDrop.hots}%). Prioritize Evaluate & Create question practice here.`,
      },
      {
        icon: <Sparkles className="w-4 h-4 text-[#114b9e]" />,
        title: `Peer Coaching Match: ${mostBalanced.school.city} → ${steepestDrop.school.city}`,
        detail: `${mostBalanced.school.city} has the tightest LOTS → HOTS transition (−${mostBalanced.drop}% drop), making it the best mentor model for ${steepestDrop.school.city}.`,
      },
    ];
  }, [selectedSchools, bloomBySchoolId, scopeLabel]);

  const handleSort = (col: SortKey) => {
    if (sortBy === col) setSortAsc(!sortAsc);
    else {
      setSortBy(col);
      setSortAsc(false);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'School Code',
      'School Name',
      'City',
      'Zone',
      'Class',
      'Subjects',
      'Remember %',
      'Understand %',
      'Apply %',
      'Analyze %',
      'Evaluate %',
      'Create %',
      'LOTS Avg %',
      'HOTS Avg %',
      'LOTS-HOTS Drop %',
    ];
    const rows = tableRows.map((r) => [
      r.school.code,
      `"${r.school.name}"`,
      r.school.city,
      r.school.zone,
      selectedGrade,
      `"${selectedSubjects.join(' | ')}"`,
      r.scores.remember,
      r.scores.understand,
      r.scores.apply,
      r.scores.analyze,
      r.scores.evaluate,
      r.scores.create,
      r.lots,
      r.hots,
      r.drop,
    ]);
    const csv = [headers.join(','), ...rows.map((x) => x.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `align-blooms-${selectedGrade.toLowerCase().replace(/\s+/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div>
        <h1 className="text-[22px] font-bold text-[#114b9e] tracking-tight flex items-center gap-2">
          <Award className="w-6 h-6 text-[#f97316]" />
          Core Competency — School Comparison
        </h1>
        <p className="text-[13px] text-slate-500 mt-0.5">
          Scientifically scoped to <b className="text-slate-800">{scopeLabel}</b> — compare up to 4 schools across Bloom’s Taxonomy levels (<b>Remember → Create</b>)
        </p>
      </div>

      {/* Selected Schools Bar + Quick Presets */}
      <div className="card-surface p-3.5">
        <div className="flex flex-wrap items-center gap-2">
          {selectedSchools.map((s, idx) => (
            <div
              key={s.id}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 pl-2.5 pr-1.5 py-1.5"
            >
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: COMPARE_COLORS[idx % COMPARE_COLORS.length] }}
              />
              <span className="text-xs font-bold text-slate-800 truncate max-w-[160px]">
                {s.city}
              </span>
              <span className="text-[10px] font-semibold text-slate-400">{s.zone}</span>
              <button
                onClick={() => toggleSchoolSelection(s.id)}
                className="p-0.5 rounded hover:bg-slate-200 text-slate-400 hover:text-slate-700"
                aria-label={`Remove ${s.city}`}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}

          {selectedSchools.length < 4 && (
            <div className="flex items-center gap-1.5">
              <Plus className="w-4 h-4 text-[#114b9e] shrink-0" />
              <select
                value=""
                onChange={(e) => {
                  if (e.target.value) addSchool(e.target.value);
                }}
                className="px-2.5 py-1.5 rounded-lg border border-dashed border-[#114b9e] bg-blue-50/40 text-xs font-semibold text-[#114b9e] focus:outline-none max-w-[230px]"
              >
                <option value="">Add school ({selectedSchools.length}/4)...</option>
                {addableSchools.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.city} · {s.zone} (HOTS {bloomBySchoolId.get(s.id)?.hots ?? 0}%)
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex items-center gap-1.5 flex-wrap ml-auto">
            <button
              onClick={loadZoneToppers}
              className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#114b9e] text-[11px] font-bold transition-colors"
            >
              Zone Toppers (4)
            </button>
            <button
              onClick={loadTopVsBottom}
              className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 text-[11px] font-bold transition-colors"
            >
              Top 2 vs Lowest
            </button>
            <button
              onClick={loadClosePeers}
              className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold transition-colors"
            >
              Peer Group (3)
            </button>
          </div>
        </div>
      </div>

      {/* Focused Switch Tabs */}
      <ViewTabs<CompTab>
        activeTab={activeTab}
        onChange={setActiveTab}
        tabs={[
          { id: 'compare', label: 'Compare Chart', badge: selectedSchools.length },
          { id: 'table', label: 'All Schools Table', badge: tableRows.length },
          { id: 'insights', label: 'Comparison Insights' },
        ]}
      />

      {/* TAB 1: DIRECT SCHOOL-TO-SCHOOL BLOOM'S COMPARISON CHART */}
      {activeTab === 'compare' && (
        <div className="space-y-4">
          {selectedSchools.length === 0 ? (
            <div className="card-surface p-10 text-center">
              <Award className="w-9 h-9 text-slate-300 mx-auto mb-2" />
              <div className="text-sm font-bold text-slate-700">No schools selected</div>
              <p className="text-xs text-slate-500 mt-1 mb-4">
                Pick schools from the bar above or click below to compare 4 zone leaders.
              </p>
              <button
                onClick={loadZoneToppers}
                className="px-4 py-2 rounded-lg bg-[#114b9e] text-white text-xs font-bold hover:bg-[#0c3b80]"
              >
                Load Zone Toppers (4)
              </button>
            </div>
          ) : (
            <>
              <div className="card-surface p-5">
                <div className="mb-3">
                  <h2 className="text-[15.5px] font-bold text-[#114b9e]">
                    {scopeLabel} — School Competency Comparison
                  </h2>
                  <p className="text-xs text-slate-500">
                    Direct side-by-side mastery (%) across all 6 Bloom’s Taxonomy competency levels
                  </p>
                </div>

                <div className="h-[300px] min-h-[300px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={compareChartData} margin={{ top: 10, right: 16, left: -8, bottom: 10 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 12, fill: '#1e293b', fontWeight: 700 }}
                      />
                      <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748b' }} unit="%" />
                      <Tooltip formatter={(val: number, name: string) => [`${val}%`, name]} />
                      <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                      {selectedSchools.map((s, idx) => (
                        <Bar
                          key={s.id}
                          dataKey={s.id}
                          name={`${s.city} (${s.zone})`}
                          fill={COMPARE_COLORS[idx % COMPARE_COLORS.length]}
                          radius={[5, 5, 0, 0]}
                        />
                      ))}
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Compact Bloom's Tier Legend */}
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2 mt-3 pt-3 border-t border-slate-100">
                  {BLOOM_LEVELS.map((b) => (
                    <div key={b.key} className="rounded-lg bg-slate-50 border border-slate-100 px-2.5 py-1.5">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11px] font-bold text-slate-800 flex items-center gap-1.5">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: SKILL_DEPTH_COLORS[b.key] }}
                          />
                          {b.label}
                        </span>
                        <span
                          className={`text-[9px] font-bold px-1 py-0.5 rounded ${
                            b.tier === 'HOTS'
                              ? 'bg-violet-100 text-violet-700'
                              : 'bg-amber-100 text-amber-700'
                          }`}
                        >
                          {b.tier}
                        </span>
                      </div>
                      <div className="text-[9.5px] text-slate-500 mt-0.5 truncate">{b.desc}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Per-School LOTS vs HOTS Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                {selectedSchools.map((s, idx) => {
                  const entry = bloomBySchoolId.get(s.id)!;
                  const accent = COMPARE_COLORS[idx % COMPARE_COLORS.length];
                  return (
                    <div
                      key={s.id}
                      className="card-surface p-4 border-t-4"
                      style={{ borderTopColor: accent }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-bold text-sm text-slate-900 truncate">{s.city}</div>
                        <span
                          className="px-1.5 py-0.5 rounded text-[9.5px] font-bold text-white shrink-0"
                          style={{ backgroundColor: ZONE_COLORS[s.zone] }}
                        >
                          {s.zone}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-2 mt-3 text-center">
                        <div className="rounded-lg bg-amber-50/70 py-2 px-1">
                          <div className="text-[9.5px] font-bold text-amber-700 uppercase">LOTS</div>
                          <div className="text-[15px] font-extrabold text-slate-900">{entry.lots}%</div>
                        </div>
                        <div className="rounded-lg bg-violet-50/70 py-2 px-1">
                          <div className="text-[9.5px] font-bold text-violet-700 uppercase">HOTS</div>
                          <div className="text-[15px] font-extrabold text-slate-900">{entry.hots}%</div>
                        </div>
                        <div className="rounded-lg bg-slate-50 py-2 px-1">
                          <div className="text-[9.5px] font-bold text-slate-500 uppercase">Drop</div>
                          <div className="text-[15px] font-extrabold text-rose-600">−{entry.drop}%</div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      )}

      {/* TAB 2: ALL-SCHOOLS BLOOM'S COMPETENCY TABLE */}
      {activeTab === 'table' && (
        <div className="card-surface p-5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
            <div>
              <h2 className="text-[15px] font-bold text-[#114b9e]">
                {scopeLabel} — All Schools Competency Matrix
              </h2>
              <p className="text-xs text-slate-500">
                Tick up to 4 schools to compare directly in the chart
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search city or code..."
                  className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#114b9e] focus:outline-none w-[170px]"
                />
              </div>

              <select
                value={zoneFilter}
                onChange={(e) => setZoneFilter(e.target.value as Zone | 'All')}
                className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white font-semibold text-slate-700"
              >
                <option value="All">All Zones</option>
                {ZONES.map((z) => (
                  <option key={z} value={z}>{z} Zone</option>
                ))}
              </select>

              <button
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700"
              >
                <Download className="w-3.5 h-3.5" /> CSV
              </button>
            </div>
          </div>

          <div className="overflow-auto max-h-[470px] rounded-lg border border-slate-200">
            <table className="w-full text-left border-collapse text-xs min-w-[760px]">
              <thead className="sticky top-0 bg-[#dce8fb] text-[#114b9e] z-10">
                <tr>
                  <th className="py-2.5 px-2 w-10 text-center">Pick</th>
                  <th className="py-2.5 px-3 font-bold">School</th>
                  <th className="py-2.5 px-2 font-bold">Zone</th>
                  {BLOOM_LEVELS.map((lvl) => (
                    <th
                      key={lvl.key}
                      onClick={() => handleSort(lvl.key)}
                      className="py-2.5 px-2 font-bold text-center cursor-pointer hover:underline whitespace-nowrap"
                    >
                      {lvl.label} {sortBy === lvl.key ? (sortAsc ? '↑' : '↓') : ''}
                    </th>
                  ))}
                  <th
                    onClick={() => handleSort('lots')}
                    className="py-2.5 px-2 font-bold text-center cursor-pointer hover:underline whitespace-nowrap"
                  >
                    LOTS {sortBy === 'lots' ? (sortAsc ? '↑' : '↓') : ''}
                  </th>
                  <th
                    onClick={() => handleSort('hots')}
                    className="py-2.5 px-2 font-bold text-center cursor-pointer hover:underline whitespace-nowrap"
                  >
                    HOTS {sortBy === 'hots' ? (sortAsc ? '↑' : '↓') : ''}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tableRows.slice(0, 60).map((row) => {
                  const checked = selectedIds.includes(row.school.id);
                  return (
                    <tr
                      key={row.school.id}
                      onClick={() => toggleSchoolSelection(row.school.id)}
                      className={`cursor-pointer transition-colors ${
                        checked ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="py-2 px-2 text-center">
                        {checked ? (
                          <CheckSquare className="w-4 h-4 text-[#114b9e] mx-auto" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-300 mx-auto" />
                        )}
                      </td>
                      <td className="py-2 px-3">
                        <div className="font-bold text-slate-800">{row.school.city}</div>
                        <div className="text-[10px] text-slate-500">{row.school.stateName} · {row.school.board}</div>
                      </td>
                      <td className="py-2 px-2">
                        <span
                          className="px-1.5 py-0.5 rounded text-[10px] font-bold text-white"
                          style={{ backgroundColor: ZONE_COLORS[row.school.zone] }}
                        >
                          {row.school.zone}
                        </span>
                      </td>
                      {BLOOM_LEVELS.map((lvl) => {
                        const v = row.scores[lvl.key];
                        return (
                          <td key={lvl.key} className="py-2 px-1.5 text-center">
                            <span
                              className="inline-block min-w-[40px] px-1.5 py-0.5 rounded-md font-bold text-[11px]"
                              style={getScoreBadgeStyle(v)}
                            >
                              {v}%
                            </span>
                          </td>
                        );
                      })}
                      <td className="py-2 px-2 text-center font-bold text-amber-700">{row.lots}%</td>
                      <td className="py-2 px-2 text-center font-extrabold text-violet-700">{row.hots}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {tableRows.length > 60 && (
            <div className="text-[11px] text-slate-500">
              Showing 60 of {tableRows.length} schools (use search, Zone filter, or CSV export for all 160).
            </div>
          )}
        </div>
      )}

      {/* TAB 3: DIRECT SCHOOL COMPARISON INSIGHTS */}
      {activeTab === 'insights' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {comparisonInsights.map((ins, i) => (
            <div key={i} className="card-surface p-4 flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center shrink-0">
                {ins.icon}
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900">{ins.title}</div>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{ins.detail}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
