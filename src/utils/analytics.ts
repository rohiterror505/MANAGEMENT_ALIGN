import { School, Zone, QuadrantKey, SkillDepthCounts } from '../types/school';

export function avg(values: number[]): number {
  if (!values.length) return 0;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

export function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function computeGroupSummary(schools: School[]) {
  if (!schools.length) {
    return {
      count: 0,
      totalStudents: 0,
      totalTeachers: 0,
      avgAcademicScore: 0,
      avgCoCurricularScore: 0,
      avgComposite: 0,
      avgNeedImprovement: 0,
      avgAttendance: 0,
      avgHigherOrderPct: 0,
      avgGrowthIndex: 0,
      avgYoyGrowth: 0,
      maleAvg: 0,
      femaleAvg: 0,
      depthTotals: { remember: 0, understand: 0, apply: 0, analyze: 0, evaluate: 0, create: 0 } as SkillDepthCounts,
      quadrantCounts: {
        Leaders: 0,
        'Academic Specialists': 0,
        'Co-Curricular Visionaries': 0,
        'Priority Intervention': 0,
      } as Record<QuadrantKey, number>,
    };
  }

  const totalStudents = schools.reduce((s, x) => s + x.studentsCount, 0);
  const totalTeachers = schools.reduce((s, x) => s + x.teachersCount, 0);
  const depthTotals: SkillDepthCounts = {
    remember: 0,
    understand: 0,
    apply: 0,
    analyze: 0,
    evaluate: 0,
    create: 0,
  };
  const quadrantCounts: Record<QuadrantKey, number> = {
    Leaders: 0,
    'Academic Specialists': 0,
    'Co-Curricular Visionaries': 0,
    'Priority Intervention': 0,
  };

  for (const s of schools) {
    depthTotals.remember += s.skillDepth.remember;
    depthTotals.understand += s.skillDepth.understand;
    depthTotals.apply += s.skillDepth.apply;
    depthTotals.analyze += s.skillDepth.analyze;
    depthTotals.evaluate += s.skillDepth.evaluate;
    depthTotals.create += s.skillDepth.create;
    quadrantCounts[s.quadrant] += 1;
  }

  return {
    count: schools.length,
    totalStudents,
    totalTeachers,
    avgAcademicScore: round1(avg(schools.map((s) => s.academicScore))),
    avgCoCurricularScore: round1(avg(schools.map((s) => s.coCurricularScore))),
    avgComposite: round1(avg(schools.map((s) => s.compositeScore))),
    avgNeedImprovement: round1(avg(schools.map((s) => s.needImprovementPct))),
    avgAttendance: round1(avg(schools.map((s) => s.attendancePct))),
    avgHigherOrderPct: round1(avg(schools.map((s) => s.higherOrderPct))),
    avgGrowthIndex: round1(avg(schools.map((s) => s.coreCompetency.growthIndex))),
    avgYoyGrowth: round1(avg(schools.map((s) => s.yoyGrowth))),
    maleAvg: round1(avg(schools.map((s) => s.maleAvg))),
    femaleAvg: round1(avg(schools.map((s) => s.femaleAvg))),
    depthTotals,
    quadrantCounts,
  };
}

export function formatNumberIN(num: number): string {
  return num.toLocaleString('en-IN');
}

export function getMetricValue(
  school: School,
  metric: 'composite' | 'academic' | 'coCurricular' | 'growthIndex' | 'needImprovement'
): number {
  switch (metric) {
    case 'academic':
      return school.academicScore;
    case 'coCurricular':
      return school.coCurricularScore;
    case 'growthIndex':
      return school.coreCompetency.growthIndex;
    case 'needImprovement':
      return school.needImprovementPct;
    case 'composite':
    default:
      return school.compositeScore;
  }
}

export function getHeatColor(
  value: number,
  metric: 'composite' | 'academic' | 'coCurricular' | 'growthIndex' | 'needImprovement'
): string {
  if (metric === 'needImprovement') {
    if (value <= 10) return '#059669';
    if (value <= 13) return '#10b981';
    if (value <= 16) return '#f59e0b';
    if (value <= 19) return '#f97316';
    return '#ef4444';
  }
  if (value >= 75) return '#0f3f8a';
  if (value >= 64) return '#1d5fc4';
  if (value >= 54) return '#3b82f6';
  if (value >= 42) return '#60a5fa';
  return '#bfdbfe';
}

export function exportSchoolsToCsv(schools: School[], filename = 'align-management-export.csv') {
  const headers = [
    'Rank',
    'Code',
    'School Name',
    'Zone',
    'State',
    'City',
    'Board',
    'Setting',
    'Students',
    'Academic Avg %',
    'Co-Curricular Avg %',
    'Quadrant',
    'Composite Avg %',
    'Need Improvement %',
    'Holistic Growth Index %',
    'Bloom HOTS %',
    'YoY Growth',
  ];
  const rows = schools.map((s) => [
    s.compositeRank,
    s.code,
    `"${s.name}"`,
    s.zone,
    s.stateName,
    s.city,
    s.board,
    s.setting,
    s.studentsCount,
    s.academicScore,
    s.coCurricularScore,
    `"${s.quadrant}"`,
    s.compositeScore,
    s.needImprovementPct,
    s.coreCompetency.growthIndex,
    s.higherOrderPct,
    s.yoyGrowth,
  ]);
  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const ZONES: Zone[] = ['North', 'East', 'South', 'West'];
