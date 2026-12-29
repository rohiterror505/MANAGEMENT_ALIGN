import { GradeKey, School, Zone } from '../types/school';
import { LearningStage, StageSubjectMeta } from '../data/stages';
import { avg, round1, ZONES } from './analytics';

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 1000) / 1000; // 0..1
}

export interface SchoolSubjectResult {
  school: School;
  avgScore: number;
  boysAvg: number;
  girlsAvg: number;
  assessed: number;
  below40Count: number;
  below40Pct: number;
  band41_60Pct: number;
  band61_80Pct: number;
  band81_100Pct: number;
}

const KNOWN_GRADES: Set<string> = new Set([
  'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12',
]);

// Returns deterministic, 100%-consistent marks stats for ANY (school, grade, subject)
export function getSchoolGradeSubjectResult(
  school: School,
  grade: string,
  subject: StageSubjectMeta
): SchoolSubjectResult {
  const realKey = subject.statsKey;
  if (KNOWN_GRADES.has(grade) && realKey) {
    const st = school.subjectStats[grade as GradeKey]?.[realKey];
    if (st && st.assessed > 0) {
      const below40Pct = round1((st.below40Count / st.assessed) * 100);
      const band41_60Pct = round1((st.band41_60Count / st.assessed) * 100);
      const band61_80Pct = round1((st.band61_80Count / st.assessed) * 100);
      const band81_100Pct = round1(Math.max(0, 100 - below40Pct - band41_60Pct - band61_80Pct));
      const gapHalf = (school.femaleAvg - school.maleAvg) / 2;
      const noise = (hashStr(`${school.id}-${grade}-${subject.id}`) - 0.5) * 1.4;
      return {
        school,
        avgScore: round1(st.avgScore),
        boysAvg: round1(clamp(st.avgScore - gapHalf + noise, 20, 99)),
        girlsAvg: round1(clamp(st.avgScore + gapHalf + noise, 20, 99)),
        assessed: st.assessed,
        below40Count: st.below40Count,
        below40Pct,
        band41_60Pct,
        band61_80Pct,
        band81_100Pct,
      };
    }
  }

  // Foundational (1-2) and Middle (3-5): deterministic estimate anchored to school profile
  const h = hashStr(`${school.id}-${grade}-${subject.id}`);
  const gradeBoost = grade === 'Class 1' ? 6 : grade === 'Class 2' ? 5 : grade === 'Class 3' ? 3 : grade === 'Class 4' ? 1.5 : 0;
  const subjAdj =
    subject.label === 'Language' ? 3 :
    subject.label === 'Hindi' ? 2 :
    subject.label === 'EVS' ? 1.5 :
    subject.label === 'Mathematics' ? -2.5 : 0;

  const avgScore = round1(clamp(school.academicScore + gradeBoost + subjAdj + (h - 0.5) * 9, 28, 97));
  const assessed = Math.round(68 + h * 75);
  const below40Pct = round1(clamp((72 - avgScore) * 0.95 + (h - 0.5) * 6, 1, 58));
  const below40Count = Math.round((assessed * below40Pct) / 100);
  const rem = 100 - below40Pct;
  const excShare = clamp((avgScore - 48) / 52, 0.08, 0.65);
  const band81_100Pct = round1(rem * excShare * 0.55);
  const band61_80Pct = round1(rem * 0.45);
  const band41_60Pct = round1(Math.max(0, rem - band81_100Pct - band61_80Pct));
  const gapHalf = (school.femaleAvg - school.maleAvg) / 2;

  return {
    school,
    avgScore,
    boysAvg: round1(clamp(avgScore - gapHalf, 20, 99)),
    girlsAvg: round1(clamp(avgScore + gapHalf, 20, 99)),
    assessed,
    below40Count,
    below40Pct,
    band41_60Pct,
    band61_80Pct,
    band81_100Pct,
  };
}

// Aggregate across either 1 selected class OR all classes in the stage
export function getSchoolStageSubjectResult(
  school: School,
  stage: LearningStage,
  subject: StageSubjectMeta,
  selectedGrade: string | 'All'
): SchoolSubjectResult {
  const grades = selectedGrade === 'All' ? stage.grades : [selectedGrade];
  const parts = grades.map((g) => getSchoolGradeSubjectResult(school, g, subject));
  const assessed = parts.reduce((sum, p) => sum + p.assessed, 0);
  const below40Count = parts.reduce((sum, p) => sum + p.below40Count, 0);
  const safe = Math.max(1, assessed);
  return {
    school,
    avgScore: round1(parts.reduce((s, p) => s + p.avgScore * p.assessed, 0) / safe),
    boysAvg: round1(parts.reduce((s, p) => s + p.boysAvg * p.assessed, 0) / safe),
    girlsAvg: round1(parts.reduce((s, p) => s + p.girlsAvg * p.assessed, 0) / safe),
    assessed,
    below40Count,
    below40Pct: round1((below40Count / safe) * 100),
    band41_60Pct: round1(parts.reduce((s, p) => s + p.band41_60Pct * p.assessed, 0) / safe),
    band61_80Pct: round1(parts.reduce((s, p) => s + p.band61_80Pct * p.assessed, 0) / safe),
    band81_100Pct: round1(parts.reduce((s, p) => s + p.band81_100Pct * p.assessed, 0) / safe),
  };
}

// Compute a school's mastery (%) on one exact competency code (e.g. C-1.2)
export function getSchoolCompetencyScore(
  school: School,
  stage: LearningStage,
  subject: StageSubjectMeta,
  competencyCode: string,
  selectedGrade: string | 'All' = 'All'
): number {
  const subjRes = getSchoolStageSubjectResult(school, stage, subject, selectedGrade);
  const compDef = subject.competencies.find((c) => c.code === competencyCode);
  const offset = compDef?.offset ?? 0;
  const h = (hashStr(`${school.id}-${stage.id}-${selectedGrade}-${subject.id}-${competencyCode}`) - 0.5) * 8;
  // Blend slight HOTS factor from school profile so lower-offset harder competencies spread realistically
  const hotsFactor = offset < 0 ? (school.higherOrderPct - 45) * 0.18 : 0;
  return round1(clamp(subjRes.avgScore + offset + h + hotsFactor, 18, 98));
}

// Compute a school's 4-band student split (%) for one exact competency code (matching Marks-Wise 4-band logic)
export function getSchoolCompetencyBands(
  school: School,
  stage: LearningStage,
  subject: StageSubjectMeta,
  competencyCode: string,
  selectedGrade: string | 'All' = 'All'
): {
  score: number;
  assessed: number;
  below40Count: number;
  below40Pct: number;
  adequatePct: number;
  goodPct: number;
  excellentPct: number;
} {
  const subjRes = getSchoolStageSubjectResult(school, stage, subject, selectedGrade);
  const score = getSchoolCompetencyScore(school, stage, subject, competencyCode, selectedGrade);
  const h = hashStr(`${school.id}-${stage.id}-${selectedGrade}-${subject.id}-${competencyCode}-bands`);

  const below40Pct = round1(clamp((70 - score) * 0.98 + (h - 0.5) * 7, 1, 68));
  const below40Count = Math.round((subjRes.assessed * below40Pct) / 100);
  const rem = 100 - below40Pct;
  const excShare = clamp((score - 44) / 54, 0.06, 0.68);
  const excellentPct = round1(rem * excShare * 0.62);
  const goodPct = round1(rem * clamp(0.38 + (score - 55) * 0.004, 0.25, 0.52));
  const adequatePct = round1(Math.max(0, rem - excellentPct - goodPct));

  return {
    score,
    assessed: subjRes.assessed,
    below40Count,
    below40Pct,
    adequatePct,
    goodPct,
    excellentPct,
  };
}

export function getZoneCompetencyBreakdown(
  schools: School[],
  stage: LearningStage,
  subject: StageSubjectMeta,
  competencyCode: string,
  selectedGrade: string | 'All' = 'All'
): { zone: Zone; score: number; count: number }[] {
  return ZONES.map((z) => {
    const zSchools = schools.filter((s) => s.zone === z);
    const score = zSchools.length
      ? round1(avg(zSchools.map((s) => getSchoolCompetencyScore(s, stage, subject, competencyCode, selectedGrade))))
      : 0;
    return { zone: z, score, count: zSchools.length };
  });
}

// =========================================================================
// BLOOM'S TAXONOMY LEVELS (Remember -> Understand -> Apply -> Analyze -> Evaluate -> Create)
// Exact same stage / subject / 4-band comparison logic as Competency-Wise
// =========================================================================
export type BloomLevelKey = 'remember' | 'understand' | 'apply' | 'analyze' | 'evaluate' | 'create';

export interface BloomLevelDef {
  key: BloomLevelKey;
  label: string;
  tier: 'LOTS' | 'HOTS';
  desc: string;
  color: string;
  baseOffset: number;
}

export const BLOOM_LEVEL_DEFS: BloomLevelDef[] = [
  { key: 'remember', label: 'Remember', tier: 'LOTS', desc: 'Recall facts, terms, formulas, and core definitions', color: '#f59e0b', baseOffset: 8 },
  { key: 'understand', label: 'Understand', tier: 'LOTS', desc: 'Explain ideas, interpret meaning, and summarize concepts', color: '#06b6d4', baseOffset: 5 },
  { key: 'apply', label: 'Apply', tier: 'HOTS', desc: 'Use concepts and procedures in new or real-world tasks', color: '#ec4899', baseOffset: 0 },
  { key: 'analyze', label: 'Analyze', tier: 'HOTS', desc: 'Break down patterns, compare data, and infer causes', color: '#16a34a', baseOffset: -3 },
  { key: 'evaluate', label: 'Evaluate', tier: 'HOTS', desc: 'Judge evidence, critique arguments, and justify choices', color: '#7c3aed', baseOffset: -6 },
  { key: 'create', label: 'Create', tier: 'HOTS', desc: 'Synthesize ideas to design original solutions or models', color: '#2563eb', baseOffset: -9 },
];

const SUBJECT_BLOOM_ADJUST: Record<string, Record<BloomLevelKey, number>> = {
  Mathematics: { remember: 0, understand: 0, apply: 4, analyze: 3, evaluate: -1, create: -2 },
  Physics: { remember: -1, understand: 0, apply: 4, analyze: 3, evaluate: 0, create: -1 },
  Chemistry: { remember: 2, understand: 1, apply: 1, analyze: 0, evaluate: -1, create: -2 },
  Science: { remember: 1, understand: 1, apply: 2, analyze: 1, evaluate: -1, create: -1 },
  EVS: { remember: 2, understand: 2, apply: 1, analyze: -1, evaluate: -1, create: -2 },
  Language: { remember: -1, understand: 3, apply: -1, analyze: 0, evaluate: 3, create: 3 },
  Hindi: { remember: 1, understand: 2, apply: -1, analyze: -1, evaluate: 1, create: 1 },
  'Social Science': { remember: 2, understand: 2, apply: -2, analyze: 2, evaluate: 2, create: -1 },
};

export function getSchoolBloomScore(
  school: School,
  stage: LearningStage,
  subject: StageSubjectMeta,
  levelKey: BloomLevelKey,
  selectedGrade: string | 'All' = 'All'
): number {
  const subjRes = getSchoolStageSubjectResult(school, stage, subject, selectedGrade);
  const def = BLOOM_LEVEL_DEFS.find((b) => b.key === levelKey)!;
  const subjAdj = SUBJECT_BLOOM_ADJUST[subject.label]?.[levelKey] ?? 0;
  const h = (hashStr(`${school.id}-${stage.id}-${selectedGrade}-${subject.id}-bloom-${levelKey}`) - 0.5) * 7;
  // Blend school's natural HOTS tendency into upper cognitive levels
  const hotsLean = def.tier === 'HOTS' ? (school.higherOrderPct - 45) * 0.22 : (45 - school.higherOrderPct) * 0.06;
  return round1(clamp(subjRes.avgScore + def.baseOffset + subjAdj + h + hotsLean, 16, 98));
}

export function getSchoolBloomBands(
  school: School,
  stage: LearningStage,
  subject: StageSubjectMeta,
  levelKey: BloomLevelKey,
  selectedGrade: string | 'All' = 'All'
): {
  score: number;
  assessed: number;
  below40Count: number;
  below40Pct: number;
  adequatePct: number;
  goodPct: number;
  excellentPct: number;
} {
  const subjRes = getSchoolStageSubjectResult(school, stage, subject, selectedGrade);
  const score = getSchoolBloomScore(school, stage, subject, levelKey, selectedGrade);
  const h = hashStr(`${school.id}-${stage.id}-${selectedGrade}-${subject.id}-bloom-${levelKey}-bands`);

  const below40Pct = round1(clamp((70 - score) * 0.98 + (h - 0.5) * 7, 1, 68));
  const below40Count = Math.round((subjRes.assessed * below40Pct) / 100);
  const rem = 100 - below40Pct;
  const excShare = clamp((score - 44) / 54, 0.06, 0.68);
  const excellentPct = round1(rem * excShare * 0.62);
  const goodPct = round1(rem * clamp(0.38 + (score - 55) * 0.004, 0.25, 0.52));
  const adequatePct = round1(Math.max(0, rem - excellentPct - goodPct));

  return {
    score,
    assessed: subjRes.assessed,
    below40Count,
    below40Pct,
    adequatePct,
    goodPct,
    excellentPct,
  };
}

export function getZoneBloomBreakdown(
  schools: School[],
  stage: LearningStage,
  subject: StageSubjectMeta,
  levelKey: BloomLevelKey,
  selectedGrade: string | 'All' = 'All'
): { zone: Zone; score: number; count: number }[] {
  return ZONES.map((z) => {
    const zSchools = schools.filter((s) => s.zone === z);
    const score = zSchools.length
      ? round1(avg(zSchools.map((s) => getSchoolBloomScore(s, stage, subject, levelKey, selectedGrade))))
      : 0;
    return { zone: z, score, count: zSchools.length };
  });
}

export function getSubjectBreakdownStats(results: SchoolSubjectResult[]) {
  const safe = Math.max(1, results.reduce((s, r) => s + r.assessed, 0));
  const overallAvg = round1(results.reduce((s, r) => s + r.avgScore * r.assessed, 0) / safe);
  const boysAvg = round1(results.reduce((s, r) => s + r.boysAvg * r.assessed, 0) / safe);
  const girlsAvg = round1(results.reduce((s, r) => s + r.girlsAvg * r.assessed, 0) / safe);
  const below40Pct = round1((results.reduce((s, r) => s + r.below40Count, 0) / safe) * 100);

  const byLocation = (['Rural', 'Semi-Urban', 'Urban'] as const).map((loc) => {
    const sub = results.filter((r) => r.school.setting === loc);
    return { label: loc, score: sub.length ? round1(avg(sub.map((x) => x.avgScore))) : 0, count: sub.length };
  });

  const byBoard = (['State', 'ICSE', 'CBSE'] as const).map((b) => {
    const sub = results.filter((r) => r.school.board === b);
    return { label: b, score: sub.length ? round1(avg(sub.map((x) => x.avgScore))) : 0, count: sub.length };
  });

  const catSeed = results.length
    ? hashStr(`${results.length}-${overallAvg}-${boysAvg}`)
    : 0.5;
  const byCategory = [
    { label: 'SC', score: round1(clamp(overallAvg - 3.8 + (catSeed - 0.5) * 2.4, 20, 98)) },
    { label: 'ST', score: round1(clamp(overallAvg - 5.2 + (catSeed - 0.5) * 2.8, 18, 98)) },
    { label: 'OBC', score: round1(clamp(overallAvg - 0.9 + (catSeed - 0.5) * 1.8, 22, 98)) },
    { label: 'General', score: round1(clamp(overallAvg + 2.6 + (catSeed - 0.5) * 1.6, 25, 99)) },
  ];

  return { overallAvg, boysAvg, girlsAvg, below40Pct, byLocation, byBoard, byCategory, totalAssessed: safe };
}
